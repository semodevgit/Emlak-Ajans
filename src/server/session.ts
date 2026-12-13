/* ============================================================
   Durumsuz (stateless) yönetici oturumu
   Sunucusuz ortamda her istek farklı bir örneğe düşebilir; bu yüzden
   oturum bellekte değil, imzalı çerezin içinde tutulur.
   İmza anahtarı = SESSION_SECRET ya da yönetici kaydından türetilen
   anahtar + şifre özeti → şifre değişince TÜM oturumlar düşer.
   Sunucu tarafında tek tek iptal yoktur.
   ============================================================ */
import crypto from 'node:crypto';
import type { AdminRecord } from '@/types/domain';

export const SESSION_COOKIE = 'pe_admin';
export const SESSION_DAYS = 7;

const sign = (payload: string, key: string) => crypto.createHmac('sha256', key).update(payload).digest('base64url');

/** SESSION_SECRET yoksa yönetici kaydının gizli tuzundan türetilir (yalnız sunucuda durur) */
const sessionKey = (admin: AdminRecord) => process.env.SESSION_SECRET
  || crypto.createHash('sha256').update(`pe-session|${admin.salt}|${admin.hash}`).digest('hex');

export function issueSession(admin: AdminRecord, days = SESSION_DAYS) {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + days * 864e5, n: crypto.randomBytes(6).toString('hex') })).toString('base64url');
  return payload + '.' + sign(payload, sessionKey(admin) + admin.hash);
}

export function verifySession(token: string | undefined, admin: AdminRecord) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(payload, sessionKey(admin) + admin.hash));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}
