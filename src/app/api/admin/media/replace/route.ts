/**
 * POST /api/admin/media/replace { map: { eskiAdres: yeniAdres } }
 * Optimize / depo taşıma araçları için: bütün belgelerde adresleri değiştirir.
 */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { isPlainObject, json, readJson } from '@/server/http';
import { MEDIA_DOCS, replaceMediaUrls } from '@/server/media';

export const POST = adminRoute(async ({ req, db }) => {
  const b = await readJson(req);
  const { changed, docs } = await replaceMediaUrls(db, isPlainObject(b) ? b.map : null, !DEMO);
  return json({ ok: true, changed, ...Object.fromEntries(MEDIA_DOCS.map(k => [k, (docs as Record<string, unknown>)[k] || db[k]])) });
});
