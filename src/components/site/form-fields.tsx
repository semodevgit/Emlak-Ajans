'use client';
/* ============================================================
   Ziyaretçi formlarının alanları ve doğrulama kancası.
   Hata mesajı alanın altında görünür (.f-in.bad), yazmaya başlayınca
   kaybolur. Gönderimde ilk hatalı alana odaklanılır.
   ============================================================ */
import { useCallback, useRef, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { type FieldRule, isValid, maskPhone } from '@/client/forms';

type Values = Record<string, string>;
type Rules = Record<string, FieldRule>;

export function useForm(initial: Values, rules: Rules) {
  const [values, setValues] = useState<Values>(initial);
  const [bad, setBad] = useState<Record<string, boolean>>({});
  const refs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({});

  const set = useCallback((name: string, value: string) => {
    setValues(v => ({ ...v, [name]: value }));
    setBad(b => (b[name] ? { ...b, [name]: false } : b));
  }, []);

  /** Bütün alanları denetler; ilk hatalıya odaklanır */
  const validate = () => {
    const next: Record<string, boolean> = {};
    let first: string | null = null;
    for (const [name, rule] of Object.entries(rules)) {
      const ok = isValid(rule, values[name] || '');
      next[name] = !ok;
      if (!ok && !first) first = name;
    }
    setBad(next);
    if (first) refs.current[first]?.focus();
    return !first;
  };

  const field = (name: string) => ({
    name,
    value: values[name] || '',
    bad: !!bad[name],
    inputRef: (el: HTMLInputElement | HTMLTextAreaElement | null) => { refs.current[name] = el; },
    onValue: (v: string) => set(name, v)
  });

  return { values, set, validate, field, reset: () => { setValues(initial); setBad({}); } };
}

type FieldProps = ReturnType<ReturnType<typeof useForm>['field']> & { error: string };

export function TextField({ name, value, bad, inputRef, onValue, error, phone, ...rest }:
  FieldProps & { phone?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'name'>) {
  return (
    <div className={`f-in${bad ? ' bad' : ''}`}>
      <input {...rest} name={name} value={value} ref={inputRef}
        onChange={e => onValue(phone ? maskPhone(e.target.value) : e.target.value)} />
      <span className="err">{error}</span>
    </div>
  );
}

export function TextAreaField({ name, value, bad, inputRef, onValue, error, ...rest }:
  FieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'name'>) {
  return (
    <div className={`f-in${bad ? ' bad' : ''}`}>
      <textarea {...rest} name={name} value={value} ref={inputRef} onChange={e => onValue(e.target.value)} />
      <span className="err">{error}</span>
    </div>
  );
}

/** Bal küpü: ekranda görünmez, yalnız botlar doldurur */
export function Honeypot({ value, onValue }: { value: string; onValue(v: string): void }) {
  return <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={value} onChange={e => onValue(e.target.value)} />;
}
