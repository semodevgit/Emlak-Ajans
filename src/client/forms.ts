/* ============================================================
   Ziyaretçi formları: telefon/para maskesi, doğrulama, gönderim.
   Doğrulama kuralları sunucudakiyle uyumludur (src/server/messages.ts).
   ============================================================ */
import { track } from '@vercel/analytics';
import { EMAIL_RE, fmt } from '@/shared/format';
import type { MessageType } from '@/types/domain';

/** "5321234567" → "0532 123 45 67" */
export function maskPhone(v: string) {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  d = d.slice(0, 10);
  const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
  return p.length ? '0' + p.join(' ') : '';
}

/** "1250000" → "1.250.000" */
export function maskMoney(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d ? fmt(+d) : '';
}

export type FieldRule = 'text' | 'email' | 'phone' | 'message';

export function isValid(rule: FieldRule, value: string) {
  const v = value.trim();
  if (!v) return false;
  if (rule === 'email') return EMAIL_RE.test(v);
  if (rule === 'phone') return v.replace(/\D/g, '').length === 11;
  if (rule === 'message') return v.length >= 10;
  return true;
}

export interface MessagePayload {
  type: MessageType;
  name: string;
  phone?: string;
  email?: string;
  message: string;
  listingId?: number;
  extra?: string;
  /** Bal küpü: botlar doldurur */
  website?: string;
}

export async function sendMessage(payload: MessagePayload) {
  const r = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Mesaj gönderilemedi, lütfen telefonla ulaşın.');
  // İstatistik: yalnızca form türü (kişisel veri gönderilmez)
  try { track('Form Gönderildi', { tur: payload.type }); } catch { /* analitik kapalı */ }
}
