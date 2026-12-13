'use client';
/* ============================================================
   Anasayfa manşeti: arka plan slaytları + kısayol kutuları.
   Açılışta yalnız ilk slaydın görseli iner; diğerleri sırası gelince
   (bir sonraki önceden) yüklenir.
   ============================================================ */
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { reducedMotion } from '@/client/motion';
import { bgVars } from '@/shared/images';
import { Inline } from '@/shared/markdown';
import { SmartLink } from './SmartLink';

interface Props {
  slides: { img?: string; text?: string }[];
  tiles: { icon?: string; label?: string; href?: string }[];
  interval: number;
  choiceLabel?: string;
}

export function HeroSlider({ slides, tiles, interval, choiceLabel }: Props) {
  const [k, setK] = useState(0);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const [pulse, setPulse] = useState(0);
  const iconsRef = useRef<HTMLDivElement>(null);
  const n = slides.length;

  const load = (...ids: number[]) => setLoaded(s => (ids.every(i => s.has(i)) ? s : new Set([...s, ...ids])));

  // İkinci slayt sayfa yüklenince sessizce hazırlanır
  useEffect(() => {
    if (n < 2) return;
    const go = () => setTimeout(() => load(1), 800);
    if (document.readyState === 'complete') { const t = go(); return () => clearTimeout(t); }
    addEventListener('load', go, { once: true });
    return () => removeEventListener('load', go);
  }, [n]);

  const show = (j: number) => { const next = (j + n) % n; load(next, (next + 1) % n); setK(next); };

  useEffect(() => {
    if (n < 2 || reducedMotion()) return;
    const t = setInterval(() => setK(x => { const next = (x + 1) % n; load(next, (next + 1) % n); return next; }), Math.max(2, interval || 6) * 1000);
    return () => clearInterval(t);
  }, [n, interval, k]);

  // "Seçiminizi yapın" tıklanınca kısayollar dikkat çeker
  useEffect(() => {
    const el = iconsRef.current;
    if (!pulse || !el) return;
    el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
  }, [pulse]);

  return (
    <div className="wrap hero-wrap">
      <div className="hero">
        {slides.map((s, i) => (
          <div key={i} className={`slide${i === k ? ' on' : ''}`}>
            <div className="slide-bg" style={loaded.has(i) ? bgVars(s.img) : undefined} />
            <div className="slogan"><Inline text={s.text} /></div>
          </div>
        ))}
        <div className="h-icons" ref={iconsRef}>
          {tiles.map((t, i) => (
            <SmartLink key={i} href={t.href}><div className="h-icon"><Icon name={t.icon || 'h-search'} /></div><span><Inline text={t.label} /></span></SmartLink>
          ))}
        </div>
        <div className="h-dots">
          {n > 1 && slides.map((_, i) => <button key={i} className={i === k ? 'on' : undefined} aria-label={`Slayt ${i + 1}`} onClick={() => show(i)} />)}
        </div>
      </div>
      {choiceLabel && <div className="secim" onClick={() => setPulse(p => p + 1)}><span>{choiceLabel}</span></div>}
    </div>
  );
}
