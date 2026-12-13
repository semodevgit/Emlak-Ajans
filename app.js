/* ============================================================
   Emlak Ajans – Express uygulaması
   Yerelde server.js, Vercel'de api/index.js bu uygulamayı çalıştırır.

   Veri:   DATA_API_URL + DATA_API_KEY varsa → Emlak-Veritabani API'si (Supabase)
           yoksa → data/*.json (yerel geliştirme)
   Görsel: uzak modda tarayıcı görseli doğrudan Supabase Storage'a yükler,
           site de görseli oradan (CDN) gösterir; hiçbir görsel bu
           sunucunun içinden geçmez.
   ============================================================ */
'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const DEFAULTS = require('./lib/defaults');
const brand = require('./lib/brand');
const session = require('./lib/session');
const { createStore } = require('./lib/store');

const ROOT = __dirname;
const IS_VERCEL = !!process.env.VERCEL;
const DEMO = process.env.DEMO ? process.env.DEMO === '1' : !!require('./package.json').demo;
const DOCS = ['settings', 'content', 'locations', 'agents', 'listings', 'posts', 'admin'];
const COLLECTIONS = ['settings', 'content', 'locations', 'agents', 'listings', 'posts', 'messages'];
const BACKUP_APPS = ['emlak-ajans', 'platinemlak'];
const DEFAULT_ADMIN = DEMO
  ? { email: 'demo@demoemlak.com', password: 'demo1234' }
  : { email: process.env.ADMIN_EMAIL || 'platinemlak@gmail.com', password: process.env.ADMIN_PASSWORD || 'platinadmin' };

const store = createStore({ root: ROOT, isVercel: IS_VERCEL, demo: DEMO });
/* Ziyaretçi sayfaları için kısa önbellek (uzak modda veri servisine her istekte gidilmez). */
const CACHE_TTL = process.env.CACHE_TTL_MS !== undefined ? +process.env.CACHE_TTL_MS : store.kind === 'remote' ? 5000 : 0;

/* ================= YARDIMCILAR ================= */
const clone = o => JSON.parse(JSON.stringify(o));
const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 64).toString('hex');
const newAdmin = () => { const salt = crypto.randomBytes(16).toString('hex'); return { email: DEFAULT_ADMIN.email, salt, hash: hashPw(DEFAULT_ADMIN.password, salt) }; };
const checkPw = (admin, pw) => {
  const a = Buffer.from(hashPw(pw, admin.salt), 'hex'), b = Buffer.from(admin.hash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/* Oturum imza anahtarı: SESSION_SECRET verilmişse o; yoksa yönetici kaydının gizli
   tuzundan türetilir (yalnızca sunucuda durur). Şifre değişince tüm oturumlar düşer. */
const sessionKey = admin => process.env.SESSION_SECRET
  || crypto.createHash('sha256').update(`pe-session|${admin.salt}|${admin.hash}`).digest('hex');

/* ADMIN_EMAIL / ADMIN_PASSWORD Vercel'de değiştirilirse yönetici girişi ona göre yenilenir.
   Panelden yapılan şifre değişikliği, ortam değişkenleri değişmedikçe korunur. */
let envFp;
const adminEnvFp = () => envFp ??= (!DEMO && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)
  ? hashPw(`${process.env.ADMIN_EMAIL}\n${process.env.ADMIN_PASSWORD}`, 'emlak-ajans-env') : '';

/* ================= VERİ (önbellekli) ================= */
let cache = null, cacheAt = 0, inflight = null;
async function loadDb() {
  const docs = await store.loadDocs(DOCS);
  const db = {}, seed = {};
  for (const n of DOCS) {
    if (docs[n] == null) { db[n] = n === 'admin' ? newAdmin() : clone(DEFAULTS[n]); seed[n] = db[n]; }
    else db[n] = docs[n];
  }
  const fp = adminEnvFp();
  if (fp && db.admin.envFp !== fp) { db.admin = { ...newAdmin(), envFp: fp }; seed.admin = db.admin; }
  if (brand.migrate(db)) Object.assign(seed, { settings: db.settings, content: db.content, posts: db.posts, agents: db.agents });
  // Örnek görsellerin eski .jpg adresleri → sıkıştırılmış WebP boyut sürümleri (idempotent, değişirse bir kez yazılır)
  for (const n of ['settings', 'content', 'listings', 'posts', 'agents']) {
    const s = JSON.stringify(db[n]);
    if (!s || !s.includes('/uploads/seed/')) continue;
    const t = s.replace(/\/uploads\/seed\/([a-z0-9]+)\.jpg/g, '/uploads/seed/$1~1920.webp');
    if (t !== s) { db[n] = JSON.parse(t); seed[n] = db[n]; }
  }
  if (Object.keys(seed).length) await store.saveDocs(seed); // ilk kurulum / tek seferlik geçiş
  return db;
}
async function getDb({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cacheAt < CACHE_TTL) return cache;
  if (!fresh && inflight) return inflight.catch(() => getDb({ fresh: true })); // ortak yükleme başarısızsa kendi kimliğiyle dene
  const p = loadDb().then(db => { cache = db; cacheAt = Date.now(); return db; });
  if (!fresh) { inflight = p; p.finally(() => { if (inflight === p) inflight = null; }).catch(() => {}); }
  return p;
}
async function put(db, name, value) {
  await store.saveDoc(name, value);
  db[name] = value; cache = db; cacheAt = Date.now();
}
async function putMany(db, docs) {
  await store.saveDocs(docs);
  Object.assign(db, docs); cache = db; cacheAt = Date.now();
}

/* ================= SAYFA ŞABLONU ================= */
const THEME_VARS = { navy: 'navy', navy2: 'navy2', band: 'band', red: 'red', redD: 'red-d', text: 'text', ink: 'ink', muted: 'muted', line: 'line', soft: 'soft', blueSoft: 'blue-soft', blue: 'blue', link: 'link', btnBlue: 'btn-blue', lime: 'lime', purple: 'purple', purple2: 'purple2', wa: 'wa' };
const COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i;
const themeOf = s => Object.assign({}, DEFAULTS.theme, (s && s.theme) || {});
function themeCss(t) {
  const vars = Object.entries(THEME_VARS).map(([k, v]) => COLOR_RE.test(String(t[k] || '').trim()) ? `--${v}:${String(t[k]).trim()}` : '').filter(Boolean).join(';');
  const font = /^[\p{L}\d\s-]{1,40}$/u.test(t.font || '') ? t.font : 'Montserrat';
  return { css: `:root{${vars}}body{font-family:'${font}',system-ui,sans-serif}`, font };
}
const escHtml = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const LS = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const safeJson = v => JSON.stringify(v).replace(/</g, '\\u003c').replace(LS, c => '\\u' + c.charCodeAt(0).toString(16));
const safeUrl = u => /^(\/uploads\/|https?:\/\/)/.test(String(u || '')) ? String(u) : '';
const originOf = u => { try { return new URL(u).origin; } catch { return ''; } };

/* Ziyaretçiye giden ayarlar: marka değişkenleri doldurulmuş hâli */
const publicSettings = db => brand.expand(Object.assign({}, db.settings, { theme: themeOf(db.settings) }), brand.tokenMap(db.settings));

function headTags(db, extraTitle) {
  const s = publicSettings(db), t = s.theme, { css, font } = themeCss(t);
  const fam = encodeURIComponent(font).replace(/%20/g, '+');
  // Görsel depolarının kökenleri (R2 + eski görseller için Supabase): bağlantı önceden açılır
  const media = [...new Set([store.meta.publicBase, ...(store.meta.mediaBases || [])].map(originOf).filter(Boolean))];
  return [
    `<title>${escHtml(extraTitle || s.seo?.title || s.siteName)}</title>`,
    `<meta name="description" content="${escHtml(s.seo?.description || '')}">`,
    `<meta name="theme-color" content="${escHtml(t.band)}">`,
    s.favicon && safeUrl(s.favicon) ? `<link rel="icon" href="${escHtml(s.favicon)}">` : '',
    ...media.map(o => `<link rel="preconnect" href="${escHtml(o)}"><link rel="dns-prefetch" href="${escHtml(o)}">`),
    `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link href="https://fonts.googleapis.com/css2?family=${fam}:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">`,
    `<style id="themeVars">${css}</style>`
  ].filter(Boolean).join('\n');
}
function publicData(db) {
  const map = brand.tokenMap(db.settings);
  return {
    settings: publicSettings(db),
    content: brand.expand(db.content, map),
    locations: db.locations,
    agents: db.agents,
    listings: db.listings.filter(l => l.active !== false),
    posts: brand.expand(db.posts.filter(p => p.published !== false), map)
  };
}
/* Vercel Web Analytics: yalnızca Vercel'de (yerelde /_vercel yolu yok). Betik ve uç adresleri
   Vercel'in projeye verdiği yapılandırmadan okunur; yoksa varsayılan /_vercel/insights.
   Otomatik izleme kapalı: site hash yönlendirmeli, sayfa görüntülemeleri site.js route()'tan gönderilir. */
const ANALYTICS_TAG = (() => {
  if (!IS_VERCEL || process.env.VERCEL_ANALYTICS === '0') return '';
  const env = process.env, ok = u => typeof u === 'string' && /^(\/[\w\-./]*|https:\/\/[\w\-.:/]+)$/.test(u) ? u : '';
  let c = {};
  for (const k of ['VERCEL_OBSERVABILITY_CLIENT_CONFIG', 'NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG', 'VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG']) {
    if (env[k]) { try { c = JSON.parse(env[k])?.analytics || {}; } catch {} break; }
  }
  const base = ok(String(env.VERCEL_OBSERVABILITY_BASEPATH || env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_BASEPATH || '').replace(/\/+$/, ''));
  const src = ok(c.scriptSrc) || (base ? `${base}/insights/script.js` : '/_vercel/insights/script.js');
  const data = { 'disable-auto-track': '1', 'view-endpoint': ok(c.viewEndpoint), 'event-endpoint': ok(c.eventEndpoint), endpoint: !c.viewEndpoint && base ? `${base}/insights` : '' };
  const attrs = Object.entries(data).filter(([, v]) => v).map(([k, v]) => ` data-${k}="${escHtml(v)}"`).join('');
  return `<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>\n<script defer src="${escHtml(src)}"${attrs}></script>`;
})();

/* CSS/JS adreslerine sürüm eklenir: her deploy'da tarayıcılar yeni dosyayı hemen alır */
const ASSET_V = (process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || Date.now().toString(36)).slice(0, 12);
const TEMPLATES = {};
function renderPage(name, inject) {
  let html = TEMPLATES[name] ??= fs.readFileSync(path.join(ROOT, 'views', name + '.html'), 'utf8')
    .replace(/(\/(?:assets|admin-assets)\/[\w.-]+\.(?:css|js))"/g, `$1?v=${ASSET_V}"`);
  for (const [k, v] of Object.entries(inject)) html = html.replace(`<!--${k}-->`, () => v);
  return html;
}

/* Basit IP bazlı hız sınırlayıcı (sunucusuz ortamda örnek başına çalışır) */
function limiter(max, windowMs) {
  const hits = new Map();
  return (req, res, next) => {
    const k = req.ip, now = Date.now();
    const arr = (hits.get(k) || []).filter(t => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: 'Çok fazla istek. Lütfen biraz sonra tekrar deneyin.' });
    arr.push(now); hits.set(k, arr);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

/* ================= OTURUM ================= */
const COOKIE = 'pe_admin';
const SESSION_DAYS = 7;
function getToken(req) {
  const m = (req.headers.cookie || '').split(/;\s*/).find(x => x.startsWith(COOKIE + '='));
  return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : '';
}
const isAdmin = (req, db) => session.verify(getToken(req), sessionKey(db.admin), db.admin.hash);
const setCookie = (req, res, val, maxAge) => res.set('Set-Cookie', `${COOKIE}=${encodeURIComponent(val)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${req.secure ? '; Secure' : ''}`);
const startSession = (req, res, db) => setCookie(req, res, session.issue(sessionKey(db.admin), db.admin.hash, SESSION_DAYS), SESSION_DAYS * 86400);

/* ================= UYGULAMA ================= */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', IS_VERCEL ? true : 'loopback');
app.use(express.json({ limit: IS_VERCEL ? '4mb' : '10mb' })); // Vercel istek gövdesi sınırı 4,5 MB
app.use((req, res, next) => (store.withToken ? store.withToken(req.headers['x-vercel-oidc-token'], next) : next())); // Vercel proje kimliği → veri servisi
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Referrer-Policy', 'strict-origin-when-cross-origin'); next(); });

/* Yerelde statik dosyalar (Vercel'de bunları doğrudan CDN sunar) */
app.use('/assets', express.static(path.join(ROOT, 'public', 'assets'), { maxAge: '1h' }));
app.use('/admin-assets', express.static(path.join(ROOT, 'public', 'admin-assets'), { maxAge: 0 }));
app.use('/uploads', express.static(path.join(ROOT, 'public', 'uploads'), { maxAge: '7d', dotfiles: 'deny' }));
// Ziyaretçi önbelleği (service worker). Vercel'de CDN sunar; her açılışta yeniden doğrulanır
app.get('/sw.js', (req, res) => res.set({ 'Cache-Control': 'no-cache', 'Content-Type': 'text/javascript; charset=utf-8' }).sendFile('sw.js', { root: path.join(ROOT, 'public') }));
// Vercel'in kendi yolları (ör. Analytics kapalıyken /_vercel/insights/script.js) siteye düşerse HTML değil 404 dönsün
app.use('/_vercel', (req, res) => res.status(404).type('text/plain').send('Bulunamadı'));

/* ---------- Site ---------- */
const sendSite = wrap(async (req, res) => {
  // Yönetici "Siteyi Gör" ile gelirse önbelleği atla, değişikliği hemen görsün
  const peek = req.query.v !== undefined ? await getDb({ fresh: true }) : null;
  const db = peek && isAdmin(req, peek) ? peek : await getDb();
  const preview = !!peek && db === peek;
  res.set('Cache-Control', preview ? 'private, no-store'
    : store.kind === 'remote' ? 'public, max-age=0, s-maxage=10, stale-while-revalidate=300' : 'no-cache');
  res.type('html').send(renderPage('site', {
    // Yöneticinin "Siteyi Gör" önizlemesi ziyaretçi istatistiğine sayılmaz
    HEAD: headTags(db) + (preview ? '' : '\n' + ANALYTICS_TAG),
    DATA: `<script>window.__SITE__=${safeJson(publicData(db))}</script>`
  }));
});
app.get('/', sendSite);
app.get('/index.html', sendSite);

/* ---------- Yönetici sayfası: /yonetici ve /yönetici ---------- */
app.use(wrap(async (req, res, next) => {
  if (req.method !== 'GET') return next();
  let p; try { p = decodeURIComponent(req.path); } catch { return next(); }
  p = p.replace(/\/+$/, '').toLocaleLowerCase('tr-TR');
  if (p !== '/yonetici' && p !== '/yönetici') return next();
  const db = await getDb({ fresh: true });
  const s = publicSettings(db);
  res.set('Cache-Control', 'no-store');
  res.set('X-Frame-Options', 'DENY');
  res.type('html').send(renderPage('admin', {
    HEAD: headTags(db, `Yönetici Paneli | ${s.siteName}`),
    DATA: `<script>window.__BRAND__=${safeJson({ siteName: s.siteName, logo: s.logo, loginImage: s.admin?.loginImage || '', loginTitle: s.admin?.loginTitle || '', loginText: s.admin?.loginText || '', demo: DEMO ? DEFAULT_ADMIN : null })}</script>`
  }));
}));

/* ---------- Herkese açık API ---------- */
app.get('/api/public', wrap(async (req, res) => {
  const db = await getDb();
  if (store.kind === 'remote') res.set('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=300');
  res.json(publicData(db));
}));

const MSG_TYPES = { iletisim: 'İletişim Formu', ilan: 'İlan Mesajı', video: 'Video Tur Talebi', degerleme: 'Değerleme Talebi' };
app.post('/api/messages', limiter(8, 10 * 60 * 1000), wrap(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // bal küpü (bot)
  if (DEMO) return res.json({ ok: true }); // demo: mesaj kaydedilmez
  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  const m = {
    id: crypto.randomUUID(),
    type: MSG_TYPES[b.type] ? b.type : 'iletisim',
    name: str(b.name, 120), phone: str(b.phone, 40), email: str(b.email, 160),
    message: str(b.message, 4000), listingId: b.listingId ? +b.listingId || null : null,
    extra: str(b.extra, 500),
    date: new Date().toISOString(), read: false
  };
  if (!m.name || m.message.length < 10 || (!m.phone && !m.email)) return res.status(400).json({ error: 'Lütfen formu eksiksiz doldurun.' });
  if (m.listingId) { const l = (await getDb()).listings.find(x => x.id === m.listingId); m.listingTitle = l ? l.title : ''; }
  await store.messages.add(m);
  res.json({ ok: true });
}));

/* ---------- Yönetici API ---------- */
app.post('/api/admin/login', limiter(10, 15 * 60 * 1000), wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const db = await getDb({ fresh: true });
  const ok = String(email || '').trim().toLowerCase() === db.admin.email.toLowerCase() && checkPw(db.admin, password || '');
  if (!ok) return res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
  startSession(req, res, db);
  res.json({ ok: true, email: db.admin.email });
}));
app.post('/api/admin/logout', (req, res) => { setCookie(req, res, '', 0); res.json({ ok: true }); });
app.get('/api/admin/me', wrap(async (req, res) => {
  const db = await getDb({ fresh: true });
  res.set('Cache-Control', 'no-store');
  res.json(isAdmin(req, db) ? { loggedIn: true, email: db.admin.email } : { loggedIn: false });
}));

/* Her yönetici isteği taze veriyle çalışır ve oturumu doğrular */
app.use('/api/admin', wrap(async (req, res, next) => {
  const db = await getDb({ fresh: true });
  if (!isAdmin(req, db)) return res.status(401).json({ error: 'Oturum süresi doldu. Lütfen tekrar giriş yapın.' });
  req.db = db;
  res.set('Cache-Control', 'no-store');
  next();
}));

/* ---------- DEMO: yazma isteklerini başarılı gibi yanıtla, hiçbir şey kaydetme ---------- */
if (DEMO) {
  const multer = require('multer');
  const demoIds = {};
  const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024, files: 20 }, fileFilter: (req, f, cb) => cb(null, /^image\//.test(f.mimetype) && f.mimetype !== 'image/svg+xml') });
  app.use('/api/admin', (req, res, next) => {
    if (req.method === 'GET') return next();
    const db = req.db, b = req.body, parts = req.path.split('/').filter(Boolean), [n, id] = parts;
    if (n === 'upload') return memUpload.array('files', 20)(req, res, err => {
      if (err) return res.status(400).json({ error: 'Yükleme başarısız: ' + err.message });
      const files = (req.files || []).map(f => `data:${f.mimetype};base64,${f.buffer.toString('base64')}`);
      if (!files.length) return res.status(400).json({ error: 'Yalnızca görsel dosyaları yüklenebilir.' });
      res.json({ ok: true, files });
    });
    if (['settings', 'content', 'locations'].includes(n)) return res.json({ ok: true, data: b });
    if (n === 'brand') { const s = Object.assign({}, db.settings, b || {}); return res.json({ ok: true, settings: s, content: db.content, posts: db.posts }); }
    if (['listings', 'posts', 'agents'].includes(n)) {
      if (req.method === 'DELETE' || (req.method === 'PUT' && !id)) return res.json({ ok: true });
      const item = clone(b || {});
      let newId = +id || +item.id;
      if (req.method === 'POST' || !newId) {
        const max = db[n].reduce((m, x) => Math.max(m, +x.id || 0), n === 'listings' ? 1000 : 0);
        demoIds[n] = Math.max(demoIds[n] || max, max) + 1; newId = demoIds[n];
      }
      return res.json({ ok: true, item: prepare(db, n, item, n === 'listings' && +item.id && req.method === 'PUT' ? +item.id : newId) });
    }
    if (n === 'messages' && id && id !== 'read-all' && req.method === 'PATCH') return res.json({ ok: true, item: { id, ...(b || {}) } });
    if (n === 'account') {
      if (!checkPw(db.admin, (b || {}).currentPassword || '')) return res.status(400).json({ error: 'Mevcut şifre hatalı.' });
      return res.json({ ok: true, email: (b && b.email) || db.admin.email });
    }
    if (n === 'restore' && !BACKUP_APPS.includes((b || {}).app)) return res.status(400).json({ error: 'Bu dosya geçerli bir yedek değil.' });
    res.json({ ok: true }); // medya silme, mesaj silme, geri yükleme vb.
  });
}

const uploadMode = () => DEMO || store.kind === 'file' ? 'local' : 'direct';
app.get('/api/admin/data', wrap(async (req, res) => {
  const db = req.db, out = {};
  for (const n of COLLECTIONS) if (n !== 'messages') out[n] = db[n];
  out.messages = await store.messages.list();
  out.settings = Object.assign({}, db.settings, { theme: themeOf(db.settings) });
  out.defaults = { theme: DEFAULTS.theme };
  out.email = db.admin.email;
  out.env = { uploadMode: uploadMode(), storage: store.kind, demo: DEMO, tokens: brand.TOKENS, mediaBase: store.meta.publicBase || '' };
  res.json(out);
}));

/* Tek parça koleksiyonlar: settings, content, locations */
for (const n of ['settings', 'content', 'locations']) {
  app.put('/api/admin/' + n, wrap(async (req, res) => {
    const v = req.body;
    const okType = n === 'locations' ? Array.isArray(v) : v && typeof v === 'object' && !Array.isArray(v);
    if (!okType) return res.status(400).json({ error: 'Geçersiz veri.' });
    if (n === 'settings') v._brandV = req.db.settings._brandV;
    await put(req.db, n, v); res.json({ ok: true, data: v });
  }));
}

/* Marka bilgileri: tek seferde kaydet, eski adı içeriklerde {marka}'ya çevir */
const BRAND_KEYS = ['siteName', 'city', 'domain', 'logo', 'favicon', 'seo', 'contact', 'social', 'admin', 'footer'];
app.put('/api/admin/brand', wrap(async (req, res) => {
  const b = req.body;
  if (!b || typeof b !== 'object' || Array.isArray(b)) return res.status(400).json({ error: 'Geçersiz veri.' });
  const name = String(b.siteName || '').trim();
  if (!name) return res.status(400).json({ error: 'Marka adı boş olamaz.' });
  const db = req.db, oldName = db.settings.siteName, oldCity = String(db.settings.city || '').trim();
  const settings = clone(db.settings);
  for (const k of BRAND_KEYS) if (b[k] !== undefined) settings[k] = b[k];
  settings.siteName = name;
  settings.city = String(settings.city || '').trim();
  const next = { settings, content: clone(db.content), posts: clone(db.posts), agents: clone(db.agents) };
  // Alan adı değiştiyse, eski alan adıyla kalmış e-postalar (iletişim, danışmanlar) yenisine geçer
  if ((b.contact || {}).email === undefined || b.contact.email === (db.settings.contact || {}).email) brand.syncEmails(next, [db.settings.domain]);
  // Logo yazısına panelde dokunulmadıysa ve eski adı gösteriyorsa yeni adı alır
  const oldLogo = db.settings.logo || {}, sentLogo = settings.logo || {};
  if (sentLogo.bold === oldLogo.bold && sentLogo.rest === oldLogo.rest) { settings.logo = { ...sentLogo }; brand.syncLogo(settings, [oldName]); }
  brand.tokenize(next, [oldName, name]); // içerikte düz yazılmış eski/yeni ad → {marka}
  brand.tokenizeCity(next, oldCity); //      eksiz eski şehir adı → {sehir}
  if (settings.city !== oldCity) brand.tokenizeCity(next, settings.city);
  await putMany(db, next);
  // Şehir değiştiyse, "Kayseri'de" gibi elle düzeltilmesi gereken yerleri bildir
  const cityLeft = oldCity && settings.city !== oldCity ? brand.leftovers(next, oldCity) : [];
  res.json({ ok: true, ...next, cityLeft, oldCity });
}));

/* Liste koleksiyonları: listings, posts, agents */
const slugify = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'yazi';
function prepare(db, n, item, id) {
  item.id = id;
  if (n === 'posts') {
    let base = slugify(item.slug || item.title), s = base, i = 2;
    while (db.posts.some(p => p.slug === s && p.id !== id)) s = `${base}-${i++}`;
    item.slug = s;
  }
  if (n === 'listings') {
    for (const k of ['price', 'm2', 'net', 'katlar', 'yas', 'lat', 'lng', 'ag']) if (item[k] !== undefined && item[k] !== '') item[k] = +item[k] || 0;
    for (const k of ['imgs', 'feats', 'ozel']) if (!Array.isArray(item[k])) item[k] = [];
    if (!item.date) item.date = new Date().toISOString().slice(0, 10);
  }
  return item;
}
for (const n of ['listings', 'posts', 'agents']) {
  const base = '/api/admin/' + n;
  app.post(base, wrap(async (req, res) => {
    const db = req.db, item = req.body; if (!item || typeof item !== 'object') return res.status(400).json({ error: 'Geçersiz veri.' });
    const reqId = +item.id;
    const id = reqId && !db[n].some(x => x.id === reqId) ? reqId : db[n].reduce((m, x) => Math.max(m, +x.id || 0), n === 'listings' ? 1000 : 0) + 1;
    const it = prepare(db, n, item, id);
    await put(db, n, [it, ...db[n]]); res.json({ ok: true, item: it });
  }));
  app.put(base + '/:id', wrap(async (req, res) => {
    const db = req.db, id = +req.params.id, i = db[n].findIndex(x => x.id === id);
    if (i < 0) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
    const item = req.body; if (!item || typeof item !== 'object') return res.status(400).json({ error: 'Geçersiz veri.' });
    let newId = id;
    if (n === 'listings' && +item.id && +item.id !== id) {
      if (db[n].some(x => x.id === +item.id)) return res.status(400).json({ error: `${item.id} numaralı başka bir ilan zaten var.` });
      newId = +item.id;
    }
    const list = db[n].slice(); list[i] = prepare(db, n, item, newId);
    await put(db, n, list); res.json({ ok: true, item: list[i] });
  }));
  app.delete(base + '/:id', wrap(async (req, res) => {
    const db = req.db, id = +req.params.id, list = db[n].filter(x => x.id !== id);
    if (list.length === db[n].length) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
    await put(db, n, list); res.json({ ok: true });
  }));
  app.put(base, wrap(async (req, res) => { // toplu sıralama / değişiklik
    if (!Array.isArray(req.body)) return res.status(400).json({ error: 'Geçersiz veri.' });
    await put(req.db, n, req.body); res.json({ ok: true });
  }));
}

/* Mesajlar */
app.patch('/api/admin/messages/:id', wrap(async (req, res) => {
  const patch = {};
  if (typeof req.body.read === 'boolean') patch.read = req.body.read;
  if (typeof req.body.note === 'string') patch.note = req.body.note.slice(0, 2000);
  const m = await store.messages.update(req.params.id, patch);
  if (!m) return res.status(404).json({ error: 'Mesaj bulunamadı.' });
  res.json({ ok: true, item: m });
}));
app.post('/api/admin/messages/read-all', wrap(async (req, res) => { await store.messages.readAll(); res.json({ ok: true }); }));
app.delete('/api/admin/messages/:id', wrap(async (req, res) => { await store.messages.remove(req.params.id); res.json({ ok: true }); }));

/* Görsel yükleme
   - direct: tarayıcı imzalı adres alır, dosyayı doğrudan Supabase Storage'a yükler
   - local:  dosya bu sunucuya yüklenir (yerel geliştirme) */
const IMG_EXT = { '.jpg': 1, '.jpeg': 1, '.png': 1, '.webp': 1, '.gif': 1, '.avif': 1, '.ico': 1 };
/* Boyut sürümleri: <kök>~1920.webp / ~1024 / ~512 (panel üretir, site srcset kurar) */
const VAR_SIZES = [1920, 1024, 512];
const VAR_NAME_RE = /^(.+)~(1920|1024|512)$/;
const VAR_URL_RE = /^(.+)~(1920|1024|512)\.(webp|jpe?g|png)$/i;
const newStem = base => `${slugify(base).slice(0, 40) || 'gorsel'}-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
app.post('/api/admin/upload/sign', wrap(async (req, res) => {
  if (uploadMode() !== 'direct') return res.status(400).json({ error: 'Bu kurulumda doğrudan yükleme kapalı.' });
  const files = Array.isArray(req.body?.files) ? req.body.files.slice(0, 40) : [];
  if (!files.length) return res.status(400).json({ error: 'Yüklenecek dosya yok.' });
  const caps = Array.isArray(req.body?.caps) ? req.body.caps.map(String).slice(0, 5) : [];
  res.json({ ok: true, items: await store.media.sign(files.map(f => ({ name: String(f.name || ''), type: String(f.type || ''), size: +f.size || 0 })), caps) });
}));
app.post('/api/admin/upload', (req, res, next) => {
  if (uploadMode() !== 'local' || store.readOnly) return res.status(400).json({ error: 'Bu kurulumda görseller doğrudan depoya yüklenir.' });
  const multer = require('multer');
  const upload = multer({
    storage: multer.diskStorage({
      destination: (r, f, cb) => {
        const d = new Date(), dir = path.join(store.uploadDir, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        fs.mkdirSync(dir, { recursive: true }); cb(null, dir);
      },
      filename: (r, f, cb) => {
        // Panel aynı fotoğrafın boyutlarını "<ad>~1920.webp, <ad>~1024.webp…" diye yollar: hepsi aynı kökü paylaşır
        const ext = path.extname(f.originalname).toLowerCase(), base = path.basename(f.originalname, ext);
        const m = base.match(VAR_NAME_RE), stems = r._stems ??= {};
        const stem = m ? (stems[m[1]] ??= newStem(m[1])) : newStem(base);
        cb(null, `${stem}${m ? '~' + m[2] : ''}${ext}`);
      }
    }),
    limits: { fileSize: 15 * 1024 * 1024, files: 40 },
    fileFilter: (r, f, cb) => cb(null, !!IMG_EXT[path.extname(f.originalname).toLowerCase()] && /^image\//.test(f.mimetype))
  });
  upload.array('files', 40)(req, res, err => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Dosya 15 MB sınırını aşıyor.' : 'Yükleme başarısız: ' + err.message });
    const files = (req.files || []).map(f => '/uploads/' + path.relative(store.uploadDir, f.path).split(path.sep).join('/'));
    if (!files.length) return res.status(400).json({ error: 'Yalnızca JPG, PNG, WEBP, GIF, AVIF veya ICO görseller yüklenebilir.' });
    res.json({ ok: true, files });
  });
});

/* Medya kütüphanesi
   Bir fotoğrafın boyutları (~1920/~1024/~512) tek kayıt olarak döner: url = en büyüğü (içerikte
   geçen adres), thumb = en küçüğü, size = toplam. Silince bütün boyutları silinir. */
const DOC_KEYS = ['settings', 'content', 'listings', 'posts', 'agents'];
app.get('/api/admin/media', wrap(async (req, res) => {
  const db = req.db;
  const all = JSON.stringify(DOC_KEYS.map(k => db[k]));
  const groups = new Map();
  for (const f of await store.media.list()) {
    if (f.url.startsWith("/uploads/seed/")) continue; // örnek görseller repoya aittir, kütüphanede gösterilmez
    const m = f.url.match(VAR_URL_RE), key = m ? m[1] + '|' + m[3].toLowerCase() : f.url;
    const g = groups.get(key);
    if (!g) { groups.set(key, { ...f, w: m ? +m[2] : 0, thumb: f.url, tw: m ? +m[2] : 0 }); continue; }
    g.size += f.size; g.mtime = Math.max(g.mtime, f.mtime);
    if (+m[2] > g.w) { g.url = f.url; g.w = +m[2]; }
    if (+m[2] < g.tw) { g.thumb = f.url; g.tw = +m[2]; }
  }
  const files = [...groups.values()]
    .map(({ w, tw, ...f }) => ({ ...f, variants: w > 0, used: all.split(JSON.stringify(f.url).slice(1, -1)).length - 1 }))
    .sort((a, b) => b.mtime - a.mtime);
  res.json({ files });
}));
app.delete('/api/admin/media', wrap(async (req, res) => {
  const url = String(req.query.url || '');
  await store.media.remove(url);
  // Aynı fotoğrafın diğer boyutları (yoksa sessizce geç)
  if (VAR_URL_RE.test(url)) for (const s of VAR_SIZES) {
    const u = url.replace(VAR_URL_RE, `$1~${s}.$3`);
    if (u !== url) await store.media.remove(u).catch(() => {});
  }
  res.json({ ok: true });
}));
/* Eski görselleri optimize etme: panel görseli sıkıştırıp yeni adresine yükler, burada içerikteki
   bütün eski adresler yenisiyle değiştirilir (ilanlar, yazılar, sayfa içerikleri, ayarlar, danışmanlar). */
app.post('/api/admin/media/replace', wrap(async (req, res) => {
  const db = req.db, map = req.body?.map;
  if (!map || typeof map !== 'object' || Array.isArray(map)) return res.status(400).json({ error: 'Geçersiz istek.' });
  const pairs = Object.entries(map).slice(0, 200).filter(([a, b]) => typeof a === 'string' && typeof b === 'string'
    && a && a.length < 600 && b.length < 600 && a !== b && safeUrl(a) && safeUrl(b) && VAR_URL_RE.test(b));
  const docs = {};
  for (const k of DOC_KEYS) {
    let s = JSON.stringify(db[k]);
    const o = s;
    for (const [a, b] of pairs) s = s.split(JSON.stringify(a).slice(1, -1)).join(JSON.stringify(b).slice(1, -1));
    if (s !== o) docs[k] = JSON.parse(s);
  }
  if (Object.keys(docs).length && !DEMO) await putMany(db, docs);
  res.json({ ok: true, changed: Object.keys(docs), ...Object.fromEntries(DOC_KEYS.map(k => [k, docs[k] || db[k]])) });
}));

/* Hesap */
app.put('/api/admin/account', wrap(async (req, res) => {
  const db = req.db, { currentPassword, email, newPassword } = req.body || {};
  if (!checkPw(db.admin, currentPassword || '')) return res.status(400).json({ error: 'Mevcut şifre hatalı.' });
  const admin = clone(db.admin);
  if (email !== undefined) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email))) return res.status(400).json({ error: 'Geçerli bir e-posta girin.' });
    admin.email = String(email).trim();
  }
  if (newPassword) {
    if (String(newPassword).length < 6) return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalı.' });
    admin.salt = crypto.randomBytes(16).toString('hex'); admin.hash = hashPw(newPassword, admin.salt);
  }
  await put(db, 'admin', admin);
  if (newPassword) startSession(req, res, db); // diğer tüm oturumlar düşer, bu oturum devam eder
  res.json({ ok: true, email: admin.email });
}));

/* Yedekleme */
app.get('/api/admin/backup', wrap(async (req, res) => {
  const db = req.db, out = { app: 'emlak-ajans', version: 2, date: new Date().toISOString() };
  for (const n of COLLECTIONS) out[n] = n === 'messages' ? await store.messages.list() : db[n];
  res.set('Content-Disposition', `attachment; filename="${slugify(db.settings.siteName)}-yedek-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(out);
}));
app.post('/api/admin/restore', wrap(async (req, res) => {
  const b = req.body || {};
  if (!BACKUP_APPS.includes(b.app)) return res.status(400).json({ error: 'Bu dosya geçerli bir site yedeği değil.' });
  for (const n of COLLECTIONS) {
    if (b[n] === undefined) continue;
    const arr = ['locations', 'agents', 'listings', 'posts', 'messages'].includes(n);
    if (arr !== Array.isArray(b[n])) return res.status(400).json({ error: `Yedekte "${n}" bölümü bozuk.` });
  }
  const docs = {};
  for (const n of COLLECTIONS) if (b[n] !== undefined && n !== 'messages') docs[n] = b[n];
  if (docs.settings) { delete docs.settings._brandV; const tmp = { settings: docs.settings, content: docs.content || req.db.content, posts: docs.posts || req.db.posts }; if (brand.migrate(tmp)) Object.assign(docs, tmp); }
  await putMany(req.db, docs);
  if (b.messages !== undefined) await store.messages.replaceAll(b.messages);
  res.json({ ok: true });
}));

/* ---------- Son ---------- */
app.use('/api', (req, res) => res.status(404).json({ error: 'Bulunamadı.' }));
app.use((req, res) => res.redirect('/'));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  const msg = err.type === 'entity.too.large' ? 'Veri çok büyük.' : status < 500 || err.expose || store.kind === 'remote' && status >= 502 ? err.message : 'Sunucu hatası.';
  if (req.path.startsWith('/api/')) return res.status(status).json({ error: msg });
  res.status(status).type('html').send(`<!doctype html><meta charset="utf-8"><title>Geçici sorun</title><div style="font:16px system-ui;max-width:520px;margin:15vh auto;padding:0 20px;color:#333"><h1 style="font-size:22px">Site şu an açılamadı</h1><p>${escHtml(msg)}</p><p><a href="/">Tekrar dene</a></p></div>`);
});

module.exports = app;
module.exports.store = store;
module.exports.getDb = getDb;
