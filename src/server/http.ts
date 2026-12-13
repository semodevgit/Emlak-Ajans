/* ============================================================
   Route handler yardımcıları
   - route():    hataları tek yerde JSON'a çevirir. İstemciye yalnızca
                 bilinçli (HttpError) mesajlar gider; diğerleri loglanır.
   - readJson(): gövdeyi okur, bozuksa 400.
   - json():     yanıt; varsayılan Cache-Control: no-store.
   ============================================================ */
import { NextResponse, type NextRequest } from 'next/server';
import { HttpError } from './http-error';
import { store } from './store';

export { HttpError, httpError } from './http-error';

export type RouteContext<P = Record<string, string>> = { params: Promise<P> };
type Handler<P> = (req: NextRequest, ctx: RouteContext<P>) => Promise<Response> | Response;

export function json(data: unknown, init: ResponseInit & { cache?: string } = {}) {
  const { cache = 'no-store', ...rest } = init;
  const res = NextResponse.json(data, rest);
  res.headers.set('Cache-Control', cache);
  return res;
}

export function errorResponse(err: unknown) {
  const e = err as Partial<HttpError> & { message?: string };
  const status = e.status || 500;
  if (status >= 500) console.error(err);
  const show = status < 500 || e.expose || (store.kind === 'remote' && status >= 502);
  return json({ error: show && e.message ? e.message : 'Sunucu hatası.' }, { status });
}

export function route<P = Record<string, string>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try { return await handler(req, ctx); } catch (err) { return errorResponse(err); }
  };
}

export async function readJson<T = unknown>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { throw new HttpError(400, 'Geçersiz veri.'); }
}

export const isPlainObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** İstemci IP'si (Vercel'de x-forwarded-for güvenilir; yerelde "local") */
export const clientIp = (req: NextRequest) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
