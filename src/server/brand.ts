/* ============================================================
   Marka değişkenleri
   İçerik metinlerinde marka adı düz yazı olarak geçmez; {marka}
   gibi bir değişken geçer. Site gösterilirken değişkenler o anki
   marka bilgileriyle doldurulur (yalnızca sunucuda). Böylece Marka
   Bilgileri'nden adı değiştirmek tüm sayfalara tek seferde yansır.
   Panel ham (değişkenli) veriyi görür ve düzenler.
   ============================================================ */
import type { Agent, Content, Post, Settings } from '@/types/domain';

export const TOKENS: Record<string, string> = {
  marka: 'Marka adı', sehir: 'Şehir', alanadi: 'Alan adı', telefon: 'İlk telefon',
  eposta: 'E-posta', whatsapp: 'WhatsApp', adres: 'Adres'
};
const ALIASES: Record<string, string> = { site: 'marka', domain: 'alanadi' }; // eski şablonlarla uyum
const TOKEN_RE = new RegExp(`\\{(${[...Object.keys(TOKENS), ...Object.keys(ALIASES)].join('|')})\\}`, 'g');

/** Marka işlemlerinin dokunduğu belgeler */
export interface BrandDocs { settings: Settings; content: Content; posts: Post[]; agents?: Agent[] }

export function tokenMap(s: Partial<Settings> = {}): Record<string, string> {
  const c = s.contact || {};
  return {
    marka: s.siteName || '', sehir: s.city || '', alanadi: s.domain || '',
    telefon: c.phones?.[0]?.number || '', eposta: c.email || '', whatsapp: c.whatsapp || '', adres: c.address || ''
  };
}

/** Tüm metinlerdeki {değişken}leri doldurur (orijinali değiştirmez) */
export function expand<T>(value: T, map: Record<string, string>): T {
  if (typeof value === 'string') {
    return (value.includes('{') ? value.replace(TOKEN_RE, (m, k: string) => map[ALIASES[k] || k] ?? m) : value) as T;
  }
  if (Array.isArray(value)) return value.map(v => expand(v, map)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k in value) out[k] = expand((value as Record<string, unknown>)[k], map);
    return out as T;
  }
  return value;
}

/** Marka alanlarının kendisi değişkene çevrilmez: değişkenlerin kaynağıdır */
const RAW_KEYS = new Set(['siteName', 'city', 'domain', 'logo', 'favicon', 'contact', 'social', 'theme', 'statuses', 'types', 'currency']);
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* Bir adın tüm yazımlarını yakalayan desen: büyük/küçük harf (Türkçe İ/ı dahil) ve boşluk
   farkı gözetmez. "PlatinEmlak", "Platin Emlak", "PLATİN EMLAK", "platin emlak" aynı sayılır.
   Alan adı ve e-postalar (platinemlak.com.tr, info@platinemlak…) dokunulmadan kalır:
   bunu sağlayan ön/arka bakışları bozmayın. */
function charClass(c: string) {
  const v = new Set([c, c.toLocaleLowerCase('tr-TR'), c.toLocaleUpperCase('tr-TR'), c.toLowerCase(), c.toUpperCase()]);
  if (/[iİıI]/.test(c)) ['i', 'İ', 'ı', 'I'].forEach(x => v.add(x));
  const a = [...v].filter(x => x.length === 1);
  return a.length > 1 ? `[${a.map(x => x.replace(/[\]\\^-]/g, '\\$&')).join('')}]` : escRe(c);
}
function namePattern(name: string) {
  const words = String(name).trim().replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').split(/\s+/).filter(Boolean);
  return words.map(w => [...w].map(charClass).join('')).join('\\s*');
}
const nameRe = (names: string[]) =>
  new RegExp(`(?<![\\p{L}\\d@.])(?:${names.map(namePattern).join('|')})(?![\\p{L}\\d]|\\.[\\p{L}\\d])`, 'gu');
const squash = (s: unknown) => String(s || '').toLocaleLowerCase('tr-TR').replace(/i̇/g, 'i').replace(/ı/g, 'i')
  .replace(/[üöşçğ]/g, c => 'uoscg'['üöşçğ'.indexOf(c)]).replace(/[\s.\-_]+/g, '');

/** Bir değerin bütün metinlerinde re → token değişimi. top: settings kökü (RAW_KEYS atlanır) */
function replaceDeep(v: unknown, re: RegExp, token: string, onChange: () => void, top = false): unknown {
  if (typeof v === 'string') { const r = v.replace(re, token); if (r !== v) onChange(); return r; }
  if (Array.isArray(v)) return v.map(x => replaceDeep(x, re, token, onChange));
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    for (const k in o) if (!(top && RAW_KEYS.has(k))) o[k] = replaceDeep(o[k], re, token, onChange);
    return o;
  }
  return v;
}

/** Metinlerde düz yazılmış marka adlarını {marka} değişkenine çevirir. Değişiklik olduysa true. */
export function tokenize(db: BrandDocs, names: (string | undefined)[]) {
  const list = [...new Set(names.filter((n): n is string => typeof n === 'string' && n.trim().length >= 3).map(n => n.trim()))]
    .sort((a, b) => b.length - a.length);
  if (!list.length) return false;
  const re = nameRe(list);
  let changed = false;
  const hit = () => { changed = true; };
  replaceDeep(db.settings, re, '{marka}', hit, true);
  db.content = replaceDeep(db.content, re, '{marka}', hit) as Content;
  db.posts = replaceDeep(db.posts, re, '{marka}', hit) as Post[];
  return changed;
}

/* Logo yazısı (görsel yoksa görünen "KALIN devamı"): elle özelleştirilmediyse marka adını izler. */
const DEFAULT_LOGO_NAMES = ['PlatinEmlak'];
const logoText = (lg?: Settings['logo']) => `${lg?.bold || ''}${lg?.rest || ''}`;
const logoFollows = (lg: Settings['logo'], names: (string | undefined)[]) =>
  squash(logoText(lg)) !== '' && names.some(n => squash(n) === squash(logoText(lg)));
function logoFromName(name: string) {
  const [first, ...rest] = String(name).trim().replace(/([\p{Ll}\d])(\p{Lu})/gu, '$1 $2').split(/\s+/);
  return { bold: (first || '').toLocaleUpperCase('tr-TR'), rest: rest.join(' ') };
}
/** Ad değiştiyse ve logo yazısı eski adı (ya da varsayılanı) gösteriyorsa yeni adla günceller */
export function syncLogo(settings: Settings, oldNames: (string | undefined)[]) {
  const lg = settings.logo || (settings.logo = {});
  if (!settings.siteName || logoFollows(lg, [settings.siteName])) return false;
  if (!logoFollows(lg, [...oldNames, ...DEFAULT_LOGO_NAMES])) return false;
  Object.assign(lg, logoFromName(settings.siteName));
  return true;
}

/* Şehir adı: yalnızca eksiz kullanımlar {sehir} olur ("Kayseri Emlak" → "{sehir} Emlak").
   "Kayseri'de" gibi ekli kullanımlar çevrilmez; Türkçe ek uyumu (Ankara'da) bozulmasın. */
const cityRe = (city: string) => new RegExp(`(?<![\\p{L}\\d])${escRe(city)}(?![\\p{L}\\d'’])`, 'gu');
export function tokenizeCity(db: BrandDocs, city: string | undefined) {
  if (typeof city !== 'string' || city.trim().length < 2) return false;
  const re = cityRe(city.trim());
  let changed = false;
  const hit = () => { changed = true; };
  replaceDeep(db.settings, re, '{sehir}', hit, true);
  db.content = replaceDeep(db.content, re, '{sehir}', hit) as Content; // blog yazılarına dokunulmaz: yazının dili bozulmasın
  return changed;
}

/** Metinlerde hâlâ düz yazılmış şehir adı kalan bölümler (ör. "Kayseri'de") */
const SECTION_NAMES: Record<string, string> = {
  home: 'Anasayfa', kurumsal: 'Kurumsal', ilanlar: 'İlan sayfaları', sektorden: 'Blog sayfası', degerleme: 'Değerleme', iletisim: 'İletişim'
};
export function leftovers(db: BrandDocs, city: string) {
  if (!city || city.trim().length < 2) return [];
  const needle = city.trim(), out = new Set<string>();
  const has = (v: unknown): boolean => typeof v === 'string' ? v.includes(needle)
    : Array.isArray(v) ? v.some(has) : v && typeof v === 'object' ? Object.values(v).some(has) : false;
  for (const [k, v] of Object.entries(db.content || {})) if (has(v)) out.add(SECTION_NAMES[k] || k);
  for (const [k, v] of Object.entries(db.settings || {})) if (!RAW_KEYS.has(k) && has(v)) out.add('Ayarlar › ' + k);
  if ((db.posts || []).some(has)) out.add('Blog yazıları');
  return [...out];
}

/* E-postalar alan adını izler: eski (ya da varsayılan) alan adıyla kalmış adresler
   (info@platinemlak.com.tr) yeni alan adına geçer. Başka alan adlı adreslere dokunulmaz. */
const DEFAULT_DOMAINS = ['platinemlak.com.tr', 'ornekemlak.com.tr'];
const bareDomain = (d: unknown) => String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
function moveEmail(email: string | undefined, from: string[], to: string) {
  const m = /^([^@\s]+)@([^@\s]+)$/.exec(String(email || '').trim());
  return m && from.includes(m[2].toLowerCase()) ? `${m[1]}@${to}` : email;
}
export function syncEmails(db: BrandDocs, oldDomains: (string | undefined)[]) {
  const to = bareDomain(db.settings?.domain);
  const from = [...new Set([...oldDomains, ...DEFAULT_DOMAINS].map(bareDomain).filter(d => d && d !== to))];
  if (!to || !to.includes('.') || !from.length) return false;
  let changed = false;
  const c = db.settings.contact;
  if (c?.email) { const e = moveEmail(c.email, from, to); if (e !== c.email) { c.email = e; changed = true; } }
  for (const a of Array.isArray(db.agents) ? db.agents : []) {
    const e = moveEmail(a.mail, from, to); if (e !== a.mail) { a.mail = e; changed = true; }
  }
  return changed;
}

/* ============================================================
   Sürümlü geçiş: loadDb içinde bir kez çalışır.
   Yeni bir marka düzeltmesi gerekiyorsa BRAND_VERSION'u artırın ve
   if (v < N) bloğu ekleyin. Var olan adımları DEĞİŞTİRMEYİN; yalnızca
   idempotent işler yapın.
   ============================================================ */
export const BRAND_VERSION = 3;
export function migrate(db: BrandDocs) {
  const v = db.settings?._brandV || 0;
  if (v >= BRAND_VERSION) return false;
  if (v < 1) tokenize(db, [db.settings.siteName, 'PlatinEmlak']);
  if (v < 2) tokenizeCity(db, db.settings.city);
  if (v < 3) { // büyük harfli / boşluklu yazımlar ("PLATİN EMLAK"), logo yazısı, e-posta alan adı
    tokenize(db, [db.settings.siteName, ...DEFAULT_LOGO_NAMES]);
    syncLogo(db.settings, DEFAULT_LOGO_NAMES);
    syncEmails(db, []);
  }
  db.settings._brandV = BRAND_VERSION;
  return true;
}
