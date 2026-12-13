'use client';
/* Harita konumu: enlem/boylam + Google Haritalar'dan yapıştırma + OpenStreetMap önizleme */
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminProvider';
import { getIn, setIn } from '@/shared/object-path';
import type { FieldProps } from './FieldGrid';

const num = (v: string) => (v === '' ? '' : +v);

export function CoordsField({ f, obj, update }: FieldProps) {
  const { toast } = useAdmin();
  const lat = getIn(obj, f.lat!) as number | '' | undefined, lng = getIn(obj, f.lng!) as number | '' | undefined;
  const [src, setSrc] = useState('about:blank');

  useEffect(() => {
    const t = setTimeout(() => {
      const a = Number(lat), b = Number(lng);
      setSrc(a && b ? `https://www.openstreetmap.org/export/embed.html?bbox=${b - 0.01},${a - 0.006},${b + 0.01},${a + 0.006}&layer=mapnik&marker=${a},${b}` : 'about:blank');
    }, 500);
    return () => clearTimeout(t);
  }, [lat, lng]);

  const setBoth = (a: number | '', b: number | '') => update(o => setIn(setIn(o, f.lat!, a), f.lng!, b));

  return (
    <>
      {f.l && <label>{f.l}</label>}
      <div className="fgrid" style={{ gap: 10 }}>
        <div className="fld w2">
          <input className="inp" placeholder="Koordinat yapıştırın: 38.7205, 35.4826" value="" onChange={e => {
            const m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
            if (!m) return;
            setBoth(+m[1], +m[2]);
            toast('Koordinat alındı.');
          }} />
        </div>
        <div className="fld w4" style={{ display: 'flex', gap: 10 }}>
          <div className="inp-g" style={{ flex: 1 }}>
            <input className="inp" type="number" step="any" aria-label="Enlem" value={lat ?? ''} onChange={e => update(o => setIn(o, f.lat!, num(e.target.value)))} /><span>Enlem</span>
          </div>
          <div className="inp-g" style={{ flex: 1 }}>
            <input className="inp" type="number" step="any" aria-label="Boylam" value={lng ?? ''} onChange={e => update(o => setIn(o, f.lng!, num(e.target.value)))} /><span>Boylam</span>
          </div>
        </div>
      </div>
      <div className="map-prev"><iframe title="Harita önizleme" loading="lazy" src={src} /></div>
      <div className="hint">Google Haritalar&apos;da konuma sağ tıklayıp ilk satırdaki koordinatı kopyalayın ve yukarıdaki kutuya yapıştırın.</div>
    </>
  );
}
