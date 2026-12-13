/** PUT /api/admin/brand — Marka Bilgileri (bkz. src/server/brand-update.ts) */
import { adminRoute } from '@/server/auth';
import { updateBrand } from '@/server/brand-update';
import { DEMO } from '@/server/config';
import { json, readJson } from '@/server/http';

export const PUT = adminRoute(async ({ req, db }) => {
  const r = await updateBrand(db, await readJson(req), { persist: !DEMO });
  return json({ ok: true, ...r });
});
