/**
 * GET /uploads/* — YEREL modda sonradan yüklenen görseller.
 * Next.js yalnızca derleme anında public/ içinde olan dosyaları sunar; panelden
 * yerelde yüklenen dosyalar buradan verilir. Vercel'de (remote) görseller bu
 * sunucudan hiç geçmez: doğrudan deponun CDN'inden gelir.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { store } from '@/server/db';

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp',
  '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon'
};
const notFound = () => new Response('Bulunamadı', { status: 404 });

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  if (store.kind !== 'file' || !store.uploadDir) return notFound();
  const parts = (await params).path;
  const file = path.resolve(store.uploadDir, ...parts);
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type || !file.startsWith(store.uploadDir + path.sep)) return notFound();
  try {
    const body = await fs.readFile(file);
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=604800' } });
  } catch {
    return notFound();
  }
}
