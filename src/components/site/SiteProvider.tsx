'use client';
/* ============================================================
   Ziyaretçi sitesinin istemci durumu:
   - toast bildirimleri
   - ilan mesaj penceresi (openMessage) ve bilgi penceresi (openInfo)
   - önceden indirme için hafif ilan/yazı dizini
   Sayfalar sunucuda çizilir; etkileşimli parçalar useSite() ile buraya bağlanır.
   ============================================================ */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { Markdown } from '@/shared/markdown';
import type { MessageType } from '@/types/domain';
import { MessageModal } from './MessageModal';

/** Önceden indirme ve "son bakılanlar" için ilanların küçük özeti */
export interface ListingBrief {
  id: number; title: string; d: string; t: string; ilce: string; m2: number; price: string; date: string; imgs: string[];
}
export interface SiteIndex {
  listings: ListingBrief[];
  posts: { slug: string; img?: string }[];
  city: string;
}

interface Toast { id: number; msg: string; err: boolean; out: boolean }
interface MessageTarget { id: number; title: string; prefix?: string; type?: MessageType }

interface SiteCtx {
  index: SiteIndex;
  toast(msg: string, err?: boolean): void;
  openMessage(t: MessageTarget): void;
  openInfo(title: string, text: string): void;
  messageModalTitle: string;
  messageSuccess?: string;
}

const Ctx = createContext<SiteCtx | null>(null);
export const useSite = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSite yalnızca SiteProvider içinde kullanılabilir.');
  return c;
};

/** Açık pencere ya da mobil menü varken sayfa kaydırılmaz */
export function useBodyLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    document.body.classList.add('lock');
    return () => {
      if (!document.querySelector('.modal.open, .mm.open')) document.body.classList.remove('lock');
    };
  }, [on]);
}

export function SiteProvider({ index, messageModalTitle, messageSuccess, children }: {
  index: SiteIndex; messageModalTitle: string; messageSuccess?: string; children: ReactNode;
}) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [msg, setMsg] = useState<MessageTarget | null>(null);
  const [info, setInfo] = useState<{ title: string; text: string } | null>(null);
  const seq = useRef(0);

  const toast = useCallback((m: string, err = false) => {
    const id = ++seq.current;
    setToasts(t => [...t, { id, msg: m, err, out: false }]);
    setTimeout(() => setToasts(t => t.map(x => (x.id === id ? { ...x, out: true } : x))), 3200);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3550);
  }, []);

  const value = useMemo<SiteCtx>(() => ({
    index, toast, messageModalTitle, messageSuccess,
    openMessage: setMsg,
    openInfo: (title, text) => setInfo({ title, text })
  }), [index, toast, messageModalTitle, messageSuccess]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <MessageModal target={msg} onClose={() => setMsg(null)} />
      <InfoModal info={info} onClose={() => setInfo(null)} />
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast${t.err ? ' err' : ''}${t.out ? ' out' : ''}`}>
            <Icon name={t.err ? 'x' : 'check'} /><span>{t.msg}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

/* ---------- Ortak pencere kabuğu ---------- */
export function Modal({ open, onClose, labelId, children }: { open: boolean; onClose(): void; labelId: string; children: ReactNode }) {
  useBodyLock(open);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open, onClose]);
  return (
    <div className={`modal${open ? ' open' : ''}`} aria-hidden={!open} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-d" role="dialog" aria-modal="true" aria-labelledby={labelId}>
        <button className="modal-x" aria-label="Kapat" onClick={onClose}><Icon name="x" /></button>
        {children}
      </div>
    </div>
  );
}

function InfoModal({ info, onClose }: { info: { title: string; text: string } | null; onClose(): void }) {
  // Kapanış animasyonu sürerken içerik kaybolmasın
  const last = useRef(info);
  if (info) last.current = info;
  const shown = info || last.current;
  return (
    <Modal open={!!info} onClose={onClose} labelId="infoT">
      <h3 id="infoT">{shown?.title}</h3>
      <div className="prose" style={{ fontSize: 14, marginTop: 14 }}><Markdown src={shown?.text} /></div>
    </Modal>
  );
}
