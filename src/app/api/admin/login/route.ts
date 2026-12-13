/** POST /api/admin/login */
import { NextResponse } from 'next/server';
import { startSession } from '@/server/auth';
import { getDb } from '@/server/db';
import { HttpError, isPlainObject, readJson, route } from '@/server/http';
import { checkPw } from '@/server/password';
import { rateLimit } from '@/server/rate-limit';

const limit = rateLimit(10, 15 * 60 * 1000);

export const POST = route(async req => {
  limit(req);
  const b = await readJson(req);
  const { email, password } = isPlainObject(b) ? b : {};
  const db = await getDb({ fresh: true });
  const ok = String(email || '').trim().toLowerCase() === db.admin.email.toLowerCase() && checkPw(db.admin, password || '');
  if (!ok) throw new HttpError(401, 'E-posta veya şifre hatalı.');
  const res = NextResponse.json({ ok: true, email: db.admin.email }, { headers: { 'Cache-Control': 'no-store' } });
  return startSession(req, res, db);
});
