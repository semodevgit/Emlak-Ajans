'use client';
/* Sayfa içerik düzenleyicileri: Anasayfa, Kurumsal, İlan & Blog sayfaları, Değerleme, İletişim */
import Link from 'next/link';
import { paths } from '@/shared/links';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj } from '../editor/types';
import { adminPath } from '../links';
import { useDocs } from '../use-docs';

const plain = (s: unknown) => String(s || '').replace(/\*\*/g, '').split('\n').join(' ');

export function HomePage() {
  useHead({ title: 'Anasayfa', crumbs: ['Sayfalar'], view: '/' });
  const { contentPart } = useDocs();
  const P = 'home.';
  return (
    <Editor {...contentPart('home')}
      intro={<>Anasayfadaki tüm bölümler. Metinlerde <code>**kelime**</code> yazarak kalın vurgu yapabilirsiniz.</>}
      sections={[
        { title: 'Slayt (Büyük Görsel Alanı)', icon: 'image', fields: [
          { k: P + 'slides', t: 'list', item: 'Slayt', add: 'Slayt ekle', title: s => plain(s.text), thumb: s => s.img, f: [
            { k: 'img', l: 'Arka plan görseli', t: 'image' }, { k: 'text', l: 'Slogan', t: 'inline' }] },
          { k: P + 'slideInterval', l: 'Slayt geçiş süresi', t: 'number', w: 3, suf: 'saniye', min: 2 }
        ] },
        { title: 'Hızlı Seçim Kutuları', icon: 'layers', desc: 'Slaytın üzerindeki 4 ikonlu kutu.', fields: [
          { k: P + 'tiles', t: 'list', item: 'Kutu', add: 'Kutu ekle', title: s => plain(s.label), f: [
            { k: 'icon', l: 'İkon', t: 'icon' }, { k: 'label', l: 'Yazı', t: 'inline', w: 2 }, { k: 'href', l: 'Bağlantı', t: 'link', w: 2 }] },
          { k: P + 'choiceLabel', l: 'Sol kenardaki kırmızı sekme yazısı', w: 2, h: 'Boş bırakılırsa sekme gizlenir.' }
        ] },
        { title: 'Tanıtım Kartı', icon: 'doc', fields: [
          { k: P + 'intro.title', l: 'Başlık', t: 'inline', w: 2 }, { k: P + 'intro.text', l: 'Metin', t: 'textarea', w: 4, rows: 3 },
          { k: P + 'intro.linkLabel', l: 'Bağlantı yazısı', w: 2 }, { k: P + 'intro.linkHref', l: 'Bağlantı adresi', t: 'link', w: 4 }
        ] },
        { title: 'Öne Çıkan Sayfalar', icon: 'list', fields: [
          { k: P + 'pagesTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: P + 'pagesButton', l: 'Buton yazısı', w: 2 }, { k: P + 'pagesButtonHref', l: 'Buton bağlantısı', t: 'link', w: 2 },
          { k: P + 'featuredPages', t: 'list', flat: true, add: 'Bağlantı ekle', f: [{ k: 'label', l: 'Yazı', w: 2, ph: 'Bağlantı yazısı' }, { k: 'href', l: 'Adres', t: 'link', w: 4, ph: '/ilanlar?…' }] }
        ] },
        { title: 'Öne Çıkan İlanlar', icon: 'star', fields: [
          { k: P + 'featuredTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: P + 'featuredCount', l: 'Gösterilecek ilan sayısı', t: 'number', w: 2, min: 1, max: 24 },
          { t: 'sep', l: 'Bilgi', h: 'İlan düzenleme ekranında “Öne çıkan ilanlarda göster” seçilen ilanlar önce, ardından en yeni ilanlar listelenir.' }
        ] },
        { title: 'Sektörden & Hizmetlerimiz', icon: 'building', fields: [
          { k: P + 'newsTitle', l: 'Sektörden başlığı', t: 'inline', w: 2 }, { k: P + 'servicesTitle', l: 'Hizmetler başlığı', t: 'inline', w: 2 },
          { k: P + 'services', l: 'Hizmetler', t: 'lines', w: 4 },
          { k: P + 'servicesLinkLabel', l: 'Alt bağlantı yazısı', w: 2 }, { k: P + 'servicesLinkHref', l: 'Alt bağlantı adresi', t: 'link', w: 2 }
        ] }
      ]} />
  );
}

export function AboutPage() {
  useHead({ title: 'Kurumsal', crumbs: ['Sayfalar'], view: paths.about });
  const { contentPart } = useDocs();
  const P = 'kurumsal.';
  return (
    <Editor {...contentPart('kurumsal')}
      intro={<>Hakkımızda sayfasının tüm bölümleri. Başlıklarda <code>**vurgu**</code> neon renkte görünür.</>}
      sections={[
        { title: 'Sayfa Başlığı & Giriş', icon: 'building', fields: [
          { k: P + 'bandTitle', l: 'Sayfa başlığı (lacivert bant)' },
          { k: P + 'hero.pill', l: 'Üst etiket', w: 2 }, { k: P + 'hero.title', l: 'Büyük başlık', t: 'inline', w: 4 },
          { k: P + 'hero.text', l: 'Giriş metni', t: 'textarea', rows: 3 },
          { k: P + 'hero.stats', l: 'İstatistik kutuları', t: 'list', item: 'Kutu', add: 'Kutu ekle', title: s => `${s.value || ''}${s.suffix || ''} – ${s.label || ''}`, f: [
            { k: 'value', l: 'Değer', w: 3, h: 'Sayı ise sayarak artar.' }, { k: 'suffix', l: 'Ek', w: 3, ph: '+ Yıl' }, { k: 'label', l: 'Açıklama', w: 3 },
            { k: 'noCount', l: 'Animasyon', t: 'check', w: 3, text: 'Sayma animasyonu kapalı' }] }
        ] },
        { title: 'Hakkımızda', icon: 'doc', fields: [
          { k: P + 'about.pill', l: 'Etiket', w: 2 }, { k: P + 'about.title', l: 'Başlık', t: 'inline', w: 4 },
          { k: P + 'about.text', l: 'Metin', t: 'md', rows: 8 },
          { t: 'sep', l: 'Mor vurgu kutusu' },
          { k: P + 'about.boxPill', l: 'Etiket', w: 2 }, { k: P + 'about.boxTitle', l: 'Başlık', w: 4 }, { k: P + 'about.boxText', l: 'Metin', t: 'inline', rows: 4 }
        ] },
        { title: 'Neden Biz Kartları', icon: 'layers', fields: [
          { k: P + 'why.pill', l: 'Etiket', w: 2 }, { k: P + 'why.title', l: 'Başlık', t: 'inline', w: 4 },
          { k: P + 'why.cards', t: 'list', item: 'Kart', add: 'Kart ekle', title: s => `${s.emoji || ''} ${s.title || ''}`.trim(), f: [
            { k: 'emoji', l: 'Emoji', w: 3, max: 8 }, { k: 'title', l: 'Başlık', w: 4 }, { k: 'text', l: 'Metin', t: 'textarea', rows: 3 }] }
        ] },
        { title: 'Hizmet Bölgeleri', icon: 'pin', fields: [
          { k: P + 'regions.pill', l: 'Etiket', w: 2 }, { k: P + 'regions.title', l: 'Başlık', t: 'inline', w: 4 }, { k: P + 'regions.text', l: 'Açıklama', t: 'textarea', rows: 2 },
          { k: P + 'regions.items', t: 'list', flat: true, add: 'Bölge ekle', f: [
            { k: 'name', l: 'Bölge', w: 2, ph: 'Bölge adı' }, { k: 'text', l: 'Açıklama', w: 2, ph: 'Kısa açıklama' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 2, ph: '/ilanlar?ilce=…' }] }
        ] },
        { title: 'Vizyon & Misyon', icon: 'eye', fields: [
          { k: P + 'vm.pill', l: 'Etiket', w: 2 }, { k: P + 'vm.title', l: 'Başlık', t: 'inline', w: 4 },
          { k: P + 'vm.visionLabel', l: 'Vizyon etiketi', w: 2 }, { k: P + 'vm.vision', l: 'Vizyon metni', t: 'textarea', w: 4, rows: 3 },
          { k: P + 'vm.missionLabel', l: 'Misyon etiketi', w: 2 }, { k: P + 'vm.mission', l: 'Misyon metni', t: 'textarea', w: 4, rows: 3 }
        ] },
        { title: 'Sık Sorulan Sorular', icon: 'list', fields: [
          { k: P + 'faq.pill', l: 'Etiket', w: 2 }, { k: P + 'faq.title', l: 'Başlık', t: 'inline', w: 4 },
          { k: P + 'faq.items', t: 'list', item: 'Soru', add: 'Soru ekle', title: s => s.q, f: [{ k: 'q', l: 'Soru' }, { k: 'a', l: 'Cevap', t: 'textarea', rows: 3 }] }
        ] },
        { title: 'Resmi Bilgiler (Künye)', icon: 'tag', fields: [
          { k: P + 'kunye.title', l: 'Başlık', w: 2 },
          { k: P + 'kunye.rows', t: 'list', flat: true, add: 'Satır ekle', f: [{ k: 'k', l: 'Başlık', w: 2, ph: 'Başlık' }, { k: 'v', l: 'Değer', w: 4, ph: 'Değer' }] }
        ] },
        { title: 'Çağrı Kutusu (Sayfa Sonu)', icon: 'phone', fields: [
          { k: P + 'cta.title', l: 'Başlık', t: 'inline' }, { k: P + 'cta.text', l: 'Metin', t: 'textarea', rows: 2 },
          { k: P + 'cta.btn1Label', l: '1. buton yazısı', w: 2 }, { k: P + 'cta.btn1Href', l: '1. buton bağlantısı', t: 'link', w: 4 },
          { k: P + 'cta.btn2Label', l: '2. buton yazısı', w: 2 }, { k: P + 'cta.btn2Href', l: '2. buton bağlantısı', t: 'link', w: 4 }
        ] }
      ]} />
  );
}

export function ListingPages() {
  useHead({ title: 'İlan & Blog Sayfaları', crumbs: ['Sayfalar'], view: paths.listings() });
  const { data } = useAdmin();
  const { putContent } = useDocs();
  return (
    <Editor
      source={{ ilanlar: data.content.ilanlar || {}, ilan: data.content.ilan || {}, sektorden: data.content.sektorden || {} }}
      save={w => putContent({ ...data.content, ...w })}
      help={<><b>Yer tutucular:</b> metinlerde şunları kullanabilirsiniz → <code>{'{sehir}'}</code> şehir adı, <code>{'{baslik}'}</code> seçilen durum + tür (ör. “Satılık Daire”), <code>{'{bolge}'}</code> seçilen ilçe/mahalle ya da şehir, <code>{'{adet}'}</code> bulunan ilan sayısı, <code>{'{marka}'}</code> marka adı, <code>{'{alanadi}'}</code> alan adı.</>}
      sections={[
        { title: 'İlan Listeleme / Arama Sayfası', icon: 'search', fields: [
          { k: 'ilanlar.titleAll', l: 'Başlık (filtre yokken)', w: 3 }, { k: 'ilanlar.titleFiltered', l: 'Başlık (filtre varken)', w: 3 }, { k: 'ilanlar.perPage', l: 'Sayfa başına ilan', t: 'number', w: 3, min: 4, max: 48 },
          { k: 'ilanlar.resultText', l: 'Sonuç satırı', t: 'inline' },
          { k: 'ilanlar.emptyText', l: 'Sonuç bulunamadı metni' },
          { k: 'ilanlar.alert', l: 'Turuncu bilgi kutusu', t: 'inline', h: 'Boş bırakılırsa gizlenir.' },
          { k: 'ilanlar.seoTitle', l: 'Alt bilgi kutusu başlığı' }, { k: 'ilanlar.seoText', l: 'Alt bilgi kutusu metni', t: 'textarea', rows: 3, h: 'Boş bırakılırsa kutu gizlenir.' }
        ] },
        { title: 'İlan Detay Sayfası', icon: 'house', fields: [
          { k: 'ilan.contactLine', l: 'Açıklama sonundaki iletişim satırı', w: 2 }, { k: 'ilan.recentTitle', l: '“Son gezdiklerim” başlığı', w: 2 },
          { k: 'ilan.videoTitle', l: 'Video kutusu başlığı', w: 2 }, { k: 'ilan.videoText', l: 'Video kutusu metni', w: 4 },
          { k: 'ilan.similarTitle', l: 'Benzer ilanlar başlığı', t: 'inline', w: 2 }
        ] },
        { title: 'Sektörden (Blog) Sayfası', icon: 'doc', fields: [
          { k: 'sektorden.bandTitle', l: 'Liste sayfası başlığı' },
          { k: 'sektorden.asideTitle', l: 'Yan sütun başlığı', w: 3 }, { k: 'sektorden.ctaLabel', l: 'Yazı sonu buton yazısı', w: 3 }, { k: 'sektorden.ctaHref', l: 'Buton bağlantısı', t: 'link', w: 3 }
        ] }
      ]} />
  );
}

export function ValuationPage() {
  useHead({ title: 'Değerleme', crumbs: ['Sayfalar'], view: paths.valuation });
  const { data } = useAdmin();
  const { putContent, putLocations } = useDocs();
  const P = 'degerleme.', cur = data.settings.currency || 'TL';
  const factor = (label: string) => ({ t: 'list' as const, flat: true, new: () => ({ label: '', k: 1 }), f: [
    { k: 'label', l: label, w: 4 as const, ph: `${label} adı` }, { k: 'k', l: 'Katsayı', t: 'number' as const, w: 2 as const, step: 0.01 }] });
  return (
    <Editor
      source={{ degerleme: data.content.degerleme || {}, locs: data.locations }}
      save={async (w: Obj) => { await putContent({ ...data.content, degerleme: w.degerleme }); await putLocations(w.locs); }}
      intro="Gayrimenkul değerleme sayfası ve ücretsiz ön değerleme hesaplayıcısı."
      sections={[
        { title: 'Sayfa İçeriği', icon: 'doc', fields: [{ k: P + 'bandTitle', l: 'Sayfa başlığı' }, { k: P + 'body', l: 'Sol sütun metni', t: 'md', rows: 16 }] },
        { title: 'Hesaplama Kutusu Metinleri', icon: 'calc', fields: [
          { k: P + 'formTitle', l: 'Başlık', w: 2 }, { k: P + 'formText', l: 'Alt metin', w: 4 },
          { k: P + 'buttonLabel', l: 'Buton yazısı', w: 3 }, { k: P + 'resultLabel', l: 'Sonuç başlığı', w: 3 }, { k: P + 'resultNote', l: 'Sonuç notu', w: 3 },
          { k: P + 'ctaLabel', l: 'Sonuç altı buton', w: 2 }, { k: P + 'ctaHref', l: 'Buton bağlantısı', t: 'link', w: 4 }
        ] },
        { title: 'İlçe m² Birim Fiyatları', icon: 'pin', desc: 'Hesaplamada kullanılan ilçe bazlı ortalama m² fiyatı. 0 girilen ilçe formda görünmez.', fields: [
          { k: 'locs', t: 'list', flat: true, fixed: true, f: [{ k: 'name', l: 'İlçe', w: 3, ro: true }, { k: 'm2Price', l: 'm² fiyatı', t: 'money', w: 3, suf: `${cur} / m²` }] }
        ] },
        { title: 'Hesaplama Katsayıları', icon: 'gear', collapsed: true, desc: 'Tahmini değer = m² × ilçe fiyatı × tür katsayısı × kat katsayısı × yaş katsayısı', fields: [
          { k: P + 'spread', l: 'Aralık genişliği (±)', t: 'number', w: 3, suf: '%', min: 0, max: 50 },
          { k: P + 'ageFactor', l: 'Yıllık yaş indirimi', t: 'number', w: 3, suf: '%', step: 0.1, min: 0 },
          { k: P + 'minAgeFactor', l: 'En düşük yaş katsayısı', t: 'number', w: 3, suf: '%', min: 0, max: 100 },
          { k: P + 'types', l: 'Emlak türleri', add: 'Tür ekle', ...factor('Tür') },
          { k: P + 'floors', l: 'Kat seçenekleri', add: 'Seçenek ekle', ...factor('Kat') }
        ] }
      ]} />
  );
}

export function ContactPage() {
  useHead({ title: 'İletişim Sayfası', crumbs: ['Sayfalar'], view: paths.contact() });
  const { contentPart } = useDocs();
  const P = 'iletisim.';
  return (
    <Editor {...contentPart('iletisim')}
      help={<>Adres, telefon, e-posta ve harita konumu <Link href={adminPath('marka')}><b>Marka Bilgileri → İletişim Bilgileri</b></Link> bölümündedir.</>}
      sections={[
        { title: 'Sayfa Metinleri', icon: 'phone', fields: [
          { k: P + 'bandTitle', l: 'Sayfa başlığı', w: 3 }, { k: P + 'infoTitle', l: 'Sol sütun başlığı', w: 3 }, { k: P + 'formTitle', l: 'Form başlığı', w: 3 },
          { k: P + 'successText', l: 'Form gönderilince çıkan mesaj' }
        ] },
        { title: 'Hazır Konu Metinleri', icon: 'list', desc: <>Bağlantıda <code>?konu=anahtar</code> varsa mesaj kutusu bu metinle dolu açılır (ör. anasayfadaki “Satmak İstiyorum”).</>, fields: [
          { k: P + 'topics', t: 'list', flat: true, add: 'Konu ekle', f: [{ k: 'key', l: 'Anahtar', w: 2, ph: 'anahtar' }, { k: 'text', l: 'Metin', w: 4, ph: 'Mesaj kutusuna yazılacak metin' }] }
        ] },
        { title: 'KVKK Metni', icon: 'doc', fields: [
          { k: P + 'kvkkLabel', l: 'Onay kutusundaki bağlantı yazısı', w: 2 }, { k: P + 'kvkkTitle', l: 'Pencere başlığı', w: 2 }, { k: P + 'kvkkText', l: 'Metin', t: 'md', rows: 10 }
        ] },
        { title: 'İlan Mesaj Penceresi', icon: 'mail', fields: [
          { k: P + 'messageModalTitle', l: 'Pencere başlığı', w: 2 }, { k: P + 'messageSuccess', l: 'Gönderilince çıkan mesaj', w: 4 }
        ] }
      ]} />
  );
}
