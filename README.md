# Emlak Ajans

Emlak ofisleri için site ve yönetici paneli. Tek kod tabanından her müşteriye ayrı bir Vercel projesi açılır. Veriler, ayrı repodaki **[Emlak-Veritabani](https://github.com/semodevgit/Emlak-Veritabani)** API'si üzerinden Supabase'de, her site için yalıtılmış olarak tutulur.

```
 Ziyaretçi ──▶ müşteri-a.vercel.app ─┐                     ┌─▶ Supabase Postgres  (site_id ile ayrılmış)
 Ziyaretçi ──▶ müşteri-b.vercel.app ─┼─▶ Emlak-Veritabani ─┤
 Ziyaretçi ──▶ müşteri-c.vercel.app ─┘   (proje → site)    └─▶ Cloudflare R2 (görseller, media/<site_id>/…)
        │                                                              ▲
        └────────────── görseller doğrudan CDN'den ────────────────────┘
```

- **Sıfır ayar:** Veritabanı adresi koda gömülüdür. Site, Vercel'in her projeye otomatik verdiği imzalı kimlikle (OIDC) veritabanına bağlanır. İlk açılışta veritabanında kendine ait siteyi kendisi açar. Anahtar üretmek, komut çalıştırmak gerekmez.
- **Yalıtım:** Her Vercel projesi ayrı bir sitedir. API, site kimliğini istekten değil Vercel'in imzalı kimliğinden çözer. Yalnızca sizin Vercel hesabınızdaki projeler kabul edilir. Bir site başka bir sitenin verisine, mesajına ya da görseline erişemez.
- **Görseller:** Panel her fotoğrafı yüklemeden önce tarayıcıda sıkıştırır (WebP, 1920 / 1024 / 512 px üç boyut; 5–6 MB'lık telefon fotoğrafı ≈ 250 / 90 / 25 KB) ve **doğrudan** görsel deposuna yükler (imzalı adresle): Cloudflare R2 (indirme trafiği ücretsiz), R2 kurulmadıysa Supabase Storage. Site her yerde ekrana yeten en küçük boyutu indirir; telefonda büyük boyut hiç inmez. Eski, sıkıştırılmamış görseller için Medya sayfasında **"eski görselleri optimize et"**, R2'ye geçmeden önce Supabase'e yüklenmiş görseller için **"görselleri yeni depoya taşı"** düğmesi vardır: tek tıkla taşır, sitedeki adresleri günceller, eski dosyaları siler. Ziyaretçi de görseli doğrudan CDN'den alır (1 yıl önbellek). Görseller hiçbir sunucu fonksiyonunun içinden geçmez; 15 site aynı anda çalışsa da görseller hiçbir sunucuyu beklemez.
- **Anında açılış:** Siteye ikinci kez gelen ziyaretçi sayfayı tarayıcı önbelleğinden (service worker) ağı beklemeden görür; güncel sürüm arkada kontrol edilir, değişiklik varsa sayfa kendiliğinden yenilenir. Görseller bir kez iner, yalnızca yeni görseller indirilir. Ziyaretçinin sıradaki adımda göreceği görseller (üstüne gelinen ilanın galerisi, galerideki sıradaki fotoğraf) boşta iken önceden indirilir.
- **Hız:** Sayfa verisi sunucuda kısa süre (5 sn) önbelleğe alınır, Vercel CDN'i de 10 sn saklar. Sitede yapılan değişiklik ziyaretçilere en geç ~15 saniyede yansır. Panelden "Siteyi Gör" ile açınca değişiklik hemen görünür.

## Yerelde çalıştırma

```bash
npm install
npm start            # http://localhost:3000  ·  panel: /yonetici
```

Bilgisayarda site **yerel modda** çalışır: veriler `data/*.json`, görseller `public/uploads/` içinde durur.

## Yeni müşteri teslimi

1. Vercel'de **Add New → Project → Emlak-Ajans** reposunu seçin.
2. **Environment Variables** kısmına yalnızca iki değer girin:

   | Değişken | Değer |
   | --- | --- |
   | `ADMIN_EMAIL` | Müşterinin panel e-postası |
   | `ADMIN_PASSWORD` | Panel şifresi |

3. **Deploy**'a basın. Bitti.

Site ilk açılışta veritabanında kendine ait kaydı açar ve varsayılan içerikle kurulur. Müşteri `/yonetici` adresinden girer, **Marka Bilgileri** sayfasından ad, şehir, logo ve iletişim bilgilerini doldurur. Alan adı için Vercel projesinde *Settings → Domains*.

**Şifre:** Müşteri şifresini panelden değiştirebilir. Müşteri şifresini unutursa Vercel'de `ADMIN_EMAIL` / `ADMIN_PASSWORD` değerlerini değiştirip *Redeploy* yapın. Giriş bilgileri yeni değerlere döner, site içeriğine dokunulmaz.

### Ziyaretçi istatistikleri (Vercel Web Analytics)

Sitede Vercel Web Analytics kodu hazırdır. Her müşteri projesinde bir kez Vercel'de projenin **Analytics** sekmesinden **Enable**'a basın; istatistikler bir sonraki deploy'dan itibaren toplanır. Açılmadıysa site normal çalışır, yalnızca sayım yapılmaz.

- **Sayfalar** gerçek yol olarak görünür: `/ilan/1093`, `/ilanlar/satilik`, `/sektorden/<yazı>`, `/iletisim`…
- **Olaylar** (Vercel Pro planında görünür): `Form Gönderildi` (tür: iletisim / degerleme / ilan / video), `Telefon Tıklandı`, `WhatsApp Tıklandı` (hangi sayfadan).
- Yönetici paneli ve paneldeki "Siteyi Gör" önizlemesi sayılmaz. Çerez kullanılmaz, kişisel veri gönderilmez.
- Kapatmak için projeye `VERCEL_ANALYTICS=0` ekleyin.

### Demo sitesi (müşteri adayları için)

Sadece `DEMO=1` girip deploy edin, veritabanı gerekmez. Panel çalışır ama hiçbir değişiklik kaydedilmez. Giriş bilgileri giriş ekranında görünür.

### Mevcut yerel veriyi taşımak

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
| `lib/store/` | Depolama: `remote.js` (Emlak-Veritabani, adres `index.js` içinde) · `file.js` (yerel JSON) |
| `lib/brand.js` | Marka değişkenleri |
| `lib/session.js` | İmzalı, durumsuz yönetici oturumu |
| `lib/defaults.js` | Yeni sitenin ilk içeriği |
| `views/` | Site ve panel HTML şablonları |
| `public/` | CSS/JS ve örnek görseller (Vercel CDN'den sunulur) |
| `vercel.json` | Yönlendirme, bölge (fra1), önbellek başlıkları |

## Bilinen sınırlar

- Form ve giriş hız sınırlayıcısı sunucusuz ortamda örnek başınadır, yani kaba bir korumadır. Bot koruması için ek olarak bal küpü alanı var.
- Çıkış yapınca çerez silinir. Ama imzalı oturumlar sunucuda iptal edilemez: başka cihazdaki oturumları kapatmanın yolu şifreyi değiştirmektir.
- Vercel dışında bir sunucuda çalıştırmak isterseniz Vercel kimliği olmaz. Bu durumda Emlak-Veritabani'nde `npm run create-site` ile anahtar üretip `DATA_API_KEY` olarak girin.
