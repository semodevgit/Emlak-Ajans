/* ============================================================
   Ziyaretçiye giden veri ve tema
   Marka değişkenleri ({marka}, {sehir}…) YALNIZCA burada, sunucuda
   doldurulur. Yönetici kaydı (admin) asla dışarı çıkmaz.
   ============================================================ */
import DEFAULTS from '@/content/defaults';
import type { Db, PublicData, Settings, Theme } from '@/types/domain';
import * as brand from './brand';
import { store } from './store';

export const themeOf = (s?: Settings): Theme => Object.assign({}, DEFAULTS.theme, s?.theme || {});

export { THEME_VARS, themeCss, googleFontHref } from '@/shared/theme';

/** Ziyaretçiye giden ayarlar: marka değişkenleri doldurulmuş */
export const publicSettings = (db: Db) =>
  brand.expand({ ...db.settings, theme: themeOf(db.settings) }, brand.tokenMap(db.settings));

export function publicData(db: Db): PublicData {
  const map = brand.tokenMap(db.settings);
  return {
    settings: publicSettings(db),
    content: brand.expand(db.content, map),
    locations: db.locations,
    agents: db.agents,
    listings: db.listings.filter(l => l.active !== false),
    posts: brand.expand(db.posts.filter(p => p.published !== false), map)
  };
}

/** Görsel depolarının kökenleri: <head>'de bağlantı önceden açılır (preconnect) */
export function mediaOrigins() {
  const origin = (u?: string) => { try { return u ? new URL(u).origin : ''; } catch { return ''; } };
  return [...new Set([store.meta.publicBase, ...(store.meta.mediaBases || [])].map(origin).filter(Boolean))];
}
