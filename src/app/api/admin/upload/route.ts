/**
 * POST /api/admin/upload — YEREL mod (geliştirme) ve DEMO yüklemesi.
 * Uzak modda görseller bu sunucudan geçmez: bkz. upload/sign.
 */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { demoUploads } from '@/server/demo';
import { HttpError, json } from '@/server/http';
import { saveLocalUploads } from '@/server/media';

export const POST = adminRoute(async ({ req }) => {
  let form: FormData;
  try { form = await req.formData(); } catch { throw new HttpError(400, 'Yükleme başarısız.'); }
  const files = form.getAll('files').filter((f): f is File => f instanceof File);
  if (DEMO) {
    const out = await demoUploads(files);
    if (!out.length) throw new HttpError(400, 'Yalnızca görsel dosyaları yüklenebilir.');
    return json({ ok: true, files: out });
  }
  return json({ ok: true, files: await saveLocalUploads(files) });
});
