/* Sayfa başlığı şeridi + sayfa yolu (breadcrumb) */
import Link from 'next/link';
import type { ReactNode } from 'react';

export type Crumb = string | [label: string, href: string];

export function Band({ title, crumbs, extra, big = false }: { title?: string; crumbs: Crumb[]; extra?: ReactNode; big?: boolean }) {
  return (
    <section className={`band${big ? ' big' : ''}`}>
      <div className="wrap band-row">
        <div>
          <h1>{title}</h1>
          <nav className="crumbs" aria-label="Sayfa yolu">
            <Link href="/">Anasayfa</Link>
            {crumbs.map((c, i) => (Array.isArray(c) ? <Link key={i} href={c[1]}>{c[0]}</Link> : <span key={i}>{c}</span>))}
          </nav>
        </div>
        {extra}
      </div>
    </section>
  );
}
