/* /robots.txt — panel ve API taranmaz */
import type { MetadataRoute } from 'next';
import { getDb } from '@/server/db';
import { siteOrigin } from '@/server/origin';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const db = await getDb();
  const base = await siteOrigin(db.settings.domain);
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/yonetici', '/api/'] },
    sitemap: base + '/sitemap.xml'
  };
}
