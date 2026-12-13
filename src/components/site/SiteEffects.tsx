'use client';
/* ============================================================
   Sayfa genelindeki davranışlar (görünmez bileşen):
   - kaydırınca sabit üst bar (body.stuck) ve "yukarı çık" düğmesi
   - .rv öğelerinin ekrana girince belirmesi, [data-count] sayaçları
   - kırık görselin gizlenmesi (img.err)
   - bağlantıya gelince / ekrana giren kartta görselleri önceden indirme
   - telefon / WhatsApp tıklama istatistiği (kişisel veri yok)
   - eski "/#/ilan/1093" adreslerinin yeni yola yönlendirilmesi
   - ziyaretçi önbelleği (service worker) kaydı
   ============================================================ */
import { track } from '@vercel/analytics';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { type PrefetchItem, prefetchImages } from '@/client/prefetch';
import { fmt } from '@/shared/format';
import { useSite, type SiteIndex } from './SiteProvider';

function countUp(el: HTMLElement) {
  const to = Number(el.dataset.count), suf = el.dataset.suf || '', t0 = performance.now();
  const step = (t: number) => {
    const p = Math.min(1, (t - t0) / 1500);
    el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))) + suf;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Bir site içi yolun açılınca göstereceği görseller */
function imagesFor(href: string, index: SiteIndex): PrefetchItem[] {
  let url: URL;
  try { url = new URL(href, location.origin); } catch { return []; }
  if (url.origin !== location.origin) return [];
  const [, page, param] = url.pathname.split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  if (page === 'ilan') {
    const l = index.listings.find(x => x.id === Number(param));
    return l ? [[l.imgs[0], 'full'], [l.imgs[1], 'full'], ...l.imgs.slice(0, 6).map(s => [s, 'thumb'] as PrefetchItem)] : [];
  }
  if (page === 'sektorden' && param) {
    const p = index.posts.find(x => x.slug === param);
    return p ? [[p.img, 'full']] : [];
  }
  if (page === 'ilanlar') {
    const d = url.searchParams.get('d'), t = url.searchParams.get('t');
    return index.listings.filter(l => (!d || l.d === d) && (!t || l.t === t))
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(l => [l.imgs[0], 'card']);
  }
  return [];
}

export function SiteEffects() {
  const { index } = useSite();
  const pathname = usePathname();
  const router = useRouter();
  const [showTop, setShowTop] = useState(false);

  // Eski hash adresleri: /#/ilan/1093 → /ilan/1093
  useEffect(() => {
    if (location.hash.startsWith('#/')) router.replace(location.hash.slice(1) || '/');
  }, [router]);

  // Kaydırma
  useEffect(() => {
    const onScroll = () => {
      document.body.classList.toggle('stuck', scrollY > 140);
      setShowTop(scrollY > 600);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  // Belirme animasyonu + sayaçlar + kart kapaklarını önceden indirme (her sayfa geçişinde yeni öğeler)
  useEffect(() => {
    const reveal = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target as HTMLElement;
      el.classList.add('in');
      el.querySelectorAll<HTMLElement>('[data-count]').forEach(countUp);
      reveal.unobserve(el);
    }), { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    const cards = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      cards.unobserve(en.target);
      const l = index.listings.find(x => x.id === Number((en.target as HTMLElement).dataset.listing));
      if (l) prefetchImages([[l.imgs[0], 'full']]);
    }), { rootMargin: '150px' });
    const scan = () => {
      document.querySelectorAll('.rv:not(.in)').forEach(el => reveal.observe(el));
      document.querySelectorAll('a[data-listing]').forEach(el => cards.observe(el));
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); reveal.disconnect(); cards.disconnect(); };
  }, [pathname, index]);

  // Belge genelinde dinleyiciler
  useEffect(() => {
    const onError = (e: Event) => { const t = e.target as HTMLElement; if (t.tagName === 'IMG') t.classList.add('err'); };
    const onIntent = (e: Event) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="/"]');
      if (a) prefetchImages(imagesFor(a.getAttribute('href') || '', index));
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href]');
      if (!a) return;
      const h = a.getAttribute('href') || '', sayfa = location.pathname.split('/')[1] || 'anasayfa';
      try {
        if (/^tel:/i.test(h)) track('Telefon Tıklandı', { sayfa });
        else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(h)) track('WhatsApp Tıklandı', { sayfa });
      } catch { /* analitik kapalı */ }
    };
    document.addEventListener('error', onError, true);
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('touchstart', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('error', onError, true);
      document.removeEventListener('pointerover', onIntent);
      document.removeEventListener('touchstart', onIntent);
      document.removeEventListener('focusin', onIntent);
      document.removeEventListener('click', onClick);
    };
  }, [index]);

  // Ziyaretçi önbelleği: ikinci ziyarette sayfa ve görseller anında açılır (public/sw.js)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(location.hostname)) return;
    const reg = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
    if (document.readyState === 'complete') reg(); else addEventListener('load', reg, { once: true });
  }, []);

  return (
    <button className={`to-top${showTop ? ' show' : ''}`} aria-label="Yukarı çık" onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>
      <Icon name="up" />
    </button>
  );
}
