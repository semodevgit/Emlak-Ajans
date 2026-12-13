/**
 * GET /api/preview?path=/ilan/1093 — panelin "Siteyi Gör" bağlantısı.
 * Geçerli yönetici oturumu varsa Draft Mode açılır: sayfalar önbellekten değil,
 * taze veriyle çizilir (kaydedilen değişiklik hemen görünür) ve bu görüntüleme
 * ziyaretçi istatistiğine sayılmaz.
 */
import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { isAdmin } from '@/server/auth';
import { getDb } from '@/server/db';
import { route } from '@/server/http';

export const GET = route(async req => {
  const raw = req.nextUrl.searchParams.get('path') || '/';
  // Yalnızca site içi yol (açık yönlendirme yok)
  const path = /^\/(?!\/)[^\s\\]*$/.test(raw) ? raw : '/';
  const db = await getDb({ fresh: true });
  if (isAdmin(req, db)) (await draftMode()).enable();
  return NextResponse.redirect(new URL(path, req.url));
});
