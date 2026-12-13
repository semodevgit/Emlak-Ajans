/** POST /api/admin/logout — çerezi siler (imzalı oturumlar sunucuda tutulmaz) */
import { NextResponse, type NextRequest } from 'next/server';
import { draftMode } from 'next/headers';
import { setSessionCookie } from '@/server/auth';

export async function POST(req: NextRequest) {
  (await draftMode()).disable();
  return setSessionCookie(req, NextResponse.json({ ok: true }), '', 0);
}
