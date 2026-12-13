/** POST /api/admin/restore — yedekten geri yükleme (mevcut verinin üzerine yazar) */
import { adminRoute } from '@/server/auth';
import { restoreBackup } from '@/server/backup';
import { BACKUP_APPS, DEMO } from '@/server/config';
import { HttpError, isPlainObject, json, readJson } from '@/server/http';

export const POST = adminRoute(async ({ req, db }) => {
  const b = await readJson(req);
  if (DEMO) {
    if (!isPlainObject(b) || !BACKUP_APPS.includes(String(b.app))) throw new HttpError(400, 'Bu dosya geçerli bir yedek değil.');
    return json({ ok: true });
  }
  await restoreBackup(db, b);
  return json({ ok: true });
});
