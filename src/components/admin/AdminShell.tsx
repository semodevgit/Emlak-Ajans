'use client';
/* Panel iskeleti: yan menü, üst bar (başlık, yol, "Siteyi Gör"), içerik */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { themeCss } from '@/shared/theme';
import { useAdmin } from './AdminProvider';
import { adminPath, previewHref } from './links';
import { AdminLogo } from './Logo';
import { NAV } from './nav';

export function AdminShell({ children }: { children: ReactNode }) {
  const { data, brand, head, links, logout } = useAdmin();
  const pathname = usePathname();
  const current = pathname.replace(/^\/yonetici\/?/, '').split('/')[0];
  const unread = data.messages.filter(m => !m.read).length;
  const toggleNav = (open?: boolean) => document.body.classList.toggle('nav-open', open);

  return (
    <>
      {/* Tema kaydedilince panel de yeni renkleri hemen alır */}
      <style dangerouslySetInnerHTML={{ __html: themeCss(data.settings.theme || {}).css }} />
      <aside className="side" id="side">
        <div className="side-top">
          <Link href={adminPath()} id="sideLogo"><AdminLogo brand={brand} inverse /><small>Yönetici Paneli</small></Link>
        </div>
        <nav className="side-nav">
          {NAV.map(([g, items]) => (
            <Fragment key={g}>
              <div className="side-g">{g}</div>
              {items.map(([k, l, i]) => (
                <Link key={k} href={adminPath(...(k ? [k] : []))} className={current === k ? 'on' : undefined}>
                  <Icon name={i} /><span>{l}</span>
                  {k === 'mesajlar' && unread > 0 && <span className="badge">{unread}</span>}
                </Link>
              ))}
            </Fragment>
          ))}
        </nav>
        <div className="side-bot">
          <a href={previewHref('/')} target="_blank" rel="noopener"><Icon name="ext" />Siteyi Görüntüle</a>
          <button onClick={logout}><Icon name="logout" />Çıkış Yap</button>
        </div>
      </aside>
      <div className="scrim" onClick={() => toggleNav(false)} />
      <div className="main">
        <header className="top"><div className="top-in">
          <button className="burger" aria-label="Menü" onClick={() => toggleNav()}><Icon name="menu" /></button>
          <div>
            <div className="crumb">
              <Link href={adminPath()}>Panel</Link>
              {(head.crumbs || []).map((c, i) => (
                <span key={i}> / {Array.isArray(c) ? <Link href={c[1]}>{c[0]}</Link> : c}</span>
              ))}
            </div>
            <h1>{head.title}</h1>
          </div>
          <div className="top-r">
            <a className="btn btn-light btn-sm" href={previewHref(head.view || '/')} target="_blank" rel="noopener"><Icon name="eye" /><span>Siteyi Gör</span></a>
            <div className="who"><i>{(data.email || 'A')[0].toUpperCase()}</i><span>{data.email}</span></div>
          </div>
        </div></header>
        <section className="content">{children}</section>
      </div>
      <datalist id="linkList">{links.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</datalist>
    </>
  );
}
