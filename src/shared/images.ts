/* ============================================================
   Görsel boyut sürümleri
   Panel her fotoğrafı yüklemeden önce 3 dosyaya çevirir:
     <kök>~1920.webp · <kök>~1024.webp · <kök>~512.webp
   İçeriğe yalnızca ~1920 adresi yazılır; site buradan srcset kurar ve
   tarayıcı ekrana yeten en küçük dosyayı indirir. Bu sözleşme panel,
   site, medya listesi ve silme tarafından paylaşılır: bozmayın.
   Boyut sürümü olmayan eski adresler olduğu gibi kullanılır.
   ============================================================ */
import type { CSSProperties } from 'react';

export const VARIANT_SIZES = [1920, 1024, 512] as const;
export type VariantSize = (typeof VARIANT_SIZES)[number];

/** Adresin sonundaki boyut eki: ~1920.webp */
export const VAR_RE = /~(1920|1024|512)\.(webp|jpe?g|png)$/i;
/** Bütün adres: <kök>~<boyut>.<uzantı> */
export const VAR_URL_RE = /^(.+)~(1920|1024|512)\.(webp|jpe?g|png)$/i;
/** Yüklenen dosya adı (uzantısız): <ad>~<boyut> */
export const VAR_NAME_RE = /^(.+)~(1920|1024|512)$/;

export const hasVariants = (u?: string) => VAR_RE.test(u || '');

/** Aynı fotoğrafın başka boyutu: variant(".../a~1920.webp", 512) → ".../a~512.webp" */
export const variant = (u: string | undefined, w: VariantSize) => (u && VAR_RE.test(u) ? u.replace(VAR_RE, `~${w}.$2`) : u || '');

/** Panel önizlemeleri ve küçük görseller için 512 px */
export const small = (u?: string) => variant(u, 512);

/**
 * Görsel türleri
 *  card  = kart ve orta kutular (en fazla 1024 px; telefonda 1920 hiç inmez)
 *  full  = galeri / yazı kapağı (1024–1920)
 *  thumb = küçük önizleme (yalnız 512)
 * SLOT (prefetch hesabı) ile sizes aynı düzeni anlatmalı: birini değiştirirseniz ötekini de.
 */
export type ImageKind = 'card' | 'full' | 'thumb';
export const IMG_KIND: Record<ImageKind, { set: VariantSize[]; sizes: string }> = {
  card: { set: [512, 1024], sizes: '(max-width: 639px) 92vw, (max-width: 959px) 46vw, (max-width: 1280px) 31vw, 300px' },
  full: { set: [1024, 1920], sizes: '(max-width: 600px) 340px, (max-width: 959px) 100vw, 720px' },
  thumb: { set: [512], sizes: '' }
};
const SLOT: Record<ImageKind, (w: number) => number> = {
  card: w => (w <= 639 ? w * 0.92 : w <= 959 ? w * 0.46 : w <= 1280 ? w * 0.31 : 300),
  full: w => (w <= 600 ? 340 : w <= 959 ? w : 720),
  thumb: () => 512
};

/** <img> öznitelikleri: src + (varsa) srcSet/sizes */
export function imageAttrs(src: string, kind: ImageKind = 'card') {
  const K = IMG_KIND[kind];
  if (!hasVariants(src)) return { src };
  return {
    src: variant(src, K.set[0]),
    ...(K.set.length > 1 ? { srcSet: K.set.map(w => `${variant(src, w)} ${w}w`).join(', '), sizes: K.sizes } : {})
  };
}

/** Tarayıcının srcset ile seçeceği dosya (önceden indirme için) */
export function pickVariant(src: string, kind: ImageKind, viewportWidth: number, dpr: number) {
  if (!hasVariants(src)) return src;
  const K = IMG_KIND[kind], need = SLOT[kind](viewportWidth) * Math.min(dpr || 1, 3);
  return variant(src, K.set.find(w => w >= need) || K.set[K.set.length - 1]);
}

/** Arka plan görseli: masaüstünde 1920, ≤ 959 px ekranda 1024 (CSS: --bg / --bg-s) */
export function bgVars(u?: string): CSSProperties {
  if (!u) return {};
  return { '--bg': `url(${JSON.stringify(variant(u, 1920))})`, '--bg-s': `url(${JSON.stringify(variant(u, 1024))})` } as CSSProperties;
}

/** Yalnızca güvenilen görsel adresleri (yerel yükleme ya da http(s)) */
export const safeUrl = (u: unknown) => (/^(\/uploads\/|https?:\/\/)/.test(String(u || '')) ? String(u) : '');
