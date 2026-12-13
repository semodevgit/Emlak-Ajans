/* ============================================================
   Ziyaretçi önbelleği (Service Worker)
   Amaç: siteye tekrar gelen ziyaretçi görselleri ve uygulama dosyalarını
   yeniden indirmesin; yavaş/yok bağlantıda sayfa yine açılsın.

   - Sayfalar (gezinme):      önce ağ; ağ 2,5 sn'de yanıt vermezse ya da yoksa
                              son görülen sürüm önbellekten. (Next.js sayfaları
                              sürümlü dosyalara bağlıdır; eski HTML'i öne almak
                              yeni deploy sonrası tutarsızlık yaratır.)
   - /_next/static/*:         önce önbellek (adlar içerik özetlidir, asla bayatlamaz).
   - Görseller:               önce önbellek. Görsel adresleri içerik başına benzersizdir
                              (yeni fotoğraf = yeni adres). En fazla IMG_MAX adet.
   - Google Fonts:            önce önbellek.
   - Dokunulmayanlar:         /api/*, /yonetici, Next.js veri istekleri (RSC), GET dışı.
   Sorun olursa: VERSION'ı artırıp KILL = true yapın; bütün ziyaretçilerde kendini kaldırır.
   Önbellek yapısı değişirse VERSION'ı artırın (eski önbellekler silinir).
   ============================================================ */
'use strict';
const VERSION = 2;
const KILL = false;
const PAGE = `sayfa-v${VERSION}`, ASSET = `dosya-v${VERSION}`, IMG = `gorsel-v${VERSION}`, FONT = `font-v${VERSION}`;
const KEEP = [PAGE, ASSET, IMG, FONT];
const IMG_MAX = 400;
const PAGE_MAX = 40;
const ASSET_MAX = 300;
const PREFETCH_MAX = 24;
const NAV_TIMEOUT = 2500;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (KILL || !KEEP.includes(k)) await caches.delete(k);
  if (KILL) {
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
    return;
  }
  await self.clients.claim();
})()));

const skip = u => u.origin === location.origin && (
  u.pathname.startsWith('/api/') || /^\/(yonetici|y%C3%B6netici)/i.test(u.pathname) || u.pathname === '/sw.js');
const isAsset = u => u.origin === location.origin && u.pathname.startsWith('/_next/static/');
const isFont = u => u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
const isRsc = req => req.headers.get('RSC') === '1' || req.headers.has('Next-Router-State-Tree');

self.addEventListener('fetch', e => {
  if (KILL) return;
  const req = e.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch { return; }
  if (!/^https?:$/.test(u.protocol) || skip(u) || isRsc(req)) return;
  if (req.mode === 'navigate') { if (u.origin === location.origin) e.respondWith(page(e)); return; }
  if (isAsset(u)) return e.respondWith(cacheFirst(ASSET, req, ASSET_MAX));
  if (req.destination === 'image' && !u.search) return e.respondWith(image(req.url, req));
  if (isFont(u)) return e.respondWith(cacheFirst(FONT, req));
});

/* ---------- Sayfa: önce ağ, gecikirse / yoksa önbellek ---------- */
async function page(e) {
  const cache = await caches.open(PAGE);
  const url = new URL(e.request.url);
  const preview = url.searchParams.has('v'); // eski "Siteyi Gör" önizlemesi: önbelleğe yazılmaz
  const net = fetch(e.request).then(async r => {
    if (r.ok && r.type === 'basic' && !preview && (r.headers.get('content-type') || '').includes('text/html')) {
      await cache.put(e.request.url, r.clone());
      trim(cache, PAGE_MAX);
    }
    return r;
  });
  const timeout = new Promise(res => setTimeout(() => res(null), NAV_TIMEOUT));
  try {
    const first = await Promise.race([net, timeout]);
    if (first) return first;
    const hit = await cache.match(e.request.url);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return await net;
  } catch {
    return (await cache.match(e.request.url)) || (await cache.match(location.origin + '/')) || Response.error();
  }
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
    if (cacheable) { await cache.put(url, r.clone()); trim(cache, IMG_MAX); }
    return r;
  })();
  inflight.set(url, p);
  try { return (await p).clone(); } finally { inflight.delete(url); }
}

const trimming = new Set();
async function trim(cache, max) {
  if (trimming.has(max)) return; trimming.add(max);
  try { const keys = await cache.keys(); for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]); } // en eskiler önce
  finally { trimming.delete(max); }
}

async function cacheFirst(name, req, max) {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') { await cache.put(req, r.clone()); if (max) trim(cache, max); }
  return r;
}

/* ---------- Önceden indirme: site görünmesi muhtemel görselleri boşta iken ister ---------- */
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
