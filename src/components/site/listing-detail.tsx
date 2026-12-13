'use client';
/* ============================================================
   İlan detayının etkileşimli parçaları:
   - ListingMedia: Fotoğraf / Konum / Video sekmeleri + galeri
   - ShareBar: paylaş ve bağlantıyı kopyala
   - MessageButton: danışmana mesaj
   - RecentListings: tarayıcıda tutulan son bakılan ilanlar
   ============================================================ */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { prefetchImages } from '@/client/prefetch';
import { recentIds, rememberListing } from '@/client/recent';
import { fmt } from '@/shared/format';
import { variant } from '@/shared/images';
import { paths } from '@/shared/links';
import { SiteImage } from './SiteImage';
import { useSite, type ListingBrief } from './SiteProvider';

type Tab = 'foto' | 'konum' | 'video';

const youtubeId = (u?: string) => (String(u || '').match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1];

interface MediaProps {
  id: number; title: string; imgs: string[]; video?: string;
  map?: { lat: number; lng: number };
  videoTitle?: string; videoText?: string;
}

export function ListingMedia({ id, title, imgs, video, map, videoTitle, videoText }: MediaProps) {
  const { openMessage } = useSite();
  const [tab, setTab] = useState<Tab>('foto');
  const [opened, setOpened] = useState<Set<Tab>>(new Set(['foto'])); // iframe'ler sekme açılınca yüklenir
  const [i, setI] = useState(0);
  const n = imgs.length;
  const thumbs = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);

  const open = (t: Tab) => { setTab(t); setOpened(s => new Set(s).add(t)); };
  const go = (k: number) => setI(((k % n) + n) % n);

  // Sıradaki fotoğraflar hazır beklesin; küçük resim şeridi seçileni ortalasın
  useEffect(() => {
    if (n < 2) return;
    prefetchImages([1, 2, -1].map(d => [imgs[(i + d + n) % n], 'full']));
    const s = thumbs.current, b = s?.children[i] as HTMLElement | undefined;
    if (s && b) s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
  }, [i, n, imgs]);

  // Klavye okları (yazı alanında ya da pencere açıkken değil)
  useEffect(() => {
    if (n < 2 || tab !== 'foto') return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,textarea,select') || document.querySelector('.modal.open')) return;
      if (e.key === 'ArrowRight') setI(x => (x + 1) % n);
      if (e.key === 'ArrowLeft') setI(x => (x - 1 + n) % n);
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [n, tab]);

  const yt = youtubeId(video);
  const mapSrc = map
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${map.lng - 0.012},${map.lat - 0.007},${map.lng + 0.012},${map.lat + 0.007}&layer=mapnik&marker=${map.lat},${map.lng}`
    : '';

  return (
    <>
      <div className="m-tabs" role="tablist">
        <button className={tab === 'foto' ? 'on' : undefined} onClick={() => open('foto')}><Icon name="camera" />Fotoğraf</button>
        {map && <button className={tab === 'konum' ? 'on' : undefined} onClick={() => open('konum')}><Icon name="pin" />Konum</button>}
        <button className={tab === 'video' ? 'on' : undefined} onClick={() => open('video')}><Icon name="video" />Video</button>
      </div>

      <div className={`panel${tab === 'foto' ? ' on' : ''}`}>
        <div className="gal-card">
          <div className="gal"
            onPointerDown={e => { x0.current = e.clientX; }}
            onPointerUp={e => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 45) go(i + (e.clientX < x0.current ? 1 : -1)); x0.current = null; }}>
            <div className="gal-track" style={{ transform: `translateX(${-i * 100}%)` }}>
              {n ? imgs.map((p, k) => <div key={k} className="ph"><SiteImage src={p} alt={`${title} fotoğraf ${k + 1}`} lazy={k > 0} kind="full" /></div>) : <div className="ph" />}
            </div>
          </div>
          {n > 1 && <>
            <button className="gal-nav p" aria-label="Önceki fotoğraf" onClick={() => go(i - 1)}><Icon name="left" /></button>
            <button className="gal-nav n" aria-label="Sonraki fotoğraf" onClick={() => go(i + 1)}><Icon name="right" /></button>
          </>}
        </div>
        {n > 1 && (
          <div className="thumbs" ref={thumbs}>
            {imgs.map((p, k) => (
              <button key={k} className={`ph${k === i ? ' on' : ''}`} aria-label={`Fotoğraf ${k + 1}`} onClick={() => go(k)}>
                <SiteImage src={p} kind="thumb" />
              </button>
            ))}
          </div>
        )}
      </div>

      {map && (
        <div className={`panel${tab === 'konum' ? ' on' : ''}`}>
          <div className="map-box">{opened.has('konum') && <iframe title="İlan konumu" src={mapSrc} />}</div>
        </div>
      )}

      <div className={`panel${tab === 'video' ? ' on' : ''}`}>
        <div className="vid-box">
          {yt ? (opened.has('video') && <iframe title="Video" src={`https://www.youtube-nocookie.com/embed/${yt}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />)
            : /\.(mp4|webm)$/i.test(video || '') ? <video controls preload="none" src={video} />
            : <>
              <div className="bg" style={{ backgroundImage: `url(${JSON.stringify(variant(imgs[0] || '', 1024))})` }} />
              <div style={{ position: 'relative' }}>
                <button className="play" aria-label="Video" onClick={() => openMessage({ id, title, prefix: 'Video tur talebi', type: 'video' })}><Icon name="play" className="f" /></button>
                <b>{videoTitle}</b>
                <p style={{ fontSize: 13, opacity: 0.75 }}>{videoText}</p>
              </div>
            </>}
        </div>
      </div>
    </>
  );
}

export function ShareBar({ path, title }: { path: string; title: string }) {
  const { toast } = useSite();
  const [url, setUrl] = useState(path);
  useEffect(() => setUrl(location.origin + path), [path]);
  const enc = encodeURIComponent(url);

  async function copy() {
    try { await navigator.clipboard.writeText(url); }
    catch {
      const a = document.createElement('textarea'); a.value = url; document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); } catch { /* kopyalanamadı */ }
      a.remove();
    }
    toast('İlan bağlantısı kopyalandı');
  }

  return (
    <div className="share">Paylaş:
      <a className="fb" href={`https://www.facebook.com/sharer/sharer.php?u=${enc}`} target="_blank" rel="noopener" aria-label="Facebook"><Icon name="fb" className="f" /></a>
      <a className="tw" href={`https://twitter.com/intent/tweet?url=${enc}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener" aria-label="Twitter"><Icon name="tw" className="f" /></a>
      <button className="cp" aria-label="Bağlantıyı kopyala" onClick={copy}><Icon name="link" /></button>
    </div>
  );
}

export function MessageButton({ id, title }: { id: number; title: string }) {
  const { openMessage } = useSite();
  return <button className="btn btn-white" onClick={() => openMessage({ id, title })}><Icon name="chat" />Mesaj Gönder</button>;
}

/** Son bakılan ilanlar: bu ilanı listeye ekler; listede en fazla 3 öğe gösterir */
export function RecentListings({ current, title }: { current: number; title?: string }) {
  const { index } = useSite();
  const [ids, setIds] = useState<number[]>([]);
  useEffect(() => { setIds(recentIds()); rememberListing(current); }, [current]);
  const found = ids.map(id => index.listings.find(l => l.id === id)).filter((l): l is ListingBrief => !!l).slice(0, 3);
  const list = found.length ? found : index.listings.filter(l => l.id === current);
  return (
    <div className="side-card recent">
      <h3>{title}</h3>
      {list.map(r => (
        <Link key={r.id} className="recent-item" href={paths.listing(r.id)}>
          <b>{r.title}</b>
          <div className="card-r"><span>{index.city}, {r.ilce}</span><span>{fmt(r.m2)} m2</span></div>
          <div className="card-r"><span className="price">{r.price}</span><span className="incele">İncele</span></div>
        </Link>
      ))}
    </div>
  );
}
