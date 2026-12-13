/* Bir alanın değerini okuma/yazma yardımcısı */
import { useId } from 'react';
import { getIn, setIn } from '@/shared/object-path';
import type { FieldProps } from './FieldGrid';

export function useField({ f, obj, update }: FieldProps) {
  const id = useId();
  const value = f.k ? getIn(obj, f.k) : undefined;
  const set = (v: unknown) => update(o => {
    const n = setIn(o, f.k!, v);
    return f.onSet ? f.onSet(v, n) : n;
  });
  return { id, value, set };
}
