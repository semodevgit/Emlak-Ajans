/* /sitemap.xml — arama motorları için yayındaki sayfalar */
import type { MetadataRoute } from 'next';
import { getDb } from '@/server/db';
import { publicData } from '@/server/public-data';
import { paths } from '@/shared/links';
import { siteOrigin } from '@/server/origin';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = publicData(await getDb());
  const base = await siteOrigin(data.settings.domain);
  const pages = ['/', paths.about, paths.listings(), paths.blog, paths.valuation, paths.contact()];
  return [
    ...pages.map(p => ({ url: base + p })),
    ...data.listings.map(l => ({ url: base + paths.listing(l.id), lastModified: l.date || undefined })),
    ...data.posts.map(p => ({ url: base + paths.post(p.slug), lastModified: p.date || undefined }))
  ];
}
