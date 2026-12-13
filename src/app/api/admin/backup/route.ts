/** GET /api/admin/backup — bütün veri tek JSON dosyası olarak */
import { adminRoute } from '@/server/auth';
import { buildBackup } from '@/server/backup';
import { json } from '@/server/http';
import { slugify } from '@/shared/format';

export const GET = adminRoute(async ({ db }) => {
  const res = json(await buildBackup(db));
  const file = `${slugify(db.settings.siteName, 'site')}-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  res.headers.set('Content-Disposition', `attachment; filename="${file}"`);
  return res;
});
