/** PATCH (okundu / not) · DELETE /api/admin/messages/:id */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { store } from '@/server/db';
import { HttpError, isPlainObject, json, readJson } from '@/server/http';
import type { Message } from '@/types/domain';

export const PATCH = adminRoute<{ id: string }>(async ({ req, params }) => {
  const b = await readJson(req);
  const patch: Partial<Message> = {};
  if (isPlainObject(b) && typeof b.read === 'boolean') patch.read = b.read;
  if (isPlainObject(b) && typeof b.note === 'string') patch.note = b.note.slice(0, 2000);
  if (DEMO) return json({ ok: true, item: { id: params.id, ...patch } });
  const m = await store.messages.update(params.id, patch);
  if (!m) throw new HttpError(404, 'Mesaj bulunamadı.');
  return json({ ok: true, item: m });
});

export const DELETE = adminRoute<{ id: string }>(async ({ params }) => {
  if (!DEMO) await store.messages.remove(params.id);
  return json({ ok: true });
});
