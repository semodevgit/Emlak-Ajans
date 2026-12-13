/* ============================================================
   Panelde yazılan metinlerin gösterimi.
   - Inline:   **kalın** ve satır sonu
   - Markdown: ## başlık, - madde, 1. numaralı, boş satır = paragraf
   Metin React öğelerine çevrilir; ham HTML asla basılmaz (XSS yok).
   Sunucu ve istemci bileşenlerinde aynı şekilde çalışır.
   ============================================================ */
import { Fragment, type ReactNode } from 'react';

/** "**kalın** metin\nalt satır" → React düğümleri */
export function inline(text: unknown): ReactNode {
  const s = String(text ?? '');
  if (!s) return null;
  const out: ReactNode[] = [];
  s.split('\n').forEach((line, li) => {
    if (li) out.push(<br key={`br${li}`} />);
    line.split(/\*\*(.+?)\*\*/g).forEach((part, i) => {
      if (!part) return;
      out.push(i % 2 ? <b key={`${li}-${i}`}>{part}</b> : <Fragment key={`${li}-${i}`}>{part}</Fragment>);
    });
  });
  return out;
}

export function Inline({ text }: { text: unknown }) {
  return <>{inline(text)}</>;
}

const UL = /^\s*[-*•]\s+/;
const OL = /^\s*\d+[.)]\s+/;
const HEAD = /^(#{2,4})\s+(.+)$/;

function blocks(src: string, keyPrefix = ''): ReactNode[] {
  return src.replace(/\r/g, '').split(/\n{2,}/).flatMap((raw, bi): ReactNode[] => {
    const b = raw.trim();
    if (!b) return [];
    const key = keyPrefix + bi;
    const lines = b.split('\n');
    const h = lines[0].match(HEAD);
    if (h) {
      const Tag = (`h${h[1].length}`) as 'h2' | 'h3' | 'h4';
      const rest = lines.length > 1 ? blocks(lines.slice(1).join('\n'), key + '-') : [];
      return [<Tag key={key}>{inline(h[2])}</Tag>, ...rest];
    }
    if (lines.every(l => UL.test(l))) return [<ul key={key}>{lines.map((l, i) => <li key={i}>{inline(l.replace(UL, ''))}</li>)}</ul>];
    if (lines.every(l => OL.test(l))) return [<ol key={key}>{lines.map((l, i) => <li key={i}>{inline(l.replace(OL, ''))}</li>)}</ol>];
    return [<p key={key}>{inline(b)}</p>];
  });
}

export function Markdown({ src }: { src: unknown }) {
  return <>{blocks(String(src ?? ''))}</>;
}
