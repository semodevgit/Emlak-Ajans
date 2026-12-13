'use client';
/* ============================================================
   Üst bölüm + mobil menü. Etkin menü öğesi adres değişince güncellenir
   (ilan detayında ilanın durumuna göre: Satılık / Kiralık).
   ============================================================ */
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { telHref } from '@/shared/format';
import { navKey, paths } from '@/shared/links';
import type { Settings } from '@/types/domain';
import { LogoMark } from './Logo';
import { SmartLink } from './SmartLink';
import { useBodyLock, useSite } from './SiteProvider';

function useActiveKey() {
  const pathname = usePathname();
  const search = useSearchParams();
  const { index } = useSite();
  const [, page, param] = pathname.split('/');
  if (!page) return 'home';
  if (page === 'ilanlar') return 'ilanlar:' + (search.get('d') || '');
  if (page === 'ilan') return 'ilanlar:' + (index.listings.find(l => l.id === Number(param))?.d || '');
  return page;
}

export function Header({ settings }: { settings: Settings }) {
  const H = settings.header || {}, menu = settings.menu || [], CT = settings.contact || {};
  const phone = CT.phones?.[0]?.number || '';
  const active = useActiveKey();
  const [open, setOpen] = useState(false);
  const on = (href: string) => (navKey(href) === active ? 'on' : undefined);

  return (
    <>
      <header className={`hdr${H.showValueTab ? '' : ' novt'}`}>
        <div className="hdr-bar">
          <div className="wrap hdr-in">
            <button className="m-burger" aria-label="Menüyü aç" aria-controls="mm" aria-expanded={open} onClick={() => setOpen(true)}><i /><i /><i /></button>
            <SmartLink href="/" className="logo" aria-label={`${settings.siteName} anasayfa`}><LogoMark settings={settings} /></SmartLink>
            <nav className="nav" aria-label="Ana menü">
              <ul>
                {menu.map((m, i) => m.children?.length ? (
                  <li key={i} className="has-dd">
                    <SmartLink href={m.href} className={on(m.href)}>{m.label} <Icon name="down" className="chev" /></SmartLink>
                    <div className="dd">{m.children.map((c, j) => <SmartLink key={j} href={c.href}>{c.label}</SmartLink>)}</div>
                  </li>
                ) : (
                  <li key={i}><SmartLink href={m.href} className={on(m.href)}>{m.label}</SmartLink></li>
                ))}
              </ul>
            </nav>
            {H.allListingsLabel && <SmartLink href={paths.listings()} className="all-link"><Icon name="menu" />{H.allListingsLabel}</SmartLink>}
            {phone && <>
              <a href={telHref(phone)} className="hdr-call"><span>{CT.callLabel}</span><b>{phone}</b></a>
              <a href={telHref(phone)} className="m-call" aria-label="Telefon"><Icon name="phone" /></a>
            </>}
          </div>
        </div>
        {H.showValueTab && (
          <SmartLink href={H.valueTabLink} className="value-tab"><Icon name="value" /><b>{H.valueTabTop}</b><br />{H.valueTabText}</SmartLink>
        )}
      </header>
      <MobileMenu settings={settings} open={open} onClose={() => setOpen(false)} isActive={on} />
    </>
  );
}

function MobileMenu({ settings, open, onClose, isActive }: { settings: Settings; open: boolean; onClose(): void; isActive(h: string): string | undefined }) {
  const [sub, setSub] = useState<number | null>(null);
  useBodyLock(open);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => document.querySelector<HTMLButtonElement>('.mm-close')?.focus(), 100);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    const resize = () => { if (innerWidth > 959) onClose(); };
    document.addEventListener('keydown', key);
    addEventListener('resize', resize);
    return () => { clearTimeout(t); document.removeEventListener('keydown', key); removeEventListener('resize', resize); };
  }, [open, onClose]);

  return (
    <div className={`mm${open ? ' open' : ''}`} id="mm" aria-hidden={!open} onClick={e => { if ((e.target as HTMLElement).closest('a')) onClose(); }}>
      <button className="mm-close" aria-label="Menüyü kapat" onClick={onClose}><Icon name="x" /></button>
      <ul>
        {(settings.menu || []).map((m, i) => m.children?.length ? (
          <li key={i} style={{ '--i': i } as React.CSSProperties} className={`mm-dd${sub === i ? ' open' : ''}`}>
            <button aria-expanded={sub === i} onClick={() => setSub(sub === i ? null : i)}>{m.label} <Icon name="down" className="chev" /></button>
            <div className="mm-sub"><div>
              <SmartLink href={m.href}>Tümünü Gör</SmartLink>
              {m.children.map((c, j) => <SmartLink key={j} href={c.href}>{c.label}</SmartLink>)}
            </div></div>
          </li>
        ) : (
          <li key={i} style={{ '--i': i } as React.CSSProperties}><SmartLink href={m.href} className={isActive(m.href)}>{m.label}</SmartLink></li>
        ))}
      </ul>
      <div className="mm-foot">
        {(settings.mobileButtons || []).map((b, i) => (
          <SmartLink key={i} href={b.href} className={`btn ${b.style === 'ghost' ? 'btn-ghost' : 'btn-red'} btn-pill`}>
            {b.style !== 'ghost' && <Icon name="menu" />}{b.label}
          </SmartLink>
        ))}
      </div>
    </div>
  );
}
