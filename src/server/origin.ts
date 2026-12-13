/* Sitenin tam adresi: Marka Bilgileri'ndeki alan adı, yoksa isteğin geldiği adres */
import { headers } from 'next/headers';

export async function siteOrigin(domain?: string) {
  const d = String(domain || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (/^[\w.-]+\.[a-z]{2,}$/i.test(d)) return 'https://' + d;
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
