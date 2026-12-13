/* ============================================================
   Panelin API istemcisi. Hata mesajları sunucudan Türkçe gelir.
   401 (oturum düştü) → onUnauthorized ile giriş ekranına dönülür.
   ============================================================ */
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function api<T = Record<string, unknown>>(method: string, url: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, headers: {} };
  if (body instanceof FormData) init.body = body;
  else if (body !== undefined) { init.headers = { 'Content-Type': 'application/json' }; init.body = JSON.stringify(body); }
  const r = await fetch(url, init);
  let j: { error?: string } | null = null;
  try { j = await r.json(); } catch { /* gövdesiz */ }
  if (r.status === 401 && !url.endsWith('/login')) {
    onUnauthorized?.();
    throw new ApiError('Oturum süresi doldu.', 401);
  }
  if (!r.ok) throw new ApiError(j?.error || `İşlem başarısız (${r.status})`, r.status);
  return (j || {}) as T;
}
