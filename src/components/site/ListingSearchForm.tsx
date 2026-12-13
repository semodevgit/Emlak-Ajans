'use client';
/* ============================================================
   İlan arama formu. Gönderince adres değişir (/ilanlar?…); sonuçlar
   sunucuda süzülür. İlçe seçilince mahalle listesi dolar.
   ============================================================ */
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { maskMoney } from '@/client/forms';
import { fmt, upper } from '@/shared/format';
import { filterQuery, type ListingFilter } from '@/shared/listing-search';
import { paths } from '@/shared/links';
import type { ListingStatus, ListingType } from '@/types/domain';

interface Props {
  filter: ListingFilter;
  statuses: ListingStatus[];
  types: ListingType[];
  city: string;
  districts: Record<string, string[]>;
}

export function ListingSearchForm({ filter: f, statuses, types, city, districts }: Props) {
  const router = useRouter();
  const [v, setV] = useState({
    d: f.d, t: f.t, ilce: f.ilce, mah: f.mah, q: f.q,
    min: f.min ? fmt(f.min) : '', max: f.max ? fmt(f.max) : '', s: f.s
  });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const val = k === 'min' || k === 'max' ? maskMoney(e.target.value) : e.target.value;
    setV(x => ({ ...x, [k]: val, ...(k === 'ilce' ? { mah: '' } : {}) }));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(paths.listings(filterQuery({
      d: v.d, t: v.t, ilce: v.ilce, mah: v.mah, q: v.q.trim(),
      min: Number(v.min.replace(/\D/g, '')) || 0, max: Number(v.max.replace(/\D/g, '')) || 0, s: v.s
    })));
  }

  return (
    <form className="search-box" autoComplete="off" onSubmit={submit}>
      <div className="s-row r1">
        <select className="sel" aria-label="Emlak Durumu" value={v.d} onChange={set('d')}>
          <option value="">Emlak Durumu</option>
          {statuses.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <select className="sel" aria-label="Emlak Türü" value={v.t} onChange={set('t')}>
          <option value="">Emlak Türü</option>
          {types.map(t => <option key={t.key} value={t.key}>{upper(t.label)}</option>)}
        </select>
        <select className="sel" aria-label="İl" disabled><option>{city}</option></select>
        <select className="sel" aria-label="İlçe" value={v.ilce} onChange={set('ilce')}>
          <option value="">İlçe Seçiniz</option>
          {Object.keys(districts).map(k => <option key={k} value={k}>{k}</option>)}
        </select>
      </div>
      <div className="s-row r2">
        <select className="sel" aria-label="Mahalle" value={v.mah} onChange={set('mah')} disabled={!v.ilce}>
          <option value="">Mahalle Seçiniz</option>
          {(districts[v.ilce] || []).map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <input className="inp" value={v.q} onChange={set('q')} placeholder="İlan no yada kelime ile ara" aria-label="Kelime" />
        <input className="inp" inputMode="numeric" value={v.min} onChange={set('min')} placeholder="Min-Fiyat" aria-label="Minimum fiyat" />
        <input className="inp" inputMode="numeric" value={v.max} onChange={set('max')} placeholder="Max-Fiyat" aria-label="Maksimum fiyat" />
        <select className="sel" aria-label="Sıralama" value={v.s} onChange={set('s')}>
          <option value="new">Yeni</option><option value="asc">Ucuz</option><option value="desc">Pahalı</option>
        </select>
        <button className="s-btn" type="submit"><Icon name="search" /> ARA</button>
      </div>
    </form>
  );
}

/** Kapatılabilir bilgi kutusu */
export function DismissibleAlert({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return <div className="alert">{children}<button aria-label="Kapat" onClick={() => setShown(false)}><Icon name="x" /></button></div>;
}
