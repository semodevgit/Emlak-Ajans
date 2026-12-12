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

/* Metinlerde düz yazılmış marka adlarını {marka} değişkenine çevirir. Değişiklik olduysa true döner. */
function tokenize(db, names) {
  const list = [...new Set(names.filter(n => typeof n === 'string' && n.trim().length >= 3)
    .flatMap(n => [n.trim(), n.replace(/\s+/g, '')]))].sort((a, b) => b.length - a.length);
  if (!list.length) return false;
  const re = new RegExp(list.map(escRe).join('|'), 'g');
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
const BRAND_VERSION = 2;
function migrate(db) {
  const v = (db.settings || {})._brandV || 0;
  if (v >= BRAND_VERSION) return false;
  if (v < 1) tokenize(db, [db.settings.siteName, 'PlatinEmlak']);
  if (v < 2) tokenizeCity(db, db.settings.city);
  db.settings._brandV = BRAND_VERSION;
  return true;
}

module.exports = { TOKENS, tokenMap, expand, tokenize, tokenizeCity, leftovers, migrate, BRAND_VERSION };
