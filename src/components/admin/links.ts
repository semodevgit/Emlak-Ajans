/* Bağlantı alanlarındaki öneriler: sitenin bütün sayfaları ve filtreli ilan listeleri */
import { paths } from '@/shared/links';
import type { AdminData } from '@/types/admin';

export type LinkOption = [href: string, label: string];

export function buildLinks(data: AdminData): LinkOption[] {
  const st = data.settings.statuses || [], ty = data.settings.types || [];
  const out: LinkOption[] = [
    ['/', 'Anasayfa'], [paths.about, 'Kurumsal'], [paths.listings(), 'Tüm ilanlar'], [paths.blog, 'Sektörden (blog)'],
    [paths.valuation, 'Değerleme'], [paths.contact(), 'İletişim']
  ];
  st.forEach(s => {
    out.push([paths.listings({ d: s.key }), `${s.label} ilanlar`]);
    ty.forEach(t => out.push([paths.listings({ d: s.key, t: t.key }), `${s.label} ${t.label}`]));
  });
  ty.forEach(t => out.push([paths.listings({ t: t.key }), `Tüm ${t.label}`]));
  data.locations.forEach(l => out.push([paths.listings({ ilce: l.name }), `${l.name} ilanları`]));
  (data.content.iletisim?.topics || []).forEach(t => out.push([paths.contact(t.key), `İletişim – ${t.text}`]));
  data.posts.forEach(p => out.push([paths.post(p.slug), `Yazı: ${p.title}`]));
  return out;
}

/** Panel içi adresler */
export const adminPath = (...parts: (string | number)[]) => ['/yonetici', ...parts].join('/');

/** "Siteyi Gör": yönetici önizlemesi (önbellek atlanır, kaydedilen değişiklik hemen görünür) */
export const previewHref = (sitePath = '/') => `/api/preview?path=${encodeURIComponent(sitePath)}`;
