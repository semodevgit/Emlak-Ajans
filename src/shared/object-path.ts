/* "a.b.c" yollarıyla okuma ve DEĞİŞTİRMEDEN yazma (panel formları için) */

export function getIn(obj: unknown, path: string): unknown {
  return String(path).split('.').reduce<unknown>((a, k) => (a == null ? undefined : (a as Record<string, unknown>)[k]), obj);
}

/** Yeni nesne döner; yol üzerindeki nesneler kopyalanır, diğerleri paylaşılır */
export function setIn<T>(obj: T, path: string, value: unknown): T {
  const [k, ...rest] = String(path).split('.');
  const base = (obj && typeof obj === 'object' ? obj : {}) as Record<string, unknown>;
  const copy = (Array.isArray(base) ? [...base] : { ...base }) as Record<string, unknown>;
  copy[k] = rest.length ? setIn(base[k], rest.join('.'), value) : value;
  return copy as T;
}
