/* ============================================================
   Yönetici kimliği
   - adminRoute(): her yönetici isteği TAZE veriyle çalışır ve oturumu
     doğrular; handler'a doğrulanmış db verilir. Yanıtlar no-store.
   - setSessionCookie(): HttpOnly; SameSite=Strict; https'te Secure; 7 gün.
   ============================================================ */
import type { NextRequest, NextResponse } from 'next/server';
import type { Db } from '@/types/domain';
import { getDb } from './db';
import { errorResponse, HttpError, type RouteContext } from './http';
import { issueSession, SESSION_COOKIE, SESSION_DAYS, verifySession } from './session';

export const isAdmin = (req: NextRequest, db: Db) => verifySession(req.cookies.get(SESSION_COOKIE)?.value, db.admin);

export function setSessionCookie(req: NextRequest, res: NextResponse, value: string, maxAge: number) {
  res.cookies.set(SESSION_COOKIE, value, {
    path: '/', httpOnly: true, sameSite: 'strict', maxAge,
    secure: req.nextUrl.protocol === 'https:'
  });
  return res;
}

/** Yeni oturum açar (giriş, şifre değişikliği sonrası) */
export const startSession = (req: NextRequest, res: NextResponse, db: Db) =>
  setSessionCookie(req, res, issueSession(db.admin), SESSION_DAYS * 86400);

export interface AdminContext<P> { req: NextRequest; db: Db; params: P }

export function adminRoute<P = Record<string, string>>(handler: (ctx: AdminContext<P>) => Promise<Response> | Response) {
  return async (req: NextRequest, ctx: RouteContext<P>) => {
    try {
      const db = await getDb({ fresh: true });
      if (!isAdmin(req, db)) throw new HttpError(401, 'Oturum süresi doldu. Lütfen tekrar giriş yapın.');
      const res = await handler({ req, db, params: await ctx.params });
      res.headers.set('Cache-Control', 'no-store');
      return res;
    } catch (err) {
      return errorResponse(err);
    }
  };
}
