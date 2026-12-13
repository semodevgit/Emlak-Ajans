'use client';
/* eslint-disable @next/next/no-img-element */
/* İlan listesi: filtre, sıralama, yayın/öne çıkarma anahtarları, kopyalama, silme */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { createCatalog } from '@/shared/catalog';
import { clone, dateTR, fmt, norm, today } from '@/shared/format';
import { small } from '@/shared/images';
import { paths } from '@/shared/links';
import type { Listing } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { adminPath, previewHref } from '../links';

const PER = 20;
type Sort = 'new' | 'old' | 'pd' | 'pa' | 'id';
const SORTS: Record<Sort, (a: Listing, b: Listing) => number> = {
  new: (a, b) => String(b.date).localeCompare(String(a.date)),
  old: (a, b) => String(a.date).localeCompare(String(b.date)),
  pd: (a, b) => b.price - a.price,
  pa: (a, b) => a.price - b.price,
  id: (a, b) => b.id - a.id
};

export function ListingList() {
  useHead({ title: 'İlanlar', crumbs: ['İçerik'], view: paths.listings() });
  const { data, setData, toast, ask } = useAdmin();
  const router = useRouter();
  const sp = useSearchParams();
  const [F, setF] = useState({ q: '', d: sp.get('d') || '', t: '', ilce: '', act: '', sort: 'new' as Sort, p: 1 });
  const cat = createCatalog(data.settings, data.agents);
  const set = (p: Partial<typeof F>) => setF(f => ({ ...f, p: 1, ...p }));

  const list = data.listings.filter(l => (!F.d || l.d === F.d) && (!F.t || l.t === F.t) && (!F.ilce || l.ilce === F.ilce)
    && (!F.act || (F.act === 'on' ? l.active !== false : F.act === 'off' ? l.active === false : !!l.featured))
    && (!F.q || norm([l.id, l.title, l.ilce, l.mah, l.sub].join(' ')).includes(norm(F.q)))).sort(SORTS[F.sort]);
  const pages = Math.max(1, Math.ceil(list.length / PER)), page = Math.min(F.p, pages);
  const shown = list.slice((page - 1) * PER, page * PER);

  const replace = (item: Listing, oldId = item.id) => setData(d => ({ ...d, listings: d.listings.map(x => (x.id === oldId ? item : x)) }));
  const patch = async (l: Listing, p: Partial<Listing>, msg: string) => {
    try { const r = await api<{ item: Listing }>('PUT', `/api/admin/listings/${l.id}`, { ...l, ...p }); replace(r.item); toast(msg); }
    catch (e) { toast((e as Error).message, true); }
  };
  const duplicate = async (l: Listing) => {
    const copy: Partial<Listing> = { ...clone(l), title: `${l.title} (Kopya)`, active: false, featured: false, date: today() };
    delete copy.id;
    try {
      const r = await api<{ item: Listing }>('POST', '/api/admin/listings', copy);
      setData(d => ({ ...d, listings: [r.item, ...d.listings] }));
      toast(`Kopya oluşturuldu (#${r.item.id}, yayında değil).`);
      router.push(adminPath('ilanlar', r.item.id));
    } catch (e) { toast((e as Error).message, true); }
  };
  const remove = async (l: Listing) => {
    if (!await ask(<><b>#{l.id}</b> – {l.title}<br /><br />Bu ilan kalıcı olarak silinecek. Yalnızca gizlemek istiyorsanız “Yayında” anahtarını kapatın.</>, { ok: 'Kalıcı olarak sil' })) return;
    try {
      await api('DELETE', `/api/admin/listings/${l.id}`);
      setData(d => ({ ...d, listings: d.listings.filter(x => x.id !== l.id) }));
      toast('İlan silindi.');
    } catch (e) { toast((e as Error).message, true); }
  };

  const select = (k: keyof typeof F, opts: [string, string][]) => (
    <select className="sel" value={String(F[k])} onChange={e => set({ [k]: e.target.value } as Partial<typeof F>)}>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <>
      <div className="page-intro">
        <p>Tüm satılık ve kiralık ilanlarınız. Yıldız ile anasayfada öne çıkarın, anahtar ile yayından kaldırın.</p>
        <Link className="btn btn-red" href={adminPath('ilanlar', 'yeni')}><Icon name="plus" />Yeni İlan Ekle</Link>
      </div>
      <div className="card">
        <div className="tbl-tools">
          <div className="search grow"><Icon name="search" /><input className="inp" placeholder="İlan no, başlık, ilçe veya mahalle ara…" value={F.q} onChange={e => set({ q: e.target.value })} /></div>
          {select('d', [['', 'Tüm durumlar'], ...cat.statuses.map(s => [s.key, s.label] as [string, string])])}
          {select('t', [['', 'Tüm türler'], ...cat.types.map(s => [s.key, s.label] as [string, string])])}
          {select('ilce', [['', 'Tüm ilçeler'], ...data.locations.map(s => [s.name, s.name] as [string, string])])}
          {select('act', [['', 'Hepsi'], ['on', 'Yayında'], ['off', 'Yayında değil'], ['fav', 'Öne çıkanlar']])}
          {select('sort', [['new', 'En yeni'], ['old', 'En eski'], ['pd', 'Fiyat (yüksek)'], ['pa', 'Fiyat (düşük)'], ['id', 'İlan no']])}
        </div>
        {shown.length ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead><tr><th>Görsel</th><th>İlan</th><th className="hide-sm">Durum</th><th className="hide-md">Fiyat</th><th className="hide-md">Tarih</th><th>Yayında</th><th title="Anasayfada öne çıkar">Öne Çıkan</th><th /></tr></thead>
              <tbody>
                {shown.map(l => (
                  <tr key={l.id}>
                    <td><Link href={adminPath('ilanlar', l.id)}><img className="thumb" src={small(l.imgs?.[0] || '') || undefined} alt="" loading="lazy" /></Link></td>
                    <td><Link className="ttl" href={adminPath('ilanlar', l.id)}>{l.title || '(başlıksız)'}</Link>
                      <div className="sub">#{l.id} · {l.ilce}{l.mah ? ` / ${l.mah}` : ''} · {fmt(l.m2)} m² · {l.sub || cat.typeLabel(l.t)}</div></td>
                    <td className="hide-sm"><span className={`pill ${l.d === cat.statuses[0]?.key ? 'sat' : 'kir'}`}>{cat.statusLabel(l.d)}</span><div className="sub" style={{ marginTop: 4 }}>{cat.typeLabel(l.t)}</div></td>
                    <td className="hide-md" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{cat.price(l)}</td>
                    <td className="hide-md sub">{dateTR(l.date)}</td>
                    <td><label className="sw" title="Yayında"><input type="checkbox" checked={l.active !== false}
                      onChange={e => patch(l, { active: e.target.checked }, e.target.checked ? 'İlan yayına alındı.' : 'İlan yayından kaldırıldı.')} /><i /></label></td>
                    <td><button className={`star${l.featured ? ' on' : ''}`} aria-label="Öne çıkar"
                      onClick={() => patch(l, { featured: !l.featured }, l.featured ? 'Öne çıkanlardan çıkarıldı.' : 'Anasayfada öne çıkarıldı.')}>{l.featured ? '★' : '☆'}</button></td>
                    <td><div className="acts">
                      <a className="icon-btn" href={previewHref(paths.listing(l.id))} target="_blank" rel="noopener" title="Sitede gör"><Icon name="eye" /></a>
                      <Link className="icon-btn" href={adminPath('ilanlar', l.id)} title="Düzenle"><Icon name="edit" /></Link>
                      <button className="icon-btn" title="Kopyala" onClick={() => duplicate(l)}><Icon name="dup" /></button>
                      <button className="icon-btn del" title="Sil" onClick={() => remove(l)}><Icon name="trash" /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty"><Icon name="house" /><p>{data.listings.length ? 'Filtreye uygun ilan bulunamadı.' : 'Henüz ilan eklenmemiş.'}</p>
            <Link className="btn btn-red btn-sm" href={adminPath('ilanlar', 'yeni')}><Icon name="plus" />Yeni İlan</Link></div>
        )}
        <div className="list-foot">
          <span>{list.length} ilan listeleniyor</span>
          {pages > 1 && <div className="pager" style={{ padding: 0 }}>
            {Array.from({ length: pages }, (_, i) => <button key={i} className={i + 1 === page ? 'on' : ''} onClick={() => setF(f => ({ ...f, p: i + 1 }))}>{i + 1}</button>)}
          </div>}
        </div>
      </div>
    </>
  );
}
