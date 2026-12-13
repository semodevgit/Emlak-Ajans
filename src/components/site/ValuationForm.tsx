'use client';
/* ============================================================
   Değerleme hesaplayıcı: m² × ilçe birim fiyatı × tür × kat × yaş katsayısı,
   ±yayılım aralığıyla. Katsayılar panelden (İçerik › Değerleme) gelir.
   ============================================================ */
import { useState } from 'react';
import { fmt } from '@/shared/format';
import type { Factor, Location, ValuationContent } from '@/types/domain';
import { SmartLink } from './SmartLink';

export function ValuationForm({ V, locations, currency }: { V: ValuationContent; locations: Location[]; currency: string }) {
  const priced = locations.filter(x => Number(x.m2Price));
  const first = (f?: Factor[]) => String(Number(f?.[0]?.k) || 1);
  const [v, setV] = useState({ t: first(V.types), ilce: priced[0]?.name || '', m2: '120', yas: '5', kat: first(V.floors) });
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState<string | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV(x => ({ ...x, [k]: e.target.value }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const m2 = Math.max(30, Math.min(5000, Number(v.m2) || 0)), yas = Math.max(0, Math.min(60, Number(v.yas) || 0));
    const ageK = Math.max((Number(V.minAgeFactor) || 62) / 100, 1 - yas * (Number(V.ageFactor) || 1.4) / 100);
    const base = Number(priced.find(x => x.name === v.ilce)?.m2Price) || 0;
    const est = m2 * base * Number(v.t) * Number(v.kat) * ageK;
    const sp = (Number(V.spread) || 7) / 100;
    const lo = Math.round(est * (1 - sp) / 10000) * 10000, hi = Math.round(est * (1 + sp) / 10000) * 10000;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1000), k = 1 - Math.pow(1 - p, 3);
        setRange(`${fmt(lo * k)} – ${fmt(hi * k)} ${currency}`);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 600);
  }

  const factorOptions = (f?: Factor[]) => (f || []).map((x, i) => <option key={i} value={Number(x.k) || 1}>{x.label}</option>);

  return (
    <div className="val-card rv" style={{ '--d': '.1s' } as React.CSSProperties}>
      <h3>{V.formTitle}</h3>
      <p>{V.formText}</p>
      <form className="form" onSubmit={submit}>
        <div className="f-in"><select aria-label="Emlak türü" value={v.t} onChange={set('t')}>{factorOptions(V.types)}</select></div>
        <div className="f-in"><select aria-label="İlçe" value={v.ilce} onChange={set('ilce')}>{priced.map(k => <option key={k.name}>{k.name}</option>)}</select></div>
        <div className="f-in"><input type="number" min={30} max={5000} value={v.m2} onChange={set('m2')} aria-label="Brüt metrekare" placeholder="Brüt m²" /></div>
        <div className="f-in"><input type="number" min={0} max={60} value={v.yas} onChange={set('yas')} aria-label="Bina yaşı" placeholder="Bina yaşı" /></div>
        <div className="f-in"><select aria-label="Kat" value={v.kat} onChange={set('kat')}>{factorOptions(V.floors)}</select></div>
        <button className={`btn btn-red btn-pill${busy ? ' loading' : ''}`} type="submit">{V.buttonLabel}</button>
      </form>
      <div className={`v-out${range ? ' show' : ''}`}>
        <div>
          <div className="v-res"><span>{V.resultLabel}</span><b>{range || '—'}</b><small>{V.resultNote}</small></div>
          {V.ctaLabel && <SmartLink href={V.ctaHref} className="btn btn-navy btn-pill" style={{ width: '100%', marginTop: 12 }}>{V.ctaLabel}</SmartLink>}
        </div>
      </div>
    </div>
  );
}
