/* ============================================================
   Tema: renkler ve yazı tipi → CSS değişkenleri
   Site (sunucu) ve panel (canlı önizleme) aynı kuralı kullanır.
   Renkler ve font adı süzülür: CSS enjeksiyonu olmaz.
   ============================================================ */
import type { Theme } from '@/types/domain';

/** Tema anahtarı → CSS değişkeni */
export const THEME_VARS: Record<keyof Omit<Theme, 'font'>, string> = {
  navy: 'navy', navy2: 'navy2', band: 'band', red: 'red', redD: 'red-d', text: 'text', ink: 'ink', muted: 'muted',
  line: 'line', soft: 'soft', blueSoft: 'blue-soft', blue: 'blue', link: 'link', btnBlue: 'btn-blue',
  lime: 'lime', purple: 'purple', purple2: 'purple2', wa: 'wa'
};
const COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i;
const FONT_RE = /^[\p{L}\d\s-]{1,40}$/u;

/** Geçerli renkler için "--ad:değer" listesi */
export function themeVars(t: Partial<Theme>) {
  return (Object.entries(THEME_VARS) as [keyof Theme, string][])
    .map(([k, v]) => (COLOR_RE.test(String(t[k] || '').trim()) ? `--${v}:${String(t[k]).trim()}` : ''))
    .filter(Boolean).join(';');
}

export const safeFont = (font?: string) => (FONT_RE.test(font || '') ? font! : 'Montserrat');

export function themeCss(t: Partial<Theme>) {
  const font = safeFont(t.font);
  return { css: `:root{${themeVars(t)}}body{font-family:'${font}',system-ui,sans-serif}`, font };
}

export const googleFontHref = (font: string) =>
  `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font).replace(/%20/g, '+')}:wght@300;400;500;600;700;800&display=swap`;
