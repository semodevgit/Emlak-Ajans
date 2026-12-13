/* ============================================================
   Görselleri önceden indirme
   Ziyaretçinin bir sonraki adımda göreceği görseller boşta iken iner:
   ilan bağlantısının üstüne gelince galerinin ilk görselleri, ekrana
   giren kartların kapak görseli, galeride sıradaki fotoğraflar.
   Tarayıcının srcset ile seçeceği boyut hesaplanır (gereksiz büyük dosya
   inmez). Service worker varsa ona bırakılır (önbelleğe yazar), yoksa
   Image(). Veri tasarrufu modunda ve 2G'de kapalı.
   ============================================================ */
import { type ImageKind, pickVariant } from '@/shared/images';

export type PrefetchItem = [src: string | undefined, kind: ImageKind];

const seen = new Set<string>();
const queue: string[] = [];
let timer = 0;

function allowed() {
  if (typeof navigator === 'undefined') return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection || {};
  return !c.saveData && !/(^|-)2g$/.test(c.effectiveType || '');
}

const idle = (f: () => void) =>
  typeof requestIdleCallback === 'function' ? requestIdleCallback(f) : setTimeout(f, 200);

export function prefetchImages(list: PrefetchItem[]) {
  if (!allowed()) return;
  for (const [src, kind] of list) {
    const u = src && pickVariant(src, kind, innerWidth, devicePixelRatio);
    if (u && !seen.has(u)) { seen.add(u); queue.push(u); }
  }
  if (!queue.length || timer) return;
  timer = idle(() => {
    timer = 0;
    const urls = queue.splice(0, 24), sw = navigator.serviceWorker?.controller;
    if (sw) sw.postMessage({ type: 'prefetch', urls });
    else urls.forEach(u => { const i = new Image(); i.decoding = 'async'; i.src = u; });
    if (queue.length) prefetchImages([]);
  }) as unknown as number;
}
