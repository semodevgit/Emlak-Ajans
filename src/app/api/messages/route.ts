/** POST /api/messages — ziyaretçi formu (iletişim, ilan mesajı, video tur, değerleme) */
import { DEMO } from '@/server/config';
import { store } from '@/server/db';
import { json, readJson, route } from '@/server/http';
import { buildMessage } from '@/server/messages';
import { rateLimit } from '@/server/rate-limit';

const limit = rateLimit(8, 10 * 60 * 1000);

export const POST = route(async req => {
  limit(req);
  const m = await buildMessage(await readJson(req));
  if (m && !DEMO) await store.messages.add(m); // bal küpü (bot) ve demo: kaydedilmez ama "başarılı" döner
  return json({ ok: true });
});
