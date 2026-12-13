'use client';
/* Mesajlar: iletişim formu, ilan mesajı, video tur ve değerleme talepleri */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { ago, norm, telHref, waHref } from '@/shared/format';
import { paths } from '@/shared/links';
import type { Message } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { adminPath, previewHref } from '../links';
import { MESSAGE_LABELS } from '../nav';

export function Messages() {
  useHead({ title: 'Mesajlar', crumbs: ['Genel'] });
  const { data, setData, reload, toast, ask } = useAdmin();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { reload().catch(() => {}); }, [reload]);

  const all = data.messages, unread = all.filter(m => !m.read).length;
  const patch = (id: string, p: Partial<Message>) => setData(d => ({ ...d, messages: d.messages.map(m => (m.id === id ? { ...m, ...p } : m)) }));
  const list = all.filter(m =>
    (filter === 'all' || (filter === 'unread' ? !m.read : m.type === filter)) &&
    (!q || norm([m.name, m.phone, m.email, m.message, m.listingTitle, m.listingId].join(' ')).includes(norm(q))));
  const types = Object.keys(MESSAGE_LABELS).filter(t => all.some(m => m.type === t));

  const toggle = (m: Message) => {
    const next = open === m.id ? null : m.id;
    setOpen(next);
    if (next && !m.read) { patch(m.id, { read: true }); api('PATCH', `/api/admin/messages/${m.id}`, { read: true }).catch(() => {}); }
  };
  const markUnread = async (m: Message) => {
    try { await api('PATCH', `/api/admin/messages/${m.id}`, { read: false }); patch(m.id, { read: false }); setOpen(null); }
    catch (e) { toast((e as Error).message, true); }
  };
  const remove = async (m: Message) => {
    if (!await ask('Bu mesaj kalıcı olarak silinsin mi?', { ok: 'Sil' })) return;
    try {
      await api('DELETE', `/api/admin/messages/${m.id}`);
      setData(d => ({ ...d, messages: d.messages.filter(x => x.id !== m.id) }));
      setOpen(null); toast('Mesaj silindi.');
    } catch (e) { toast((e as Error).message, true); }
  };
  const readAll = async () => {
    try { await api('POST', '/api/admin/messages/read-all'); setData(d => ({ ...d, messages: d.messages.map(m => ({ ...m, read: true })) })); }
    catch (e) { toast((e as Error).message, true); }
  };

  const chip = (k: string, label: string, n: number) =>
    <button key={k} className={`chip${filter === k ? ' on' : ''}`} onClick={() => setFilter(k)}>{label} <span className="n">{n}</span></button>;

  return (
    <>
      <div className="page-intro">
        <p>Sitedeki iletişim formu, ilan “Mesaj Gönder” penceresi ve video tur talepleri buraya düşer.</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-light btn-sm" onClick={async () => { await reload(); toast('Mesajlar yenilendi.'); }}><Icon name="undo" />Yenile</button>
          <button className="btn btn-navy btn-sm" disabled={!unread} onClick={readAll}><Icon name="check" />Tümünü okundu yap</button>
        </div>
      </div>
      <div className="chips">
        {chip('all', 'Tümü', all.length)}
        {chip('unread', 'Okunmamış', unread)}
        {types.map(t => chip(t, MESSAGE_LABELS[t], all.filter(m => m.type === t).length))}
      </div>
      <div className="card">
        <div className="tbl-tools"><div className="search grow"><Icon name="search" /><input className="inp" placeholder="İsim, telefon, mesaj veya ilan no ara…" value={q} onChange={e => setQ(e.target.value)} /></div></div>
        <div>
          {list.length ? list.map(m => (
            <div key={m.id} className={`msg${m.read ? '' : ' unread'}`} onClick={e => { if (!(e.target as HTMLElement).closest('.msg-d')) toggle(m); }}>
              <span className="dot" />
              <div style={{ minWidth: 0 }}>
                <div className="mh"><b>{m.name}</b><span className="pill gray">{MESSAGE_LABELS[m.type] || m.type}</span>{m.listingId ? <span className="pill kir">İlan #{m.listingId}</span> : null}</div>
                {open !== m.id && <div className="prev">{m.message}</div>}
              </div>
              <time title={new Date(m.date).toLocaleString('tr-TR')}>{ago(m.date)}</time>
              {open === m.id && (
                <div className="msg-d">
                  <div className="meta">
                    {m.phone && <><a href={telHref(m.phone)}><Icon name="phone" /> {m.phone}</a><a href={waHref(m.phone)} target="_blank" rel="noopener"><Icon name="wa" className="f" /> WhatsApp</a></>}
                    {m.email && <a href={`mailto:${m.email}`}><Icon name="mail" /> {m.email}</a>}
                    {m.listingId ? <>
                      <a href={previewHref(paths.listing(m.listingId))} target="_blank" rel="noopener"><Icon name="ext" /> {m.listingTitle || 'İlanı gör'}</a>
                      <Link href={adminPath('ilanlar', m.listingId)}><Icon name="edit" /> İlanı düzenle</Link>
                    </> : null}
                    <span style={{ color: 'var(--muted)' }}>{new Date(m.date).toLocaleString('tr-TR')}</span>
                  </div>
                  <div className="body">{m.message}{m.extra ? `\n\n${m.extra}` : ''}</div>
                  <div className="row">
                    <button className="btn btn-light btn-sm" onClick={() => markUnread(m)}><Icon name="mail" />Okunmadı işaretle</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(m)}><Icon name="trash" />Sil</button>
                  </div>
                </div>
              )}
            </div>
          )) : <div className="empty"><Icon name="inbox" /><p>{all.length ? 'Bu filtreye uygun mesaj yok.' : 'Henüz mesaj gelmedi.'}</p></div>}
        </div>
      </div>
    </>
  );
}
