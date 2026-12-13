'use client';
/* Site yapısı: menü & üst bölüm, il/ilçe/mahalle, emlak tipleri */
import { paths } from '@/shared/links';
import type { Settings } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj } from '../editor/types';
import { useDocs } from '../use-docs';

export function MenuPage() {
  useHead({ title: 'Menü & Üst Bölüm', crumbs: ['Site Yapısı'] });
  const { data } = useAdmin();
  const { putSettings } = useDocs();
  return (
    <Editor source={data.settings} save={w => putSettings(w as Settings)}
      intro="Sitenin üst menüsü, açılır alt menüler, mobil menü butonları ve sağ üstteki kırmızı değerleme sekmesi."
      sections={[
        { title: 'Ana Menü', icon: 'menu', desc: 'Alt menüsü olan öğeler masaüstünde açılır liste, mobilde akordeon olarak görünür.', fields: [
          { k: 'menu', t: 'list', item: 'Menü', add: 'Menü öğesi ekle',
            title: m => `${m.label || ''}${(m.children || []).length ? `  (${m.children.length} alt menü)` : ''}`,
            new: () => ({ label: '', href: '/', children: [] }), f: [
              { k: 'label', l: 'Yazı', w: 2 }, { k: 'href', l: 'Bağlantı', t: 'link', w: 4 },
              { k: 'children', l: 'Alt menü', t: 'list', flat: true, add: 'Alt menü ekle', new: () => ({ label: '', href: '' }), f: [
                { k: 'label', l: 'Yazı', w: 2, ph: 'Yazı' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 4, ph: '/ilanlar?…' }] }
            ] }
        ] },
        { title: 'Üst Bölüm', icon: 'home', fields: [
          { k: 'header.allListingsLabel', l: '“Tüm İlanlar” bağlantısı', w: 3, h: 'Boş bırakılırsa gizlenir.' }, { k: 'contact.callLabel', l: 'Telefon üstü yazı', w: 3 },
          { t: 'sep', l: 'Kırmızı değerleme sekmesi (sağ üst)' },
          { k: 'header.showValueTab', l: 'Görünürlük', t: 'check', w: 3, text: 'Sekmeyi göster' },
          { k: 'header.valueTabTop', l: 'Kalın satır', w: 3 }, { k: 'header.valueTabText', l: 'Alt yazı', w: 3 },
          { k: 'header.valueTabLink', l: 'Bağlantı', t: 'link', w: 2 }
        ] },
        { title: 'Mobil Menü Butonları', icon: 'phone', fields: [
          { k: 'mobileButtons', t: 'list', flat: true, add: 'Buton ekle', new: () => ({ label: '', href: '/', style: 'red' }), f: [
            { k: 'label', l: 'Yazı', w: 3, ph: 'Yazı' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 3, ph: 'Bağlantı' },
            { k: 'style', l: 'Stil', t: 'select', w: 3, o: [['red', 'Kırmızı'], ['ghost', 'Çerçeveli']] }] }
        ] }
      ]} />
  );
}

export function LocationsPage() {
  useHead({ title: 'İl / İlçe / Mahalle', crumbs: ['Site Yapısı'] });
  const { data } = useAdmin();
  const { putBrand, putLocations } = useDocs();
  const cur = data.settings.currency || 'TL';
  return (
    <Editor
      source={{ city: data.settings.city, locs: data.locations }}
      save={async (w: Obj) => {
        // Şehir bir marka değişkenidir: marka ucu metinlerdeki şehir adını da {sehir} değişkenine çevirir
        if (w.city !== data.settings.city) await putBrand({ city: w.city });
        await putLocations(w.locs);
      }}
      intro="Arama formundaki ilçe ve mahalle listeleri, ilan konumları ve değerleme hesaplayıcısı bu listeyi kullanır."
      sections={[
        { title: 'Şehir', icon: 'globe', fields: [{ k: 'city', l: 'Şehir adı', w: 2, h: 'Sitede “Şehir, İlçe” gibi yerlerde görünür. Marka Bilgileri sayfasından da değiştirilebilir.' }] },
        { title: 'İlçeler ve Mahalleler', icon: 'pin', fields: [{
          k: 'locs', t: 'list', item: 'İlçe', add: 'İlçe ekle', title: l => `${l.name || ''} — ${(l.neighborhoods || []).length} mahalle`,
          new: () => ({ name: '', m2Price: 0, neighborhoods: [] }),
          delWarn: l => {
            const n = data.listings.filter(x => x.ilce === l.name).length;
            return n ? <><b>{l.name}</b> ilçesinde {n} ilan var. İlçeyi silmek ilanları silmez ama aramada bu ilçe seçilemez. Devam edilsin mi?</> : null;
          },
          f: [{ k: 'name', l: 'İlçe adı', w: 3 }, { k: 'm2Price', l: 'Değerleme m² fiyatı', t: 'money', w: 3, suf: cur }, { k: 'neighborhoods', l: 'Mahalleler', t: 'lines', rows: 6 }]
        }] }
      ]} />
  );
}

export function TypesPage() {
  useHead({ title: 'Emlak Tipleri', crumbs: ['Site Yapısı'] });
  const { data, toast } = useAdmin();
  const { putSettings } = useDocs();
  return (
    <Editor source={data.settings}
      save={async (w: Obj) => {
        await putSettings(w as Settings);
        const ks = new Set((w.statuses || []).map((s: Obj) => s.key)), kt = new Set((w.types || []).map((s: Obj) => s.key));
        const bad = data.listings.filter(l => !ks.has(l.d) || !kt.has(l.t)).length;
        if (bad) toast(`Uyarı: ${bad} ilan artık var olmayan bir durum/tür anahtarı kullanıyor. Bu ilanları düzenleyin.`, true);
      }}
      help={<><b>Anahtar</b> değeri sitedeki bağlantılarda kullanılır (ör. <code>{paths.listings({ d: 'satilik' })}</code>). Mevcut ilanlar anahtarla eşleştiği için anahtarı değiştirmek yerine yalnızca <b>görünen adı</b> değiştirmeniz önerilir.</>}
      sections={[
        { title: 'Emlak Durumları', icon: 'tag', fields: [{ k: 'statuses', t: 'list', flat: true, add: 'Durum ekle', new: () => ({ key: '', label: '', suffix: '' }), f: [
          { k: 'key', l: 'Anahtar', w: 3, ph: 'anahtar (ör. satilik)' }, { k: 'label', l: 'Görünen ad', w: 3, ph: 'Görünen ad' }, { k: 'suffix', l: 'Fiyat eki', w: 3, ph: 'Fiyat eki (ör. / ay)' }] }] },
        { title: 'Emlak Türleri', icon: 'house', desc: '“Arsa türü” işaretli türlerde oda, kat, bina yaşı gizlenir; imar, emsal, ada/parsel gösterilir.', fields: [
          { k: 'types', t: 'list', flat: true, add: 'Tür ekle', new: () => ({ key: '', label: '', isLand: false }), f: [
            { k: 'key', l: 'Anahtar', w: 3, ph: 'anahtar (ör. daire)' }, { k: 'label', l: 'Görünen ad', w: 3, ph: 'Görünen ad' }, { k: 'isLand', l: 'Arsa', t: 'check', w: 3, text: 'Arsa / tarla türü' }] }] },
        { title: 'Hazır Seçenek Listeleri', icon: 'list', desc: 'İlan düzenleme ekranında açılan öneri listeleri.', fields: [
          { k: 'options.oda', l: 'Oda sayıları', t: 'lines', w: 3 }, { k: 'options.isinma', l: 'Isınma tipleri', t: 'lines', w: 3 }, { k: 'options.durum', l: 'Emlak durumları', t: 'lines', w: 3 },
          { k: 'options.tapu', l: 'Tapu durumları', t: 'lines', w: 3 }, { k: 'options.imar', l: 'İmar durumları', t: 'lines', w: 3 },
          { k: 'currency', l: 'Para birimi', w: 3, ph: 'TL', h: 'Fiyatların yanında görünür.' }
        ] }
      ]} />
  );
}
