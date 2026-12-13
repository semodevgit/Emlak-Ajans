import type { NextConfig } from 'next';

/* ============================================================
   Next.js yapılandırması
   - Görseller next/image ile İŞLENMEZ: panel yüklemeden önce 3 boyuta
     sıkıştırır, site srcset kurar, ziyaretçi deponun CDN'inden indirir
     (sunucu fonksiyonundan geçmez, ek maliyet yok).
   - /yönetici yazımı /yonetici'ye yönlenir.
   ============================================================ */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/yonetici/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' }
        ]
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
      { source: '/uploads/seed/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }
    ];
  },
  async redirects() {
    return [
      { source: '/y%C3%B6netici/:path*', destination: '/yonetici/:path*', permanent: false },
      { source: '/index.html', destination: '/', permanent: true }
    ];
  }
};

export default nextConfig;
