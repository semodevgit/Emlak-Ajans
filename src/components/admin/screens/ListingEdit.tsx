'use client';
/* İlan ekleme / düzenleme */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { createCatalog } from '@/shared/catalog';
import { today } from '@/shared/format';
import { paths } from '@/shared/links';
import type { Listing } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj, Section } from '../editor/types';
import { adminPath, previewHref } from '../links';

const SUB_TYPES = ['Daire', 'Dubleks', 'Villa', 'Müstakil Ev', 'Rezidans', 'Ofis', 'Dükkan', 'Depo', 'Tarla', 'Konut İmarlı', 'Ticari Arsa', 'Bağ-Bahçe'];

export function ListingEdit({ id }: { id: string }) {
  const { data, setData, setDirty } = useAdmin();
  const router = useRouter();
  const isNew = id === 'yeni';
  const src = isNew ? null : data.listings.find(l => l.id === +id);
  useHead(isNew ? { title: 'Yeni İlan', crumbs: [['İlanlar', adminPath('ilanlar')]], view: paths.listings() }
    : { title: src ? `İlan #${src.id}` : 'İlan bulunamadı', crumbs: [['İlanlar', adminPath('ilanlar')]], view: src ? paths.listing(src.id) : '/' });

  if (!isNew && !src) {
    return <div className="card"><div className="empty"><Icon name="house" /><p>{id} numaralı ilan bulunamadı.</p><Link className="btn btn-navy btn-sm" href={adminPath('ilanlar')}>İlanlara dön</Link></div></div>;
  }

  const cat = createCatalog(data.settings, data.agents), st = cat.statuses, ty = cat.types, O = data.settings.options || {};
  const nextId = data.listings.reduce((m, l) => Math.max(m, +l.id || 0), 1000) + 1;
  const blank: Listing = {
    id: nextId, title: '', d: st[0]?.key || '', t: ty[0]?.key || '', sub: '', ilce: data.locations[0]?.name || '', mah: '', price: 0, m2: 0, net: 0,
    oda: '', kat: '', katlar: 0, yas: 0, isinma: '', durum: '', tapu: '', imar: '', emsal: '', ada: '', date: today(), lat: '', lng: '',
    ag: data.agents[0]?.id || '', imgs: [], head: '', desc: '', feats: [], ozel: [], video: '', active: true, featured: false
  };
  const land = (o: Obj) => cat.isLand(o as Listing), notLand = (o: Obj) => !land(o);
  const hoods = (o: Obj) => data.locations.find(l => l.name === o.ilce)?.neighborhoods || [];

  const sections: Section[] = [
    { title: 'Temel Bilgiler', icon: 'house', fields: [
      { k: 'title', l: 'İlan başlığı', req: true, ph: "Örn: Talas Mevlana'da Havuzlu Satılık 4+1 Villa", max: 160 },
      { k: 'id', l: 'İlan No', t: 'number', w: 3, step: 1, h: 'Sitede ve linkte görünen numara.' },
      { k: 'd', l: 'Emlak durumu', t: 'select', w: 3, o: st.map(s => [s.key, s.label]) },
      { k: 't', l: 'Emlak türü', t: 'select', w: 3, o: ty.map(s => [s.key, s.label]) },
      { k: 'sub', l: 'Alt tür / etiket', t: 'datalist', w: 3, o: SUB_TYPES, h: 'Kart üzerindeki kırmızı etikette görünür.' },
      { k: 'price', l: 'Fiyat', t: 'money', w: 3, suf: cat.currency },
      { k: 'date', l: 'İlan tarihi', t: 'date', w: 3 },
      { k: 'ag', l: 'Danışman', t: 'select', w: 3, o: data.agents.map(a => [a.id, a.name]), h: <Link href={adminPath('danismanlar')}>Danışmanları düzenle</Link> },
      { k: 'active', l: 'Görünürlük', t: 'check', w: 3, text: 'Sitede yayında' },
      { k: 'featured', l: 'Anasayfa', t: 'check', w: 3, text: 'Öne çıkan ilanlarda göster' }
    ] },
    { title: 'Konum', icon: 'pin', fields: [
      { k: 'ilce', l: 'İlçe', t: 'select', w: 2, o: data.locations.map(l => l.name),
        onSet: (_v, o) => (hoods(o).includes(o.mah) ? o : { ...o, mah: hoods(o)[0] || '' }) },
      { k: 'mah', l: 'Mahalle', t: 'select', w: 2, empty: 'Seçiniz', o: hoods,
        h: <>Listede yoksa <Link href={adminPath('konumlar')}>İl / İlçe / Mahalle</Link> sayfasından ekleyin.</> },
      { t: 'coords', l: 'Harita konumu', lat: 'lat', lng: 'lng' }
    ] },
    { title: 'Özellikler', icon: 'list', fields: [
      { k: 'm2', l: 'Brüt alan', t: 'number', w: 3, suf: 'm²', min: 0 },
      { k: 'net', l: 'Net alan', t: 'number', w: 3, suf: 'm²', min: 0, show: notLand },
      { k: 'oda', l: 'Oda sayısı', t: 'datalist', w: 3, o: O.oda || [], show: notLand },
      { k: 'kat', l: 'Bulunduğu kat', w: 3, ph: 'Örn: 3. Kat', show: notLand },
      { k: 'katlar', l: 'Binadaki kat sayısı', t: 'number', w: 3, min: 0, show: notLand },
      { k: 'yas', l: 'Bina yaşı', t: 'number', w: 3, min: 0, h: '0 = Sıfır bina', show: notLand },
      { k: 'isinma', l: 'Isınma', t: 'datalist', w: 3, o: O.isinma || [], show: notLand },
      { k: 'durum', l: 'Emlağın durumu', t: 'datalist', w: 3, o: O.durum || [], show: notLand },
      { k: 'imar', l: 'İmar durumu', t: 'datalist', w: 3, o: O.imar || [], show: land },
      { k: 'emsal', l: 'Emsal', w: 3, ph: 'Örn: 1.20', show: land },
      { k: 'ada', l: 'Ada / Parsel', w: 3, ph: 'Örn: 221 / 7', show: land },
      { k: 'tapu', l: 'Tapu durumu', t: 'datalist', w: 3, o: O.tapu || [] }
    ] },
    { title: 'Fotoğraflar', icon: 'image', desc: 'Büyük fotoğraflar yüklenirken otomatik olarak küçültülür.', fields: [{ k: 'imgs', t: 'images' }] },
    { title: 'Açıklama', icon: 'doc', fields: [
      { k: 'head', l: 'Açıklama başlığı', ph: 'Açıklamanın en üstünde büyük harfle görünür' },
      { k: 'desc', l: 'Detaylı açıklama (isteğe bağlı)', t: 'md', rows: 6 },
      { k: 'feats', l: 'Öne çıkan özellikler (✅)', t: 'lines', w: 2 },
      { k: 'ozel', l: 'Ek özellikler (✔)', t: 'lines', w: 2 }
    ] },
    { title: 'Video', icon: 'eye', fields: [{ k: 'video', l: 'Video bağlantısı', t: 'url', ph: 'https://www.youtube.com/watch?v=…', h: 'YouTube bağlantısı yapıştırın. Boş bırakılırsa ziyaretçi “video tur talep et” butonu görür.' }] }
  ];

  const save = async (w: Obj) => {
    if (!String(w.title || '').trim()) throw new Error('İlan başlığı boş olamaz.');
    if (isNew) {
      const r = await api<{ item: Listing }>('POST', '/api/admin/listings', w);
      setData(d => ({ ...d, listings: [r.item, ...d.listings] }));
      setDirty(false);
      router.replace(adminPath('ilanlar', r.item.id));
      return;
    }
    const r = await api<{ item: Listing }>('PUT', `/api/admin/listings/${src!.id}`, w);
    setData(d => ({ ...d, listings: d.listings.map(x => (x.id === src!.id ? r.item : x)) }));
    if (r.item.id !== src!.id) { setDirty(false); router.replace(adminPath('ilanlar', r.item.id)); }
    return r.item as unknown as Obj;
  };

  return (
    <Editor key={id} isNew={isNew} source={src || blank} save={save} sections={sections}
      intro={isNew ? 'Yeni ilan bilgilerini doldurun ve kaydedin. Kaydetmeden önce “Yayında” anahtarıyla görünürlüğü seçebilirsiniz.'
        : <a href={previewHref(paths.listing(src!.id))} target="_blank" rel="noopener" style={{ color: 'var(--navy2)', fontWeight: 600 }}><Icon name="ext" /> Bu ilanı sitede görüntüle</a>} />
  );
}
