/* ============================================================
   Basit IP bazlı hız sınırlayıcı. Sunucusuz ortamda örnek başına
   çalışır (kaba korumadır); formlarda ek olarak bal küpü alanı var.
   ============================================================ */
import type { NextRequest } from 'next/server';
import { clientIp, HttpError } from './http';

export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: NextRequest) => {
    const k = clientIp(req), now = Date.now();
    const arr = (hits.get(k) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) throw new HttpError(429, 'Çok fazla istek. Lütfen biraz sonra tekrar deneyin.');
    arr.push(now); hits.set(k, arr);
    if (hits.size > 5000) hits.clear();
  };
}
