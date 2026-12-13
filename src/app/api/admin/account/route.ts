/** PUT /api/admin/account { currentPassword, email?, newPassword? } */
import { NextResponse } from 'next/server';
import { adminRoute, startSession } from '@/server/auth';
import { DEMO } from '@/server/config';
import { put } from '@/server/db';
import { HttpError, isPlainObject, readJson } from '@/server/http';
import { checkPw, withPassword } from '@/server/password';
import { EMAIL_RE } from '@/shared/format';

export const PUT = adminRoute(async ({ req, db }) => {
  const b = await readJson(req);
  const { currentPassword, email, newPassword } = (isPlainObject(b) ? b : {}) as Record<string, string | undefined>;
  if (!checkPw(db.admin, currentPassword || '')) throw new HttpError(400, 'Mevcut şifre hatalı.');
  let admin = { ...db.admin };
  if (email !== undefined) {
    if (!EMAIL_RE.test(String(email))) throw new HttpError(400, 'Geçerli bir e-posta girin.');
    admin.email = String(email).trim();
  }
  if (newPassword) {
    if (String(newPassword).length < 6) throw new HttpError(400, 'Yeni şifre en az 6 karakter olmalı.');
    admin = withPassword(admin, String(newPassword));
  }
  if (DEMO) return NextResponse.json({ ok: true, email: admin.email });
  await put(db, 'admin', admin);
  const res = NextResponse.json({ ok: true, email: admin.email });
  // Şifre değişince diğer tüm oturumlar düşer; bu oturum yeni imzayla devam eder
  return newPassword ? startSession(req, res, db) : res;
});
