# CLAUDE.md — Emlak Ajans (site + yönetici paneli)

Bu dosya, bu repoda çalışan Claude (ve insan geliştiriciler) için yol haritasıdır. Kod tabanının nasıl düşündüğünü, nereye dokunulacağını ve hangi kuralların kırılmaması gerektiğini anlatır. Değişiklik yapmadan önce ilgili bölümü okuyun.

---

## 1. Ürün ne?

Emlak ofisleri için **satılan, çok kiracılı** bir web sitesi. Tek kod tabanı; her müşteri için Vercel'de **ayrı bir proje** açılır. Her proje kendi alan adıyla, kendi verisiyle çalışır.

- **Ziyaretçi sitesi:** anasayfa, ilan listesi/detayı, kurumsal, blog ("Sektörden"), değerleme formu, iletişim.
- **Yönetici paneli:** `/yonetici` (ve `/yönetici`). İlanlar, yazılar, danışmanlar, sayfa içerikleri, menü, konumlar, ilan tipleri, medya, marka bilgileri, tema, hesap, yedekleme.
- **Veri:** Ayrı repodaki **Emlak-Veritabani** API'si (Supabase önünde aracı). Bkz. https://github.com/semodevgit/Emlak-Veritabani

İş modeli gereği iki şey kutsaldır:
1. **Kurulum sıfır ayarlı kalmalı.** Yeni müşteri = Vercel'de "Add New → Project → Emlak-Ajans" + yalnızca `ADMIN_EMAIL` ve `ADMIN_PASSWORD`. Yeni bir zorunlu ortam değişkeni, anahtar ya da elle komut **eklemeyin**. Gerekirse koda gömülü varsayılan + isteğe bağlı override kullanın.
2. **Siteler asla birbirinin verisine dokunamaz.** Site kimliği her zaman doğrulanmış kimlikten (Vercel OIDC ya da anahtar) çözülür, istek gövdesinden değil.

---

## 2. Mimari (tek bakışta)

```
Ziyaretçi ─▶ musteri-a.vercel.app ─┐                         ┌─▶ Supabase Postgres (site_id ile ayrık)
Ziyaretçi ─▶ musteri-b.vercel.app ─┼─▶ emlak-veritabani ──────┤
Ziyaretçi ─▶ musteri-c.vercel.app ─┘   (Vercel OIDC → site)   └─▶ Supabase Storage  (media/<site_id>/…)
      │                                                                  ▲
      └──────────── görseller doğrudan Storage CDN'inden ────────────────┘
```

- **Sunucu:** Express 5, tek dosya `app.js`. Vercel'de `api/index.js` bu uygulamayı dışa aktarır; `vercel.json` tüm istekleri `/api`'ye yeniden yazar. Statik dosyalar (`public/`) Vercel CDN'inden sunulur.
- **Sayfalar sunucuda üretilmez.** `views/site.html` ve `views/admin.html` kabuk şablonlardır. Sunucu `<!--HEAD-->` ve `<!--DATA-->` yer tutucularını doldurur, gerisi tarayıcıda (`public/assets/site.js`, `public/admin-assets/admin.js`) hash tabanlı yönlendirmeyle çizilir.
- **Veri belgesel (document) yapıdadır:** her site için `settings`, `content`, `locations`, `agents`, `listings`, `posts`, `admin` adlı JSON belgeleri + ayrı bir `messages` koleksiyonu.
- **Durumsuz:** sunucuda oturum tablosu yok (imzalı çerez), dosya yazılmaz (Vercel'de), örnekler arası paylaşılan bellek yok.

---

## 3. Klasör yapısı

| Yol | Ne işe yarar |
| --- | --- |
| `app.js` | Tüm Express uygulaması: veri katmanı, şablon, oturum, herkese açık API, yönetici API'si, DEMO, yükleme, yedekleme, hata sayfası. `module.exports = app` (+ `app.store`, `app.getDb`). |
| `server.js` | Yerel çalıştırıcı: `.env` varsa yükler, `PORT` (varsayılan 3000) dinler. |
| `api/index.js` | Vercel giriş noktası: `module.exports = require('../app')`. |
| `lib/store/index.js` | Depolama seçimi + **koda gömülü veri API adresi** (`DEFAULT_DATA_API`). |
| `lib/store/remote.js` | Emlak-Veritabani istemcisi (fetch, zaman aşımı, hata eşleme). |
| `lib/store/file.js` | Yerel JSON sürücüsü (`data/*.json`, `public/uploads/`), atomik yazma. Vercel'de salt okunur/bellek içi (yalnızca DEMO). |
| `lib/brand.js` | Marka değişkenleri (`{marka}` vb.), ad/şehir/logo/e-posta senkronu, sürümlü marka geçişi. |
| `lib/session.js` | HMAC-SHA256 imzalı, durumsuz yönetici oturumu. |
| `lib/defaults.js` | Yeni sitenin ilk içeriği ve teması. |
| `views/site.html` · `views/admin.html` | HTML kabukları (ikon sprite'ı dahil). |
| `public/assets/site.{js,css}` | Ziyaretçi sitesi (tek IIFE, `PAGES` yönlendirici). |
| `public/admin-assets/admin.{js,css}` | Yönetici paneli (tek dosya, `ROUTES` yönlendirici, form oluşturucu). |
| `public/uploads/seed/` | Varsayılan içerikteki örnek görseller (repoda). Diğer `public/uploads/*` git dışı. |
| `scripts/seed-images.js` | Örnek görselleri bir kez indirmek için (deploy'a girmez). |
| `vercel.json` | `framework: null`, `outputDirectory: public`, bölge `fra1`, `views/**` fonksiyona dahil, önbellek başlıkları. |

Git dışı: `data/`, `.env*` (`.env.example` hariç), `public/uploads/*` (`seed/` hariç), `node_modules`, `.vercel`. **Müşteri verisi asla repoya girmez.**

---

## 4. Çalışma modları ve depolama seçimi (`lib/store/index.js`)

| Koşul | Mod | Not |
| --- | --- | --- |
| `DATA_API_KEY` tanımlı | **remote (anahtar)** | Vercel dışı sunucular için. Adres `DATA_API_URL` ya da gömülü varsayılan. |
| Vercel'de (`VERCEL` env) ve DEMO değil | **remote (OIDC)** | Varsayılan müşteri kurulumu. Anahtar yok. |
| Vercel'de + DEMO | file, `readOnly` | Değişiklikler bellekte kalır, kalıcı değildir. |
| Yerel | file | `data/*.json`, `public/uploads/`. |

DEMO: `DEMO=1` ya da `package.json` içinde `"demo": true`. Demo'da yazma istekleri `/api/admin` önündeki DEMO ara katmanında "başarılı gibi" yanıtlanır, hiçbir şey kaydedilmez; giriş bilgileri giriş ekranında gösterilir (`demo@demoemlak.com` / `demo1234`).

### Vercel OIDC bağlantısı (önemli)
- Vercel her fonksiyon isteğine `x-vercel-oidc-token` başlığını koyar (ömrü < 1 saat).
- `app.js` en üstteki ara katmanda `store.withToken(token, next)` çağırır; jeton **AsyncLocalStorage** ile yalnızca o isteğin zincirinde görünür. İstekler arası paylaşılan "son jeton" değişkeni **yazmayın**: sahte jeton gönderen biri başka ziyaretçilerin isteklerini bozabilir.
- Jeton yoksa yedek: `process.env.VERCEL_OIDC_TOKEN` (build / `vercel env pull`). O da yoksa uzak çağrı açıklayıcı bir 503 verir.
- `getDb()` içindeki ortak yükleme (`inflight`) başarısız olursa, ona katılan istek kendi jetonuyla `fresh` yeniden dener. Bu davranışı koruyun.
- Veri API'si jetonun imzasını, yayıncısını ve **Vercel hesabını** doğrular; ilk kez gelen projeye site açar. Sitede ek doğrulama gerekmez.

---

## 5. Veri katmanı (`app.js` → "VERİ")

- `DOCS = settings, content, locations, agents, listings, posts, admin` · `COLLECTIONS` = `admin` yerine `messages`.
- `loadDb()`: tüm belgeleri tek istekte okur; eksik belgeleri `lib/defaults.js`'ten tohumlar; `brand.migrate()` ve ADMIN env senkronunu çalıştırır; değişeni **tek toplu yazımla** kaydeder.
- `getDb({ fresh })`:
  - Ziyaretçi istekleri önbellekli: remote modda `CACHE_TTL` = 5 sn (`CACHE_TTL_MS` ile değişir), file modda 0.
  - **Yönetici istekleri her zaman `fresh: true`.** Paneli önbellekle çalıştırmayın: başka bir örnekte yapılan değişikliği ezersiniz.
- `put(db, name, value)` / `putMany(db, docs)`: depoya yazar, bellekteki `db`'yi ve önbelleği günceller.
- `/api/public` remote modda CDN'e `s-maxage=10, stale-while-revalidate=300` ile gider → ziyaretçiye değişiklik en geç ~15 sn'de yansır. Panelin "Siteyi Gör" bağlantıları `?v=<zaman>` ekler; bu, sunucuda `fresh` okuma + geçerli yönetici çerezi varsa `private, no-store` demektir.
- Belge boyutu sınırı veri API'sinde ~3,5 MB; Vercel istek gövdesi 4,5 MB (`express.json` limiti Vercel'de 4mb). Görselleri **asla** belgelere base64 olarak gömmeyin (DEMO hariç, orada kalıcı değil).

### Belge şekilleri (özet)
- `settings`: `siteName`, `city`, `domain`, `logo{bold,rest,image,imageInverse}`, `favicon`, `seo{title,description}`, `theme{…renkler, font}`, `contact{phones[], whatsapp, email, hours, address, license, lat, lng}`, `social[]{type,url}`, `menu[]`, `mobileButtons[]`, `footer{slogan, licenseText, addressTitle, phonesTitle, socialTitle, copyright}`, `whatsappButton`, `admin{loginImage, loginTitle, loginText}`, `statuses[]`, `types[]`, `currency`, `_brandV`.
- `content`: sayfa bölümleri (`home`, `kurumsal`, `ilanlar`, `sektorden`, `degerleme`, `iletisim`).
- `listings[]`: `id` (1000'den başlar), `title`, `d` (durum anahtarı), `t` (tip anahtarı), `ilce`, `mah`, `price`, `m2`, `net`, `oda`, `kat`, `imgs[]`, `feats[]`, `ozel[]`, `ag` (danışman id), `active`, `featured`, `lat/lng`, `video`…
- `posts[]`: `id`, `slug` (benzersiz, `slugify` ile Türkçe güvenli), `title`, `body` (mini markdown), `published`…
- `agents[]`: `id`, `name`, `phone`, `mail`, `photo`, `title`.
- `admin`: `{ email, salt, hash, envFp? }`: scrypt hash. **Ziyaretçiye asla gönderilmez.**
- `messages`: `{ id, type (iletisim|ilan|video|degerleme), name, phone, email, message, listingId, listingTitle, extra, note, read, date }`.

`settings._brandV` sunucu tarafından yönetilir: `PUT /api/admin/settings` istemciden geleni yok sayıp mevcut değeri korur; geri yüklemede silinir (geçiş yeniden çalışsın diye).

---

## 6. Marka sistemi (`lib/brand.js`): en çok hata çıkan yer

Hedef: marka bilgisi **tek yerden** (panel → Marka Bilgileri) değişir ve **her sayfaya** yansır. Bunun için içerik metinlerinde marka adı düz yazılmaz, **değişken** yazılır.

| Değişken | Kaynak |
| --- | --- |
| `{marka}` (eski: `{site}`) | `settings.siteName` |
| `{sehir}` | `settings.city` |
| `{alanadi}` (eski: `{domain}`) | `settings.domain` |
| `{telefon}` · `{eposta}` · `{whatsapp}` · `{adres}` | `settings.contact` |

- **Genişletme yalnızca sunucuda:** `publicData()` ve `headTags()` → `brand.expand(..., brand.tokenMap(settings))`. Panel ham (değişkenli) veriyi görür ve düzenler.
- **`RAW_KEYS`** (siteName, city, domain, logo, favicon, contact, social, theme, statuses, types, currency) değişkene çevrilmez; bunlar değişkenlerin *kaynağıdır*.
- `tokenize(db, names)`: düz yazılmış adları `{marka}` yapar. Eşleşme büyük/küçük harf, Türkçe İ/ı ve boşluk farkına duyarsızdır ("PlatinEmlak" = "Platin Emlak" = "PLATİN EMLAK"). Alan adı ve e-postalar (`platinemlak.com.tr`, `info@platinemlak…`) **dokunulmadan kalır**. Bunu sağlayan ön/arka bakışları bozmayın.
- `tokenizeCity`: yalnızca **eksiz** şehir kullanımları `{sehir}` olur. "Kayseri'de" gibi ekli kullanımlar Türkçe ek uyumu (Ankara'da/İzmir'de) bozulmasın diye çevrilmez; `leftovers()` bunları listeler ve panel kullanıcıya gösterir. Blog yazılarında şehir çevrilmez.
- `syncLogo`: görsel logo yoksa görünen logo yazısı (`logo.bold` + `logo.rest`), **elle özelleştirilmediyse** marka adını izler. "Özelleştirilmemiş" = yazı eski adla ya da varsayılan "PlatinEmlak" ile eşleşiyor (harf/boşluk/Türkçe karakter duyarsız).
- `syncEmails`: iletişim ve danışman e-postaları, eski ya da varsayılan alan adındaysa (`platinemlak.com.tr`, `ornekemlak.com.tr`) yeni alan adına taşınır; gmail vb. başka adreslere dokunulmaz.
- **Geçiş (`migrate`)**, `BRAND_VERSION` (şu an **3**) ile sürümlüdür ve `loadDb` içinde bir kez çalışır:
  - v1: düz ad → `{marka}` · v2: eksiz şehir → `{sehir}` · v3: büyük harfli/boşluklu ad yazımları, logo yazısı, e-posta alan adı.
  - Yeni bir marka düzeltmesi gerekiyorsa: **`BRAND_VERSION`'u artırın**, `migrate` içine `if (v < N)` bloğu ekleyin. Var olan adımları değiştirmeyin; yalnızca idempotent işler yapın. Geçiş `agents`'ı da kaydeder.
- `PUT /api/admin/brand`: `BRAND_KEYS`'i tek seferde kaydeder; eski+yeni adı tokenize eder, şehri tokenize eder, logo yazısına panelde dokunulmadıysa `syncLogo`, e-postaya dokunulmadıysa `syncEmails` uygular; `settings`, `content`, `posts`, `agents` ve `cityLeft` döner. Panel (`ROUTES.marka`) yanıtla `DATA`'yı günceller ve formu `'reload'` ile yeniden çizer. Formu yenilemezseniz ikinci kayıtta eski logo/e-posta geri yazılır.

**Kural:** Varsayılan içeriğe (`lib/defaults.js`) ya da koda **marka adını, şehri veya alan adını düz yazmayın.** `{marka}`, `{sehir}` vb. kullanın. Örnek veriler için `ornekemlak.com.tr` kullanın. Sitede adı JS'te göstermek gerekiyorsa `ST.siteName` kullanın.

---

## 7. Kimlik ve güvenlik

- **Yönetici hesabı:** `admin` belgesi, scrypt (`hashPw`), `timingSafeEqual` ile karşılaştırma.
- **ADMIN env senkronu:** `ADMIN_EMAIL` + `ADMIN_PASSWORD` tanımlıysa parmak izleri (`envFp`, scrypt) `admin` belgesinde saklanır. Vercel'de bu değerler değişirse ilk yüklemede yönetici girişi bu değerlere sıfırlanır (eski oturumlar düşer, **içerik korunur**). Env değişmedikçe panelden yapılan şifre değişikliği korunur. Env yoksa (yerel) varsayılan: `platinemlak@gmail.com` / `platinadmin`.
- **Oturum:** çerez `pe_admin`, `HttpOnly; SameSite=Strict; Path=/`, `req.secure` ise `Secure`, 7 gün. İmza anahtarı = `SESSION_SECRET` env **ya da** `sha256('pe-session|'+salt+'|'+hash)`; ayrıca token doğrulaması admin hash'ine bağlıdır. Sonuç: şifre değişince **tüm** oturumlar düşer; `account` ucu mevcut oturumu yeniden imzalar. Sunucu tarafında oturum iptali yoktur; tek yol şifre değişikliğidir.
- `trust proxy`: Vercel'de `true`, yerelde `loopback`.
- **Hız sınırı** (`limiter`): örnek başına, bellekte. Mesaj formu 8/10 dk, giriş 10/15 dk. Kaba korumadır; ek olarak formda bal küpü (`website` alanı) var.
- **XSS:** sunucu enjeksiyonu `safeJson` (`<` ve U+2028/2029 kaçışlı) ile; HTML başlıkları `escHtml`; tema renkleri `COLOR_RE`, font adı regex ile süzülür; URL'ler `safeUrl`. İstemcide **her** dinamik metin `esc()`/`inl()`/`md()` üzerinden basılır. `innerHTML`'e ham veri koymayın.
- Yönetici sayfası: `X-Frame-Options: DENY`, `no-store`. Tüm `/api/admin/*` yanıtları `no-store`.
- Veri API'sinin 401/403'ü sitede **502**'ye çevrilir: yönetici "oturum düştü" sanıp çıkış yapmasın.
- SVG yüklemesi yasak (XSS). İzinli uzantılar: jpg, jpeg, png, webp, gif, avif, ico; en fazla 15 MB.

---

## 8. HTTP uçları (`app.js`)

Herkese açık:
| | |
| --- | --- |
| `GET /`, `/index.html` | Site kabuğu + `window.__SITE__` (genişletilmiş `publicData`). |
| `GET /yonetici`, `/yönetici` | Panel kabuğu + `window.__BRAND__` (giriş ekranı için marka). |
| `GET /api/public` | `publicData` (yalnız aktif ilanlar, yayımlanmış yazılar). |
| `POST /api/messages` | Ziyaretçi formu (doğrulama: ad, ≥10 karakter mesaj, telefon ya da e-posta). |
| `POST /api/admin/login` · `logout` · `GET me` | Oturum. |

Yönetici (`/api/admin/*`, önce `fresh` veri + oturum doğrulama → `req.db`):
| | |
| --- | --- |
| `GET data` | Tüm belgeler + mesajlar + `env{uploadMode, storage, demo, tokens}`. |
| `PUT settings` · `content` · `locations` | Tek parça belgeler (tam değiştirme). |
| `PUT brand` | Marka Bilgileri (bkz. §6). |
| `POST/PUT/DELETE listings|posts|agents[/:id]`, `PUT <koleksiyon>` | CRUD + toplu sıralama. İlan id'si değiştirilebilir (çakışma kontrolü var). |
| `PATCH/DELETE messages/:id`, `POST messages/read-all` | Mesajlar. |
| `POST upload/sign` | **direct** mod: imzalı yükleme adresleri (en fazla 40 dosya; `<ad>~<boyut>` adları aynı kökü paylaşır). |
| `POST upload` | **local** mod: multer ile `public/uploads/YYYY-MM/`. |
| `GET/DELETE media` | Medya kütüphanesi (`used` = içerikte kaç yerde geçtiği; boyut sürümleri tek kayıt, silme hepsini siler). |
| `POST media/replace` | Eski görsel adreslerini yenileriyle bütün belgelerde değiştirir (optimize aracı). |
| `PUT account` | E-posta/şifre (mevcut şifre zorunlu, yeni ≥ 6 karakter). |
| `GET backup` · `POST restore` | Yedek: `{ app: 'emlak-ajans', version: 2, ...belgeler, messages }`. `BACKUP_APPS` eski `platinemlak` yedeklerini de kabul eder. |

Son: bilinmeyen `/api/*` → 404 JSON; diğer her yol → `/`'e yönlendirme. Hata işleyici `/api/` için JSON, diğerleri için sade bir "Site şu an açılamadı" HTML sayfası döner (`status` alanını korur).

---

## 9. Görseller

- `uploadMode()`: DEMO ya da file → `local`; remote → `direct`.
- **direct:** panel → `POST /api/admin/upload/sign { files, caps: ['put'] }` → veri API'si imzalı adres döner → **tarayıcı** dosyayı doğrudan depoya yükler, aynı anda en fazla 4. İki depo var (seçimi veri API'si yapar, bkz. Emlak-Veritabani `src/media.js`):
  - **Cloudflare R2** (veri API'sinde `R2_*` tanımlıysa; indirme trafiği ücretsiz): öğe `{ uploadUrl, method: 'PUT', headers }` gelir; panel ham dosyayı `headers`'taki başlıklarla **aynen** PUT eder (`content-type` ve `cache-control` imzaya dahildir, değiştirilirse R2 reddeder). Adres: `${R2_PUBLIC_URL}/<site_id>/<yyyy-mm>/<ad>-<rastgele>~<boyut>.webp`.
  - **Supabase Storage** (R2 yoksa ya da istek `caps: ['put']` bildirmiyorsa: eski site sürümleri bozulmasın diye): FormData PUT, `cacheControl=31536000`, `x-upsert:false`. Adres: `${SUPABASE_URL}/storage/v1/object/public/media/<site_id>/…`.
- `store.meta.publicBase` = yeni yüklemelerin deposu, `store.meta.mediaBases` = görsel bulunabilecek tüm depolar. Panel `DATA.env.mediaBase` ile birincil depo dışındaki görselleri tanır.
- Görseller **hiçbir sunucu fonksiyonundan geçmez.** "15 site aynı anda, görseller anında" vaadi buna dayanır; görseli sunucu üzerinden proxy'leyen bir şey yazmayın.
- `headTags` her görsel deposu kökenine `preconnect`/`dns-prefetch` ekler. Site `img()` yardımcısı `decoding="async"`, ilk görsellerde `fetchpriority="high"`, diğerlerinde `loading="lazy"` kullanır.

### Sıkıştırma ve boyut sürümleri (CDN çıkışı/depo tasarrufu: Supabase ücretsiz planda çıkış 5 GB/ay)
- **Panel (`admin.js` → `optimize()`)** her fotoğrafı yüklemeden önce tarayıcıda 3 dosyaya çevirir: uzun kenar **1920 / 1024 / 512** px, **WebP** (tarayıcı WebP üretemiyorsa JPEG; saydam PNG → PNG). Kalite önce 0.82; bütçe (`IMG_BUDGET`: 380 / 150 / 55 KB) aşılırsa 0.77 → **0.72'nin altına inilmez** (çamurlaşmasın). Kademeli yarılama ile küçültme, küçük boyutlarda hafif keskinleştirme; EXIF (GPS dahil) silinir. GIF/ICO ve çözülemeyen dosyalar olduğu gibi gider. Demo'da tek 1024 dosya.
- **Adlandırma sözleşmesi:** `<kök>~1920.webp`, `<kök>~1024.webp`, `<kök>~512.webp` (regex `VAR_RE`/`VAR_URL_RE`). Panel adları `<ad>~<boyut>.<uzantı>` gönderir; veri API'si (`/v1/media/sign`) ve yerel multer aynı istekteki aynı `<ad>`'a **tek kök** verir. İçeriğe yalnızca **~1920** adresi yazılır. Bu sözleşmeyi bozmayın: site, panel, medya listesi ve silme ona dayanır.
- Bir istek ≤ 40 dosya: `sendGroups()` grupları bölmeden 39'luk parçalara ayırır.
- **Site (`site.js` → `img(src, alt, lazy, kind)`)** `srcset` kurar: `card` (512/1024, telefonda 1920 inmez), `full` (galeri/kapak 1024/1920), `thumb` (yalnız 512). Arka planlar `bgVars()` ile `--bg` (1920) / `--bg-s` (≤ 959 px: 1024). Anasayfa slaytlarında yalnız ilk görsel açılışta iner, sonrakiler sırası gelince (`data-bg`). Logo, danışman fotoğrafı ve panel önizlemeleri (`small()`) 512 kullanır. Boyut sürümü olmayan eski adresler olduğu gibi çalışır.
- **Medya listesi** (`GET /api/admin/media`) boyutları tek kayıtta toplar (`url` = 1920, `thumb` = 512, `size` = toplam, `variants`); `DELETE` bütün boyutları siler. `/uploads/seed/` listede gösterilmez.
- **Eski görseller:** Medya sayfasındaki "N eski görseli optimize et" düğmesi (`optimizeOld()`) sürümü olmayan her görseli indirir, sıkıştırıp yükler, `POST /api/admin/media/replace { map: {eski: yeni} }` ile bütün belgelerde adresi değiştirir (yeni adres `VAR_URL_RE`'ye ve `safeUrl`'e uymalı), sonra eskisini siler. 6'şarlı partiler; yarıda kalırsa biten partiler kalıcı.
- **Yeni depoya taşıma:** Medya sayfasındaki "N görseli yeni depoya taşı" düğmesi (`moveOld()`) birincil depo dışında duran (ör. R2'ye geçmeden önce Supabase'e yüklenmiş), boyut sürümlü görselleri **yeniden sıkıştırmadan** indirir, yeni depoya yükler, `media/replace` ile adresleri değiştirir, eskilerini siler. Aynı 6'şarlı parti mantığı.
- **Örnek görseller** `public/uploads/seed/<ad>~{1920,1024,512}.webp` olarak repodadır (eski `.jpg`'ler de durur). `loadDb` eski `/uploads/seed/<ad>.jpg` adreslerini bir kez `~1920.webp`'ye çevirip yazar. Yeni örnek görsel eklerseniz üç WebP sürümünü de ekleyin.

---

## 10. Ön yüz kuralları

### Ziyaretçi sitesi (`public/assets/site.js`)
- Tek IIFE. Veri: `window.__SITE__` → `ST` (settings), `C` (content), `CT` (contact).
- Anasayfa sırası: slayt (hero) → **Öne Çıkan İlanlar** (`#featSlider`) → tanıtım kartı + öne çıkan sayfalar → Sektörden/Hizmetler. İlanlar ilk ekranda görünsün diye hero kısadır (`calc(100vh - 340px)`, 400–600 px); yönetici paneli bölüm sırası aynıdır.
- Hash yönlendirme: `#/`, `#/kurumsal`, `#/ilanlar?d=&t=&p=…`, `#/ilan/<id>`, `#/sektorden[/<slug>]`, `#/degerleme`, `#/iletisim`. Her sayfa `PAGES.x = (q, param) => html` + isteğe bağlı `PAGES.x.init`.
- Yardımcılar: `esc`, `inl` (`**kalın**` + satır sonu), `md` (mini markdown: `##`, `-`, `1.`, paragraf), `tpl` (`{yil}` gibi istemci yer tutucuları), `fmt` (tr-TR sayı), `norm` (Türkçe arama normalizasyonu), `ic(name)` (sprite ikonu).
- Header, mobil menü ve footer betiğin başında bir kez çizilir; logo için `logoHtml(inv)`, ad için `ST.siteName`, görsel için `img(src, alt, lazy)` kullanın.

### Ziyaretçi önbelleği ve önceden indirme (`public/sw.js` + `site.js`)
- **Service worker** (`/sw.js`, kapsam `/`; Vercel'de CDN sunar, yerelde `app.js` route'u; her açılışta yeniden doğrulanır):
  - Sayfa (`/`, sorgusuz): **önce önbellek**, arkada güncel HTML çekilir; metin farklıysa önbellek yenilenir ve sayfaya `site-updated` mesajı gider. Kurulumda `/` önbelleğe alınır (ikinci ziyaret anında açılır). Karşılaştırılacak eski metin yanıt verilmeden ÖNCE okunur (verilen yanıtın gövdesi bir daha okunamaz; geçmişte güncellemeyi sessizce bozdu).
  - `/assets/*?v=`: önce önbellek; aynı dosyanın eski sürümleri silinir. Görseller (`destination=image`, sorgusuz): önce önbellek, başka kökenliler **CORS ile** istenir (opak yanıt Chrome'da ~7 MB yer sayar), en fazla 400 görsel. Google Fonts: önce önbellek.
  - **Dokunulmayanlar:** `/api/*`, `/yonetici`, `/admin-assets/*`, `?v=` önizlemesi, GET dışı istekler.
  - Acil durum: `KILL = true` + `VERSION` artır → bütün ziyaretçilerde kendini kaldırır. Önbellek yapısı değişirse `VERSION`'ı artırın (eski önbellekler silinir).
- **site.js** `site-updated` gelince: ziyaretçi henüz dokunmadıysa (ilk 6 sn) `location.reload()` (önbellek güncel, anlık), dokunduysa bir sonraki hash geçişinde yeniler (`siteStale`).
- **Önceden indirme** `prefetch([[src, kind]])`: `pick()` tarayıcının srcset ile seçeceği boyutu hesaplar (`SLOT` = `IMG_KIND.sizes` ile aynı olmalı; birini değiştirirseniz ötekini de). Tetikler: `#/…` bağlantısına gelme/dokunma/odak (`prefetchHref`: ilan → ilk 2 galeri + 6 küçük, yazı → kapak, ilanlar → ilk 4 kart), ekrana giren ilan kartı (`pfIo` → galeri kapağı), galeride sıradaki 2 + önceki fotoğraf. SW varsa ona `postMessage`, yoksa `Image()`. `saveData` ve 2G'de kapalı.
- Gömülü önizleme tarayıcıları (ör. Claude masaüstü paneli) service worker'ı desteklemeyebilir; test için gerçek Chrome kullanın (görünmez Chrome + CDP).

### Analitik (Vercel Web Analytics)
- Sunucu (`app.js` → `ANALYTICS_TAG`) **yalnızca Vercel'de** ve yönetici "Siteyi Gör" önizlemesi değilse site `<head>`'ine `window.va` kuyruğu + betik basar. Panel sayfasına basılmaz. `VERCEL_ANALYTICS=0` kapatır.
- Betik adresi Vercel'in verdiği `VERCEL_OBSERVABILITY_CLIENT_CONFIG` (`analytics.scriptSrc/viewEndpoint/eventEndpoint`) ya da `VERCEL_OBSERVABILITY_BASEPATH`'ten, yoksa `/_vercel/insights/script.js`. Adresler regex ile süzülür.
- `data-disable-auto-track="1"`: Vercel betiği yalnızca `pathname` değişimini izler, hash geçişlerini saymaz. Bu yüzden görüntülemeleri `route()` sonundaki `pageview()` gönderir: `va('pageview', { route, path })` (ör. `/ilan/[id]` + `/ilan/1093`; ilanlarda durum yola girer: `/ilanlar/satilik`). Aynı yol art arda sayılmaz (filtre/sayfa değişimi). `beforeSend` adresteki `#…` kısmını atar.
- Olaylar `track(ad, veri)`: `Form Gönderildi {tur}`, `Telefon Tıklandı {sayfa}`, `WhatsApp Tıklandı {sayfa}`. Olay verisine **kişisel veri (ad, telefon, e-posta, mesaj) koymayın**; değerler düz metin/sayı, ≤ 255 karakter.
- Yeni sayfa eklerken `pageview()` içindeki `route` eşlemesine bakın (parametreli sayfa → `[param]` grubu).
- Proje başına Vercel'de **Analytics → Enable** gerekir (Vercel tarafı ayar; kod açamaz). Kapalıysa betik 404 alır, site etkilenmez. Yerelde test: betik yerine `https://va.vercel-scripts.com/v1/script.debug.js` yükleyip konsoldaki `[view]`/`[event]` satırlarına bakın.

### Yönetici paneli (`public/admin-assets/admin.js`)
- `ROUTES.<ad> = (container, param) => …`; menü `NAV` dizisinde (ilk grup "Marka").
- Formlar **`editor(c, { intro, help, sections, get, save, after })`** ile kurulur. Alan tanımı: `{ k: 'yol.ile.anahtar', l: 'Etiket', t: text (varsayılan) | textarea | inline (`**kalın**` + satır sonu) | md | lines | select | datalist | check | number | money | date | email | link | color | icon | image | images | sep, w: 1..6 (sütun), h: 'ipucu', o: seçenekler }`. Kaydet: Ctrl+S, "Geri al", kirli durum uyarısı hazır.
- `save` fonksiyonu `'reload'` dönerse form sunucudaki güncel veriyle yeniden çizilir (sunucu veriyi dönüştürüyorsa kullanın).
- API çağrıları `api(method, url, body)` üzerinden; hata mesajları toast olarak gösterilir.
- `BRAND` (giriş/yan menü logosu) değişince `applyBrand()` çağırın.

### CSS
- Kapsayıcı `.wrap` yatay padding verir (masaüstü 40 px, mobil 16 px). **`padding: X 0` kısayolu kullanmayın**; yan boşluğu sıfırlar ve içerik sola yapışır (geçmişte yaşandı). Dikey için `padding-block` kullanın.
- Tema renkleri CSS değişkenleridir (`--navy`, `--red`, `--band`…), sunucu `<style id="themeVars">` ile basar.
- CSS/JS adreslerine `?v=ASSET_V` (commit SHA / deployment id) eklenir ve 1 yıl `immutable` önbelleklenir. Dosya adını değiştirmeden içerik değiştirmek güvenlidir; deploy otomatik yeni sürüm verir.

---

## 11. Yerelde çalıştırma ve doğrulama

```bash
npm install
npm start            # http://localhost:3000 · panel: /yonetici
npm run dev          # --watch
npm run check        # uygulama yükleniyor mu (sözdizimi/require hataları)
```

- Yerel mod `data/` klasörünü kullanır. Kullanıcının `data/` klasörü **gerçek müşteri verisi** olabilir: deneme yaparken projeyi geçici bir klasöre kopyalayın ya da `data/` yedeğini alın. Marka geçişi ilk açılışta bu veriyi kalıcı olarak dönüştürür.
- Port 3000 kullanıcının kendi sunucusu olabilir; testler için başka port kullanın (`PORT=3100 npm start`) ve **yalnızca kendi başlattığınız süreçleri** durdurun.
- Otomatik test paketi yok. Değişiklik sonrası asgari kontrol:
  1. `npm run check`
  2. Yerelde aç: `/`, tüm hash sayfaları, `/yonetici` → giriş → ilgili panel sayfası → kaydet.
  3. Marka değişikliği yaptıysanız: Marka Bilgileri'nden ad/şehir/alan adı değiştirip sitede header, footer (telif + logo + e-posta), başlık (`<title>`) ve sayfa metinlerinde eski değer kalmadığını kontrol edin (ör. `document.body.innerText` içinde arama).
  4. Duyarlılık: 1920 px'te içerik sol kenarı header ile hizalı, 375 px'te sol/sağ 16 px ve yatay taşma yok.
  5. Remote/OIDC davranışını değiştirdiyseniz: sahte Supabase + sahte OIDC sağlayıcısı (jose ile RS256 anahtar, JWKS sunucusu, veri API'sinde `VERCEL_OIDC_ISSUER_PREFIX`) ile iki siteyi aynı anda çalıştırıp yalıtımı test edin: giriş bilgileri, marka, mesaj, medya klasörü, yabancı hesap/sahte imza/süresi dolmuş jeton reddi.

---

## 12. Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Vercel'de **evet** | Panel girişi. Değişirse giriş sıfırlanır, içerik kalır. |
| `DEMO` | hayır | `1` = demo kurulum. |
| `DATA_API_KEY` | hayır | Yalnızca Vercel dışı sunucu. |
| `DATA_API_URL` | hayır | Veri API'si taşınırsa. Varsayılan: `https://emlak-veritabani.vercel.app` (`lib/store/index.js`). |
| `DATA_API_TIMEOUT_MS` | hayır | Varsayılan 10000. |
| `SESSION_SECRET` | hayır | Boşsa admin kaydından türetilir. |
| `CACHE_TTL_MS` | hayır | Ziyaretçi önbelleği (remote varsayılan 5000). |
| `VERCEL_ANALYTICS` | hayır | `0` = Vercel Web Analytics betiğini basma. |
| `PORT` | hayır | Yalnız yerel. |

Vercel'in kendi verdikleri: `VERCEL`, `VERCEL_OIDC_TOKEN` (build), `VERCEL_GIT_COMMIT_SHA`, `VERCEL_DEPLOYMENT_ID`, `VERCEL_OBSERVABILITY_CLIENT_CONFIG` / `VERCEL_OBSERVABILITY_BASEPATH` (Analytics açıksa).

---

## 13. Deploy ve teslim

- Müşteri projesi, veri API'siyle **aynı Vercel hesabında/takımında** açılmalı (şu an `semos-projects`); aksi hâlde veri API'si OIDC kimliğini reddeder.
- Vercel → Settings → Security → "Secure backend access with OIDC federation" açık olmalı (yeni projelerde varsayılan açık).
- Ayrıntılı teslim adımları `README.md`'de. README kullanıcıya dönüktür, bu dosya geliştiriciye. Davranış değişirse **ikisini de** güncelleyin.
- Bölge `fra1` (Türkiye'ye yakın; Supabase de Frankfurt). Değiştirmeyin.
- Ziyaretçi istatistiği için her projede Vercel → **Analytics → Enable** (bkz. §10 Analitik).

---

## 14. Bilinen sınırlar / tuzaklar

- Hız sınırlayıcı örnek başınadır (sunucusuz).
- İmzalı oturumlar sunucuda tek tek iptal edilemez.
- Yerel moddan Supabase'e taşımada `/uploads/...` görselleri taşınmaz (yedek yalnızca JSON).
- `settings`'i tam değiştiren `PUT /api/admin/settings` ile marka alanlarını değiştirmek marka senkronunu atlar; marka alanları için her zaman `PUT /api/admin/brand` kullanın.
- Medya "kullanım sayısı" içerikte URL metin araması ile hesaplanır (yaklaşık).
- `public/uploads/` altında yerel testlerden kalan dosyalar olabilir; git dışıdır, deploy'a girmez.

---

## 15. Çalışma kuralları (Claude için)

1. **Dil:** Kullanıcıyla Türkçe, sade ve kısa konuşun. Kod yorumları ve kullanıcıya görünen metinler Türkçe; değişken/fonksiyon adları mevcut stile uyar (karışık Türkçe/İngilizce kabul).
2. **Sıfır ayar ilkesini koruyun** (§1). Kullanıcıya "şu değişkeni girin, şu komutu çalıştırın" demek son çaredir.
3. Kullanıcı "hepsini kodlarına yerleşik yaz, öneri sunma" tercihini açıkça belirtti: sorunları **çözülmüş olarak** teslim edin, seçenek listesi sunmayın.
4. Marka/içerik değişikliği → §6 kurallarına uyun, gerekirse geçiş sürümü artırın.
5. Güvenlik ve yalıtım kodu (§4, §7) değişirse uçtan uca yalıtım testini tekrarlayın.
6. Müşteri verisi (`data/`, `.env`, yüklemeler) ve sırlar asla commit edilmez.
7. Commit mesajları Türkçe, özet satırı + madde işaretli ayrıntı; sonunda `Co-Authored-By` satırı. `main`'e doğrudan push edilir (her push müşteri sitelerine Vercel üzerinden otomatik deploy olur; bozuk kod göndermeyin, önce §11'i çalıştırın).
8. Değişiklikten sonra kullanıcıya: ne değişti, nasıl doğrulandı, neyin canlıda denenmediği.
