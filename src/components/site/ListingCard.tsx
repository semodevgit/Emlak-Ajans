/* İlan kartı (liste, anasayfa vitrini, benzer ilanlar) */
import Link from 'next/link';
import { fmt } from '@/shared/format';
import { paths } from '@/shared/links';
import type { Catalog } from '@/shared/catalog';
import type { Listing } from '@/types/domain';
import { SiteImage } from './SiteImage';

export function ListingCard({ l, i = 0, city, catalog }: { l: Listing; i?: number; city: string; catalog: Catalog }) {
  return (
    <Link className="card rv" style={{ '--d': `${(i % 4) * 0.08}s` } as React.CSSProperties} href={paths.listing(l.id)} data-listing={l.id}>
      <div className="card-img ph">
        <SiteImage src={l.imgs?.[0]} alt={l.title} />
        <span className="tag">{l.sub} | {catalog.typeUpper(l.t)}</span>
      </div>
      <div className="card-t">{l.title}</div>
      <div className="card-r"><span>{city}, {l.ilce}</span><span>{fmt(l.m2)} m2</span></div>
      <div className="card-r" style={{ marginTop: 14 }}><span className="price">{catalog.price(l)}</span><span className="incele">İncele</span></div>
    </Link>
  );
}

export function EmptyState({ text, children }: { text?: string; children?: React.ReactNode }) {
  return <div className="empty"><svg className="ic" aria-hidden="true"><use href="#i-search" /></svg><p>{text}</p>{children}</div>;
}
