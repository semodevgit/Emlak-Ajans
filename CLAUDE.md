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
Ziyaretçi ─▶ musteri-c.vercel.app ─┘   (Vercel OIDC → site)   └─▶ Görsel deposu: R2 / Supabase Storage (<site_id>/…)
      │                                                                  ▲
      └──────────── görseller doğrudan deponun CDN'inden ────────────────┘
```

- **Çerçeve:** Next.js 16 (App Router), React 19, TypeScript (`strict`). Kaynak `src/` altında, takma ad `@/*` → `src/*`.
- **İki kök düzen:** `src/app/(site)/layout.tsx` (ziyaretçi, `site.css`) ve `src/app/yonetici/layout.tsx` (panel, `admin.css`). CSS'ler birbirine karışmaz.
- **Site sunucuda çizilir** (Server Components): her sayfa `export const dynamic = 'force-dynamic'`, veri `getSite()` ile (istek başına tek okuma, sunucuda 5 sn önbellek). Derleme sırasında veri API'sine **bağlanılmaz**; build veriden bağımsızdır. Etkileşimli parçalar (`'use client'`) küçük bileşenlerdir: menü, slayt, galeri, formlar, `SiteEffects`.
- **Panel istemcide çalışır:** sayfalar ince sarmalayıcıdır, ekranlar `src/components/admin/screens/*`'tadır. Veri oturum açıldıktan sonra `/api/admin/data`'dan gelir ve `AdminProvider` bağlamında tutulur.
- **API:** Route Handler'lar (`src/app/api/**/route.ts`). Sunucu mantığı `src/server/`'dadır; uç dosyaları yalnızca doğrulama + çağrı + yanıt içerir.
- **Veri belgesel (document) yapıdadır:** her site için `settings`, `content`, `locations`, `agents`, `listings`, `posts`, `admin` adlı JSON belgeleri + ayrı bir `messages` koleksiyonu.
- **Durumsuz:** sunucuda oturum tablosu yok (imzalı çerez), Vercel'de dosya yazılmaz, örnekler arası paylaşılan bellek yok.

---

## 3. Klasör yapısı

| Yol | Ne işe yarar |
| --- | --- |
| `src/app/(site)/` | Ziyaretçi sayfaları: `page.tsx` (anasayfa), `ilanlar`, `ilan/[id]`, `kurumsal`, `sektorden[/[slug]]`, `degerleme`, `iletisim`; `[...rest]` + `not-found.tsx` (404), `error.tsx`, `template.tsx` (sayfa geçiş sarmalı). |
| `src/app/yonetici/` | Panel düzeni ve ekran sayfaları (`marka`, `mesajlar`, `ilanlar[/[id]]`, `yazilar[/[id]]`, `danismanlar`, `anasayfa`, `kurumsal`, `ilan-sayfalari`, `degerleme`, `iletisim`, `menu`, `konumlar`, `tipler`, `medya`, `genel`, `tema`, `hesap`, `yedek`). |
| `src/app/api/` | `public`, `messages`, `preview` (Siteyi Gör), `admin/*`; bilinmeyen `/api/*` → `[...slug]` 404 JSON. |
| `src/app/uploads/[...path]` | Yalnız yerel modda, çalışırken yüklenen görselleri sunar (`public/uploads/seed` doğrudan statik). |
| `src/app/sitemap.ts` · `robots.ts` · `global-error.tsx` | SEO ve son çare hata sayfası. |
| `src/server/` | **Yalnız sunucu:** `config` (ortam/sabitler), `store/` (remote · file sürücüleri, seçim `store/index.ts`, gömülü `DEFAULT_DATA_API` `config.ts`'te), `db` (yükleme, tohumlama, geçiş, önbellek, `put/putMany`), `brand` (marka değişkenleri ve geçiş), `brand-update`, `session`, `password`, `auth` (`adminRoute`), `http` (`route`, `json`, hata eşleme), `collections`, `handlers`, `media`, `backup`, `messages`, `demo`, `rate-limit`, `public-data`, `site` (`getSite`), `analytics`. |
| `src/shared/` | Sunucu + tarayıcı ortak, yan etkisiz: `format`, `images` (boyut sözleşmesi, srcset), `links` (`paths`, `toHref`), `markdown` (React çıktılı mini markdown), `catalog` (durum/tür adları, fiyat), `listing-search`, `theme`, `object-path`. |
| `src/client/` | Yalnız tarayıcı: `upload` (sıkıştırma + doğrudan yükleme + toplu araçlar), `admin-api`, `forms`, `prefetch`, `recent`, `motion`. |
| `src/components/site/` | Site bileşenleri (`SiteProvider`, `Header`, `Footer`, `ListingCard`, `listing-detail`, formlar, `SiteEffects`…). |
| `src/components/admin/` | Panel: `AdminProvider` (oturum, veri, bildirim, onay, medya seçici, kirli durum), `AdminShell`, `Login`, `MediaPicker`, `editor/` (form düzenleyici ve alan türleri), `screens/` (her ekran bir dosya), `use-docs` (belge kaydetme), `nav`, `links`. |
| `src/components/icons/` | İkon sprite'ları (site/panel) + `<Icon>`. |
| `src/content/defaults.ts` | Yeni sitenin ilk içeriği ve teması. |
| `src/types/` | `domain.ts` (belge tipleri), `admin.ts` (panel verisi). |
| `src/styles/` | `site.css`, `admin.css` (eski sınıf adları korunur). |
| `public/sw.js` · `public/uploads/seed/` | Service worker; örnek görseller (repoda). Diğer `public/uploads/*` git dışı. |
| `scripts/seed-images.js` | Örnek görselleri bir kez indirmek için (deploy'a girmez). |
| `next.config.ts` · `vercel.json` | Güvenlik/önbellek başlıkları, `/yönetici` yönlendirmesi · `framework: nextjs`, bölge `fra1`. |

Git dışı: `data/`, `.env*` (`.env.example` hariç), `public/uploads/*` (`seed/` hariç), `node_modules`, `.next`, `.vercel`. **Müşteri verisi asla repoya girmez.**

**Bağımlılık yönü:** `app/` → `components/` → `client/` · `shared/`; `app/` (sunucu dosyaları) → `server/` → `shared/`. `server/` tarayıcı koduna, `client/` sunucu koduna import edilmez. `shared/` hiçbir yere yan etkiyle bağlanmaz.

---

## 4. Çalışma modları ve depolama seçimi (`src/server/store/index.ts`)

| Koşul | Mod | Not |
| --- | --- | --- |
| `DATA_API_KEY` tanımlı | **remote (anahtar)** | Vercel dışı sunucular için. Adres `DATA_API_URL` ya da gömülü varsayılan. |
| Vercel'de (`VERCEL` env) ve DEMO değil | **remote (OIDC)** | Varsayılan müşteri kurulumu. Anahtar yok. |
| Vercel'de + DEMO | file, `readOnly` | Değişiklikler bellekte kalır, kalıcı değildir. |
| Yerel | file | `data/*.json`, `public/uploads/`. |

DEMO: `DEMO=1` ya da `package.json` içinde `"demo": true`. Demo'da yazma istekleri `/api/admin` önündeki DEMO ara katmanında "başarılı gibi" yanıtlanır, hiçbir şey kaydedilmez; giriş bilgileri giriş ekranında gösterilir (`demo@demoemlak.com` / `demo1234`).

### Vercel OIDC bağlantısı (önemli)
- Vercel her fonksiyon isteğine `x-vercel-oidc-token` başlığını koyar (ömrü < 1 saat).
- Jeton `@vercel/oidc` → `getVercelOidcTokenSync()` ile **o isteğin** bağlamından okunur (`store/index.ts` → `requestOidcToken`). İstekler arası paylaşılan "son jeton" değişkeni **yazmayın**: sahte jeton gönderen biri başka ziyaretçilerin isteklerini bozabilir.
- Bağlamda jeton yoksa yedek: `process.env.VERCEL_OIDC_TOKEN` (build / `vercel env pull`). O da yoksa uzak çağrı açıklayıcı bir 503 verir.
- `getDb()` içindeki ortak yükleme (`inflight`) başarısız olursa, ona katılan istek kendi jetonuyla `fresh` yeniden dener. Bu davranışı koruyun.
- Veri API'si jetonun imzasını, yayıncısını ve **Vercel hesabını** doğrular; ilk kez gelen projeye site açar. Sitede ek doğrulama gerekmez.

---

## 5. Veri katmanı (`src/server/db.ts`)

- Belge adları `DOC_NAMES` (`config.ts`): `settings, content, locations, agents, listings, posts, admin` + ayrı `messages` koleksiyonu.
- `loadDb()`: tüm belgeleri tek istekte okur; eksik belgeleri `src/content/defaults.ts`'ten tohumlar; `brand.migrate()` ve ADMIN env senkronunu çalıştırır; değişeni **tek toplu yazımla** kaydeder.
- `getDb({ fresh })`:
  - Ziyaretçi istekleri önbellekli: remote modda `CACHE_TTL` = 5 sn (`CACHE_TTL_MS` ile değişir), file modda 0.
  - **Yönetici istekleri her zaman `fresh: true`** (`adminRoute` bunu kendisi yapar). Paneli önbellekle çalıştırmayın: başka bir örnekte yapılan değişikliği ezersiniz.
- `put(db, name, value)` / `putMany(db, docs)`: depoya yazar, bellekteki `db`'yi ve önbelleği günceller.
- Site sayfaları istek anında çizilir (`force-dynamic`, sunucu önbelleği 5 sn) → değişiklik ziyaretçiye birkaç saniyede yansır. `/api/public` remote modda CDN'e `s-maxage=10, stale-while-revalidate=300` ile gider.
- **Siteyi Gör:** panel bağlantıları `/api/preview?path=/…` üzerinden gider. Geçerli yönetici oturumu varsa **Draft Mode** açılır: `getSite()` `fresh` okur ve analitik basılmaz. Çıkışta (`logout`) Draft Mode kapatılır. Yönlendirme yalnızca site içi yola yapılır.
- Belge boyutu sınırı veri API'sinde ~3,5 MB; Vercel istek gövdesi 4,5 MB (`express.json` limiti Vercel'de 4mb). Görselleri **asla** belgelere base64 olarak gömmeyin (DEMO hariç, orada kalıcı değil).

### Belge şekilleri (özet; tam tipler `src/types/domain.ts`)
- `settings`: `siteName`, `city`, `domain`, `logo{bold,rest,image,imageInverse}`, `favicon`, `seo{title,description}`, `theme{…renkler, font}`, `contact{phones[], whatsapp, email, hours, address, license, lat, lng}`, `social[]{type,url}`, `menu[]`, `mobileButtons[]`, `footer{slogan, licenseText, addressTitle, phonesTitle, socialTitle, copyright}`, `whatsappButton`, `admin{loginImage, loginTitle, loginText}`, `statuses[]`, `types[]`, `currency`, `_brandV`.
- `content`: sayfa bölümleri (`home`, `kurumsal`, `ilanlar`, `sektorden`, `degerleme`, `iletisim`).
- `listings[]`: `id` (1000'den başlar), `title`, `d` (durum anahtarı), `t` (tip anahtarı), `ilce`, `mah`, `price`, `m2`, `net`, `oda`, `kat`, `imgs[]`, `feats[]`, `ozel[]`, `ag` (danışman id), `active`, `featured`, `lat/lng`, `video`…
- `posts[]`: `id`, `slug` (benzersiz, `slugify` ile Türkçe güvenli), `title`, `body` (mini markdown), `published`…
- `agents[]`: `id`, `name`, `phone`, `mail`, `photo`, `title`.
- `admin`: `{ email, salt, hash, envFp? }`: scrypt hash. **Ziyaretçiye asla gönderilmez** (`publicData` onu içermez).
- `messages`: `{ id, type (iletisim|ilan|video|degerleme), name, phone, email, message, listingId, listingTitle, extra, note, read, date }`.

`settings._brandV` sunucu tarafından yönetilir: `PUT /api/admin/settings` istemciden geleni yok sayıp mevcut değeri korur; geri yüklemede silinir (geçiş yeniden çalışsın diye).

---

## 6. Marka sistemi (`src/server/brand.ts`): en çok hata çıkan yer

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
- `PUT /api/admin/brand` (`src/server/brand-update.ts`): `BRAND_KEYS`'i (kısmi gövde de olur) tek seferde kaydeder; eski+yeni adı tokenize eder, şehri tokenize eder, logo yazısına panelde dokunulmadıysa `syncLogo`, e-postaya dokunulmadıysa `syncEmails` uygular; `settings`, `content`, `posts`, `agents` ve `cityLeft` döner. Panel (`screens/Brand.tsx` → `useDocs().putBrand`) yanıtla verisini günceller ve `save` **sunucunun döndürdüğü ayarları döndürerek** formu yeniden kurar. Formu yenilemezseniz ikinci kayıtta eski logo/e-posta geri yazılır. Şehir başka ekrandan (İl/İlçe/Mahalle) değişse de `putBrand({ city })` kullanılır.

**Kural:** Varsayılan içeriğe (`src/content/defaults.ts`) ya da koda **marka adını, şehri veya alan adını düz yazmayın.** `{marka}`, `{sehir}` vb. kullanın. Örnek veriler için `ornekemlak.com.tr` kullanın. Sitede adı göstermek gerekiyorsa `getSite()` / `useSite()` üzerinden gelen `settings.siteName`'i kullanın.

---

## 7. Kimlik ve güvenlik

- **Yönetici hesabı:** `admin` belgesi, scrypt (`hashPw`), `timingSafeEqual` ile karşılaştırma.
- **ADMIN env senkronu:** `ADMIN_EMAIL` + `ADMIN_PASSWORD` tanımlıysa parmak izleri (`envFp`, scrypt) `admin` belgesinde saklanır. Vercel'de bu değerler değişirse ilk yüklemede yönetici girişi bu değerlere sıfırlanır (eski oturumlar düşer, **içerik korunur**). Env değişmedikçe panelden yapılan şifre değişikliği korunur. Env yoksa (yerel) varsayılan: `platinemlak@gmail.com` / `platinadmin`.
- **Oturum:** çerez `pe_admin`, `HttpOnly; SameSite=Strict; Path=/`, `req.secure` ise `Secure`, 7 gün. İmza anahtarı = `SESSION_SECRET` env **ya da** `sha256('pe-session|'+salt+'|'+hash)`; ayrıca token doğrulaması admin hash'ine bağlıdır. Sonuç: şifre değişince **tüm** oturumlar düşer; `account` ucu mevcut oturumu yeniden imzalar. Sunucu tarafında oturum iptali yoktur; tek yol şifre değişikliğidir.
- `trust proxy`: Vercel'de `true`, yerelde `loopback`.
- **Hız sınırı** (`limiter`): örnek başına, bellekte. Mesaj formu 8/10 dk, giriş 10/15 dk. Kaba korumadır; ek olarak formda bal küpü (`website` alanı) var.
- **XSS:** React her metni kaçışlar. `**kalın**` ve mini markdown `shared/markdown.tsx` ile **React öğelerine** çevrilir (HTML üretmez). `dangerouslySetInnerHTML` yalnızca kodda sabit içerik (ikon sprite'ı) ve süzülmüş tema CSS'i (`shared/theme.ts`: renkler `COLOR_RE`, font adı regex) için kullanılır; kullanıcı verisini **asla** oraya koymayın. URL'ler `safeUrl`.
- Yönetici sayfası: `X-Frame-Options: DENY`, `no-store`, `noindex` (`next.config.ts`). Tüm `/api/admin/*` yanıtları `no-store` (`adminRoute`).
- Veri API'sinin 401/403'ü sitede **502**'ye çevrilir: yönetici "oturum düştü" sanıp çıkış yapmasın.
- SVG yüklemesi yasak (XSS). İzinli uzantılar: jpg, jpeg, png, webp, gif, avif, ico; en fazla 15 MB.

---

## 8. HTTP uçları (`src/app/api/`)

Her uç `route()` (herkese açık) ya da `adminRoute()` (yönetici) ile sarılır: hata eşleme, JSON hata gövdesi, `no-store`.

Sayfalar:
| | |
| --- | --- |
| `/`, `/ilanlar?d=&t=&ilce=&mah=&p=…`, `/ilan/<id>`, `/kurumsal`, `/sektorden[/<slug>]`, `/degerleme`, `/iletisim?konu=` | Site (sunucuda çizilir). Eski `/#/…` adresleri `SiteEffects` tarafından yeni yola yönlenir; içerikteki `#/…` bağlantıları `toHref()` ile çizimde çevrilir. |
| `/yonetici/**` (`/yönetici` → yönlendirme) | Panel. |

Herkese açık API:
| | |
| --- | --- |
| `GET /api/public` | `publicData` (yalnız aktif ilanlar, yayımlanmış yazılar). |
| `POST /api/messages` | Ziyaretçi formu (doğrulama: ad, ≥10 karakter mesaj, telefon ya da e-posta; bal küpü). |
| `GET /api/preview?path=` | Siteyi Gör (Draft Mode, bkz. §5). |
| `POST /api/admin/login` · `logout` · `GET me` | Oturum. |

Yönetici (`/api/admin/*`, `adminRoute`: `fresh` veri + oturum doğrulama → `{ req, db, params }`):
| | |
| --- | --- |
| `GET data` | Tüm belgeler + mesajlar + `defaults.theme` + `email` + `env{uploadMode, storage, demo, tokens, mediaBase}`. |
| `PUT settings` · `content` · `locations` | Tek parça belgeler (tam değiştirme; `settings._brandV` korunur). |
| `PUT brand` | Marka Bilgileri (bkz. §6). |
| `POST/PUT listings|posts|agents` · `PUT/DELETE …/[id]` | CRUD + toplu kayıt. İlan id'si değiştirilebilir (çakışma kontrolü var). |
| `PATCH/DELETE messages/[id]`, `POST messages/read-all` | Mesajlar. |
| `POST upload/sign` | **direct** mod: imzalı yükleme adresleri (en fazla 40 dosya; `<ad>~<boyut>` adları aynı kökü paylaşır). |
| `POST upload` | **local** mod (FormData alanı `files`): `public/uploads/YYYY-MM/`; demo'da data URL. |
| `GET/DELETE media` | Medya kütüphanesi (`used` = içerikte kaç yerde geçtiği; boyut sürümleri tek kayıt, silme hepsini siler). |
| `POST media/replace` | Eski görsel adreslerini yenileriyle bütün belgelerde değiştirir. |
| `PUT account` | E-posta/şifre (mevcut şifre zorunlu, yeni ≥ 6 karakter). |
| `GET backup` · `POST restore` | Yedek: `{ app: 'emlak-ajans', version: 2, ...belgeler, messages }`. `BACKUP_APPS` eski `platinemlak` yedeklerini de kabul eder. |

DEMO'da yazma uçları "başarılı gibi" yanıtlar, hiçbir şey kalıcı olmaz (`server/demo.ts`, `handlers.ts`).
Bilinmeyen site yolu → 404 sayfası; bilinmeyen `/api/*` → 404 JSON; sunucu hatası → `error.tsx` ("Site şu an açılamadı") ya da JSON.

---

## 9. Görseller

- Yükleme modu (`/api/admin/data` → `env.uploadMode`): DEMO ya da file → `local`; remote → `direct`.
- **direct:** panel → `POST /api/admin/upload/sign { files, caps: ['put'] }` → veri API'si imzalı adres döner → **tarayıcı** dosyayı doğrudan depoya yükler, aynı anda en fazla 4. İki depo var (seçimi veri API'si yapar, bkz. Emlak-Veritabani `src/media.js`):
  - **Cloudflare R2** (veri API'sinde `R2_*` tanımlıysa; indirme trafiği ücretsiz): öğe `{ uploadUrl, method: 'PUT', headers }` gelir; panel ham dosyayı `headers`'taki başlıklarla **aynen** PUT eder (`content-type` ve `cache-control` imzaya dahildir, değiştirilirse R2 reddeder). Adres: `${R2_PUBLIC_URL}/<site_id>/<yyyy-mm>/<ad>-<rastgele>~<boyut>.webp`.
  - **Supabase Storage** (R2 yoksa ya da istek `caps: ['put']` bildirmiyorsa: eski site sürümleri bozulmasın diye): FormData PUT, `cacheControl=31536000`, `x-upsert:false`. Adres: `${SUPABASE_URL}/storage/v1/object/public/media/<site_id>/…`.
- `store.meta.publicBase` = yeni yüklemelerin deposu, `store.meta.mediaBases` = görsel bulunabilecek tüm depolar. Panel `DATA.env.mediaBase` ile birincil depo dışındaki görselleri tanır.
- Görseller **hiçbir sunucu fonksiyonundan geçmez.** "15 site aynı anda, görseller anında" vaadi buna dayanır; görseli sunucu üzerinden proxy'leyen bir şey yazmayın.
- Site düzeni her görsel deposu kökenine `preconnect`/`dns-prefetch` ekler (`mediaOrigins()`). `SiteImage` `decoding="async"`, ilk görsellerde `fetchPriority="high"`, diğerlerinde `loading="lazy"` kullanır. **`next/image` kullanılmaz** (görsel sunucu fonksiyonundan geçmemeli, bkz. yukarı).

### Sıkıştırma ve boyut sürümleri (CDN çıkışı/depo tasarrufu: Supabase ücretsiz planda çıkış 5 GB/ay)
- **Panel (`src/client/upload.ts` → `optimize()`)** her fotoğrafı yüklemeden önce tarayıcıda 3 dosyaya çevirir: uzun kenar **1920 / 1024 / 512** px, **WebP** (tarayıcı WebP üretemiyorsa JPEG; saydam PNG → PNG). Kalite önce 0.82; bütçe (`IMG_BUDGET`: 380 / 150 / 55 KB) aşılırsa 0.77 → **0.72'nin altına inilmez** (çamurlaşmasın). Kademeli yarılama ile küçültme, küçük boyutlarda hafif keskinleştirme; EXIF (GPS dahil) silinir. GIF/ICO ve çözülemeyen dosyalar olduğu gibi gider. Demo'da tek 1024 dosya.
- **Adlandırma sözleşmesi:** `<kök>~1920.webp`, `<kök>~1024.webp`, `<kök>~512.webp` (regex `VAR_RE`/`VAR_URL_RE`). Panel adları `<ad>~<boyut>.<uzantı>` gönderir; veri API'si (`/v1/media/sign`) ve yerel multer aynı istekteki aynı `<ad>`'a **tek kök** verir. İçeriğe yalnızca **~1920** adresi yazılır. Bu sözleşmeyi bozmayın: site, panel, medya listesi ve silme ona dayanır.
- Bir istek ≤ 40 dosya: `sendGroups()` grupları bölmeden 39'luk parçalara ayırır.
- **Site (`shared/images.ts` → `imageAttrs(src, kind)`, bileşen `SiteImage`)** `srcset` kurar: `card` (512/1024, telefonda 1920 inmez), `full` (galeri/kapak 1024/1920), `thumb` (yalnız 512). Arka planlar `bgVars()` (`shared/images.ts`) ile `--bg` (1920) / `--bg-s` (≤ 959 px: 1024). Anasayfa slaytlarında (`HeroSlider`) yalnız ilk görsel açılışta iner, sonrakiler sırası gelince. Logo, danışman fotoğrafı ve panel önizlemeleri (`small()`) 512 kullanır. Boyut sürümü olmayan eski adresler olduğu gibi çalışır.
- **Medya listesi** (`GET /api/admin/media`) boyutları tek kayıtta toplar (`url` = 1920, `thumb` = 512, `size` = toplam, `variants`); `DELETE` bütün boyutları siler. `/uploads/seed/` listede gösterilmez.
- **Eski görseller:** Medya sayfasındaki "N eski görseli optimize et" düğmesi (`client/upload.ts` → `optimizeOld()`) sürümü olmayan her görseli indirir, sıkıştırıp yükler, `POST /api/admin/media/replace { map: {eski: yeni} }` ile bütün belgelerde adresi değiştirir (yeni adres `VAR_URL_RE`'ye ve `safeUrl`'e uymalı), sonra eskisini siler. 6'şarlı partiler; yarıda kalırsa biten partiler kalıcı.
- **Yeni depoya taşıma:** Medya sayfasındaki "N görseli yeni depoya taşı" düğmesi (`moveOld()`) birincil depo dışında duran (ör. R2'ye geçmeden önce Supabase'e yüklenmiş), boyut sürümlü görselleri **yeniden sıkıştırmadan** indirir, yeni depoya yükler, `media/replace` ile adresleri değiştirir, eskilerini siler. Aynı 6'şarlı parti mantığı.
- **Örnek görseller** `public/uploads/seed/<ad>~{1920,1024,512}.webp` olarak repodadır (eski `.jpg`'ler de durur). `loadDb` (`server/db.ts`) eski `/uploads/seed/<ad>.jpg` adreslerini bir kez `~1920.webp`'ye çevirip yazar. Yeni örnek görsel eklerseniz üç WebP sürümünü de ekleyin.

---

## 10. Ön yüz kuralları

### Genel
- Varsayılan **Server Component**. `'use client'` yalnızca durum, olay ya da tarayıcı API'si gereken en küçük bileşene konur. Sunucudan istemci bileşenine **fonksiyon geçirilemez**; veri geçirin (ör. `Slider`'ın `perView` dizisi).
- Sunucu kodu (`src/server/*`) istemci bileşenine import edilmez; ortak hesap `src/shared/`'a gider.
- Bağlantılar `paths` (`shared/links.ts`) ile kurulur; içerikten gelen adresler `toHref()` / `SmartLink` ile çizilir (iç adres → Next `Link`).

### Ziyaretçi sitesi (`src/app/(site)`, `src/components/site`)
- Veri: sayfa ve düzen `getSite()` (`server/site.ts`, React `cache` ile istek başına tek okuma) → `{ settings, content, listings, posts, …, preview, catalog }`. İstemci bileşenleri `useSite()` (`SiteProvider`) ile küçük bir ilan dizinine, bildirime ve mesaj penceresine ulaşır.
- Yeni sayfa: `src/app/(site)/<yol>/page.tsx` + `generateMetadata`; başlık şablonu `%s | <marka>` düzende.
- Metin yardımcıları: `Inline` (`**kalın**` + satır sonu), `Markdown` (`##`, `-`, `1.`, paragraf), `tpl` (`{yil}`, `{adet}` gibi istemci yer tutucuları), `fmt`, `norm` (Türkçe arama), `<Icon name>`.
- Gövde sınıfları (`lock`, `stuck`, `nav-open`) `document.body` üzerinde açılıp kapanır (`useBodyLock`, `SiteEffects`).
- `SiteEffects` (tek istemci bileşeni): eski hash yönlendirmesi, yapışkan header, başa dön, görünürlük animasyonu + sayaç, kart önceden indirme, görsel hata yedeği, telefon/WhatsApp olayı, service worker kaydı.

### Ziyaretçi önbelleği ve önceden indirme (`public/sw.js` + `client/prefetch.ts`)
- **Service worker** (`/sw.js`, kapsam `/`, `must-revalidate`):
  - Sayfa gezinmesi: **önce ağ**, 2,5 sn'de yanıt yoksa ya da çevrimdışıysa son görülen sürüm. (Next sayfaları içerik özetli dosyalara bağlıdır; eski HTML'i öne almak deploy sonrası tutarsızlık yaratır, bu yüzden önce ağ.)
  - `/_next/static/*`: önce önbellek. Görseller (`destination=image`): önce önbellek, başka kökenliler **CORS ile** (opak yanıt Chrome'da ~7 MB yer sayar), en fazla 400. Google Fonts: önce önbellek.
  - **Dokunulmayanlar:** `/api/*`, `/yonetici`, RSC istekleri, GET dışı.
  - Acil durum: `KILL = true` + `VERSION` artır → bütün ziyaretçilerde kendini kaldırır. Önbellek yapısı değişirse `VERSION`'ı artırın.
- **Önceden indirme** `prefetchImages([[src, kind]])`: `pickVariant()` tarayıcının srcset ile seçeceği boyutu hesaplar (`IMG_KIND.sizes` ile aynı mantık; birini değiştirirseniz ötekini de). Tetikler: iç bağlantıya gelme/dokunma/odak (ilan → ilk galeri görselleri, yazı → kapak), ekrana giren ilan kartı, galeride sıradaki/önceki fotoğraf. SW varsa ona `postMessage`, yoksa `Image()`. `saveData` ve 2G'de kapalı.
- Gömülü önizleme tarayıcıları (ör. Claude masaüstü paneli) service worker'ı desteklemeyebilir; konsoldaki "fetching the script" hatası oradan gelir. Test için gerçek Chrome kullanın.

### Analitik (Vercel Web Analytics)
- `@vercel/analytics/next` → `<Analytics>` site düzeninde, **yalnızca Vercel'de** (`server/analytics.ts`) ve Siteyi Gör önizlemesi (Draft Mode) değilse. Panel düzenine basılmaz. `VERCEL_ANALYTICS=0` kapatır. Betik/uç adresleri `VERCEL_OBSERVABILITY_*`'tan, regex ile süzülerek.
- Gerçek yollar kullanıldığı için sayfa görüntülemeleri otomatik sayılır; dinamik yollar `/ilan/[id]`, `/sektorden/[slug]` olarak gruplanır.
- Olaylar `track(ad, veri)` (`@vercel/analytics`): `Form Gönderildi {tur}` (`client/forms.ts`), `Telefon Tıklandı {sayfa}`, `WhatsApp Tıklandı {sayfa}` (`SiteEffects`). Olay verisine **kişisel veri (ad, telefon, e-posta, mesaj) koymayın**; değerler düz metin/sayı, ≤ 255 karakter.
- Proje başına Vercel'de **Analytics → Enable** gerekir (kod açamaz). Kapalıysa site etkilenmez.

### Yönetici paneli (`src/app/yonetici`, `src/components/admin`)
- **Yeni ekran:** `screens/<Ad>.tsx` (`'use client'`, `useHead({ title, crumbs, view })` + içerik) → `src/app/yonetici/<yol>/page.tsx` (tek satır) → menüye `nav.ts` → `NAV`.
- **Merkez:** `useAdmin()` → `data`, `setData(fn)`, `reload()`, `toast`, `ask` (onay), `alert`, `pickMedia`, `upload`, `uploadPick`, `brand`/`setBrand`, `logout`. Oturum düşerse (`401`) giriş ekranı açılır; sayfa değişmez.
- **Formlar:** `<Editor source save sections intro help isNew aside>` (`editor/Editor.tsx`). Alan tanımı (`editor/types.ts`): `{ k: 'yol.ile.anahtar', l, t, w, h, ph, … }`; `t`: text (varsayılan) · email · url · date · tel · link (`linkList` önerileri) · datalist · number · money · textarea · inline · md · lines · select · check · color · icon · image · images · coords · list (`flat`, `fixed`, `title`, `thumb`, `new`, `delWarn`, `f`) · sep · custom (`render`). Genişlik `w`: yok = tam satır, 2 = yarım, 3 = üçte bir, 4 = üçte iki. `show(obj)`, `o(obj)` ve `onSet(v, obj)` canlı çalışır.
- Kaydet: buton ya da Ctrl+S; "Geri al"; kaydedilmemiş değişiklik varken panel içi bağlantı ve sekme kapatma sorulur. `save` bir nesne döndürürse form o nesneyle yeniden kurulur (sunucu veriyi dönüştürüyorsa; ör. Marka).
- Belge kayıtları `useDocs()`: `putSettings`, `putContent`, `putLocations`, `putBrand`, `contentPart(key)`. Marka alanları için **her zaman** `putBrand`.
- Durum değişikliği yapan sağlayıcı fonksiyonları (`registerSave`, `setDirty` vb.) **sabit** (`useCallback`) kalmalı: düzenleyicinin etkisi onlara bağlıdır, değişirlerse kirli durum sıfırlanır (yaşandı).
- "Siteyi Gör" bağlantıları `previewHref(path)` (`components/admin/links.ts`).

### CSS
- Kapsayıcı `.wrap` yatay padding verir (masaüstü 40 px, mobil 16 px). **`padding: X 0` kısayolu kullanmayın**; yan boşluğu sıfırlar ve içerik sola yapışır (geçmişte yaşandı). Dikey için `padding-block` kullanın.
- Tema renkleri CSS değişkenleridir (`--navy`, `--red`, `--band`…); düzen `<style id="themeVars">` ile basar (`shared/theme.ts`). Panel kaydedilen temayı anında uygular.
- Eski sınıf adları korunmuştur; bileşen yazarken `site.css` / `admin.css`'teki sınıfları kullanın. CSS ve JS dosyalarını Next içerik özetiyle sürümler ve 1 yıl önbellekler.

---

## 11. Yerelde çalıştırma ve doğrulama

```bash
npm install
npm run dev          # http://localhost:3000 · panel: /yonetici
npm run typecheck    # tsc --noEmit
npm run check        # tip denetimi + next build (push öncesi zorunlu)
npm run build && npx next start -p 3100   # üretim sürümünü başka portta deneme
```

- Yerel mod `data/` klasörünü kullanır. Kullanıcının `data/` klasörü **gerçek müşteri verisi** olabilir: deneme yaparken projeyi geçici bir klasöre kopyalayın ya da `data/` yedeğini alın. Marka geçişi ilk açılışta bu veriyi kalıcı olarak dönüştürür.
- Port 3000 kullanıcının kendi sunucusu olabilir; testler için başka port kullanın ve **yalnızca kendi başlattığınız süreçleri** durdurun (Windows'ta arka plan kabuğunu durdurmak `node` sürecini her zaman durdurmaz; portu dinleyen süreci kontrol edin).
- Otomatik test paketi yok. Değişiklik sonrası asgari kontrol:
  1. `npm run check`
  2. Yerelde aç: `/`, tüm site sayfaları, `/yonetici` → giriş → ilgili panel sayfası → değiştir (kaydet çubuğu "kaydedilmemiş" demeli) → kaydet.
  3. Marka değişikliği yaptıysanız: Marka Bilgileri'nden ad/şehir/alan adı değiştirip sitede header, footer (telif + logo + e-posta), başlık (`<title>`) ve sayfa metinlerinde eski değer kalmadığını kontrol edin.
  4. Duyarlılık: 1920 px'te içerik sol kenarı header ile hizalı, 375 px'te sol/sağ 16 px ve yatay taşma yok.
  5. Remote/OIDC davranışını değiştirdiyseniz: sahte Supabase + sahte OIDC sağlayıcısı (jose ile RS256 anahtar, JWKS sunucusu, veri API'sinde `VERCEL_OIDC_ISSUER_PREFIX`) ile iki siteyi aynı anda çalıştırıp yalıtımı test edin: giriş bilgileri, marka, mesaj, medya klasörü, yabancı hesap/sahte imza/süresi dolmuş jeton reddi.

---

## 12. Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Vercel'de **evet** | Panel girişi. Değişirse giriş sıfırlanır, içerik kalır. |
| `DEMO` | hayır | `1` = demo kurulum. |
| `DATA_API_KEY` | hayır | Yalnızca Vercel dışı sunucu. |
| `DATA_API_URL` | hayır | Veri API'si taşınırsa. Varsayılan: `https://emlak-veritabani.vercel.app` (`src/server/config.ts`). |
| `DATA_API_TIMEOUT_MS` | hayır | Varsayılan 10000. |
| `SESSION_SECRET` | hayır | Boşsa admin kaydından türetilir. |
| `CACHE_TTL_MS` | hayır | Ziyaretçi önbelleği (remote varsayılan 5000). |
| `VERCEL_ANALYTICS` | hayır | `0` = Vercel Web Analytics betiğini basma. |

Vercel'in kendi verdikleri: `VERCEL`, `VERCEL_OIDC_TOKEN` (build), `VERCEL_GIT_COMMIT_SHA`, `VERCEL_DEPLOYMENT_ID`, `VERCEL_OBSERVABILITY_CLIENT_CONFIG` / `VERCEL_OBSERVABILITY_BASEPATH` (Analytics açıksa).

---

## 13. Deploy ve teslim

- Müşteri projesi, veri API'siyle **aynı Vercel hesabında/takımında** açılmalı (şu an `semos-projects`); aksi hâlde veri API'si OIDC kimliğini reddeder.
- Vercel → Settings → Security → "Secure backend access with OIDC federation" açık olmalı (yeni projelerde varsayılan açık).
- Ayrıntılı teslim adımları `README.md`'de. README kullanıcıya dönüktür, bu dosya geliştiriciye. Davranış değişirse **ikisini de** güncelleyin.
- Bölge `fra1` (Türkiye'ye yakın; Supabase de Frankfurt). Değiştirmeyin.
- Ziyaretçi istatistiği için her projede Vercel → **Analytics → Enable** (bkz. §10 Analitik).
- Build veri API'sine bağlanmaz; derleme her koşulda veriden bağımsız geçer. Node ≥ 20.9.

---

## 14. Bilinen sınırlar / tuzaklar

- Hız sınırlayıcı örnek başınadır (sunucusuz).
- İmzalı oturumlar sunucuda tek tek iptal edilemez.
- Yerel moddan Supabase'e taşımada `/uploads/...` görselleri taşınmaz (yedek yalnızca JSON).
- `settings`'i tam değiştiren `PUT /api/admin/settings` ile marka alanlarını değiştirmek marka senkronunu atlar; marka alanları için her zaman `PUT /api/admin/brand` kullanın.
- Medya "kullanım sayısı" içerikte URL metin araması ile hesaplanır (yaklaşık).
- `public/uploads/` altında yerel testlerden kalan dosyalar olabilir; git dışıdır, deploy'a girmez.
- `/yonetici` başka sitede çerçeve (iframe) içinde açılamaz (DENY); panel testlerini doğrudan sekmede yapın.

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
