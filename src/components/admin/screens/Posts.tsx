'use client';
/* eslint-disable @next/next/no-img-element */
/* Sektörden (blog): yazı listesi ve yazı düzenleme */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { byDateDesc } from '@/shared/catalog';
import { dateTR, today } from '@/shared/format';
import { small } from '@/shared/images';
import { paths } from '@/shared/links';
import type { Post } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj } from '../editor/types';
import { adminPath, previewHref } from '../links';

export function PostList() {
  useHead({ title: 'Sektörden (Blog)', crumbs: ['İçerik'], view: paths.blog });
  const { data, setData, toast, ask } = useAdmin();
  const list = [...data.posts].sort(byDateDesc);
  const replace = (p: Post) => setData(d => ({ ...d, posts: d.posts.map(x => (x.id === p.id ? p : x)) }));

  const publish = async (p: Post, published: boolean) => {
    try { const r = await api<{ item: Post }>('PUT', `/api/admin/posts/${p.id}`, { ...p, published }); replace(r.item); toast(published ? 'Yazı yayında.' : 'Yazı gizlendi.'); }
    catch (e) { toast((e as Error).message, true); }
  };
  const remove = async (p: Post) => {
    if (!await ask(<>“{p.title}” yazısı kalıcı olarak silinsin mi?</>, { ok: 'Sil' })) return;
    try { await api('DELETE', `/api/admin/posts/${p.id}`); setData(d => ({ ...d, posts: d.posts.filter(x => x.id !== p.id) })); toast('Yazı silindi.'); }
    catch (e) { toast((e as Error).message, true); }
  };

  return (
    <>
      <div className="page-intro"><p>“Sektörden” sayfasında ve anasayfadaki haber kaydırıcısında görünen yazılar.</p>
        <Link className="btn btn-red" href={adminPath('yazilar', 'yeni')}><Icon name="plus" />Yeni Yazı</Link></div>
      <div className="card">
        {list.length ? (
          <table className="tbl">
            <thead><tr><th>Görsel</th><th>Başlık</th><th className="hide-sm">Tarih</th><th>Yayında</th><th /></tr></thead>
            <tbody>{list.map(p => (
              <tr key={p.id}>
                <td><Link href={adminPath('yazilar', p.id)}><img className="thumb" src={small(p.img) || undefined} alt="" /></Link></td>
                <td><Link className="ttl" href={adminPath('yazilar', p.id)}>{p.title}</Link><div className="sub">{p.ex}</div></td>
                <td className="hide-sm sub">{dateTR(p.date)}</td>
                <td><label className="sw"><input type="checkbox" checked={p.published !== false} onChange={e => publish(p, e.target.checked)} /><i /></label></td>
                <td><div className="acts">
                  <a className="icon-btn" href={previewHref(paths.post(p.slug))} target="_blank" rel="noopener" title="Sitede gör"><Icon name="eye" /></a>
                  <Link className="icon-btn" href={adminPath('yazilar', p.id)} title="Düzenle"><Icon name="edit" /></Link>
                  <button className="icon-btn del" title="Sil" onClick={() => remove(p)}><Icon name="trash" /></button>
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        ) : <div className="empty"><Icon name="doc" /><p>Henüz yazı yok.</p><Link className="btn btn-red btn-sm" href={adminPath('yazilar', 'yeni')}><Icon name="plus" />İlk yazıyı yaz</Link></div>}
      </div>
    </>
  );
}

export function PostEdit({ id }: { id: string }) {
  const { data, setData, setDirty } = useAdmin();
  const router = useRouter();
  const isNew = id === 'yeni', src = isNew ? null : data.posts.find(p => p.id === +id);
  useHead({ title: isNew ? 'Yeni Yazı' : src?.title || 'Yazı bulunamadı', crumbs: [['Sektörden', adminPath('yazilar')]], view: src ? paths.post(src.slug) : paths.blog });

  if (!isNew && !src) return <div className="card"><div className="empty"><p>Yazı bulunamadı.</p><Link className="btn btn-navy btn-sm" href={adminPath('yazilar')}>Yazılara dön</Link></div></div>;

  const save = async (w: Obj) => {
    if (!String(w.title || '').trim()) throw new Error('Başlık boş olamaz.');
    if (isNew) {
      const r = await api<{ item: Post }>('POST', '/api/admin/posts', w);
      setData(d => ({ ...d, posts: [r.item, ...d.posts] }));
      setDirty(false);
      router.replace(adminPath('yazilar', r.item.id));
      return;
    }
    const r = await api<{ item: Post }>('PUT', `/api/admin/posts/${src!.id}`, w);
    setData(d => ({ ...d, posts: d.posts.map(x => (x.id === src!.id ? r.item : x)) }));
    return r.item as unknown as Obj;
  };

  return (
    <Editor key={id} isNew={isNew} save={save}
      source={src || { title: '', slug: '', date: today(), published: true, img: '', ex: '', body: '' }}
      sections={[
        { title: 'Yazı Bilgileri', icon: 'doc', fields: [
          { k: 'title', l: 'Başlık', req: true },
          { k: 'slug', l: 'Bağlantı (slug)', w: 2, ph: 'Boş bırakılırsa başlıktan oluşturulur', h: <>Adres: <code>/sektorden/<b>slug</b></code>. Değiştirirseniz eski bağlantılar çalışmaz.</> },
          { k: 'date', l: 'Tarih', t: 'date', w: 4 },
          { k: 'published', l: 'Durum', t: 'check', w: 2, text: 'Yayında' },
          { k: 'img', l: 'Kapak görseli', t: 'image' },
          { k: 'ex', l: 'Kısa özet', t: 'textarea', rows: 2, h: 'Listelerde ve anasayfa kaydırıcısında görünür.' }
        ] },
        { title: 'İçerik', icon: 'edit', fields: [{ k: 'body', l: 'Yazı metni', t: 'md', rows: 18 }] }
      ]} />
  );
}
