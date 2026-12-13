'use client';
/* ============================================================
   Bölümlü form düzenleyici
   - Kaydet çubuğu (Ctrl+S), "Geri al", kirli durum uyarısı
   - save bir nesne dönerse form onunla yeniden kurulur
   - aside: sağ sütunda canlı önizleme (Tema sayfası)
   ============================================================ */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAdmin } from '@/components/admin/AdminProvider';
import { Icon } from '@/components/icons/Icon';
import { clone } from '@/shared/format';
import { FieldGrid } from './FieldGrid';
import type { Obj, SaveFn, Section, Update } from './types';

export interface EditorProps {
  intro?: ReactNode;
  help?: ReactNode;
  sections: Section[];
  /** Formun başlangıç verisi (ekran açılırken bir kez okunur) */
  source: Obj;
  save: SaveFn;
  /** Yeni kayıt: kaydedilene kadar "kirli" sayılır */
  isNew?: boolean;
  aside?(work: Obj, update: Update): ReactNode;
}

export function Editor({ intro, help, sections, source, save, isNew, aside }: EditorProps) {
  const { toast, ask, dirty, setDirty, registerSave } = useAdmin();
  const [work, setWork] = useState<Obj>(() => clone(source));
  const [base, setBase] = useState<Obj>(() => clone(source));
  // Geri alma / yeniden kurmada kontrolsüz kutular (satır listeleri) da sıfırlansın
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [openSecs, setOpenSecs] = useState<Set<number>>(new Set());

  const update: Update = fn => { setWork(w => fn(w)); setDirty(true); };

  const doSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const next = await save(work);
      const saved = next && typeof next === 'object' ? next : work;
      setBase(clone(saved));
      if (next) { setWork(clone(next)); setVersion(v => v + 1); }
      setDirty(false);
      toast('Değişiklikler kaydedildi.');
    } catch (e) { toast((e as Error).message, true); }
    finally { setBusy(false); }
  };
  const saveRef = useRef(doSave);
  saveRef.current = doSave;

  useEffect(() => {
    registerSave(() => saveRef.current());
    if (isNew) setDirty(true);
    return () => { registerSave(null); setDirty(false); };
  }, [registerSave, setDirty, isNew]);

  const revert = async () => {
    if (!await ask('Kaydedilmemiş değişiklikler geri alınsın mı?', { ok: 'Geri al' })) return;
    setWork(clone(base)); setVersion(v => v + 1); setDirty(false);
  };
  const goTo = (i: number) => {
    setOpenSecs(s => new Set(s).add(i));
    const el = document.getElementById(`sec${i}`);
    if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 150, behavior: 'smooth' });
  };

  const cards = sections.map((s, i) => {
    const closed = s.collapsed && !openSecs.has(i);
    return (
      <div key={i} id={`sec${i}`} className={`card${s.collapsed ? ' collapsible' : ''}${closed ? ' collapsed' : ''}`}>
        <div className="card-h" onClick={s.collapsed ? () => setOpenSecs(o => { const n = new Set(o); if (n.has(i)) n.delete(i); else n.add(i); return n; }) : undefined}>
          {s.icon && <span className="num"><Icon name={s.icon} /></span>}
          <div><h2>{s.title}</h2>{s.desc && <p>{s.desc}</p>}</div>
          {s.collapsed && <span className="r"><Icon name="down" className="chev" /></span>}
        </div>
        <div className="card-b"><FieldGrid defs={s.fields} obj={work} update={update} /></div>
      </div>
    );
  });

  return (
    <div key={version}>
      {intro && <div className="page-intro"><p>{intro}</p></div>}
      <div className={`savebar${dirty ? ' dirty' : ''}`}>
        <span className="st">{dirty ? 'Kaydedilmemiş değişiklikler var' : 'Tüm değişiklikler kaydedildi'}</span>
        <div className="r">
          <button className="btn btn-ghost btn-sm" disabled={!dirty} onClick={revert}><Icon name="undo" />Geri al</button>
          <button className={`btn btn-red btn-sm${busy ? ' loading' : ''}`} disabled={busy} onClick={doSave}>
            <Icon name="save" />Kaydet <span className="kbd" style={{ background: 'rgba(255,255,255,.2)', border: 0, color: '#fff' }}>Ctrl+S</span>
          </button>
        </div>
      </div>
      {help && <div className="help">{help}</div>}
      {sections.length > 2 && (
        <div className="chips">{sections.map((s, i) => <button key={i} className="chip" onClick={() => goTo(i)}>{s.title}</button>)}</div>
      )}
      {aside ? <div className="theme-grid"><div>{cards}</div><div>{aside(work, update)}</div></div> : cards}
    </div>
  );
}
