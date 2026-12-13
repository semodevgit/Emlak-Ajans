/* Blog ("Sektörden") listesi */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Band } from '@/components/site/Band';
import { EmptyState } from '@/components/site/ListingCard';
import { SiteImage } from '@/components/site/SiteImage';
import { byDateDesc } from '@/shared/catalog';
import { dateTR } from '@/shared/format';
import { paths } from '@/shared/links';
import { getSite } from '@/server/site';

export const metadata: Metadata = { title: 'Sektörden' };

export default async function BlogPage() {
  const { content, posts } = await getSite();
  const SK = content.sektorden || {};
  const list = [...posts].sort(byDateDesc);
  return (
    <>
      <Band title={SK.bandTitle} crumbs={['Sektörden']} />
      <div className="wrap blog-grid">
        {list.length ? list.map((p, i) => (
          <Link key={p.id} className="post rv" style={{ '--d': `${(i % 3) * 0.08}s` } as React.CSSProperties} href={paths.post(p.slug)}>
            <div className="post-top">
              <div className="ph"><SiteImage src={p.img} alt={p.title} kind="thumb" /></div>
              <div><h3>{p.title}</h3><small>{dateTR(p.date)}</small></div>
            </div>
            <p>{p.ex}</p>
            <span className="more"><Icon name="arrow" /> Devamını oku</span>
          </Link>
        )) : <EmptyState text="Henüz yazı eklenmemiş." />}
      </div>
    </>
  );
}
