'use client';
/* ============================================================
   Panelin merkezi durumu
   - Oturum: açık değilse giriş ekranı gösterilir (sayfa değişmez).
   - Veri:   /api/admin/data (her zaman taze). Ekranlar useAdmin() ile okur,
             kayıttan sonra setData ile günceller.
   - Arayüz: bildirim (toast), onay penceresi (ask), bilgi penceresi
             (alert), medya seçici (pickMedia), görsel yükleme (upload).
   - Kaydet: düzenleyici kirli durumunu ve Ctrl+S kaydını buraya bildirir;
             kaydedilmemiş değişiklik varken sayfadan çıkmadan önce sorulur.
   ============================================================ */
import { usePathname } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler } from '@/client/admin-api';
import { chooseFiles, uploadFiles } from '@/client/upload';
import { Icon } from '@/components/icons/Icon';
import type { AdminBrand, AdminData } from '@/types/admin';
import { AdminModal } from './AdminModal';
import { buildLinks, type LinkOption } from './links';
import { Login } from './Login';
import { MediaPicker } from './MediaPicker';

export type Crumb = string | [label: string, href: string];
export interface Head { title: string; crumbs?: Crumb[]; view?: string }

interface Dialog {
  title: string;
  body: ReactNode;
  ok?: string;
  danger?: boolean;
  /** Yalnızca "Tamam" düğmesi (bilgi penceresi) */
  info?: boolean;
  resolve(v: boolean): void;
}

interface AdminCtx {
  data: AdminData;
  setData(fn: (d: AdminData) => AdminData): void;
  reload(): Promise<void>;
  brand: AdminBrand;
  setBrand(b: Partial<AdminBrand>): void;
  links: LinkOption[];
  toast(msg: string, err?: boolean): void;
  ask(body: ReactNode, opts?: { ok?: string; danger?: boolean; title?: string }): Promise<boolean>;
  alert(title: string, body: ReactNode): Promise<void>;
  pickMedia(multiple: boolean): Promise<string[]>;
  upload(files: FileList | File[] | null): Promise<string[]>;
  /** Bilgisayardan seç + yükle */
  uploadPick(multiple: boolean): Promise<string[]>;
  head: Head;
  setHead(h: Head): void;
  dirty: boolean;
  setDirty(v: boolean): void;
  /** Kaydedilmemiş değişiklik varsa sorar; devam edilebilirse true */
  confirmLeave(): boolean;
  registerSave(fn: (() => void) | null): void;
  logout(): Promise<void>;
}

const Ctx = createContext<AdminCtx | null>(null);
export function useAdmin() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAdmin yalnızca AdminProvider içinde kullanılabilir.');
  return c;
}

/** Ekran başlığını ve "Siteyi Gör" adresini ayarlar */
export function useHead(h: Head) {
  const { setHead } = useAdmin();
  const key = JSON.stringify(h);
  useEffect(() => { setHead(JSON.parse(key)); }, [key, setHead]);
}

const LEAVE_MSG = 'Kaydedilmemiş değişiklikler var. Sayfadan çıkılsın mı?';

export function AdminProvider({ initialBrand, children }: { initialBrand: AdminBrand; children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'login' | 'ready'>('loading');
  const [loginMsg, setLoginMsg] = useState('');
  const [data, setDataState] = useState<AdminData | null>(null);
  const [brand, setBrandState] = useState(initialBrand);
  const [head, setHead] = useState<Head>({ title: '' });
  const [toasts, setToasts] = useState<{ id: number; msg: string; err: boolean; out: boolean }[]>([]);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [picker, setPicker] = useState<{ multiple: boolean; resolve(v: string[]): void } | null>(null);
  const [dirty, setDirtyState] = useState(false);
  const dirtyRef = useRef(false);
  const saveRef = useRef<(() => void) | null>(null);
  const seq = useRef(0);
  const pathname = usePathname();

  /** Sabit kalmalı: düzenleyicinin etkisi buna bağlı; değişirse kirli durum sıfırlanır */
  const registerSave = useCallback((fn: (() => void) | null) => { saveRef.current = fn; }, []);
  const setDirty = useCallback((v: boolean) => { dirtyRef.current = v; setDirtyState(v); }, []);

  const toast = useCallback((msg: string, err = false) => {
    const id = ++seq.current;
    setToasts(t => [...t, { id, msg, err, out: false }]);
    setTimeout(() => setToasts(t => t.map(x => (x.id === id ? { ...x, out: true } : x))), err ? 4500 : 2800);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), (err ? 4500 : 2800) + 300);
  }, []);

  const showLogin = useCallback((msg = '') => {
    setDirty(false);
    setLoginMsg(msg);
    setState('login');
    document.body.classList.remove('nav-open');
  }, [setDirty]);

  const reload = useCallback(async () => {
    const d = await api<AdminData>('GET', '/api/admin/data');
    setDataState(d);
  }, []);

  // İlk açılış: oturum var mı?
  useEffect(() => {
    setUnauthorizedHandler(() => showLogin('Oturum süreniz doldu, lütfen tekrar giriş yapın.'));
    (async () => {
      try {
        const r = await fetch('/api/admin/me').then(x => x.json());
        if (!r.loggedIn) return showLogin();
        await reload();
        setState('ready');
      } catch { showLogin(); }
    })();
    return () => setUnauthorizedHandler(null);
  }, [reload, showLogin]);

  // Kaydedilmemiş değişiklik koruması: sekme kapatma + bağlantı tıklama
  useEffect(() => {
    const unload = (e: BeforeUnloadEvent) => { if (dirtyRef.current) { e.preventDefault(); e.returnValue = ''; } };
    const click = (e: MouseEvent) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href') || '';
      if (!href.startsWith('/yonetici')) return;
      if (confirm(LEAVE_MSG)) setDirty(false);
      else { e.preventDefault(); e.stopPropagation(); }
    };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && saveRef.current) { e.preventDefault(); saveRef.current(); }
    };
    addEventListener('beforeunload', unload);
    document.addEventListener('click', click, true);
    addEventListener('keydown', key);
    return () => { removeEventListener('beforeunload', unload); document.removeEventListener('click', click, true); removeEventListener('keydown', key); };
  }, [setDirty]);

  // Sayfa değişince mobil menü kapanır, başa dönülür (kirli durumu düzenleyici kendisi temizler)
  useEffect(() => {
    document.body.classList.remove('nav-open');
    scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (state === 'login') document.title = `Giriş | ${brand.siteName || 'Yönetici'}`;
    else if (head.title && data) document.title = `${head.title} | ${data.settings.siteName} Yönetici`;
  }, [state, head.title, data, brand.siteName]);

  const ask = useCallback((body: ReactNode, opts: { ok?: string; danger?: boolean; title?: string } = {}) =>
    new Promise<boolean>(resolve => setDialog({ title: opts.title || 'Emin misiniz?', body, ok: opts.ok || 'Evet', danger: opts.danger ?? true, resolve })), []);
  const alertFn = useCallback((title: string, body: ReactNode) =>
    new Promise<void>(resolve => setDialog({ title, body, info: true, resolve: () => resolve() })), []);
  const closeDialog = (v: boolean) => { dialog?.resolve(v); setDialog(null); };

  const env = data?.env;
  const upload = useCallback(async (files: FileList | File[] | null) => {
    try {
      return await uploadFiles(files, { uploadMode: env?.uploadMode || 'local', demo: !!env?.demo }, toast);
    } catch (e) { toast((e as Error).message, true); return []; }
  }, [env?.uploadMode, env?.demo, toast]);

  const value = useMemo<AdminCtx | null>(() => data && ({
    data,
    setData: fn => setDataState(d => (d ? fn(d) : d)),
    reload,
    brand,
    setBrand: b => setBrandState(x => ({ ...x, ...b })),
    links: buildLinks(data),
    toast, ask, alert: alertFn,
    pickMedia: multiple => new Promise<string[]>(resolve => setPicker({ multiple, resolve })),
    upload,
    uploadPick: async multiple => upload(await chooseFiles(multiple)),
    head, setHead,
    dirty, setDirty,
    confirmLeave: () => { if (!dirtyRef.current) return true; if (!confirm(LEAVE_MSG)) return false; setDirty(false); return true; },
    registerSave,
    logout: async () => {
      if (dirtyRef.current && !confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) return;
      await api('POST', '/api/admin/logout').catch(() => {});
      showLogin();
    }
  }), [data, reload, brand, toast, ask, alertFn, upload, head, dirty, setDirty, registerSave, showLogin]);

  const ui = (
    <>
      {dialog && (
        <AdminModal title={dialog.title} onClose={() => closeDialog(false)}
          foot={dialog.info
            ? <button className="btn btn-navy btn-sm" onClick={() => closeDialog(true)}>Tamam</button>
            : <>
              <button className="btn btn-light btn-sm" onClick={() => closeDialog(false)}>Vazgeç</button>
              <button className={`btn ${dialog.danger ? 'btn-red' : 'btn-navy'} btn-sm`} autoFocus onClick={() => closeDialog(true)}>{dialog.ok}</button>
            </>}>
          <div style={{ fontSize: 14 }}>{dialog.body}</div>
        </AdminModal>
      )}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast${t.err ? ' err' : ''}${t.out ? ' out' : ''}`}><Icon name={t.err ? 'x' : 'check'} /><span>{t.msg}</span></div>
        ))}
      </div>
    </>
  );

  if (state === 'loading') return <div className="loader"><i /></div>;
  if (state === 'login' || !value) {
    return (
      <>
        <Login brand={brand} message={loginMsg} toast={toast} onDone={async () => { await reload(); setState('ready'); }} />
        {ui}
      </>
    );
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      {picker && <MediaPicker multiple={picker.multiple} onClose={urls => { picker.resolve(urls); setPicker(null); }} />}
      {ui}
    </Ctx.Provider>
  );
}
