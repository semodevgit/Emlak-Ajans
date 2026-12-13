/* ============================================================
   Site görseli. Boyut sürümlü adreslerden srcset kurar; ilk görseller
   öncelikli (fetchpriority=high), diğerleri tembel yüklenir.
   next/image KULLANILMAZ: görseller sunucu fonksiyonundan geçmez.
   ============================================================ */
/* eslint-disable @next/next/no-img-element */
import { type ImageKind, imageAttrs } from '@/shared/images';

export function SiteImage({ src, alt = '', lazy = true, kind = 'card', className }: {
  src?: string; alt?: string; lazy?: boolean; kind?: ImageKind; className?: string;
}) {
  if (!src) return null;
  return (
    <img {...imageAttrs(src, kind)} alt={alt} className={className} decoding="async"
      {...(lazy ? { loading: 'lazy' as const } : { fetchPriority: 'high' as const })} />
  );
}
