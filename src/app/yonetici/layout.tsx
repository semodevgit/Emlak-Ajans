/* ============================================================
   Yönetici panelinin kök düzeni (/yonetici).
   Sunucu yalnızca giriş ekranı için marka bilgisini ve temayı verir;
   panel verisi oturum açıldıktan sonra /api/admin/data ile gelir.
   Güvenlik başlıkları (DENY, no-store, noindex) next.config.ts'te.
   ============================================================ */
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AdminProvider } from '@/components/admin/AdminProvider';
import { AdminShell } from '@/components/admin/AdminShell';
import { IconSprite } from '@/components/icons/Icon';
import { DEFAULT_ADMIN, DEMO } from '@/server/config';
import { getDb } from '@/server/db';
import { googleFontHref, publicSettings, themeCss } from '@/server/public-data';
import { variant } from '@/shared/images';
import type { AdminBrand } from '@/types/admin';
import '@/styles/admin.css';

export const dynamic = 'force-dynamic';

async function loginBrand() {
  const s = publicSettings(await getDb({ fresh: true }));
  const brand: AdminBrand = {
    siteName: s.siteName, logo: s.logo,
    loginImage: s.admin?.loginImage || '', loginTitle: s.admin?.loginTitle || '', loginText: s.admin?.loginText || '',
    demo: DEMO ? { email: DEFAULT_ADMIN.email, password: DEFAULT_ADMIN.password } : null
  };
  return { s, brand };
}

export async function generateMetadata(): Promise<Metadata> {
  const { s } = await loginBrand();
  const fav = s.favicon || s.logo?.image;
  // Sekme başlığını panel kendisi yönetir (ekran adına göre); burada verilirse her geçişte ezilir
  return {
    robots: { index: false, follow: false },
    icons: fav ? { icon: variant(fav, 512) } : undefined
  };
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { s, brand } = await loginBrand();
  const theme = themeCss(s.theme);
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={googleFontHref(theme.font)} />
        <style id="themeVars" dangerouslySetInnerHTML={{ __html: theme.css }} />
      </head>
      <body>
        <IconSprite set="admin" />
        <div id="root">
          <AdminProvider initialBrand={brand}>
            <AdminShell>{children}</AdminShell>
          </AdminProvider>
        </div>
      </body>
    </html>
  );
}
