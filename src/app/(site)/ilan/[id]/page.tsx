/* İlan detayı */
/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Band } from '@/components/site/Band';
import { EmptyState, ListingCard } from '@/components/site/ListingCard';
import { ListingMedia, MessageButton, RecentListings, ShareBar } from '@/components/site/listing-detail';
import type { Catalog } from '@/shared/catalog';
import { cap, fmt, lower, telHref } from '@/shared/format';
import { variant } from '@/shared/images';
import { paths } from '@/shared/links';
import { Inline, Markdown } from '@/shared/markdown';
import { getSite } from '@/server/site';
import type { Listing } from '@/types/domain';

type Props = { params: Promise<{ id: string }> };

async function findListing(id: string) {
  const site = await getSite();
  return { site, l: site.listings.find(x => x.id === Number(id)) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { l } = await findListing((await params).id);
  if (!l) return { title: 'İlan bulunamadı' };
  const cover = l.imgs?.[0];
  return { title: l.title, description: l.head || undefined, openGraph: cover ? { images: [variant(cover, 1024)] } : undefined };
}

/** Bilgi tablosu satırları (arsada imar bilgileri, konutta oda/kat/ısınma) */
function infoRows(l: Listing, city: string, catalog: Catalog): [string, unknown][] {
  const rows: [string, unknown][] = [
    ['İlan No', l.id], ['Emlak Durumu', catalog.statusLabel(l.d)], ['İl', city], ['İlçe', l.ilce],
    ['Mahalle', l.mah ? l.mah + ' mah.' : ''], ['Metrekare', fmt(l.m2)]
  ];
  if (catalog.isLand(l)) rows.push(['İmar Durumu', l.imar], ['Emsal', l.emsal], ['Ada / Parsel', l.ada]);
  else rows.push(['Oda Sayısı', l.oda], ['Bina Yaşı', Number(l.yas) === 0 ? 'Sıfır' : l.yas], ['Bulunduğu Kat', l.kat], ['Isınma', l.isinma], ['Emlağın Durumu', l.durum]);
  rows.push(['Tapu Durumu', l.tapu]);
  return rows.filter(([, v]) => v !== undefined && v !== '' && v !== null);
}

/** Açıklamadaki ✅ satırları */
function highlights(l: Listing, catalog: Catalog) {
  const lines = catalog.isLand(l)
    ? [`${fmt(l.m2)} m² ${lower(l.sub)}`, l.imar && `İmar durumu: ${l.imar}`, l.tapu]
    : [l.oda && `${l.oda} kullanım planı`, l.net ? `Net ${l.net} m² | Brüt ${l.m2} m²` : `Brüt ${l.m2} m²`,
      Number(l.yas) === 0 ? 'Sıfır bina' : `${l.yas} yıllık bina`,
      l.katlar ? (/villa|müstakil/i.test(l.sub || '') ? `${l.katlar} katlı müstakil ${lower(l.sub)}` : `${l.katlar} katlı binanın ${lower(l.kat)}`) : ''];
  return [...lines, ...(l.feats || [])].filter(Boolean) as string[];
}

export default async function ListingPage({ params }: Props) {
  const { site, l } = await findListing((await params).id);
  if (!l) {
    return (
      <>
        <Band title="İlan bulunamadı" crumbs={['İlanlar']} />
        <div className="wrap" style={{ paddingBlock: 60 }}>
          <EmptyState text="Aradığınız ilan yayından kaldırılmış olabilir."><Link href={paths.listings()} className="btn btn-navy" style={{ marginTop: 16 }}>Tüm İlanlar</Link></EmptyState>
        </div>
      </>
    );
  }
  const { settings: ST, content, catalog } = site;
  const IC = content.ilan || {};
  const city = ST.city || '';
  const ag = catalog.agentOf(l);
  const suffix = catalog.suffixOf(l);
  const score = (x: Listing) => Number(x.t === l.t) * 2 + Number(x.d === l.d) + Number(x.ilce === l.ilce);
  const similar = site.listings.filter(x => x.id !== l.id).sort((a, b) => score(b) - score(a)).slice(0, 4);
  const map = l.lat && l.lng ? { lat: Number(l.lat), lng: Number(l.lng) } : undefined;
  const crumbs = [city, l.ilce, l.mah ? l.mah + ' mah.' : '', catalog.statusLabel(l.d), cap(catalog.typeLabel(l.t))].filter(Boolean);

  return (
    <>
      <Band title={l.title} crumbs={crumbs} big extra={<ShareBar path={paths.listing(l.id)} title={l.title} />} />
      <div className="wrap detail">
        <div>
          <ListingMedia id={l.id} title={l.title} imgs={l.imgs || []} video={l.video} map={map} videoTitle={IC.videoTitle} videoText={IC.videoText} />

          <h2 className="h-line">AÇIKLAMA</h2>
          <div className="desc">
            {l.head && <p className="t">{l.head}</p>}
            {l.desc && <div className="lead"><Markdown src={l.desc} /></div>}
            <p>📍 {[l.mah, l.ilce].filter(Boolean).join(', ')} / {city}</p>
            {highlights(l, catalog).map((x, i) => <p key={i}>✅ {x}</p>)}
            {!!l.ozel?.length && <>
              <p>🏠 {catalog.typeUpper(l.t)} ÖZELLİKLERİ</p>
              {l.ozel.map((x, i) => <p key={i}>✔ {x}</p>)}
            </>}
            {ag.phone && <p>📞 {IC.contactLine} {ag.phone}</p>}
          </div>
        </div>
        <aside>
          <div className="side-card">
            <div className="price-box">{catalog.price(l)}{suffix && <> <small style={{ fontSize: 14, color: '#888' }}>{suffix}</small></>}</div>
            <div className="agent">
              <div>
                {ag.photo ? <img className="agent-ph" src={variant(ag.photo, 512)} alt="" loading="lazy" /> : <Icon name="user" />}
                <span>{ag.name}{ag.title && <><br /><small style={{ color: '#999' }}>{ag.title}</small></>}</span>
              </div>
              {ag.phone && <a href={telHref(ag.phone)}><Icon name="mobile" />{ag.phone}</a>}
              {ag.mail && <a href={`mailto:${ag.mail}`}><Icon name="mail" />{ag.mail}</a>}
              <MessageButton id={l.id} title={l.title} />
            </div>
            <dl className="info">
              {infoRows(l, city, catalog).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{String(v)}</dd></div>)}
            </dl>
          </div>
          <RecentListings current={l.id} title={IC.recentTitle} />
        </aside>
      </div>
      {similar.length > 0 && (
        <div className="wrap">
          <h2 className="line-t"><span><Inline text={IC.similarTitle} /></span></h2>
          <div className="grid">{similar.map((x, i) => <ListingCard key={x.id} l={x} i={i} city={city} catalog={catalog} />)}</div>
        </div>
      )}
    </>
  );
}
