/* ============================================================
   Marka Bilgileri kaydı (PUT /api/admin/brand)
   Tek seferde: ayarlar güncellenir; içeriklerde düz yazılmış eski/yeni
   ad {marka}'ya, eksiz şehir {sehir}'e çevrilir; logo yazısına panelde
   dokunulmadıysa yeni adı alır; e-postaya dokunulmadıysa alan adını izler.
   Panel yanıtla formu yeniden çizer ('reload'): aksi hâlde ikinci kayıtta
   eski logo/e-posta geri yazılır.
   ============================================================ */
import type { Db, Settings } from '@/types/domain';
import { clone } from '@/shared/format';
import * as brand from './brand';
import { putMany } from './db';
import { HttpError, isPlainObject } from './http';

export const BRAND_KEYS = ['siteName', 'city', 'domain', 'logo', 'favicon', 'seo', 'contact', 'social', 'admin', 'footer'] as const;

export async function updateBrand(db: Db, body: unknown, { persist = true } = {}) {
  if (!isPlainObject(body)) throw new HttpError(400, 'Geçersiz veri.');
  const b = body as Partial<Settings>;
  const name = String(b.siteName || '').trim();
  if (!name) throw new HttpError(400, 'Marka adı boş olamaz.');

  const oldName = db.settings.siteName, oldCity = String(db.settings.city || '').trim();
  const settings = clone(db.settings);
  for (const k of BRAND_KEYS) if (b[k] !== undefined) (settings as unknown as Record<string, unknown>)[k] = b[k];
  settings.siteName = name;
  settings.city = String(settings.city || '').trim();

  const next: brand.BrandDocs = { settings, content: clone(db.content), posts: clone(db.posts), agents: clone(db.agents) };

  // Alan adı değiştiyse, eski alan adıyla kalmış e-postalar (iletişim, danışmanlar) yenisine geçer
  if (b.contact?.email === undefined || b.contact.email === db.settings.contact?.email) brand.syncEmails(next, [db.settings.domain]);
  // Logo yazısına panelde dokunulmadıysa ve eski adı gösteriyorsa yeni adı alır
  const oldLogo = db.settings.logo || {}, sentLogo = settings.logo || {};
  if (sentLogo.bold === oldLogo.bold && sentLogo.rest === oldLogo.rest) { settings.logo = { ...sentLogo }; brand.syncLogo(settings, [oldName]); }
  brand.tokenize(next, [oldName, name]); // içerikte düz yazılmış eski/yeni ad → {marka}
  brand.tokenizeCity(next, oldCity); //      eksiz eski şehir adı → {sehir}
  if (settings.city !== oldCity) brand.tokenizeCity(next, settings.city);

  if (persist) await putMany(db, next as Partial<Db>);
  // Şehir değiştiyse "Kayseri'de" gibi elle düzeltilmesi gereken yerler bildirilir
  const cityLeft = oldCity && settings.city !== oldCity ? brand.leftovers(next, oldCity) : [];
  return { ...next, cityLeft, oldCity };
}
