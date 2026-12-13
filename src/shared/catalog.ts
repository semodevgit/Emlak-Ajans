/* ============================================================
   İlan sözlüğü: durum/tür adları, fiyat metni, danışman eşleme.
   Ayarlara bağlı küçük hesaplar tek yerde toplanır; site ve panel
   aynı kuralları kullanır.
   ============================================================ */
import type { Agent, Listing, Settings } from '@/types/domain';
import { fmt, upper } from './format';

export function createCatalog(settings: Settings, agents: Agent[] = []) {
  const statuses = settings.statuses || [];
  const types = settings.types || [];
  const currency = settings.currency || 'TL';
  const contact = settings.contact || {};

  const typeOf = (key: string) => types.find(t => t.key === key) || { key, label: key, isLand: false };
  const statusOf = (key: string) => statuses.find(s => s.key === key);

  return {
    statuses,
    types,
    currency,
    typeOf,
    statusLabel: (key: string) => statusOf(key)?.label || key,
    typeLabel: (key: string) => typeOf(key).label,
    /** Kart etiketlerinde büyük harf: "DAİRE" */
    typeUpper: (key: string) => upper(typeOf(key).label),
    isLand: (l: Pick<Listing, 't'>) => !!typeOf(l.t).isLand,
    /** Fiyat eki: kiralıkta "/ ay" gibi */
    suffixOf: (l: Pick<Listing, 'd'>) => statusOf(l.d)?.suffix || '',
    price: (l: Pick<Listing, 'price'>) => `${fmt(l.price)} ${currency}`,
    /** İlanın danışmanı; yoksa ilk danışman; o da yoksa ofis bilgileri */
    agentOf: (l: Pick<Listing, 'ag'>): Agent =>
      agents.find(a => a.id === Number(l.ag)) || agents[0] || {
        id: 0, name: settings.siteName, phone: contact.phones?.[0]?.number || '', mail: contact.email || ''
      }
  };
}
export type Catalog = ReturnType<typeof createCatalog>;

/** Yeni → eski (tarih metni ISO olduğu için metin karşılaştırması yeterli) */
export const byDateDesc = <T extends { date?: string }>(a: T, b: T) => String(b.date).localeCompare(String(a.date));
