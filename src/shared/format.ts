/* ============================================================
   Biçimlendirme ve küçük metin yardımcıları.
   Hem sunucuda hem tarayıcıda çalışır (yan etkisiz, bağımlılıksız).
   ============================================================ */

/** Türkçe sayı biçimi: 1250000 → "1.250.000" */
export const fmt = (n: unknown) => new Intl.NumberFormat('tr-TR').format(Math.round(Number(n) || 0));

/** Arama için normalize: küçük harf, aksansız, ı → i */
export const norm = (s: unknown) =>
  String(s ?? '').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

/** "DAİRE" → "Daire" */
export const cap = (s: unknown) => String(s || '').toLocaleLowerCase('tr-TR').replace(/^./, c => c.toLocaleUpperCase('tr-TR'));
export const upper = (s: unknown) => String(s || '').toLocaleUpperCase('tr-TR');
export const lower = (s: unknown) => String(s || '').toLocaleLowerCase('tr-TR');

export const digits = (s: unknown) => String(s || '').replace(/\D/g, '');

/** Telefon → tel:+90… bağlantısı */
export function telHref(phone: unknown) {
  let d = digits(phone);
  if (d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  return d ? 'tel:+90' + d : '#';
}

/** Telefon → WhatsApp bağlantısı */
export function waHref(phone: unknown) {
  let d = digits(phone);
  if (d.startsWith('0')) d = '90' + d.slice(1);
  else if (d.length === 10) d = '90' + d;
  return 'https://wa.me/' + d;
}

/** "2026-11-26" → "26.11.2026" */
export function dateTR(s: unknown) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : String(s || '');
}

export const today = () => new Date().toISOString().slice(0, 10);

/** "3 dk önce" gibi göreli zaman */
export function ago(iso: string) {
  const d = new Date(iso), s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return 'az önce';
  if (s < 3600) return Math.floor(s / 60) + ' dk önce';
  if (s < 86400) return Math.floor(s / 3600) + ' sa önce';
  if (s < 86400 * 7) return Math.floor(s / 86400) + ' gün önce';
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Dosya boyutu: 152 KB / 1.4 MB */
export const kb = (n: number) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB');

/** {degisken} yer tutucularını doldurur (bilinmeyenler olduğu gibi kalır) */
export const tpl = (s: unknown, vars: Record<string, string | number>) =>
  String(s || '').replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

/** Türkçe güvenli bağlantı adı: "Kayseri'de Ev" → "kayseride-ev" */
export function slugify(s: unknown, fallback = 'yazi') {
  return String(s || '').toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || fallback;
}

/** Derin kopya (JSON verisi için) */
export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o ?? null));

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
