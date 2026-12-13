/* ============================================================
   Yeni bir sitenin ilk içeriği ve teması.
   Veri servisinde (ya da yerelde data/*.json) belge yoksa bu
   verilerle tohumlanır (src/server/db.ts → loadDb).
   Kural: marka adı / şehir / alan adı düz yazılmaz; {marka},
   {sehir} gibi değişkenler kullanılır (src/server/brand.ts).
   ============================================================ */
import type { Agent, Content, Listing, Location, Post, Settings, Theme } from '@/types/domain';

const IMG = (k: string) => `/uploads/seed/${k}~1920.webp`; // 1920/1024/512 WebP sürümleri repoda (site srcset kurar)

const theme: Theme = {
  font: 'Montserrat',
  navy: '#1a2245', navy2: '#242d59', band: '#1c2350',
  red: '#e3121a', redD: '#c40e15',
  text: '#383e42', ink: '#212121', muted: '#7b7f8e', line: '#e6e7ec', soft: '#f5f6f8',
  blueSoft: '#deebff', blue: '#0b397d', link: '#1d2b8f', btnBlue: '#1e87f0',
  lime: '#e0fd02', purple: '#251b50', purple2: '#3a2d78',
  wa: '#6cc62e'
};

const settings: Settings = {
  siteName: 'PlatinEmlak',
  _brandV: 1, // içerikler {marka} değişkeniyle yazıldı (src/server/brand.ts)
  city: 'Kayseri',
  domain: 'ornekemlak.com.tr',
  logo: { bold: 'PLATİN', rest: 'Emlak', image: '', imageInverse: '' },
  favicon: '',
  seo: {
    title: '{marka} | Kayseri Emlak – Satılık & Kiralık Gayrimenkul',
    description: '{marka} – Kayseri satılık ve kiralık daire, işyeri ve arsa ilanları. Ücretsiz gayrimenkul değerleme.'
  },
  theme,
  contact: {
    phones: [{ number: '0555 000 00 00' }, { number: '0555 111 22 33' }],
    callLabel: 'Bize Ulaşın',
    whatsapp: '0555 000 00 00',
    email: 'info@ornekemlak.com.tr',
    address: 'Örnek Mah. Gayrimenkul Cad. No:12/A 38000 Kocasinan/Kayseri',
    hours: 'Her gün 09:00 – 20:00',
    license: '0000000',
    mapLat: 38.727, mapLng: 35.485
  },
  social: [
    { type: 'fb', url: '#' }, { type: 'ig', url: '#' }, { type: 'tw', url: '#' }, { type: 'yt', url: '#' }, { type: 'pt', url: '#' }
  ],
  header: {
    allListingsLabel: 'Tüm İlanlar',
    showValueTab: true,
    valueTabTop: 'Kayseri',
    valueTabText: 'Gayrimenkul Değerleme',
    valueTabLink: '/degerleme'
  },
  menu: [
    { label: 'Anasayfa', href: '/', children: [] },
    { label: 'Kurumsal', href: '/kurumsal', children: [] },
    { label: 'Satılık', href: '/ilanlar?d=satilik', children: [
      { label: 'Daire', href: '/ilanlar?d=satilik&t=daire' }, { label: 'İşyeri', href: '/ilanlar?d=satilik&t=isyeri' }, { label: 'Arsa', href: '/ilanlar?d=satilik&t=arsa' }] },
    { label: 'Kiralık', href: '/ilanlar?d=kiralik', children: [
      { label: 'Daire', href: '/ilanlar?d=kiralik&t=daire' }, { label: 'İşyeri', href: '/ilanlar?d=kiralik&t=isyeri' }, { label: 'Arsa', href: '/ilanlar?d=kiralik&t=arsa' }] },
    { label: 'Sektörden', href: '/sektorden', children: [] },
    { label: 'İletişim', href: '/iletisim', children: [] }
  ],
  mobileButtons: [
    { label: 'Tüm İlanlar', href: '/ilanlar', style: 'red' },
    { label: 'Gayrimenkul Değerleme', href: '/degerleme', style: 'ghost' }
  ],
  footer: {
    slogan: 'Doğru değer, güçlü tanıtım, güvenli satış',
    licenseText: 'Taşınmaz Ticareti Yetki Belgesi No **0000000**',
    addressTitle: 'Adres Bilgisi',
    phonesTitle: 'Telefon Bilgileri',
    socialTitle: 'Bizi Takip Edin',
    copyright: '{yil} © Copyright - Tüm hakları saklıdır. {marka}'
  },
  whatsappButton: { show: true, title: 'Whatsapp', text: 'Destek' },
  admin: {
    loginImage: IMG('ext7'),
    loginTitle: 'Yönetici Paneli',
    loginText: 'İlanları, sayfaları ve tüm site ayarlarını tek yerden yönetin.'
  },
  statuses: [
    { key: 'satilik', label: 'Satılık', suffix: '' },
    { key: 'kiralik', label: 'Kiralık', suffix: '/ ay' }
  ],
  types: [
    { key: 'daire', label: 'Daire', isLand: false },
    { key: 'isyeri', label: 'İşyeri', isLand: false },
    { key: 'arsa', label: 'Arsa', isLand: true }
  ],
  options: {
    oda: ['1+0', '1+1', '2+1', '3+1', '4+1', '5+1', '6+1'],
    isinma: ['Doğalgaz (Kombi)', 'Merkezi Sistem', 'Yerden Isıtma', 'Klima', 'Soba', 'Yok'],
    durum: ['Sıfır', 'Sıfır Gibi', 'İkinci El', 'Eşyalı', 'Boş', 'Kiracılı'],
    tapu: ['Kat Mülkiyetli Tapu', 'Kat İrtifaklı Tapu', 'Müstakil Tapu', 'Hisseli Tapu'],
    imar: ['Konut İmarlı', 'Ticari', 'Tarla', 'Sanayi', 'Turizm']
  }
};

const locations: Location[] = [
  { name: 'Kocasinan', m2Price: 24500, neighborhoods: ['Oruçreis', 'Sahabiye', 'Yunus Emre', 'Erciyesevler', 'Mithatpaşa', 'Erkilet'] },
  { name: 'Melikgazi', m2Price: 28500, neighborhoods: ['Köşk', 'Gesi', 'Alpaslan', 'Esentepe', 'Battalgazi'] },
  { name: 'Talas', m2Price: 31500, neighborhoods: ['Mevlana', 'Kiranardı', 'Harman', 'Bahçelievler'] },
  { name: 'Hacılar', m2Price: 19000, neighborhoods: ['Sakarya', 'Hürriyet'] },
  { name: 'İncesu', m2Price: 15500, neighborhoods: ['Yeni', 'Kızılırmak'] }
];

const agents: Agent[] = [
  { id: 1, name: 'Mehmet Kaya', phone: '0555 000 00 00', mail: 'info@ornekemlak.com.tr', photo: '', title: 'Gayrimenkul Danışmanı' },
  { id: 2, name: 'Zeynep Arslan', phone: '0555 111 22 33', mail: 'zeynep@ornekemlak.com.tr', photo: '', title: 'Gayrimenkul Danışmanı' }
];

const L = (o: Partial<Listing>): Listing => Object.assign({ active: true, featured: false, video: '', net: 0, oda: '', kat: '', katlar: 0, yas: 0, isinma: '', durum: '', imar: '', emsal: '', ada: '', imgs: [], feats: [], ozel: [] }, o) as Listing;
const listings: Listing[] = [
  L({ id: 1093, title: "Oruçreis TOKİ'de Tapulu Satılık Masrafsız 2+1 Daire", d: 'satilik', t: 'daire', sub: 'Daire', ilce: 'Kocasinan', mah: 'Oruçreis', m2: 110, net: 86, oda: '2+1', price: 2830000, kat: 'Zemin Kat', katlar: 4, yas: 4, isinma: 'Doğalgaz (Kombi)', durum: 'İkinci El', tapu: 'Kat Mülkiyetli Tapu', date: '2026-12-02', lat: 38.7505, lng: 35.458, ag: 1,
    imgs: ['hall', 'liv1', 'liv2', 'kit1', 'bed', 'liv4'].map(IMG), head: "Oruçreis Karpuzatan TOKİ'de masrafsız tapulu 2+1 satılık daire",
    feats: ['Asansörlü bina', 'Kuzey - Doğu cephe', 'Tapulu ve kat mülkiyetli'], ozel: ['Bağımsız mutfak', 'Ankastre set', 'Kapalı otopark', 'Çocuk oyun alanı'] }),
  L({ id: 1094, title: 'Köşk Mah. Mustafa Şimşek Cd. 5+1 260 m² Dubleks Satılık Daire', d: 'satilik', t: 'daire', sub: 'Dubleks', ilce: 'Melikgazi', mah: 'Köşk', m2: 260, net: 225, oda: '5+1', price: 5900000, kat: '8. Kat (Dubleks)', katlar: 9, yas: 6, isinma: 'Doğalgaz (Kombi)', durum: 'İkinci El', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-28', lat: 38.718, lng: 35.512, ag: 2,
    imgs: ['liv3', 'liv2', 'kit2', 'bed', 'ext2'].map(IMG), head: "Köşk Mahallesi'nde şehir manzaralı 5+1 dubleks",
    feats: ['Şehir manzarası', 'Kış bahçesi', 'Geniş teras'], ozel: ['Ebeveyn banyosu', 'Giyinme odası', 'Kapalı otopark', 'Güvenlik'] }),
  L({ id: 1095, title: 'Yunus Emre Mahallesi Satılık 3+1 Daire | 140 m² Masrafsız', d: 'satilik', t: 'daire', sub: 'Daire', ilce: 'Kocasinan', mah: 'Yunus Emre', m2: 140, net: 118, oda: '3+1', price: 3100000, kat: '3. Kat', katlar: 6, yas: 8, isinma: 'Doğalgaz (Kombi)', durum: 'İkinci El', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-25', lat: 38.74, lng: 35.47, ag: 1,
    imgs: ['liv4', 'liv1', 'kit1', 'bed'].map(IMG), head: "Yunus Emre Mahallesi'nde güney cepheli masrafsız 3+1",
    feats: ['Güney cephe', 'Ara kat', 'Balkonlu'], ozel: ['Yenilenmiş mutfak', 'PVC doğrama', 'Asansör', 'Otopark'] }),
  L({ id: 1096, title: "Talas Mevlana'da Havuzlu Satılık 4+1 Villa", d: 'satilik', t: 'daire', sub: 'Villa', ilce: 'Talas', mah: 'Mevlana', m2: 320, net: 270, oda: '4+1', price: 12750000, kat: 'Villa', katlar: 3, yas: 2, isinma: 'Yerden Isıtma', durum: 'Sıfır Gibi', tapu: 'Kat Mülkiyetli Tapu', date: '2026-12-05', lat: 38.692, lng: 35.548, ag: 2, featured: true,
    imgs: ['ext7', 'ext1', 'liv3', 'kit2', 'bed', 'ext4'].map(IMG), head: 'Erciyes manzaralı, özel havuzlu müstakil villa',
    feats: ['Özel havuz', 'Erciyes manzarası', 'Peyzajlı bahçe'], ozel: ['Akıllı ev sistemi', 'Şömine', 'Kapalı garaj', 'Güvenlik kamerası'] }),
  L({ id: 1097, title: 'Kayseri Gesi Güzelköy Yatırımlık Satılık Tarla', d: 'satilik', t: 'arsa', sub: 'Tarla', ilce: 'Melikgazi', mah: 'Gesi', m2: 16567, price: 8700000, durum: '—', tapu: 'Hisseli Tapu', date: '2026-11-20', lat: 38.77, lng: 35.6, ag: 1,
    imgs: ['field1', 'field2', 'mount'].map(IMG), imar: 'Tarla', ada: '104 / 12', head: "Gesi Güzelköy'de yola cepheli yatırımlık tarla",
    feats: ['Yola cepheli', 'Elektrik yakın', 'Düz arazi'], ozel: ['Yatırımlık', 'Ulaşımı kolay'] }),
  L({ id: 1098, title: "Hacılar'da İmarlı, Emsal 1.20, 2 Daire Getirili Avantajlı Satılık Arsa", d: 'satilik', t: 'arsa', sub: 'Konut İmarlı', ilce: 'Hacılar', mah: 'Sakarya', m2: 740, price: 3650000, durum: '—', tapu: 'Müstakil Tapu', date: '2026-11-18', lat: 38.645, lng: 35.448, ag: 2,
    imgs: ['mount', 'field1', 'field2'].map(IMG), imar: 'Konut İmarlı', emsal: '1.20', ada: '221 / 7', head: "Hacılar'da konut imarlı 2 daire getirili arsa",
    feats: ['Konut imarlı', 'Emsal 1.20', 'Köşe parsel'], ozel: ['Millet bahçesine yakın', 'Ana caddeye yakın'] }),
  L({ id: 1099, title: 'Kayseri Erkilet Tepede Satılık Tarla', d: 'satilik', t: 'arsa', sub: 'Tarla', ilce: 'Kocasinan', mah: 'Erkilet', m2: 14589, price: 3150000, durum: '—', tapu: 'Müstakil Tapu', date: '2026-11-12', lat: 38.81, lng: 35.46, ag: 1,
    imgs: ['field2', 'field1', 'mount'].map(IMG), imar: 'Tarla', ada: '318 / 4', head: "Erkilet'te manzaralı, tepede satılık tarla",
    feats: ['Şehir manzarası', 'Yola yakın'], ozel: ['Yatırımlık', 'Hobi bahçesine uygun'] }),
  L({ id: 1100, title: 'Talas Kiranardı Sıfır Binada Satılık 2+1 Daire', d: 'satilik', t: 'daire', sub: 'Daire', ilce: 'Talas', mah: 'Kiranardı', m2: 115, net: 95, oda: '2+1', price: 3450000, kat: '5. Kat', katlar: 10, yas: 0, isinma: 'Doğalgaz (Kombi)', durum: 'Sıfır', tapu: 'Kat İrtifaklı Tapu', date: '2026-12-04', lat: 38.695, lng: 35.53, ag: 1,
    imgs: ['liv3', 'kit2', 'liv2', 'bed'].map(IMG), head: 'Üniversiteye yakın sıfır binada krediye uygun 2+1',
    feats: ['Sıfır bina', 'Krediye uygun', 'Üniversiteye yakın'], ozel: ['Asansör', 'Kapalı otopark', 'Ankastre mutfak'] }),
  L({ id: 1101, title: "Sahabiye'de Eşyalı Kiralık 1+1 Daire", d: 'kiralik', t: 'daire', sub: 'Daire', ilce: 'Kocasinan', mah: 'Sahabiye', m2: 65, net: 55, oda: '1+1', price: 14500, kat: '2. Kat', katlar: 5, yas: 10, isinma: 'Doğalgaz (Kombi)', durum: 'Eşyalı', tapu: 'Kat Mülkiyetli Tapu', date: '2026-12-06', lat: 38.727, lng: 35.485, ag: 1,
    imgs: ['liv2', 'kit1', 'bed'].map(IMG), head: 'Şehir merkezinde tramvaya yakın eşyalı 1+1',
    feats: ['Eşyalı', 'Tramvaya 2 dk', 'Merkezi konum'], ozel: ['Beyaz eşyalı', 'İnternet altyapısı'] }),
  L({ id: 1102, title: 'Erciyesevler Site İçerisinde Kiralık 3+1 Daire', d: 'kiralik', t: 'daire', sub: 'Daire', ilce: 'Kocasinan', mah: 'Erciyesevler', m2: 150, net: 130, oda: '3+1', price: 18000, kat: '4. Kat', katlar: 8, yas: 5, isinma: 'Doğalgaz (Kombi)', durum: 'Boş', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-30', lat: 38.735, lng: 35.495, ag: 2,
    imgs: ['liv1', 'liv4', 'kit2', 'bed'].map(IMG), head: 'Havuzlu site içerisinde 3+1 kiralık daire',
    feats: ['Site içinde', 'Havuz', '7/24 güvenlik'], ozel: ['Ebeveyn banyosu', 'Ankastre mutfak', 'Otopark'] }),
  L({ id: 1103, title: "Alpaslan'da Plaza Katında Kiralık 120 m² Ofis", d: 'kiralik', t: 'isyeri', sub: 'Ofis', ilce: 'Melikgazi', mah: 'Alpaslan', m2: 120, net: 105, oda: '4 Bölüm', price: 25000, kat: '6. Kat', katlar: 12, yas: 7, isinma: 'Merkezi Sistem', durum: 'Boş', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-22', lat: 38.72, lng: 35.5, ag: 1,
    imgs: ['off1', 'off2', 'city'].map(IMG), head: 'Prestijli plazada toplantı odalı ofis',
    feats: ['Plaza', 'Toplantı odası', 'Resepsiyon'], ozel: ['Jeneratör', 'Otopark'] }),
  L({ id: 1104, title: 'Mithatpaşa Cadde Üzeri Kiralık Vitrinli Dükkan 85 m²', d: 'kiralik', t: 'isyeri', sub: 'Dükkan', ilce: 'Kocasinan', mah: 'Mithatpaşa', m2: 85, net: 80, oda: '1 Bölüm', price: 32000, kat: 'Giriş Kat', katlar: 5, yas: 12, isinma: 'Klima', durum: 'Boş', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-15', lat: 38.723, lng: 35.48, ag: 2,
    imgs: ['shop', 'city'].map(IMG), head: 'Yoğun yaya trafiğinde geniş vitrinli dükkan',
    feats: ['Cadde üzeri', 'Geniş vitrin', 'Depolu'], ozel: ['Yüksek tavan', 'WC'] }),
  L({ id: 1105, title: "Sahabiye'de Kiracılı Satılık Dükkan 60 m²", d: 'satilik', t: 'isyeri', sub: 'Dükkan', ilce: 'Kocasinan', mah: 'Sahabiye', m2: 60, net: 55, oda: '1 Bölüm', price: 2950000, kat: 'Giriş Kat', katlar: 6, yas: 15, isinma: 'Klima', durum: 'Kiracılı', tapu: 'Kat Mülkiyetli Tapu', date: '2026-11-08', lat: 38.726, lng: 35.487, ag: 1,
    imgs: ['shop', 'city'].map(IMG), head: 'Düzenli kira getirili, kiracılı satılık dükkan',
    feats: ['Kiracılı', 'Cadde üzeri'], ozel: ['Yatırımlık', 'Düzenli kira geliri'] }),
  L({ id: 1106, title: 'İncesu Yol Kenarı Kiralık Arsa 2.000 m²', d: 'kiralik', t: 'arsa', sub: 'Ticari Arsa', ilce: 'İncesu', mah: 'Yeni', m2: 2000, price: 12000, durum: '—', tapu: 'Müstakil Tapu', date: '2026-11-05', lat: 38.63, lng: 35.18, ag: 2,
    imgs: ['field1', 'mount'].map(IMG), imar: 'Ticari', ada: '87 / 3', head: 'Ana yol kenarında depolama ve otoparka uygun arsa',
    feats: ['Yol kenarı', 'Düz zemin'], ozel: ['Depolamaya uygun', 'Otoparka uygun'] })
];

const posts: Post[] = [
  { id: 1, slug: 'kayseride-ev-nasil-satilir', img: IMG('sign'), date: '2026-11-26', published: true, title: "Kayseri'de Ev Nasıl Satılır?", ex: 'Doğru fiyat, iyi hazırlık ve etkili tanıtımla evinizi daha kısa sürede satmanın adımları.',
    body: "Ev satışı; doğru fiyatlama, evin satışa hazırlanması ve etkili tanıtım olmak üzere üç temel adımdan oluşur. Bu adımlardan biri eksik kaldığında satış süresi uzar.\n\n## 1. Doğru fiyatı belirleyin\n\nBölgedeki benzer evlerin gerçekleşen satış fiyatlarına bakın. İlan fiyatları her zaman gerçek değeri yansıtmaz.\n\n## 2. Evi satışa hazırlayın\n\n- Küçük onarımları tamamlayın\n- Eşyaları sadeleştirin\n- Gün ışığında profesyonel fotoğraf çektirin\n\n## 3. Doğru kanallarda tanıtın\n\nPortallar, sosyal medya ve mevcut alıcı ağı birlikte kullanıldığında ilan çok daha fazla kişiye ulaşır." },
  { id: 2, slug: 'evimin-degeri-ne-kadar', img: IMG('liv2'), date: '2026-11-20', published: true, title: 'Evimin Değeri Ne Kadar? Değerlemede 6 Kriter', ex: 'Konum, bina yaşı, kat, cephe, metrekare ve emsal satışlar değeri nasıl etkiler?',
    body: "Bir evin değeri tek bir rakamdan çok, birçok kriterin birlikte değerlendirilmesiyle ortaya çıkar.\n\n1. Konum ve ulaşım\n2. Bina yaşı ve yapı kalitesi\n3. Bulunduğu kat ve cephe\n4. Net / brüt metrekare\n5. Site ve sosyal imkânlar\n6. Bölgedeki emsal satışlar\n\nÜcretsiz değerleme talebiniz için bizimle iletişime geçebilirsiniz." },
  { id: 3, slug: 'tapu-sureci-rehberi', img: IMG('deal'), date: '2026-11-14', published: true, title: 'Tapu Devrinde Bilinmesi Gereken 5 Adım', ex: 'Başvuru, belge kontrolü, harç ödemesi ve imza günü: tapu sürecini adım adım özetledik.',
    body: "Tapu devri; başvuru, ödeme ve imza aşamalarından oluşur. Güncel harç oranlarını ve belge listesini işlem öncesinde resmi kaynaklardan kontrol edin.\n\n- Tapu kaydı, şerh ve ipotek kontrolü\n- Zorunlu deprem sigortası (DASK)\n- Online başvuru ve randevu\n- Harç ve döner sermaye ödemesi\n- İmza ve devir" },
  { id: 4, slug: 'kira-sozlesmesi', img: IMG('kit1'), date: '2026-11-08', published: true, title: 'Kira Sözleşmesinde Dikkat Edilecekler', ex: 'Depozito, demirbaş listesi ve teslim tutanağı neden bu kadar önemli?',
    body: "İyi hazırlanmış bir kira sözleşmesi hem kiracıyı hem ev sahibini korur.\n\n- Depozito tutarı ve iade koşulları\n- Demirbaş ve eşya listesi\n- Aidat ve masrafların kime ait olduğu\n- Teslim ve tahliye tutanağı (fotoğraflı)" },
  { id: 5, slug: 'talas-emlak-rehberi', img: IMG('ext1'), date: '2026-11-01', published: true, title: 'Talas Emlak Rehberi: Hangi Mahalle Kime Uygun?', ex: 'Üniversiteye yakınlık, aile yaşamı ve yatırım açısından Talas mahallelerine kısa bir bakış.',
    body: "Talas; öğrenci kiralamalarından villa yaşamına kadar farklı ihtiyaçlara hitap eden mahallelere sahiptir.\n\n- Kiranardı: Üniversiteye yakın, kira getirisi yüksek\n- Mevlana: Villa ve müstakil yaşam\n- Harman: Sakin, bahçeli konutlar" },
  { id: 6, slug: 'yatirimlik-arsa', img: IMG('field1'), date: '2026-10-25', published: true, title: 'Yatırımlık Arsa Alırken 5 Kontrol', ex: 'İmar durumu, yola cephe, hisse yapısı ve altyapı: arsa alırken nelere bakmalı?',
    body: "Arsa yatırımında en önemli konu, arsanın bugünkü ve gelecekteki kullanım hakkıdır.\n\n1. İmar durumu ve emsal\n2. Hisseli / müstakil tapu\n3. Yola cephe ve ulaşım\n4. Elektrik, su, kanalizasyon altyapısı\n5. Bölgedeki planlanan projeler" }
];

const content: Content = {
  home: {
    slides: [
      { img: IMG('keys'), text: 'Doğru fiyat,\nEtkin tanıtım, **Hızlı satış**' },
      { img: IMG('ext4'), text: 'Hayalinizdeki eve\n**bir adım** daha yakınsınız' },
      { img: IMG('city'), text: "Kayseri'nin her bölgesinde\n**güvenilir danışmanlık**" }
    ],
    slideInterval: 6,
    tiles: [
      { icon: 'h-search', label: 'Satılık\nArıyorum', href: '/ilanlar?d=satilik' },
      { icon: 'h-key', label: 'Kiralık\nArıyorum', href: '/ilanlar?d=kiralik' },
      { icon: 'h-hand', label: 'Satmak\nİstiyorum', href: '/iletisim?konu=sat' },
      { icon: 'h-sign', label: 'Kiraya\nVeriyorum', href: '/iletisim?konu=kira' }
    ],
    choiceLabel: 'Seçiminizi yapın',
    intro: {
      title: 'Kayseri **Emlak**',
      text: 'Kayseri emlak ve gayrimenkul rehberi: Ev almak, satmak ve yatırım yapmak isteyenler için bölge bilgileri, fiyat analizleri ve güncel ilanlar.',
      linkLabel: 'Devamını oku', linkHref: '/kurumsal'
    },
    pagesTitle: 'Öne Çıkan **Sayfalar**',
    pagesButton: 'Tümünü Gör', pagesButtonHref: '/sektorden',
    featuredPages: [
      { label: "Kayseri'de Ev Satmak | Ücretsiz Satış Analizi", href: '/sektorden/kayseride-ev-nasil-satilir' },
      { label: 'Kocasinan Satılık Daireler', href: '/ilanlar?d=satilik&t=daire&ilce=Kocasinan' },
      { label: 'Talas Satılık Daireler', href: '/ilanlar?d=satilik&t=daire&ilce=Talas' },
      { label: "Kayseri'de Evimin Değeri Ne Kadar? Ücretsiz Değerleme", href: '/degerleme' },
      { label: 'Tapu Devrinde Bilinmesi Gereken 5 Adım', href: '/sektorden/tapu-sureci-rehberi' },
      { label: 'Kayseri Kiralık Daireler', href: '/ilanlar?d=kiralik&t=daire' },
      { label: 'Yatırımlık Arsa ve Tarlalar', href: '/ilanlar?d=satilik&t=arsa' },
      { label: 'Talas Emlak Rehberi', href: '/sektorden/talas-emlak-rehberi' }
    ],
    featuredTitle: 'Öne Çıkan **İlanlar**',
    featuredCount: 8,
    newsTitle: 'Sektörden **Bilgiler**',
    servicesTitle: 'Gayrimenkul **Hizmetlerimiz**',
    services: ['Emlak Alım Satım ve Kiralama', 'Gayrimenkul Değerleme ve Fiyat Analizi', 'Emlak Pazarlama', 'Yatırım Danışmanlığı', 'Emlak Yönetimi', 'Tapu ve Hukuki Süreç Desteği'],
    servicesLinkLabel: 'Tümünü Listele', servicesLinkHref: '/kurumsal'
  },
  kurumsal: {
    bandTitle: '{marka} Hakkımızda',
    hero: {
      pill: "Kayseri'nin güvenilir emlak ofisi",
      title: '18 Yılı Aşkın Tecrübeyle\n**Güvenle Satış**',
      text: "{marka}; Kayseri'de mülk sahiplerinin evini doğru fiyata, güvenle ve hızla satması için kurulmuş, satıcı odaklı bir gayrimenkul danışmanlık ofisidir.",
      stats: [
        { value: '18', suffix: '+ Yıl', label: 'Kayseri Tecrübesi' },
        { value: '30', suffix: ' Gün', label: 'Ortalama Satış Süresi' },
        { value: '1250', suffix: '+', label: 'Tamamlanan İşlem' },
        { value: '0000000', suffix: '', label: 'Yetki Belge No', noCount: true }
      ]
    },
    about: {
      pill: '{marka} kimdir?',
      title: 'Kayseri Emlak Piyasasında Güvenilir Bir İsim',
      text: "**{marka}**, 18 yılı aşkın süredir Kayseri gayrimenkul sektöründe güven, şeffaflık ve doğru fiyatlandırma ilkeleriyle hizmet veren bir danışmanlık ofisidir. Sadece aracılık sunmuyor; mülk sahiplerinin gayrimenkullerini doğru stratejiyle pazarlıyor, satış sürecini profesyonel şekilde yönetiyoruz.\n\nHer portföyü kendi mülkümüz gibi değerlendiriyor, doğru fiyatlandırma ve etkili pazarlama ile satış sürecini en sağlıklı şekilde yönetiyoruz. İlkemiz değişmedi: **Doğru fiyat, güvenli satış, şeffaf süreç.**",
      boxPill: 'Farkımız',
      boxTitle: 'Neden Satıcı Odaklıyız?',
      boxText: 'Bir gayrimenkulü satmak, sadece ilan vermek değildir. Başarılı satış; doğru fiyatlandırma, güçlü pazarlama ve doğru alıcıya ulaşma ile mümkündür. {marka} olarak **önceliğimiz mülk sahibidir** — yıllar içinde oluşturduğumuz alıcı ağını evinizi daha hızlı ve değerinde satmak için kullanıyoruz.'
    },
    why: {
      pill: 'Mülkünüz bizimle neden daha değerli?',
      title: 'Portföyümüze Aldığımız Her Mülk İçin',
      cards: [
        { emoji: '📊', title: 'Veriye Dayalı Ücretsiz Ekspertiz', text: 'Mülkünüzün değerini tahminle değil; bölgesel emsal satışlar, güncel piyasa verileri ve konum analiziyle belirliyoruz.' },
        { emoji: '🎯', title: 'Hedef Odaklı Pazarlama', text: 'Evinizi yalnızca ilan sitelerine yüklemekle yetinmiyor; dijital platformlar ve aktif alıcı ağımızla doğru kitleye ulaştırıyoruz.' },
        { emoji: '🤝', title: 'Yıllara Dayanan Güven Ağı', text: "Kayseri'de kurduğumuz güçlü alıcı ve yatırımcı ağı sayesinde portföylerimiz daha hızlı alıcı buluyor." },
        { emoji: '🔒', title: 'Şeffaf ve Güvenli Süreç', text: 'Kapora aşamasından tapu devrine kadar tüm süreçleri titizlikle yönetiyor, her adımda bilgilendiriyoruz.' },
        { emoji: '📸', title: 'Profesyonel Tanıtım', text: 'Gün ışığında profesyonel fotoğraf ve video çekimiyle ilanınızı rakiplerinden ayırıyoruz.' },
        { emoji: '📄', title: 'Belge ve Tapu Desteği', text: 'Tapu, DASK, iskan ve diğer belgelerin kontrolünde baştan sona yanınızdayız.' }
      ]
    },
    regions: {
      pill: 'Yerel uzmanlık',
      title: 'Hizmet Bölgelerimiz',
      text: "Kayseri'nin merkez ve çevre ilçelerinde, bölgeyi yakından tanıyan danışmanlarımızla hizmet veriyoruz.",
      items: [
        { name: 'Kocasinan', text: 'Kayseri merkezi, yoğun konut talebi', href: '/ilanlar?ilce=Kocasinan' },
        { name: 'Melikgazi', text: 'Gelişmiş, aktif alım-satım', href: '/ilanlar?ilce=Melikgazi' },
        { name: 'Talas', text: 'Prestijli konutlar, yüksek talep', href: '/ilanlar?ilce=Talas' },
        { name: 'Hacılar', text: 'Gelişen bölge, uygun fiyat', href: '/ilanlar?ilce=Hac%C4%B1lar' },
        { name: 'İncesu', text: 'Yatırımlık arsa ve tarla', href: '/ilanlar?ilce=%C4%B0ncesu' },
        { name: 'Erkilet', text: 'Tarla ve hobi bahçesi', href: '/ilanlar?q=Erkilet' },
        { name: 'Bahçelievler', text: 'Aileler için sakin yaşam', href: '/ilanlar?q=Bah%C3%A7elievler' },
        { name: 'Köşk', text: 'Merkeze yakın, nitelikli konut', href: '/ilanlar?q=K%C3%B6%C5%9Fk' }
      ]
    },
    vm: {
      pill: 'Yaklaşımımız',
      title: 'Vizyonumuz ve Misyonumuz',
      visionLabel: 'Vizyon',
      vision: 'Kayseri emlak sektörünü geleneksel yöntemlerin ötesine taşıyarak; veri analizi ve şeffaf danışmanlık anlayışıyla bölgenin en güvenilir gayrimenkul ofisi olmak.',
      missionLabel: 'Misyon',
      mission: 'Mülk sahiplerinin gayrimenkullerini doğru fiyat, doğru alıcı ve güvenli satış süreciyle değerlendirmelerine yardımcı olmak; her işlemde şeffaf, kayıtlı ve güvenilir bir ticaret ortamı sunmak.'
    },
    faq: {
      pill: 'Sık sorulan sorular',
      title: '{marka} Hakkında',
      items: [
        { q: '{marka} kaç yıldır hizmet veriyor?', a: "18 yılı aşkın süredir Kayseri'de gayrimenkul danışmanlığı hizmeti veriyoruz." },
        { q: 'Resmi yetki belgeniz var mı?', a: 'Evet. Taşınmaz Ticareti Yetki Belgemiz ile faaliyet gösteriyoruz; belge numaramız Resmi Bilgiler bölümünde yer alır.' },
        { q: 'Hangi bölgelerde çalışıyorsunuz?', a: "Kocasinan, Melikgazi, Talas başta olmak üzere Kayseri'nin tüm ilçelerinde hizmet veriyoruz." },
        { q: 'Değerleme ücretli mi?', a: 'Satış veya kiralama için portföyümüze almak istediğimiz mülklerde ön değerleme ücretsizdir.' },
        { q: 'Yurt dışındayım, evimi satabilir miyim?', a: 'Evet. WhatsApp üzerinden görüşerek vekaletle tapu devrine kadar tüm süreci uzaktan yönetebiliyoruz.' }
      ]
    },
    kunye: {
      title: 'Resmi Bilgiler',
      rows: [
        { k: 'Firma', v: '{marka}' },
        { k: 'Yetki Belgesi No', v: '0000000' },
        { k: 'Adres', v: 'Örnek Mah. Gayrimenkul Cad. No:12/A Kocasinan / Kayseri' },
        { k: 'Telefon', v: '0555 000 00 00' },
        { k: 'Çalışma Saatleri', v: 'Her gün 09:00 – 20:00' }
      ]
    },
    cta: {
      title: 'Mülkünüzü Satmayı mı **Düşünüyorsunuz?**',
      text: "Kayseri'de evinizi doğru fiyatla, güvenli ve hızlı satmak için profesyonel destek alın. Evinizin güncel piyasa değerini öğrenin.",
      btn1Label: 'Ücretsiz Değerleme', btn1Href: '/degerleme',
      btn2Label: 'Bize Ulaşın', btn2Href: '/iletisim'
    }
  },
  ilanlar: {
    titleAll: 'Gayrimenkul Ara',
    titleFiltered: '{sehir} {baslik} İlanları',
    resultText: '**{bolge}** ilanlarında {adet} adet ilan bulundu.',
    alert: "{domain}'de en güncel **{bolge}** ilanlarını sizin için listeledik. Tüm ilanları inceleyebilir ve karşılaştırabilirsiniz.",
    seoTitle: "{bolge}'de Satılık ve Kiralık Emlak İlanları - {site}",
    seoText: '{bolge}; tarihi dokusu, gelişen konut projeleri ve güçlü ticari yapısıyla yatırım ve yaşam için öne çıkan bölgelerden biridir. {site} olarak bölgedeki satılık ve kiralık daire, işyeri ve arsa ilanlarını yerinde inceliyor, doğru fiyat bilgisiyle sizlere sunuyoruz.',
    perPage: 8,
    emptyText: 'Aradığınız kriterlere uygun ilan bulunamadı.'
  },
  ilan: {
    contactLine: 'Detaylı bilgi ve randevu için:',
    videoTitle: 'Video Tur',
    videoText: 'Bu ilan için video tur talep edebilirsiniz.',
    recentTitle: 'En Son Gezdiklerim',
    similarTitle: 'Benzer **İlanlar**'
  },
  sektorden: {
    bandTitle: 'Kayseri Emlak Blogu | Ev ve Arsa Satışında Uzman Rehber',
    asideTitle: 'Diğer Yazılar',
    ctaLabel: 'Ücretsiz Danışmanlık Alın', ctaHref: '/iletisim'
  },
  degerleme: {
    bandTitle: 'Kayseri Gayrimenkul Değerleme',
    body: "### Kayseri Gayrimenkul Değerleme – {marka}\n\n{marka}, satılık ve kiralık fiyat araştırmalarında uzun yıllardır müşterilerinin yanında olan uzman bir firmadır. Amacımız, müşterilerimizin ihtiyaçlarını en iyi şekilde karşılamak ve doğru fiyat bilgisine ulaşmalarını sağlamaktır.\n\nSatılık ve kiralık fiyat araştırmaları, gayrimenkul satın almak veya kiralamak isteyen kişiler için oldukça önemlidir. Bu araştırmalar sayesinde müşteriler doğru fiyata gayrimenkul alım-satım veya kiralama işlemini güvenle gerçekleştirebilir.\n\n1. Gayrimenkul Değerleme Neden Önemlidir?\n2. Kayseri'de Konut Değerleme\n3. Kayseri'de Ticari Gayrimenkul Değerleme\n4. Kayseri'de Arsa Değerleme\n\n### 1. Gayrimenkul Değerleme Neden Önemlidir?\n\nDeğerleme; bir gayrimenkulün piyasa değerinin belirlendiği süreçtir. Satış, kiralama, kredi ve miras paylaşımı gibi birçok işlemde doğru karar vermenin temelidir. Değer olduğundan düşük belirlenirse satıcı zarar eder; yüksek belirlenirse ilan uzun süre alıcı bulamaz.\n\n- Gayrimenkulün değerini doğru belirlemek\n- Satış veya kiralama süresini kısaltmak\n- Alıcı ile satıcı arasında güven oluşturmak\n\n### 2. Kayseri'de Konut Değerleme\n\nKonum, bina yaşı, kat, cephe, metrekare ve sosyal donatılar ile bölgedeki gerçekleşmiş emsal satışlar birlikte değerlendirilir.\n\n### 3. Kayseri'de Ticari Gayrimenkul Değerleme\n\nDükkan, ofis ve depo gibi ticari mülklerde yaya trafiği, cephe uzunluğu ve kira getirisi değerin belirlenmesinde öne çıkar.\n\n### 4. Kayseri'de Arsa Değerleme\n\nİmar durumu, emsal, yola cephe ve altyapı durumu arsa değerinin temel belirleyicileridir.",
    formTitle: 'Ücretsiz Ön Değerleme',
    formText: 'Bilgileri girin, tahmini değer aralığını hemen görün.',
    buttonLabel: 'Değeri Hesapla',
    resultLabel: 'Tahmini Değer Aralığı',
    resultNote: 'Örnek verilerle hesaplanmıştır; kesin değer için ekspertiz gerekir.',
    ctaLabel: 'Ekspertiz Randevusu Al', ctaHref: '/iletisim?konu=degerleme',
    spread: 7,
    ageFactor: 1.4,
    minAgeFactor: 62,
    types: [{ label: 'Daire', k: 1 }, { label: 'Villa / Müstakil', k: 1.35 }, { label: 'İşyeri', k: 1.2 }],
    floors: [{ label: 'Ara Kat', k: 1 }, { label: 'Zemin / Giriş', k: 0.93 }, { label: 'En Üst Kat', k: 0.96 }]
  },
  iletisim: {
    bandTitle: 'İletişim',
    infoTitle: '{marka}',
    formTitle: 'İletişim Formu',
    successText: 'Mesajınız alındı, en kısa sürede dönüş yapacağız.',
    topics: [
      { key: 'sat', text: 'Evimi satmak istiyorum.' },
      { key: 'kira', text: 'Mülkümü kiraya vermek istiyorum.' },
      { key: 'degerleme', text: 'Mülküm için ekspertiz randevusu almak istiyorum.' }
    ],
    kvkkLabel: 'KVKK Aydınlatma Metnini',
    kvkkTitle: 'KVKK Aydınlatma Metni',
    kvkkText: "Bu metin örnek şablondur; yayına almadan önce yönetici panelinden güncelleyin.\n\n6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında, iletişim formu aracılığıyla paylaştığınız ad, soyad, telefon ve e-posta bilgileriniz yalnızca talebinize dönüş yapmak amacıyla işlenir ve üçüncü kişilerle paylaşılmaz.",
    messageModalTitle: 'Mesaj Gönder',
    messageModalText: 'Danışmanımız en kısa sürede size dönüş yapacaktır.',
    messageSuccess: 'Mesajınız danışmanımıza iletildi.'
  }
};

const DEFAULTS = { theme, settings, locations, agents, listings, posts, content };
export type Defaults = typeof DEFAULTS;
export default DEFAULTS;
