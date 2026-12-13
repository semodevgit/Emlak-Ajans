/* ============================================================
   İçerikten gelen bağlantılar: site içiyse Next <Link> (sayfa yenilenmez),
   dışarıysa düz <a>. Eski "#/..." biçimleri gerçek yola çevrilir.
   ============================================================ */
import Link from 'next/link';
import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { isInternal, toHref } from '@/shared/links';

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { href: unknown; children?: ReactNode };

export function SmartLink({ href, children, ...rest }: Props) {
  const h = toHref(href);
  if (isInternal(h)) return <Link href={h} {...rest}>{children}</Link>;
  return <a href={h} {...rest}>{children}</a>;
}
