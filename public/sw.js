/* ============================================================
   Ziyaretçi önbelleği (Service Worker)
   Amaç: siteye ikinci kez gelen ziyaretçi sayfayı ağı beklemeden görsün,
   görseller yalnızca yeni ya da değişmişse insin.

   - Sayfa (/):            önce önbellek, arkada güncel sürüm kontrolü. Değiştiyse
                           önbellek yenilenir ve sayfaya "site-updated" mesajı gider
                           (site.js uygun anda sessizce yeniler).
   - /assets/*?v=…:        önce önbellek (adres her deploy'da değişir; eskiler silinir).
   - Görseller:            önce önbellek. Görsel adresleri içerik başına benzersizdir
                           (yeni fotoğraf = yeni adres), yani önbellekteki görsel asla
                           bayatlamaz; yalnızca yeni adresler indirilir. En fazla IMG_MAX adet.
   - Google Fonts:         önce önbellek.
   - Yönetici paneli, /api/*, "Siteyi Gör" önizlemesi (?v=), POST istekleri: hiç dokunulmaz.
   Sorun olursa: VERSION'ı artırıp KILL = true yapın; bütün ziyaretçilerde kendini kaldırır.
   ============================================================ */
'use strict';
const VERSION = 1;
const KILL = false;
const PAGE = `sayfa-v${VERSION}`, ASSET = `dosya-v${VERSION}`, IMG = `gorsel-v${VERSION}`, FONT = `font-v${VERSION}`;
const KEEP = [PAGE, ASSET, IMG, FONT];
const IMG_MAX = 400;
const PREFETCH_MAX = 24;

// İlk ziyarette sayfa henüz bu worker'dan geçmedi: kurulurken önbelleğe alınır, ikinci ziyaret anında açılır
self.addEventListener('install', e => {
  self.skipWaiting();
  if (!KILL) e.waitUntil(caches.open(PAGE).then(c => c.add(new Request('/', { cache: 'no-cache' }))).catch(() => {}));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (KILL || !KEEP.includes(k)) await caches.delete(k);
  if (KILL) {
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
    return;
  }
  await self.clients.claim();
})()));

const isPage = u => u.origin === location.origin && (u.pathname === '/' || u.pathname === '/index.html') && !u.search;
const isAsset = u => u.origin === location.origin && /^\/(assets)\/[\w.-]+\.(css|js)$/.test(u.pathname) && u.searchParams.has('v');
const isFont = u => u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';

self.addEventListener('fetch', e => {
  if (KILL) return;
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch { return; }
  if (!/^https?:$/.test(u.protocol)) return;
  if (u.origin === location.origin && (u.pathname.startsWith('/api/') || /^\/(yonetici|y%C3%B6netici)/i.test(u.pathname) || u.pathname.startsWith('/admin-assets/') || u.pathname === '/sw.js')) return;
  if (req.mode === 'navigate') { if (isPage(u)) e.respondWith(page(e)); return; }
  if (isAsset(u)) return e.respondWith(asset(req, u));
  if (req.destination === 'image' && !u.search) return e.respondWith(image(req.url, req));
  if (isFont(u)) return e.respondWith(cacheFirst(FONT, req));
});

/* ---------- Sayfa: önbellekten anında, arkada kontrol ---------- */
async function page(e) {
  const cache = await caches.open(PAGE), key = new Request(location.origin + '/');
  const cached = await cache.match(key);
  // Karşılaştırma metni ŞİMDİ okunur: yanıt ziyaretçiye verildikten sonra gövdesi bir daha okunamaz
  const oldText = cached ? cached.clone().text() : Promise.resolve(null);
  const fresh = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async r => {
    if (!r.ok || r.type !== 'basic' || !(r.headers.get('content-type') || '').includes('text/html')) return r;
    const text = await r.clone().text();
    const old = await oldText;
    if (old !== text) {
      await cache.put(key, r.clone());
      if (old !== null) notify(e.resultingClientId || e.clientId);
    }
    return r;
  });
  if (cached) { e.waitUntil(fresh.catch(() => {})); return cached; }
  return fresh;
}
async function notify(id) {
  // Sayfa henüz yüklenmemiş olabilir: kısa aralıklarla birkaç kez dene
  for (let i = 0; i < 20; i++) {
    const list = await self.clients.matchAll({ type: 'window' });
    const target = list.filter(c => !id || c.id === id);
    if (target.length) { target.forEach(c => c.postMessage({ type: 'site-updated' })); return; }
    await new Promise(r => setTimeout(r, 250));
  }
}

/* ---------- CSS/JS: sürümlü adres → önce önbellek; aynı dosyanın eski sürümleri silinir ---------- */
async function asset(req, u) {
  const cache = await caches.open(ASSET);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) {
    await cache.put(req, r.clone());
    for (const k of await cache.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await cache.delete(k); }
  }
  return r;
}

/* ---------- Görseller ---------- */
async function fetchImage(url, req) {
  // Başka kökenli görseller CORS ile istenir: "opak" yanıt önbellekte çok yer kaplar (Chrome ~7 MB sayar)
  const same = new URL(url).origin === location.origin;
  try {
    const r = await fetch(url, same ? {} : { mode: 'cors', credentials: 'omit' });
    if (r.ok) return { r, cacheable: true };
  } catch {}
  return { r: req ? await fetch(req) : await fetch(url, { mode: 'no-cors' }), cacheable: false };
}
const inflight = new Map();
async function image(url, req) {
  const cache = await caches.open(IMG);
  const hit = await cache.match(url);
  if (hit) return hit;
  if (inflight.has(url)) return (await inflight.get(url)).clone();
  const p = (async () => {
    const { r, cacheable } = await fetchImage(url, req);
    if (cacheable) { await cache.put(url, r.clone()); trim(cache); }
    return r;
  })();
  inflight.set(url, p);
  try { return (await p).clone(); } finally { inflight.delete(url); }
}
let trimming = false;
async function trim(cache) {
  if (trimming) return; trimming = true;
  try { const keys = await cache.keys(); for (let i = 0; i < keys.length - IMG_MAX; i++) await cache.delete(keys[i]); } // en eskiler önce
  finally { trimming = false; }
}

async function cacheFirst(name, req) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') await cache.put(req, r.clone());
  return r;
}

/* ---------- Önceden indirme: site.js görünür olması muhtemel görselleri boşta iken ister ---------- */
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'prefetch' || !Array.isArray(d.urls)) return;
  const urls = d.urls.filter(x => typeof x === 'string' && /^(https?:\/\/|\/uploads\/)/.test(x)).slice(0, PREFETCH_MAX);
  e.waitUntil((async () => {
    const cache = await caches.open(IMG);
    for (const raw of urls) {
      const url = new URL(raw, location.origin).href;
      if (await cache.match(url)) continue;
      await image(url).catch(() => {}); // sırayla: ziyaretçinin asıl isteklerinin önüne geçmesin
    }
  })());
});
