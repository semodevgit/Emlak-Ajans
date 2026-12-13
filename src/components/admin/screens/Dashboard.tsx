'use client';
/* eslint-disable @next/next/no-img-element */
/* Gösterge paneli: sayılar, son mesajlar, son ilanlar, hızlı işlemler */
import Link from 'next/link';
import { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { createCatalog, byDateDesc } from '@/shared/catalog';
import { ago, fmt } from '@/shared/format';
import { small } from '@/shared/images';
import { useAdmin, useHead } from '../AdminProvider';
import { adminPath } from '../links';
import { MESSAGE_LABELS } from '../nav';

const QUICK: [href: string, icon: string, label: string][] = [
  ['ilanlar/yeni', 'plus', 'Yeni ilan ekle'], ['yazilar/yeni', 'doc', 'Yeni yazı yaz'], ['anasayfa', 'home', 'Anasayfayı düzenle'],
  ['tema', 'palette', 'Renkleri değiştir'], ['marka', 'phone', 'İletişim bilgileri'], ['medya', 'image', 'Görsel yükle'],
  ['menu', 'menu', 'Menüyü düzenle'], ['yedek', 'download', 'Yedek al']
];

export function Dashboard() {
  useHead({ title: 'Gösterge Paneli' });
  const { data, reload } = useAdmin();
  useEffect(() => { reload().catch(() => {}); }, [reload]);

  const cat = createCatalog(data.settings, data.agents);
  const L = data.listings, act = L.filter(l => l.active !== false);
  const unread = data.messages.filter(m => !m.read).length;
  const recent = [...L].sort(byDateDesc).slice(0, 6), msgs = data.messages.slice(0, 6);
  const firstStatus = cat.statuses[0]?.key;

  return (
    <>
      <div className="page-intro"><p>Hoş geldiniz! Buradan <b>{data.settings.siteName}</b> sitesindeki her şeyi yönetebilirsiniz: ilanlar, sayfa metinleri, menüler, renkler ve daha fazlası.</p></div>
      <div className="stats">
        <Link className="stat" href={adminPath('ilanlar')}><span className="ico"><Icon name="house" /></span><div><b>{act.length}</b><span>Yayındaki ilan (toplam {L.length})</span></div></Link>
        {cat.statuses.slice(0, 2).map((s, i) => (
          <Link key={s.key} className="stat" href={`${adminPath('ilanlar')}?d=${encodeURIComponent(s.key)}`}>
            <span className={`ico ${i ? 'b' : 'r'}`}><Icon name="tag" /></span><div><b>{act.filter(l => l.d === s.key).length}</b><span>{s.label} ilan</span></div>
          </Link>
        ))}
        <Link className="stat" href={adminPath('mesajlar')}><span className="ico g"><Icon name="inbox" /></span><div><b>{unread}</b><span>Okunmamış mesaj (toplam {data.messages.length})</span></div></Link>
      </div>
      <div className="dash">
        <div>
          <div className="card">
            <div className="card-h"><div><h2>Son Mesajlar</h2><p>İletişim ve ilan formlarından gelen talepler</p></div><div className="r"><Link className="btn btn-light btn-sm" href={adminPath('mesajlar')}>Tümü</Link></div></div>
            <ul className="mini-list">
              {msgs.length ? msgs.map(m => (
                <li key={m.id}>
                  <Link href={adminPath('mesajlar')} style={{ display: 'flex', gap: 14, alignItems: 'center', flex: 1, minWidth: 0 }}>
                    <span className="badge" style={{ margin: 0, ...(m.read ? { background: 'var(--soft)', color: 'var(--muted)' } : {}) }}>{m.read ? '✓' : 'Yeni'}</span>
                    <div className="mt"><b>{m.name} · <span style={{ fontWeight: 500, color: 'var(--muted)' }}>{MESSAGE_LABELS[m.type] || m.type}</span></b><small>{m.message.slice(0, 90)}</small></div>
                  </Link>
                  <small style={{ color: 'var(--muted)', whiteSpace: 'nowrap' }}>{ago(m.date)}</small>
                </li>
              )) : <li><div className="empty" style={{ padding: 30, width: '100%' }}><Icon name="inbox" /><p>Henüz mesaj yok.</p></div></li>}
            </ul>
          </div>
          <div className="card">
            <div className="card-h"><div><h2>Son Eklenen İlanlar</h2></div><div className="r"><Link className="btn btn-red btn-sm" href={adminPath('ilanlar', 'yeni')}><Icon name="plus" />Yeni İlan</Link></div></div>
            <ul className="mini-list">
              {recent.map(l => (
                <li key={l.id}>
                  <Link href={adminPath('ilanlar', l.id)} style={{ display: 'flex', gap: 14, alignItems: 'center', flex: 1, minWidth: 0 }}>
                    <img className="thumb" src={small(l.imgs?.[0] || '') || undefined} alt="" />
                    <div className="mt"><b>{l.title}</b><small>#{l.id} · {l.ilce} · {fmt(l.price)} {cat.currency}</small></div>
                  </Link>
                  <span className={`pill ${l.d === firstStatus ? 'sat' : 'kir'}`}>{cat.statusLabel(l.d)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-h"><div><h2>Hızlı İşlemler</h2></div></div>
            <div className="quick">{QUICK.map(([h, i, l]) => <Link key={h} href={adminPath(...h.split('/'))}><Icon name={i} />{l}</Link>)}</div>
          </div>
          <div className="card">
            <div className="card-h"><div><h2>Site Özeti</h2></div></div>
            <ul className="mini-list">
              <li><div className="mt"><b>Blog yazısı</b></div><b>{data.posts.length}</b></li>
              <li><div className="mt"><b>Danışman</b></div><b>{data.agents.length}</b></li>
              <li><div className="mt"><b>İlçe / mahalle</b></div><b>{data.locations.length} / {data.locations.reduce((a, l) => a + (l.neighborhoods || []).length, 0)}</b></li>
              <li><div className="mt"><b>Öne çıkan ilan</b></div><b>{L.filter(l => l.featured).length}</b></li>
              <li><div className="mt"><b>Taslak (yayında olmayan) ilan</b></div><b>{L.length - act.length}</b></li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
