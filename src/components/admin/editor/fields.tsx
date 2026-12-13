'use client';
/* Basit alan türleri: metin, sayı/para, çok satırlı, seçim, anahtar, renk, ikon, satır listesi */
import { fmt } from '@/shared/format';
import type { FieldProps } from './FieldGrid';
import type { FieldDef, Obj, Option } from './types';
import { useField } from './use-field';

export const HOME_ICONS = ['h-search', 'h-key', 'h-hand', 'h-sign', 'value'];
const HEX = /^#[0-9a-f]{6}$/i;

function Label({ id, f }: { id: string; f: FieldDef }) {
  if (!f.l) return null;
  return <label htmlFor={id}>{f.l}{f.req && <> <span style={{ color: 'var(--red)' }}>*</span></>}</label>;
}
const Hint = ({ f, fallback }: { f: FieldDef; fallback?: React.ReactNode }) =>
  f.h || fallback ? <div className="hint">{f.h || fallback}</div> : null;

export const resolveOptions = (o: FieldDef['o'], obj: Obj): [string | number, string][] =>
  (typeof o === 'function' ? o(obj) : o || []).map((x: Option) => (Array.isArray(x) ? x : [x, String(x)]));

export function TextField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p), T = f.t || 'text';
  const list = T === 'link' ? 'linkList' : T === 'datalist' ? `dl${id}` : undefined;
  return (
    <>
      <Label id={id} f={f} />
      <input className="inp" id={id} type={T === 'date' ? 'date' : T === 'email' ? 'email' : 'text'}
        value={String(value ?? '')} placeholder={f.ph} list={list} maxLength={f.max}
        readOnly={f.ro} tabIndex={f.ro ? -1 : undefined} style={f.ro ? { background: 'var(--soft)' } : undefined}
        inputMode={T === 'tel' ? 'tel' : T === 'url' ? 'url' : undefined}
        onChange={e => set(e.target.value)} />
      {T === 'datalist' && <datalist id={list}>{resolveOptions(f.o, p.obj).map(([v]) => <option key={String(v)} value={v} />)}</datalist>}
      <Hint f={f} fallback={T === 'link' ? 'Önerilerden seçebilir ya da tam bağlantı (https://…) yazabilirsiniz.' : undefined} />
    </>
  );
}

export function NumberField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p), money = f.t === 'money';
  const shown = value === '' || value == null ? '' : money ? fmt(value) : String(value);
  const input = (
    <input className="inp" id={id} placeholder={f.ph} value={shown}
      {...(money ? { inputMode: 'numeric' as const } : { type: 'number', step: f.step || 'any', min: f.min, max: f.max })}
      onChange={e => {
        if (money) { const d = e.target.value.replace(/\D/g, '').slice(0, 13); set(d ? +d : 0); }
        else set(e.target.value === '' ? '' : +e.target.value);
      }} />
  );
  return (
    <>
      <Label id={id} f={f} />
      {f.suf ? <div className="inp-g">{input}<span>{f.suf}</span></div> : input}
      <Hint f={f} />
    </>
  );
}

export function TextAreaField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p), inline = f.t === 'inline';
  return (
    <>
      <Label id={id} f={f} />
      <textarea className="ta" id={id} rows={f.rows || (inline ? 2 : 4)} placeholder={f.ph} value={String(value ?? '')} onChange={e => set(e.target.value)} />
      <Hint f={f} fallback={inline ? <><code>**kalın**</code> ile vurgulayın, Enter ile alt satıra geçin.</> : undefined} />
    </>
  );
}

/** Her satır bir madde: dizi olarak saklanır */
export function LinesField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  const arr = Array.isArray(value) ? (value as string[]) : [];
  // Yazarken boş satırlar kaybolmasın diye metin yerelde tutulmaz; boş satırlar kayıtta elenir
  return (
    <>
      <Label id={id} f={f} />
      <textarea className="ta" id={id} rows={f.rows || Math.min(10, Math.max(3, arr.length + 1))} placeholder={f.ph}
        defaultValue={arr.join('\n')}
        onChange={e => set(e.target.value.split('\n').map(s => s.trim()).filter(Boolean))} />
      <Hint f={f} fallback="Her satıra bir madde yazın." />
    </>
  );
}

export function SelectField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  const opts = resolveOptions(f.o, p.obj);
  if (value != null && value !== '' && !opts.some(o => String(o[0]) === String(value))) opts.unshift([value as string, `${value} (listede yok)`]);
  return (
    <>
      <Label id={id} f={f} />
      <select className="sel" id={id} value={String(value ?? '')} onChange={e => {
        const o = opts.find(x => String(x[0]) === e.target.value);
        set(o && typeof o[0] === 'number' ? +e.target.value : e.target.value);
      }}>
        {f.empty !== undefined && <option value="">{f.empty}</option>}
        {opts.map(([v, l]) => <option key={String(v)} value={String(v)}>{l}</option>)}
      </select>
      <Hint f={f} />
    </>
  );
}

export function CheckField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  return (
    <>
      {f.l && <div className="lbl">{f.l}</div>}
      <label className="sw"><input type="checkbox" id={id} checked={!!value} onChange={e => set(e.target.checked)} /><i /><span>{f.text || 'Açık'}</span></label>
      <Hint f={f} />
    </>
  );
}

export function ColorField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p), v = String(value || '#000000');
  return (
    <>
      <Label id={id} f={f} />
      <div className="color-g">
        <input type="color" value={HEX.test(v) ? v : '#000000'} aria-label={`${f.l} renk seçici`} onChange={e => set(e.target.value)} />
        <input className="inp" id={id} value={v} maxLength={30} onChange={e => set(e.target.value.trim())} />
      </div>
      <Hint f={f} />
    </>
  );
}

export function IconField(p: FieldProps) {
  const { f } = p, { id, value, set } = useField(p);
  return (
    <>
      <Label id={id} f={f} />
      <div className="icon-pick" id={id}>
        {HOME_ICONS.map(n => (
          <button type="button" key={n} className={value === n ? 'on' : ''} aria-label={n} onClick={() => set(n)}>
            <svg className="ic" viewBox="0 0 48 48" style={{ strokeWidth: 1.6 }}><use href={`#i-${n}`} /></svg>
          </button>
        ))}
      </div>
      <Hint f={f} />
    </>
  );
}
