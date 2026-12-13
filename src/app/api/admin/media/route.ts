/** GET /api/admin/media (kütüphane) · DELETE /api/admin/media?url= (bütün boyutlarıyla siler) */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { json } from '@/server/http';
import { listMedia, removeMedia } from '@/server/media';

export const GET = adminRoute(async ({ db }) => json({ files: await listMedia(db) }));

export const DELETE = adminRoute(async ({ req }) => {
  if (!DEMO) await removeMedia(String(req.nextUrl.searchParams.get('url') || ''));
  return json({ ok: true });
});
