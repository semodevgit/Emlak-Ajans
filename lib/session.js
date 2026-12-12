/* ============================================================
   Durumsuz (stateless) yönetici oturumu
   Sunucusuz ortamda her istek farklı bir örneğe düşebilir; bu yüzden
   oturum bellekte değil, imzalı çerezin içinde tutulur.
   İmza anahtarı = SESSION_SECRET + yönetici şifre özeti
   → Şifre değişince eski oturumların hepsi kendiliğinden geçersiz olur.
   ============================================================ */
'use strict';
const crypto = require('crypto');

const sign = (payload, key) => crypto.createHmac('sha256', key).update(payload).digest('base64url');

function issue(secret, adminHash, days) {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + days * 864e5, n: crypto.randomBytes(6).toString('hex') })).toString('base64url');
  return payload + '.' + sign(payload, secret + adminHash);
}

function verify(token, secret, adminHash) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(payload, secret + adminHash));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now(); } catch { return false; }
}

module.exports = { issue, verify };
