'use client';
/* ============================================================
   Basit kaydırıcı (ilan vitrini, haberler). Sürükleme/kaydırma,
   noktalar, önceki/sonraki ve otomatik ilerleme. Fare üzerindeyken durur.
   CSS: .s-track { --pv } görünen öğe sayısını belirler.
   Ayarlar veri olarak verilir (sunucu bileşeninden geçebilsin diye).
   ============================================================ */
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { reducedMotion } from '@/client/motion';

/** [genişlik >, görünen öğe] — ilk eşleşen kullanılır; ör. [[1280,4],[959,3],[0,2]] */
export type PerView = [minWidth: number, count: number][];

interface Props {
  className: string;
  children: ReactNode;
  perView?: PerView;
  auto?: number;
  dots?: boolean;
  /** Varsa üstte başlık + önceki/sonraki okları (.dual-h) */
  heading?: ReactNode;
}

const countFor = (pv: PerView, w: number) => (pv.find(([min]) => w > min) || [0, 1])[1];

export function Slider({ className, children, perView = [[0, 1]], auto = 0, dots = false, heading }: Props) {
  const items = Children.toArray(children);
  const n = items.length;
  const [view, setView] = useState({ css: countFor(perView, 1400), move: countFor(perView, 1400) });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x0: number; moved: boolean } | null>(null);
  const pvKey = JSON.stringify(perView);

  useEffect(() => {
    const pv: PerView = JSON.parse(pvKey);
    const layout = () => {
      const css = countFor(pv, innerWidth);
      // Telefonda kart vitrininde bir sonraki kart göz ucuyla görünür
      const move = innerWidth < 640 && className.split(' ').includes('slider') ? 1 / 0.88 : css;
      setView({ css, move });
    };
    layout();
    addEventListener('resize', layout);
    return () => removeEventListener('resize', layout);
  }, [pvKey, className]);

  const max = Math.max(0, n - Math.floor(view.move));
  const go = useCallback((k: number) => setI(k > max ? 0 : k < 0 ? max : k), [max]);
  const cur = Math.min(i, max);

  useEffect(() => {
    if (!auto || paused || n < 2 || reducedMotion()) return;
    const t = setInterval(() => setI(x => (x + 1 > max ? 0 : x + 1)), auto);
    return () => clearInterval(t);
  }, [auto, paused, n, max, cur]);

  return (
    <>
      {heading !== undefined && (
        <div className="dual-h">
          {heading}
          <div className="arrows">
            <button aria-label="Önceki" onClick={() => go(cur - 1)}><Icon name="left" /></button>
            <button aria-label="Sonraki" onClick={() => go(cur + 1)}><Icon name="right" /></button>
          </div>
        </div>
      )}
      <div className={className}
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        onPointerDown={e => { drag.current = { x0: e.clientX, moved: false }; }}
        onPointerMove={e => { const d = drag.current; if (d && Math.abs(e.clientX - d.x0) > 8) d.moved = true; }}
        onPointerUp={e => { const d = drag.current; if (d) { const dx = e.clientX - d.x0; if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1)); } }}
        onClickCapture={e => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } drag.current = null; }}>
        <div className="s-track" style={{ '--pv': view.css, transform: `translateX(${-cur * 100 / view.move}%)` } as React.CSSProperties}>
          {items.map((c, k) => <div key={k}>{c}</div>)}
        </div>
      </div>
      {dots && (
        <div className="s-dots">
          {Array.from({ length: n ? max + 1 : 0 }, (_, j) => <button key={j} className={j === cur ? 'on' : undefined} aria-label={`Slayt ${j + 1}`} onClick={() => go(j)} />)}
        </div>
      )}
    </>
  );
}
