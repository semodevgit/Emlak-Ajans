/* ============================================================
   Ziyaretçi sitesinin kök düzeni: <head> (tema renkleri, yazı tipi,
   görsel deposu bağlantıları), üst/alt bölüm, pencereler, analitik.
   Panelin düzeni ayrıdır (app/yonetici): CSS'ler birbirine karışmaz.
   ============================================================ */
import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from 'next';
import { Suspense, type ReactNode } from 'react';
import { IconSprite } from '@/components/icons/Icon';
import { Footer, WhatsAppButton } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { SiteEffects } from '@/components/site/SiteEffects';
import { SiteProvider, type SiteIndex } from '@/components/site/SiteProvider';
import { analyticsConfig } from '@/server/analytics';
import { googleFontHref, themeCss } from '@/server/public-data';
import { getSite } from '@/server/site';
import { variant } from '@/shared/images';
import '@/styles/site.css';

/* İstek anında çizilir (veri 5 sn bellekte); derlemede veri servisine bağlanılmaz */
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { settings: ST } = await getSite();
  const fav = ST.favicon || ST.logo?.image;
  return {
    title: { default: ST.seo?.title || ST.siteName, template: `%s | ${ST.siteName}` },
    description: ST.seo?.description || undefined,
    icons: fav ? { icon: variant(fav, 512) } : undefined,
    formatDetection: { telephone: false }
  };
}

export async function generateViewport(): Promise<Viewport> {
  const { settings } = await getSite();
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: settings.theme.navy };
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  const { settings: ST, content: C } = site;
  const theme = themeCss(ST.theme);
  const analytics = site.preview ? null : analyticsConfig();

  // İstemcide önceden indirme / son bakılanlar için hafif dizin (bütün ilan verisi gönderilmez)
  const index: SiteIndex = {
    city: ST.city || '',
    listings: site.listings.map(l => ({
      id: l.id, title: l.title, d: l.d, t: l.t, ilce: l.ilce, m2: l.m2, price: site.catalog.price(l), date: l.date, imgs: (l.imgs || []).slice(0, 6)
    })),
    posts: site.posts.map(p => ({ slug: p.slug, img: p.img }))
  };

  return (
    <html lang="tr">
      <head>
        {site.mediaOrigins.map(o => <link key={o} rel="preconnect" href={o} crossOrigin="anonymous" />)}
        {site.mediaOrigins.map(o => <link key={'d' + o} rel="dns-prefetch" href={o} />)}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={googleFontHref(theme.font)} />
        <style id="themeVars" dangerouslySetInnerHTML={{ __html: theme.css }} />
      </head>
      <body>
        <IconSprite set="site" />
        <SiteProvider index={index} messageModalTitle={C.iletisim?.messageModalTitle || 'Mesaj Gönder'} messageSuccess={C.iletisim?.messageSuccess}>
          <Suspense><Header settings={ST} /></Suspense>
          <main id="app">{children}</main>
          <Footer settings={ST} />
          <WhatsAppButton settings={ST} />
          <SiteEffects />
        </SiteProvider>
        {analytics && <Analytics {...analytics} />}
      </body>
    </html>
  );
}
