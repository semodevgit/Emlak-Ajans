/* Yan menü: [grup, [[yol, etiket, ikon]]] */
export const NAV: [group: string, items: [slug: string, label: string, icon: string][]][] = [
  ['Marka', [['marka', 'Marka Bilgileri', 'star']]],
  ['Genel', [['', 'Gösterge Paneli', 'dash'], ['mesajlar', 'Mesajlar', 'inbox']]],
  ['İçerik', [['ilanlar', 'İlanlar', 'house'], ['yazilar', 'Sektörden (Blog)', 'doc'], ['danismanlar', 'Danışmanlar', 'users']]],
  ['Sayfalar', [['anasayfa', 'Anasayfa', 'home'], ['kurumsal', 'Kurumsal', 'building'], ['ilan-sayfalari', 'İlan & Blog Sayfaları', 'list'], ['degerleme', 'Değerleme', 'calc'], ['iletisim', 'İletişim', 'phone']]],
  ['Site Yapısı', [['menu', 'Menü & Üst Bölüm', 'menu'], ['konumlar', 'İl / İlçe / Mahalle', 'pin'], ['tipler', 'Emlak Tipleri', 'tag'], ['medya', 'Medya Kütüphanesi', 'image']]],
  ['Ayarlar', [['genel', 'Genel Ayarlar', 'gear'], ['tema', 'Renkler & Tema', 'palette'], ['hesap', 'Hesap & Şifre', 'key'], ['yedek', 'Yedekleme', 'db']]]
];

export const MESSAGE_LABELS: Record<string, string> = {
  iletisim: 'İletişim Formu', ilan: 'İlan Mesajı', video: 'Video Tur Talebi', degerleme: 'Değerleme Talebi'
};
