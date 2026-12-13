/* İlan listesi: filtre adresten okunur, sonuç sunucuda süzülür */
import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyState, ListingCard } from '@/components/site/ListingCard';
import { DismissibleAlert, ListingSearchForm } from '@/components/site/ListingSearchForm';
import { cap, tpl } from '@/shared/format';
import { paths } from '@/shared/links';
import { filterQuery, parseFilter, searchListings, type ListingFilter } from '@/shared/listing-search';
import { Inline } from '@/shared/markdown';
import { getSite, type SiteData } from '@/server/site';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function heading(site: SiteData, f: ListingFilter) {
  const { catalog } = site;
  return [f.d && catalog.statusLabel(f.d), f.t && cap(catalog.typeLabel(f.t))].filter(Boolean).join(' ');
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await getSite();
  return { title: heading(site, parseFilter(await searchParams)) || 'İlanlar' };
}

export default async function ListingsPage({ searchParams }: Props) {
  const site = await getSite();
  const { settings: ST, content, catalog, locations } = site;
  const IL = content.ilanlar || {};
  const f = parseFilter(await searchParams);
  const result = searchListings(site.listings, f, catalog, Math.max(1, Number(IL.perPage) || 8));
  const city = ST.city || '';
  const title = heading(site, f);
  const area = f.mah ? `${f.ilce} ${f.mah}` : f.ilce || city;
  const V = { sehir: city, baslik: title, bolge: area, adet: result.total, site: ST.siteName, domain: ST.domain || '' };
  const districts = Object.fromEntries(locations.map(x => [x.name, x.neighborhoods || []]));

  return (
    <>
      <section className="search-band"><div className="wrap"><h1>{title ? tpl(IL.titleFiltered, V) : IL.titleAll}</h1></div></section>
      <div className="wrap">
        <ListingSearchForm key={JSON.stringify(f)} filter={f} statuses={catalog.statuses} types={catalog.types} city={city} districts={districts} />
        <p className="result"><Inline text={tpl(IL.resultText, V)} /></p>
        <div className="grid">
          {result.items.length
            ? result.items.map((l, i) => <ListingCard key={l.id} l={l} i={i} city={city} catalog={catalog} />)
            : <EmptyState text={IL.emptyText}><Link href={paths.listings()} className="btn btn-navy" style={{ marginTop: 16 }}>Tüm İlanları Gör</Link></EmptyState>}
        </div>
        <div className="pager">
          {Array.from({ length: result.pages }, (_, i) => i + 1).map(p => (
            <Link key={p} className={p === result.page ? 'on' : undefined} href={paths.listings(filterQuery({ ...f, p }))} scroll>{p}</Link>
          ))}
        </div>
        {IL.alert && <DismissibleAlert><Inline text={tpl(IL.alert, V)} /></DismissibleAlert>}
        {IL.seoText && (
          <div className="seo"><h2>{area}</h2><h3>{tpl(IL.seoTitle, V)}</h3><p><Inline text={tpl(IL.seoText, V)} /></p></div>
        )}
      </div>
    </>
  );
}
