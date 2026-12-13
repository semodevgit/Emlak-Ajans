/* ============================================================
   Site içi bağlantılar.
   Eski sürüm hash yönlendirmesi kullanıyordu (#/ilan/1093). Panelde
   kaydedilmiş içerikte bu biçim hâlâ bulunabilir; toHref() her iki
   biçimi de gerçek yola çevirir (/ilan/1093). Böylece eski veriye
   dokunmadan yeni adresler çalışır.
   ============================================================ */

const SAFE_RE = /^(\/|https?:|tel:|mailto:|#)/i;

/** İçerikten gelen bağlantıyı güvenli, gerçek bir yola çevirir. Tanınmayan şema → "#" */
export function toHref(href: unknown): string {
  const h = String(href ?? '').trim();
  if (!h) return '#';
  if (h.startsWith('#/')) return h.slice(1) || '/';
  return SAFE_RE.test(h) ? h : '#';
}

/** Site içi mi? (Next <Link> ile istemci tarafında gezilir) */
export const isInternal = (href: string) => href.startsWith('/') && !href.startsWith('//');

export const paths = {
  home: '/',
  listings: (q?: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(q || {})) if (v !== undefined && v !== '') p.set(k, String(v));
    const s = p.toString();
    return '/ilanlar' + (s ? '?' + s : '');
  },
  listing: (id: number | string) => `/ilan/${id}`,
  blog: '/sektorden',
  post: (slug: string) => `/sektorden/${encodeURIComponent(slug)}`,
  about: '/kurumsal',
  valuation: '/degerleme',
  contact: (konu?: string) => '/iletisim' + (konu ? `?konu=${encodeURIComponent(konu)}` : ''),
  admin: '/yonetici'
};

/**
 * Menüde "aktif" sayılacak anahtar. İlan listesinde duruma göre ayrılır
 * (Satılık / Kiralık ayrı menü öğeleri olabilir).
 */
export function navKey(href: string): string {
  const [p, qs] = toHref(href).split('?');
  const page = p.split('/').filter(Boolean)[0] || 'home';
  return page === 'ilanlar' ? 'ilanlar:' + (new URLSearchParams(qs || '').get('d') || '') : page;
}
