'use client';
/* Mini markdown alanı: araç çubuğu (başlık, kalın, madde) + önizleme */
import { useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { Markdown } from '@/shared/markdown';
import type { FieldProps } from './FieldGrid';
import { useField } from './use-field';

type Tool = 'h2' | 'h3' | 'b' | 'ul' | 'ol';
const TOOLS: [Tool, string][] = [['h2', 'Başlık'], ['h3', 'Alt başlık'], ['b', 'Kalın'], ['ul', '• Madde'], ['ol', '1. Numaralı']];
const PREFIX: Record<Exclude<Tool, 'b'>, string> = { h2: '## ', h3: '### ', ul: '- ', ol: '1. ' };

export function MarkdownField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  const [preview, setPreview] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const text = String(value ?? '');

  function apply(m: Tool) {
    const el = ta.current; if (!el) return;
    const s = el.selectionStart, e = el.selectionEnd, sel = el.value.slice(s, e);
    if (m === 'b') el.setRangeText(`**${sel || 'kalın metin'}**`, s, e, 'end');
    else {
      const block = (sel || (m.startsWith('h') ? 'Başlık' : 'Madde')).split('\n')
        .map((l, i) => (m === 'ol' ? `${i + 1}. ` : PREFIX[m]) + l).join('\n');
      const before = el.value.slice(0, s);
      const need = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
      el.setRangeText(need + block + '\n\n', s, e, 'end');
    }
    el.focus();
    set(el.value);
  }

  return (
    <>
      {f.l && <label htmlFor={id}>{f.l}</label>}
      <div className="md-tools">
        {TOOLS.map(([m, l]) => <button type="button" key={m} disabled={preview} onClick={() => apply(m)}>{l}</button>)}
        <span className="sp" />
        <button type="button" onClick={() => setPreview(v => !v)}>
          {preview ? <><Icon name="edit" /> Düzenle</> : <><Icon name="eye" /> Önizle</>}
        </button>
      </div>
      <textarea ref={ta} className="ta" id={id} rows={f.rows || 10} value={text} hidden={preview} onChange={e => set(e.target.value)} />
      {preview && <div className="md-prev">{text.trim() ? <Markdown src={text} /> : <p style={{ color: '#999' }}>Boş</p>}</div>}
      <div className="hint">{f.h || <>Paragrafları boş satırla ayırın. <code>## Başlık</code>, <code>- madde</code>, <code>1. madde</code>, <code>**kalın**</code> kullanabilirsiniz.</>}</div>
    </>
  );
}
