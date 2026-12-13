/* ============================================================
   Ziyaretçi mesajları (iletişim formu, ilan mesajı, video tur, değerleme)
   ============================================================ */
import crypto from 'node:crypto';
import type { Message, MessageType } from '@/types/domain';
import { getDb } from './db';
import { HttpError, isPlainObject } from './http';

export const MESSAGE_TYPES: Record<MessageType, string> = {
  iletisim: 'İletişim Formu', ilan: 'İlan Mesajı', video: 'Video Tur Talebi', degerleme: 'Değerleme Talebi'
};

const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

/** Formdan gelen veriyi doğrular ve kayda çevirir. Bal küpü doluysa (bot) null döner. */
export async function buildMessage(body: unknown): Promise<Message | null> {
  const b = isPlainObject(body) ? body : {};
  if (b.website) return null;
  const type = (b.type as MessageType) in MESSAGE_TYPES ? (b.type as MessageType) : 'iletisim';
  const m: Message = {
    id: crypto.randomUUID(),
    type,
    name: str(b.name, 120), phone: str(b.phone, 40), email: str(b.email, 160),
    message: str(b.message, 4000),
    listingId: b.listingId ? Number(b.listingId) || null : null,
    extra: str(b.extra, 500),
    date: new Date().toISOString(),
    read: false
  };
  if (!m.name || m.message.length < 10 || (!m.phone && !m.email)) throw new HttpError(400, 'Lütfen formu eksiksiz doldurun.');
  if (m.listingId) {
    const l = (await getDb()).listings.find(x => x.id === m.listingId);
    m.listingTitle = l ? l.title : '';
  }
  return m;
}
