'use client';
/* Medya kütüphanesi: yükleme, kullanım bilgisi, silme, eski görselleri optimize etme / yeni depoya taşıma */
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/client/admin-api';
import { moveOld, optimizeOld } from '@/client/upload';
import { Icon } from '@/components/icons/Icon';
import { kb } from '@/shared/format';
import { small } from '@/shared/images';
import type { MediaFile } from '@/types/domain';
import type { AdminData } from '@/types/admin';
import { useAdmin, useHead } from '../AdminProvider';
import { DropZone } from '../DropZone';

const DOC_KEYS = ['settings', 'content', 'agents', 'listings', 'posts'] as const;
const OLD_RE = /\.(jpe?g|png|webp|avif|bmp)$/i;

export function Media() {
  useHead({ title: 'Medya Kütüphanesi', crumbs: ['Site Yapısı'] });
  const { data, setData, toast, ask, upload, uploadPick } = useAdmin();
  const env = data.env;
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [f, setF] = useState<'all' | 'used' | 'unused'>('all');
  const [q, setQ] = useState('');
  const [job, setJob] = useState<{ kind: 'opt' | 'move'; done: number } | null>(null);

  const load = useCallback(async () => {
    try { setFiles((await api<{ files: MediaFile[] }>('GET', '/api/admin/media')).files); }
    catch (e) { toast((e as Error).message, true); setFiles(x => x || []); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  if (!files) return <div className="loader"><i /></div>;

  const list = files.filter(x => (f === 'all' || (f === 'unused' ? !x.used : x.used)) && (!q || x.url.toLowerCase().includes(q.toLowerCase())));
  const total = files.reduce((a, x) => a + x.size, 0);
  const old = env.demo ? [] : files.filter(x => !x.variants && OLD_RE.test(x.url));
  // Birincil depo dışında (ör. R2'ye geçmeden önce Supabase'e yüklenmiş) duran, boyut sürümlü görseller
  const mb = env.mediaBase;
  const away = env.demo || !mb || env.uploadMode !== 'direct' ? [] : files.filter(x => x.variants && /^https?:/.test(x.url) && !x.url.startsWith(mb + '/'));
  const uploadEnv = { uploadMode: env.uploadMode, demo: env.demo };
  // Adresler değişen belgeler panel verisine işlenir
  const onDocs = (r: Record<string, unknown>) => setData(d => {
    const n = { ...d } as AdminData & Record<string, unknown>;
    for (const k of DOC_KEYS) if (r[k]) n[k] = (k === 'settings' ? { ...(r[k] as object), theme: d.settings.theme } : r[k]) as never;
    return n;
  });

  const runOptimize = async () => {
    const sz = old.reduce((a, x) => a + x.size, 0);
    if (!await ask(<><b>{old.length} görsel ({kb(sz)})</b> sıkıştırılıp 3 boyutlu WebP&apos;ye çevrilecek. Sitedeki bütün adresleri kendiliğinden güncellenir, eski büyük dosyalar silinir.<br /><br />İşlem bu tarayıcıda yapılır; bitene kadar bu sekmeyi kapatmayın.</>,
      { ok: 'Optimize et', danger: false, title: 'Görselleri optimize et' })) return;
    setJob({ kind: 'opt', done: 0 });
    try {
      const r = await optimizeOld(old, uploadEnv, done => setJob({ kind: 'opt', done }), onDocs);
      toast(`Bitti · ${kb(r.before)} → ${kb(r.after)}${r.failed ? ` · ${r.failed} görsel dönüştürülemedi` : ''}`, !!r.failed && !r.before);
    } catch (e) { toast((e as Error).message, true); }
    setJob(null); await load();
  };
  const runMove = async () => {
    const sz = away.reduce((a, x) => a + x.size, 0);
    if (!await ask(<><b>{away.length} görsel ({kb(sz)})</b> yeni görsel deposuna taşınacak. Görseller yeniden sıkıştırılmaz, olduğu gibi taşınır; sitedeki bütün adresleri kendiliğinden güncellenir, eski depodaki kopyaları silinir.<br /><br />İşlem bu tarayıcıda yapılır; bitene kadar bu sekmeyi kapatmayın.</>,
      { ok: 'Taşı', danger: false, title: 'Görselleri yeni depoya taşı' })) return;
    setJob({ kind: 'move', done: 0 });
    try {
      const r = await moveOld(away, uploadEnv, done => setJob({ kind: 'move', done }), onDocs);
      toast(`Bitti · ${r.moved} görsel taşındı${r.failed ? ` · ${r.failed} görsel taşınamadı` : ''}`, !!r.failed && !r.moved);
    } catch (e) { toast((e as Error).message, true); }
    setJob(null); await load();
  };
  const remove = async (x: MediaFile) => {
    if (!await ask(x.used ? <><b>Bu görsel sitede {x.used} yerde kullanılıyor!</b><br />Silerseniz o yerlerde görsel boş görünür. Yine de silinsin mi?</> : 'Bu görsel kalıcı olarak silinsin mi?', { ok: 'Sil' })) return;
    try { await api('DELETE', '/api/admin/media?url=' + encodeURIComponent(x.url)); toast('Görsel silindi.'); await load(); }
    catch (e) { toast((e as Error).message, true); }
  };
  const added = async (p: Promise<string[]>) => { await p; await load(); };
  const chip = (k: typeof f, label: string, n: number) =>
    <button className={`chip${f === k ? ' on' : ''}`} onClick={() => setF(k)}>{label} <span className="n">{n}</span></button>;

  return (
    <>
      <div className="page-intro">
        <p>{env.storage === 'remote' ? 'Bu siteye ait, bulut depoda (CDN) duran tüm görseller.' : <>Sunucuda <code>public/uploads</code> klasöründe duran tüm görseller.</>} {files.length} görsel · {kb(total)}<br />
          <small style={{ color: 'var(--muted)' }}>Yüklenen fotoğraflar otomatik sıkıştırılır (WebP, 3 boyut); ziyaretçi ekranına uygun boyutu indirir.</small></p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {old.length > 0 && <button className={`btn btn-navy${job?.kind === 'opt' ? ' loading' : ''}`} disabled={!!job} onClick={runOptimize} title="Eski, sıkıştırılmamış görselleri dönüştürür">
            <Icon name="image" />{job?.kind === 'opt' ? ` ${job.done} / ${old.length}` : `${old.length} eski görseli optimize et`}</button>}
          {away.length > 0 && <button className={`btn btn-navy${job?.kind === 'move' ? ' loading' : ''}`} disabled={!!job} onClick={runMove} title="Eski depodaki görselleri yeni (ücretsiz trafikli) depoya taşır">
            <Icon name="upload" />{job?.kind === 'move' ? ` ${job.done} / ${away.length}` : `${away.length} görseli yeni depoya taşı`}</button>}
          <button className="btn btn-red" onClick={() => added(uploadPick(true))}><Icon name="upload" />Görsel Yükle</button>
        </div>
      </div>
      <DropZone onFiles={fl => added(upload(fl))}>
        <Icon name="upload" /><div><b>Görselleri buraya sürükleyip bırakın</b><br /><small>JPG, PNG, WEBP, GIF, AVIF · en fazla 15 MB</small></div>
      </DropZone>
      <div className="chips">
        {chip('all', 'Tümü', files.length)}
        {chip('used', 'Kullanılan', files.filter(x => x.used).length)}
        {chip('unused', 'Kullanılmayan', files.filter(x => !x.used).length)}
        <div className="search" style={{ marginLeft: 'auto', minWidth: 240 }}><Icon name="search" /><input className="inp" style={{ height: 32 }} placeholder="Dosya adı ara" value={q} onChange={e => setQ(e.target.value)} /></div>
      </div>
      <div className="media">
        {list.length ? list.map(x => (
          <div key={x.url} className="m-it">
            <a className="im" href={x.url} target="_blank" rel="noopener" style={{ display: 'block', backgroundImage: `url(${JSON.stringify(x.thumb || small(x.url))})` }} />
            <div className="inf"><span title={x.url}>{x.url.split('/').pop()}</span>{x.used ? <span className="pill ok">{x.used}× kullanılıyor</span> : <span className="pill gray">{kb(x.size)}</span>}</div>
            <div className="ma">
              <button title="Adresi kopyala" onClick={() => navigator.clipboard?.writeText(x.url).then(() => toast('Adres kopyalandı.'), () => toast(x.url))}><Icon name="copy" /></button>
              <button title="Sil" onClick={() => remove(x)}><Icon name="trash" /></button>
            </div>
          </div>
        )) : <div className="empty" style={{ gridColumn: '1/-1' }}><Icon name="image" /><p>Görsel bulunamadı.</p></div>}
      </div>
    </>
  );
}
