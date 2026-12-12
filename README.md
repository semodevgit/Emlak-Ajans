# Emlak Ajans

Emlak ofisleri için site ve yönetici paneli. Tek kod tabanından her müşteriye ayrı bir Vercel projesi açılır. Veriler, ayrı repodaki **[Emlak-Veritabani](https://github.com/semodevgit/Emlak-Veritabani)** API'si üzerinden Supabase'de, her site için yalıtılmış olarak tutulur.

```
 Ziyaretçi ──▶ müşteri-a.vercel.app ─┐                     ┌─▶ Supabase Postgres  (site_id ile ayrılmış)
 Ziyaretçi ──▶ müşteri-b.vercel.app ─┼─▶ Emlak-Veritabani ─┤
 Ziyaretçi ──▶ müşteri-c.vercel.app ─┘   (anahtar → site)  └─▶ Supabase Storage   (media/<site_id>/…)
        │                                                              ▲
        └────────────── görseller doğrudan CDN'den ────────────────────┘
```

- **Yalıtım:** Her sitenin kendi `DATA_API_KEY` anahtarı vardır. API, site kimliğini istekten değil anahtardan çözer. Bir site başka bir sitenin verisine, mesajına ya da görseline erişemez.
- **Görseller:** Panel, görseli tarayıcıdan **doğrudan** Supabase Storage'a yükler (imzalı adresle). Ziyaretçi de görseli doğrudan CDN'den alır (1 yıl önbellek). Görseller hiçbir sunucu fonksiyonunun içinden geçmez; 15 site aynı anda çalışsa da görseller hiçbir sunucuyu beklemez.
- **Hız:** Sayfa verisi sunucuda kısa süre (5 sn) önbelleğe alınır, Vercel CDN'i de 10 sn saklar. Sitede yapılan değişiklik ziyaretçilere en geç ~15 saniyede yansır. Panelden "Siteyi Gör" ile açınca değişiklik hemen görünür.

## Yerelde çalıştırma

```bash
npm install
npm start            # http://localhost:3000  ·  panel: /yonetici
```

`.env` yoksa site **yerel modda** çalışır: veriler `data/*.json`, görseller `public/uploads/` içinde durur. Supabase'e bağlanmak için `.env.example` dosyasını `.env` olarak kopyalayıp `DATA_API_URL` ve `DATA_API_KEY` değerlerini girin.

## Yeni müşteri teslimi (adım adım)

> Ön koşul: Emlak-Veritabani bir kez kurulmuş olmalı (onun README'sine bakın).

1. **Siteyi veritabanında oluşturun** (Emlak-Veritabani klasöründe):
   ```bash
   npm run create-site -- yildiz-emlak "Yıldız Emlak"
   ```
   Çıktıdaki `DATA_API_URL` ve `DATA_API_KEY` değerlerini kopyalayın. Anahtar yalnızca bir kez gösterilir.
2. **Vercel'de yeni proje açın:** *Add New → Project → Emlak-Ajans* reposunu seçin. Ayarları değiştirmeyin; `vercel.json` gerekenleri ayarlar.
3. **Ortam değişkenlerini girin** (*Settings → Environment Variables*):

   | Değişken | Değer |
   | --- | --- |
   | `DATA_API_URL` | 1. adımdaki adres |
   | `DATA_API_KEY` | 1. adımdaki anahtar |
   | `SESSION_SECRET` | Uzun rastgele bir metin |
   | `ADMIN_EMAIL` | Müşterinin panel e-postası |
   | `ADMIN_PASSWORD` | İlk şifre (müşteri panelden değiştirir) |

4. **Deploy edin.** İlk açılışta site varsayılan içerikle kendini kurar.
5. **Teslim edin:** müşteri `/yonetici` adresinden girer, **Marka Bilgileri** sayfasından ad, şehir, logo ve iletişim bilgilerini bir kez doldurur. Tüm sayfalar güncellenir.
6. Alan adı: Vercel projesinde *Settings → Domains*.

`ADMIN_EMAIL` ve `ADMIN_PASSWORD` yalnızca ilk kurulumda kullanılır. Sonrasında şifre panelde, veritabanında şifrelenmiş (scrypt) olarak durur.

### Demo sitesi (müşteri adayları için)

Sadece `DEMO=1` girip deploy edin, veritabanı gerekmez. Panel çalışır ama hiçbir değişiklik kaydedilmez. Giriş bilgileri giriş ekranında görünür.

### Mevcut yerel veriyi Supabase'e taşımak

Yerel panelde **Yedekleme → Yedeği İndir**, yeni sitenin panelinde **Yedekten Geri Yükle**. Yerel görseller (`/uploads/...`) taşınmaz; bunları yeni panelden tekrar yükleyin.

## Marka bilgileri ve değişkenler

Marka ile ilgili her şey panelin en üstündeki **Marka Bilgileri** sayfasındadır. Sayfa metinlerinde marka adını elle yazmak yerine değişken kullanın:

| Değişken | Karşılığı |
| --- | --- |
| `{marka}` | Marka adı |
| `{sehir}` | Şehir |
| `{alanadi}` | Alan adı |
| `{telefon}` · `{eposta}` · `{whatsapp}` · `{adres}` | İletişim bilgileri |

Eski kurulumlar ilk açılışta otomatik dönüştürülür: içerikte düz yazılmış marka adı `{marka}`, eksiz şehir adı `{sehir}` olur. "Kayseri'de" gibi **ekli** kullanımlar, Türkçe ek uyumu bozulmasın diye dönüştürülmez. Şehir değiştirildiğinde panel bu yerleri listeler.

## Klasör yapısı

| Yol | İçerik |
| --- | --- |
| `app.js` | Express uygulaması: sayfalar, API, oturum, yükleme |
| `api/index.js` | Vercel giriş noktası |
| `server.js` | Yerel çalıştırma |
| `lib/store/` | Depolama: `remote.js` (Emlak-Veritabani) · `file.js` (yerel JSON) |
| `lib/brand.js` | Marka değişkenleri |
| `lib/session.js` | İmzalı, durumsuz yönetici oturumu |
| `lib/defaults.js` | Yeni sitenin ilk içeriği |
| `views/` | Site ve panel HTML şablonları |
| `public/` | CSS/JS ve örnek görseller (Vercel CDN'den sunulur) |
| `vercel.json` | Yönlendirme, bölge (fra1), önbellek başlıkları |

## Bilinen sınırlar

- Form ve giriş hız sınırlayıcısı sunucusuz ortamda örnek başınadır, yani kaba bir korumadır. Bot koruması için ek olarak bal küpü alanı var.
- Çıkış yapınca çerez silinir. Ama imzalı oturumlar sunucuda iptal edilemez: başka cihazdaki oturumları kapatmanın yolu şifreyi değiştirmektir.
