/* ============================================================
   Ziyaretçi sayfalarının veri girişi.
   Sayfalar istek anında çizilir; veri örnek başına kısa süre (remote:
   5 sn) bellekte tutulur (bkz. db.ts). Derleme sırasında veri servisine
   bağlanılmaz: yeni müşteri kurulumunda build hiçbir ayara bağlı değildir.
   Yönetici "Siteyi Gör" ile geldiyse (Draft Mode) önbellek atlanır, taze
   veri okunur ve görüntüleme istatistiğe sayılmaz.
   React cache(): aynı istekte layout + sayfa + metadata tek okuma yapar.
   ============================================================ */
import { cache } from 'react';
import { draftMode } from 'next/headers';
import { createCatalog } from '@/shared/catalog';
import { getDb } from './db';
import { mediaOrigins, publicData } from './public-data';

export const getSite = cache(async () => {
  const preview = (await draftMode()).isEnabled;
  const data = publicData(await getDb({ fresh: preview }));
  return { ...data, preview, mediaOrigins: mediaOrigins(), catalog: createCatalog(data.settings, data.agents) };
});
export type SiteData = Awaited<ReturnType<typeof getSite>>;
