'use client';
/* eslint-disable @next/next/no-img-element */
/* Görsel alanları: tek görsel ve sürükle-bırak sıralanabilir galeri */
import { useState, type DragEvent } from 'react';
import { useAdmin } from '@/components/admin/AdminProvider';
import { Icon } from '@/components/icons/Icon';
import { small } from '@/shared/images';
import { getIn, setIn } from '@/shared/object-path';
import type { FieldProps } from './FieldGrid';
import { useField } from './use-field';

const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes('Files');

export function ImageField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  const { upload, uploadPick, pickMedia } = useAdmin();
  const [over, setOver] = useState(false);
  const v = String(value || '');
  const pick = async (urls: Promise<string[]>) => { const u = await urls; if (u[0]) set(u[0]); };

  return (
    <div
      className={over ? 'over' : undefined}
      onDragOver={e => { if (hasFiles(e)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); pick(upload(e.dataTransfer.files)); }}>
      {f.l && <label htmlFor={id}>{f.l}</label>}
      <div className="img1">
        <div className={`pv${v ? ' has' : ''}`} style={v ? { backgroundImage: `url(${JSON.stringify(small(v))})` } : undefined}>{!v && <Icon name="image" />}</div>
        <div className="acts">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" id={id} className="btn btn-navy btn-sm" onClick={() => pick(uploadPick(false))}><Icon name="upload" />Yükle</button>
            <button type="button" className="btn btn-light btn-sm" onClick={() => pick(pickMedia(false))}><Icon name="image" />Kütüphane</button>
            {v && <button type="button" className="btn btn-danger btn-sm" onClick={() => set('')}><Icon name="trash" />Kaldır</button>}
          </div>
          <small>{v || f.ph || 'Görsel seçilmedi'}</small>
        </div>
      </div>
      {f.h && <div className="hint">{f.h}</div>}
    </div>
  );
}

export function ImagesField({ f, obj, update }: FieldProps) {
  const { upload, uploadPick, pickMedia } = useAdmin();
  const arr = (Array.isArray(getIn(obj, f.k!)) ? getIn(obj, f.k!) : []) as string[];
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | 'add' | null>(null);

  const change = (fn: (a: string[]) => string[]) =>
    update(o => setIn(o, f.k!, fn([...((getIn(o, f.k!) as string[]) || [])])));
  const add = async (urls: Promise<string[]>) => { const u = await urls; if (u.length) change(a => [...a, ...u.filter(x => !a.includes(x))]); };
  const move = (i: number, to: number) => change(a => { const [m] = a.splice(i, 1); a.splice(to, 0, m); return a; });

  return (
    <>
      {f.l && <label>{f.l}</label>}
      <div className="gallery"
        onDragOver={e => { if (from !== null || hasFiles(e)) e.preventDefault(); }}
        onDrop={e => {
          e.preventDefault(); setOver(null);
          if (from === null && e.dataTransfer.files.length) add(upload(e.dataTransfer.files));
        }}>
        {arr.map((u, i) => (
          <div key={u + i} className={`g-it${from === i ? ' drag' : ''}${over === i ? ' over' : ''}`} draggable
            onDragStart={e => { setFrom(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'x'); }}
            onDragEnd={() => { setFrom(null); setOver(null); }}
            onDragOver={e => { if (from !== null) { e.preventDefault(); setOver(i); } }}
            onDrop={e => { if (from === null) return; e.preventDefault(); e.stopPropagation(); move(from, i); setFrom(null); setOver(null); }}>
            <img src={small(u)} alt="" loading="lazy" />
            {i === 0 && <span className="cov">Kapak</span>}
            <div className="ga">
              {i > 0 && <>
                <button type="button" title="Kapak yap" onClick={() => move(i, 0)}><Icon name="star" /></button>
                <button type="button" title="Sola taşı" onClick={() => move(i, i - 1)}><Icon name="left" /></button>
              </>}
              {i < arr.length - 1 && <button type="button" title="Sağa taşı" onClick={() => move(i, i + 1)}><Icon name="right" /></button>}
              <button type="button" title="Kaldır" onClick={() => change(a => a.filter((_, j) => j !== i))}><Icon name="trash" /></button>
            </div>
          </div>
        ))}
        <button type="button" className={`g-add${over === 'add' ? ' over' : ''}`}
          onDragOver={e => { if (hasFiles(e)) setOver('add'); }} onDragLeave={() => setOver(null)}
          onClick={() => add(uploadPick(true))}>
          <Icon name="upload" />Fotoğraf yükle<small style={{ fontWeight: 400 }}>veya buraya sürükleyin</small>
        </button>
        <button type="button" className="g-add" onClick={() => add(pickMedia(true))}><Icon name="image" />Kütüphaneden seç</button>
      </div>
      <div className="hint">{f.h || 'İlk görsel kapak fotoğrafıdır. Sırayı değiştirmek için sürükleyip bırakın.'}</div>
    </>
  );
}
