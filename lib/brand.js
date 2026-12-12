/* ============================================================
   Marka değişkenleri
   İçerik metinlerinde marka adı düz yazı olarak geçmez; {marka}
   gibi bir değişken geçer. Site gösterilirken değişkenler o anki
   marka bilgileriyle doldurulur. Böylece Marka Bilgileri'nden adı
   değiştirmek, tüm sayfalara tek seferde yansır.
   ============================================================ */
'use strict';

const TOKENS = {
  marka: 'Marka adı', sehir: 'Şehir', alanadi: 'Alan adı', telefon: 'İlk telefon',
  eposta: 'E-posta', whatsapp: 'WhatsApp', adres: 'Adres'
};
const ALIASES = { site: 'marka', domain: 'alanadi' }; // eski şablonlarla uyum
const TOKEN_RE = new RegExp(`\\{(${[...Object.keys(TOKENS), ...Object.keys(ALIASES)].join('|')})\\}`, 'g');

function tokenMap(s = {}) {
  const c = s.contact || {};
  return {
    marka: s.siteName || '', sehir: s.city || '', alanadi: s.domain || '',
    telefon: (c.phones || [])[0]?.number || '', eposta: c.email || '', whatsapp: c.whatsapp || '', adres: c.address || ''
  };
}

/* Tüm metinlerdeki {değişken}leri doldurur (orijinali değiştirmez). */
function expand(value, map) {
  if (typeof value === 'string') return value.includes('{') ? value.replace(TOKEN_RE, (m, k) => map[ALIASES[k] || k] ?? m) : value;
  if (Array.isArray(value)) return value.map(v => expand(v, map));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k in value) out[k] = expand(value[k], map);
    return out;
  }
  return value;
}

/* Marka alanlarının kendisi değişkene çevrilmez. */
const RAW_KEYS = new Set(['siteName', 'city', 'domain', 'logo', 'favicon', 'contact', 'social', 'theme', 'statuses', 'types', 'currency']);
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* Bir adın tüm yazımlarını yakalayan desen: büyük/küçük harf (Türkçe İ/ı dahil) ve boşluk
   farkı gözetmez. "PlatinEmlak", "Platin Emlak", "PLATİN EMLAK", "platin emlak" aynı sayılır.
   Alan adı ve e-postalar (platinemlak.com.tr, info@platinemlak…) dokunulmadan kalır. */
function charClass(c) {
  const v = new Set([c, c.toLocaleLowerCase('tr-TR'), c.toLocaleUpperCase('tr-TR'), c.toLowerCase(), c.toUpperCase()]);
  if (/[iİıI]/.test(c)) ['i', 'İ', 'ı', 'I'].forEach(x => v.add(x));
  const a = [...v].filter(x => x.length === 1);
  return a.length > 1 ? `[${a.map(x => x.replace(/[\]\\^-]/g, '\\$&')).join('')}]` : escRe(c);
}
function namePattern(name) {
  const words = String(name).trim().replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').split(/\s+/).filter(Boolean);
  return words.map(w => [...w].map(charClass).join('')).join('\\s*');
}
const nameRe = names => new RegExp(`(?<![\\p{L}\\d@.])(?:${names.map(namePattern).join('|')})(?![\\p{L}\\d]|\\.[\\p{L}\\d])`, 'gu');
const squash = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/i̇/g, 'i').replace(/ı/g, 'i').replace(/[üöşçğ]/g, c => 'uoscg'['üöşçğ'.indexOf(c)]).replace(/[\s.\-_]+/g, '');

/* Metinlerde düz yazılmış marka adlarını {marka} değişkenine çevirir. Değişiklik olduysa true döner. */
function tokenize(db, names) {
  const list = [...new Set(names.filter(n => typeof n === 'string' && n.trim().length >= 3).map(n => n.trim()))]
    .sort((a, b) => b.length - a.length);
  if (!list.length) return false;
  const re = nameRe(list);
  let changed = false;
  const walk = (v, top) => {
    if (typeof v === 'string') { const r = v.replace(re, '{marka}'); if (r !== v) changed = true; return r; }
    if (Array.isArray(v)) return v.map(x => walk(x));
    if (v && typeof v === 'object') { for (const k in v) if (!(top && RAW_KEYS.has(k))) v[k] = walk(v[k]); return v; }
    return v;
  };
  walk(db.settings, true);
  db.content = walk(db.content);
  db.posts = walk(db.posts);
  return changed;
}

/* Logo yazısı (görsel yoksa görünen "KALIN devamı"): elle özelleştirilmediyse marka adını izler. */
const DEFAULT_LOGO_NAMES = ['PlatinEmlak'];
const logoText = lg => `${(lg && lg.bold) || ''}${(lg && lg.rest) || ''}`;
const logoFollows = (lg, names) => squash(logoText(lg)) !== '' && names.some(n => squash(n) === squash(logoText(lg)));
function logoFromName(name) {
  const [first, ...rest] = String(name).trim().replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').split(/\s+/);
  return { bold: (first || '').toLocaleUpperCase('tr-TR'), rest: rest.join(' ') };
}
/* Ad değiştiyse ve logo yazısı eski adı (ya da varsayılanı) gösteriyorsa yeni adla günceller. */
function syncLogo(settings, oldNames) {
  const lg = settings.logo || (settings.logo = {});
  if (!settings.siteName || logoFollows(lg, [settings.siteName])) return false;
  if (!logoFollows(lg, [...oldNames, ...DEFAULT_LOGO_NAMES])) return false;
  Object.assign(lg, logoFromName(settings.siteName));
  return true;
}

/* Şehir adı: yalnızca eksiz kullanımlar {sehir} olur ("Kayseri Emlak" → "{sehir} Emlak").
   "Kayseri'de" gibi ekli kullanımlar çevrilmez; Türkçe ek uyumu (Ankara'da) bozulmasın. */
const cityRe = city => new RegExp(`(?<![\\p{L}\\d])${escRe(city)}(?![\\p{L}\\d'’])`, 'gu');
function tokenizeCity(db, city) {
  if (typeof city !== 'string' || city.trim().length < 2) return false;
  const re = cityRe(city.trim());
  let changed = false;
  const walk = (v, top) => {
    if (typeof v === 'string') { const r = v.replace(re, '{sehir}'); if (r !== v) changed = true; return r; }
    if (Array.isArray(v)) return v.map(x => walk(x));
    if (v && typeof v === 'object') { for (const k in v) if (!(top && RAW_KEYS.has(k))) v[k] = walk(v[k]); return v; }
    return v;
  };
  walk(db.settings, true);
  db.content = walk(db.content); // blog yazılarına dokunulmaz: yazının dili bozulmasın
  return changed;
}

/* Metinlerde hâlâ düz yazılmış şehir adı kalan bölümler (ör. "Kayseri'de") */
const SECTION_NAMES = { home: 'Anasayfa', kurumsal: 'Kurumsal', ilanlar: 'İlan sayfaları', sektorden: 'Blog sayfası', degerleme: 'Değerleme', iletisim: 'İletişim' };
function leftovers(db, city) {
  if (!city || city.trim().length < 2) return [];
  const needle = city.trim(), out = new Set();
  const has = v => typeof v === 'string' ? v.includes(needle) : Array.isArray(v) ? v.some(has) : v && typeof v === 'object' ? Object.values(v).some(has) : false;
  for (const [k, v] of Object.entries(db.content || {})) if (has(v)) out.add(SECTION_NAMES[k] || k);
  for (const [k, v] of Object.entries(db.settings || {})) if (!RAW_KEYS.has(k) && has(v)) out.add('Ayarlar › ' + k);
  if ((db.posts || []).some(has)) out.add('Blog yazıları');
  return [...out];
}

/* Eski kurulumlar için tek seferlik geçiş: içerikteki düz marka/şehir adlarını değişkene çevirir. */
/* E-postalar alan adını izler: eski (ya da varsayılan) alan adıyla kalmış adresler
   (info@platinemlak.com.tr) yeni alan adına geçer. Başka alan adlı adreslere dokunulmaz. */
const DEFAULT_DOMAINS = ['platinemlak.com.tr', 'ornekemlak.com.tr'];
const bareDomain = d => String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
function moveEmail(email, from, to) {
  const m = /^([^@\s]+)@([^@\s]+)$/.exec(String(email || '').trim());
  return m && from.includes(m[2].toLowerCase()) ? `${m[1]}@${to}` : email;
}
function syncEmails(db, oldDomains) {
  const to = bareDomain(db.settings && db.settings.domain);
  const from = [...new Set([...oldDomains, ...DEFAULT_DOMAINS].map(bareDomain).filter(d => d && d !== to))];
  if (!to || !to.includes('.') || !from.length) return false;
  let changed = false;
  const c = db.settings.contact;
  if (c && c.email) { const e = moveEmail(c.email, from, to); if (e !== c.email) { c.email = e; changed = true; } }
  for (const a of Array.isArray(db.agents) ? db.agents : []) {
    const e = moveEmail(a.mail, from, to); if (e !== a.mail) { a.mail = e; changed = true; }
  }
  return changed;
}

const BRAND_VERSION = 3;
function migrate(db) {
  const v = (db.settings || {})._brandV || 0;
  if (v >= BRAND_VERSION) return false;
  if (v < 1) tokenize(db, [db.settings.siteName, 'PlatinEmlak']);
  if (v < 2) tokenizeCity(db, db.settings.city);
  if (v < 3) { // büyük harfli / boşluklu yazımlar ("PLATİN EMLAK") ve logo yazısı
    tokenize(db, [db.settings.siteName, ...DEFAULT_LOGO_NAMES]);
    syncLogo(db.settings, DEFAULT_LOGO_NAMES);
    syncEmails(db, []);
  }
  db.settings._brandV = BRAND_VERSION;
  return true;
}

module.exports = { TOKENS, tokenMap, expand, tokenize, tokenizeCity, leftovers, migrate, syncLogo, syncEmails, BRAND_VERSION };
