/**
 * POST /api/admin/upload/sign { files: [{name,type,size}], caps: ['put'] }
 * Veri servisinden imzalı yükleme adresleri alır; tarayıcı dosyayı DOĞRUDAN
 * depoya (Cloudflare R2 / Supabase Storage) yükler. En fazla 40 dosya.
 */
import { adminRoute } from '@/server/auth';
import { DEMO } from '@/server/config';
import { store } from '@/server/db';
import { HttpError, isPlainObject, json, readJson } from '@/server/http';

export const POST = adminRoute(async ({ req }) => {
  if (DEMO || store.kind !== 'remote' || !store.media.sign) throw new HttpError(400, 'Bu kurulumda doğrudan yükleme kapalı.');
  const b = await readJson(req);
  const files = isPlainObject(b) && Array.isArray(b.files) ? b.files.slice(0, 40) : [];
  if (!files.length) throw new HttpError(400, 'Yüklenecek dosya yok.');
  const caps = isPlainObject(b) && Array.isArray(b.caps) ? b.caps.map(String).slice(0, 5) : [];
  const items = await store.media.sign(
    files.map((f: Record<string, unknown>) => ({ name: String(f?.name || ''), type: String(f?.type || ''), size: Number(f?.size) || 0 })),
    caps
  );
  return json({ ok: true, items });
});
