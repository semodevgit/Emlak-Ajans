/** GET /api/public — ziyaretçi verisi (yalnız yayındaki ilanlar/yazılar, marka değişkenleri dolu) */
import { getDb, store } from '@/server/db';
import { json, route } from '@/server/http';
import { publicData } from '@/server/public-data';

export const GET = route(async () => {
  const db = await getDb();
  // Uzak modda CDN'de kısa süre önbelleklenir: ziyaretçiye değişiklik en geç ~15 sn'de yansır
  return json(publicData(db), { cache: store.kind === 'remote' ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=300' : 'no-cache' });
});
