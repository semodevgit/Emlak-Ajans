'use client';
/* Tekrarlanan öğeler: açılır kapanır kartlar (varsayılan) ya da tek satır (flat) */
import { useEffect, useRef, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminProvider';
import { Icon } from '@/components/icons/Icon';
import { small } from '@/shared/images';
import { getIn, setIn } from '@/shared/object-path';
import { FieldGrid, type FieldProps } from './FieldGrid';
import type { Obj, Update } from './types';

export function ListField({ f, obj, update }: FieldProps) {
  const { ask } = useAdmin();
  const raw = getIn(obj, f.k!);
  const arr = (Array.isArray(raw) ? raw : []).map(it => (it && typeof it === 'object' ? it : {})) as Obj[];
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [focusNew, setFocusNew] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  const setArr = (fn: (a: Obj[]) => Obj[]) => update(o => {
    const cur = getIn(o, f.k!);
    return setIn(o, f.k!, fn(Array.isArray(cur) ? [...cur] : []));
  });
  const itemUpdate = (i: number): Update => fn => setArr(a => a.map((it, j) => (j === i ? fn(it || {}) : it)));
  const title = (it: Obj, i: number) => f.title?.(it, i) || `${f.item || 'Öğe'} ${i + 1}`;

  const swap = (i: number, j: number) => {
    setArr(a => { [a[i], a[j]] = [a[j], a[i]]; return a; });
    setOpen(s => { const n = new Set(s); const hi = n.has(i), hj = n.has(j); n.delete(i); n.delete(j); if (hi) n.add(j); if (hj) n.add(i); return n; });
  };
  const remove = async (i: number) => {
    const warn = f.delWarn?.(arr[i]);
    if (!await ask(warn || <>“{title(arr[i], i)}” silinsin mi?</>, { ok: 'Sil' })) return;
    setArr(a => a.filter((_, j) => j !== i));
    setOpen(new Set());
  };
  const add = () => {
    const i = arr.length;
    setArr(a => [...a, f.new ? f.new(a) : {}]);
    setOpen(s => new Set(s).add(i));
    setFocusNew(i);
  };

  // Yeni öğe eklenince ona kaydır ve ilk kutuya odaklan
  useEffect(() => {
    if (focusNew < 0) return;
    const el = box.current?.children[focusNew] as HTMLElement | undefined;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const fi = el.querySelector<HTMLElement>('input,textarea');
      setTimeout(() => fi?.focus({ preventScroll: true }), 300);
    }
    setFocusNew(-1);
  }, [focusNew]);

  const ctrls = (i: number) => f.fixed ? null : (
    <>
      <button type="button" className="icon-btn" title="Yukarı" disabled={!i} onClick={e => { e.stopPropagation(); swap(i, i - 1); }}><Icon name="up" /></button>
      <button type="button" className="icon-btn" title="Aşağı" disabled={i >= arr.length - 1} onClick={e => { e.stopPropagation(); swap(i, i + 1); }}><Icon name="down" /></button>
      <button type="button" className="icon-btn del" title="Sil" onClick={e => { e.stopPropagation(); remove(i); }}><Icon name="trash" /></button>
    </>
  );

  return (
    <>
      {f.l && <div className="lbl">{f.l} <span style={{ color: 'var(--muted)', fontWeight: 500 }}>({arr.length})</span></div>}
      <div className={`rep${f.flat ? ' flat' : ''}`} ref={box}>
        {arr.map((item, i) => f.flat ? (
          <div className="rep-it" key={i}>
            <FieldGrid defs={f.f || []} obj={item} update={itemUpdate(i)} />
            <div style={{ display: 'flex', flexShrink: 0 }}>{ctrls(i)}</div>
          </div>
        ) : (
          <div className={`rep-it${open.has(i) || f.open ? '' : ' closed'}`} key={i}>
            <div className="rep-h" onClick={() => setOpen(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; })}>
              <span className="i">{i + 1}</span>
              {f.thumb && <span className="th" style={f.thumb(item) ? { backgroundImage: `url(${JSON.stringify(small(f.thumb(item)))})` } : undefined} />}
              <span className="t">{title(item, i)}</span>
              {ctrls(i)}
              <Icon name="down" className="chev" />
            </div>
            <div className="rep-b"><FieldGrid defs={f.f || []} obj={item} update={itemUpdate(i)} /></div>
          </div>
        ))}
        {!f.fixed && <button type="button" className="btn btn-light btn-sm rep-add" onClick={add}><Icon name="plus" />{f.add || 'Yeni ekle'}</button>}
      </div>
      {f.h && <div className="hint">{f.h}</div>}
    </>
  );
}
