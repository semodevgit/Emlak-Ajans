/* ============================================================
   Yönetici şifresi (scrypt) ve ADMIN_EMAIL/ADMIN_PASSWORD senkronu
   ============================================================ */
import crypto from 'node:crypto';
import type { AdminRecord } from '@/types/domain';
import { DEFAULT_ADMIN, DEMO } from './config';

export const hashPw = (pw: unknown, salt: string) => crypto.scryptSync(String(pw), salt, 64).toString('hex');

export function checkPw(admin: AdminRecord, pw: unknown) {
  const a = Buffer.from(hashPw(pw, admin.salt), 'hex'), b = Buffer.from(admin.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function newAdmin(email = DEFAULT_ADMIN.email, password = DEFAULT_ADMIN.password): AdminRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  return { email, salt, hash: hashPw(password, salt) };
}

/** Yeni şifre ile hesabı günceller (tuz yenilenir) */
export function withPassword(admin: AdminRecord, password: string): AdminRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  return { ...admin, salt, hash: hashPw(password, salt) };
}

/* ADMIN_EMAIL / ADMIN_PASSWORD Vercel'de değiştirilirse yönetici girişi ona göre yenilenir
   (eski oturumlar düşer, içerik korunur). Env değişmedikçe panelden yapılan şifre
   değişikliği korunur. Parmak izi scrypt ile saklanır. */
let envFp: string | undefined;
export function adminEnvFingerprint() {
  return (envFp ??= !DEMO && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
    ? hashPw(`${process.env.ADMIN_EMAIL}\n${process.env.ADMIN_PASSWORD}`, 'emlak-ajans-env')
    : '');
}
