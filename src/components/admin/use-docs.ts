'use client';
/* Tek parça belgeleri kaydeden yardımcılar: kayıttan sonra panel verisi güncellenir */
import { api } from '@/client/admin-api';
import type { Agent, Content, Location, Post, Settings, Theme } from '@/types/domain';

export interface BrandResult { settings: Settings; content: Content; posts: Post[]; agents?: Agent[]; cityLeft?: string[]; oldCity?: string }
import { useAdmin } from './AdminProvider';

export function useDocs() {
  const { data, setData } = useAdmin();
  return {
    async putSettings(s: Settings) {
      const r = await api<{ data: Settings & { theme: Theme } }>('PUT', '/api/admin/settings', s);
      setData(d => ({ ...d, settings: { ...r.data, theme: { ...d.settings.theme, ...r.data.theme } } }));
    },
    async putContent(c: Content) {
      const r = await api<{ data: Content }>('PUT', '/api/admin/content', c);
      setData(d => ({ ...d, content: r.data }));
    },
    /** Marka alanları (ad, şehir, alan adı, logo, iletişim…) her zaman bu uçtan kaydedilir:
        sunucu içeriklerdeki eski adları {marka}/{sehir} değişkenine çevirir, logo ve e-postaları eşitler */
    async putBrand(body: Partial<Settings>) {
      const r = await api<BrandResult>('PUT', '/api/admin/brand', body);
      setData(d => ({
        ...d,
        settings: { ...r.settings, theme: d.settings.theme },
        content: r.content, posts: r.posts, agents: r.agents || d.agents
      }));
      return r;
    },
    async putLocations(l: Location[]) {
      const r = await api<{ data: Location[] }>('PUT', '/api/admin/locations', l);
      setData(d => ({ ...d, locations: r.data }));
    },
    /** İçeriğin tek bir bölümünü düzenleyen form için kaynak + kayıt */
    contentPart<K extends keyof Content>(key: K) {
      return {
        source: { [key]: data.content[key] || {} },
        save: async (w: Record<string, unknown>) => {
          const r = await api<{ data: Content }>('PUT', '/api/admin/content', { ...data.content, [key]: w[key as string] });
          setData(d => ({ ...d, content: r.data }));
        }
      };
    }
  };
}
