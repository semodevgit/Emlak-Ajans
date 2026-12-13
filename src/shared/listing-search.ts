/* ============================================================
   İlan araması: adres parametreleri → filtre → sıralı, sayfalı sonuç.
   /ilanlar?d=satilik&t=daire&ilce=&mah=&q=&min=&max=&s=new|asc|desc&p=2
   ============================================================ */
import type { Listing } from '@/types/domain';
import type { Catalog } from './catalog';
import { norm } from './format';

export interface ListingFilter {
  d: string; t: string; ilce: string; mah: string; q: string; min: number; max: number; s: 'new' | 'asc' | 'desc'; p: number;
}

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export function parseFilter(sp: Params): ListingFilter {
  const s = one(sp.s);
  return {
    d: one(sp.d), t: one(sp.t), ilce: one(sp.ilce), mah: one(sp.mah), q: one(sp.q),
    min: Number(one(sp.min)) || 0, max: Number(one(sp.max)) || 0,
    s: s === 'asc' || s === 'desc' ? s : 'new',
    p: Math.max(1, Number(one(sp.p)) || 1)
  };
}

/** Filtreyi adres parametrelerine çevirir (varsayılanlar yazılmaz) */
export function filterQuery(f: Partial<ListingFilter>) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(f)) {
    if (v === undefined || v === '' || v === 0 || (k === 's' && v === 'new') || (k === 'p' && v === 1)) continue;
    out[k] = String(v);
  }
  return out;
}

const SORTS = {
  new: (a: Listing, b: Listing) => String(b.date).localeCompare(String(a.date)),
  asc: (a: Listing, b: Listing) => a.price - b.price,
  desc: (a: Listing, b: Listing) => b.price - a.price
};

export function searchListings(all: Listing[], f: ListingFilter, catalog: Catalog, perPage: number) {
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  const list = all.filter(l => (!f.d || l.d === f.d) && (!f.t || l.t === f.t) && (!f.ilce || l.ilce === f.ilce) && (!f.mah || l.mah === f.mah)
    && (!f.min || l.price >= f.min) && (!f.max || l.price <= f.max)
    && (!words.length || words.every(w => norm([l.id, l.title, l.ilce, l.mah, l.sub, catalog.typeUpper(l.t), catalog.statusLabel(l.d)].join(' ')).includes(w))))
    .sort(SORTS[f.s]);
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const page = Math.min(f.p, pages);
  return { total: list.length, pages, page, items: list.slice((page - 1) * perPage, page * perPage) };
}
