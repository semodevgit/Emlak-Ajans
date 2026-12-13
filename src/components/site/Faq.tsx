'use client';
/* Sıkça sorulan sorular (açılır/kapanır) */
import { useState } from 'react';
import { Inline } from '@/shared/markdown';

export function Faq({ items }: { items: { q?: string; a?: string }[] }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (i: number) => setOpen(s => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <div className="faq">
      {items.map((f, i) => (
        <div key={i} className={`faq-i${open.has(i) ? ' open' : ''}`}>
          <button className="faq-q" aria-expanded={open.has(i)} onClick={() => toggle(i)}>{f.q}<i>+</i></button>
          <div className="faq-a"><div><p><Inline text={f.a} /></p></div></div>
        </div>
      ))}
    </div>
  );
}
