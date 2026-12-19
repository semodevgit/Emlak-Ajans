/* ============================================================
   PlatinEmlak – site betiği
   Tüm içerik sunucunun enjekte ettiği window.__SITE__ verisinden gelir
   (data/*.json → yönetici panelinden düzenlenir).
   ============================================================ */
(() => {
'use strict';
const SITE = window.__SITE__ || {};
const ST = SITE.settings || {}, C = SITE.content || {};
const CT = ST.contact || {};

/* ================= YARDIMCILAR ================= */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const fmt = n => new Intl.NumberFormat('tr-TR').format(Math.round(+n || 0));
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const norm = s => String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const cap = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/^./, c => c.toLocaleUpperCase('tr-TR'));
const up = s => String(s || '').toLocaleUpperCase('tr-TR');
/* **kalın** ve satır sonu destekli satır içi metin */
const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
/* {degisken} yer tutucuları */
const tpl = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
/* Mini markdown: ## başlık, - madde, 1. numaralı, boş satır = paragraf */
function md(src) {
  return String(src || '').replace(/\r/g, '').split(/\n{2,}/).map(b => {
    b = b.trim(); if (!b) return '';
    const lines = b.split('\n');
    const h = lines[0].match(/^(#{2,4})\s+(.+)$/);
    if (h) return `<h${h[1].length}>${inl(h[2])}</h${h[1].length}>` + (lines.length > 1 ? md(lines.slice(1).join('\n')) : '');
    if (lines.every(l => /^\s*[-*•]\s+/.test(l))) return `<ul>${lines.map(l => `<li>${inl(l.replace(/^\s*[-*•]\s+/, ''))}</li>`).join('')}</ul>`;
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map(l => `<li>${inl(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`;
    return `<p>${inl(b)}</p>`;
  }).join('');
}
/* Görsel boyutları: panel her fotoğrafı <ad>~1920 / ~1024 / ~512 olarak yükler (admin.js optimize()).
   img() bu adlardan srcset kurar; tarayıcı ekrana yeten en küçük dosyayı indirir. Türler:
   card  = kart ve orta kutular (en fazla 1024 px iner; telefonda 1920 hiç inmez)
   full  = galeri / yazı kapağı (1024–1920)
   thumb = küçük önizleme (yalnızca 512)
   Eski (boyut sürümü olmayan) adresler olduğu gibi kullanılır. */
const VAR_RE = /~(1920|1024|512)\.(webp|jpe?g|png)$/i;
const vimg = (u, w) => VAR_RE.test(u || '') ? String(u).replace(VAR_RE, `~${w}.$2`) : u;
const IMG_KIND = {
  card: { set: [512, 1024], sizes: '(max-width: 639px) 92vw, (max-width: 959px) 46vw, (max-width: 1280px) 31vw, 300px' },
  full: { set: [1024, 1920], sizes: '(max-width: 600px) 340px, (max-width: 959px) 100vw, 720px' },
  thumb: { set: [512], sizes: '' }
};
const img = (src, alt = '', lazy = true, kind = 'card') => {
  if (!src) return '';
  const K = IMG_KIND[kind] || IMG_KIND.card, v = VAR_RE.test(src);
  const set = v && K.set.length > 1 ? ` srcset="${K.set.map(w => `${esc(vimg(src, w))} ${w}w`).join(', ')}" sizes="${K.sizes}"` : '';
  return `<img src="${esc(v ? vimg(src, K.set[0]) : src)}"${set} alt="${esc(alt)}" decoding="async"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'}>`;
};
/* Arka plan görseli: masaüstünde 1920, ≤ 959 px ekranda 1024 (CSS: --bg / --bg-s) */
const bgVars = u => u ? `--bg:url(${JSON.stringify(vimg(u, 1920))});--bg-s:url(${JSON.stringify(vimg(u, 1024))})` : '';

/* ================= ÖNCEDEN İNDİRME =================
   Ziyaretçinin bir sonraki adımda göreceği görseller boşta iken indirilir: ilan kartının
   üstüne gelince / dokununca galerinin ilk görselleri, ekrana giren kartların kapak görseli,
   galeride sıradaki fotoğraflar. Tarayıcının srcset ile seçeceği boyut hesaplanır (gereksiz
   büyük dosya inmez). Service worker varsa ona bırakılır (önbelleğe yazar), yoksa Image().
   Veri tasarrufu modunda ve 2G'de kapalı. */
const SLOT = {
  card: w => w <= 639 ? w * .92 : w <= 959 ? w * .46 : w <= 1280 ? w * .31 : 300,
  full: w => w <= 600 ? 340 : w <= 959 ? w : 720,
  thumb: () => 512
};
const pick = (src, kind = 'card') => {
  if (!VAR_RE.test(src || '')) return src;
  const K = IMG_KIND[kind] || IMG_KIND.card, need = (SLOT[kind] || SLOT.card)(innerWidth) * Math.min(devicePixelRatio || 1, 3);
  return vimg(src, K.set.find(w => w >= need) || K.set[K.set.length - 1]);
};
const PF = new Set(), pfQueue = [];
const conn = navigator.connection || {};
const PF_OK = !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || '');
const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
let pfTimer = 0;
function prefetch(list) {
  if (!PF_OK) return;
  for (const [src, kind] of list) { const u = src && pick(src, kind); if (u && !PF.has(u)) { PF.add(u); pfQueue.push(u); } }
  if (!pfQueue.length || pfTimer) return;
  pfTimer = idle(() => {
    pfTimer = 0;
    const urls = pfQueue.splice(0, 24), sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (sw) sw.postMessage({ type: 'prefetch', urls });
    else urls.forEach(u => { const i = new Image(); i.decoding = 'async'; i.src = u; });
    if (pfQueue.length) prefetch([]);
  });
}
const digits = s => String(s || '').replace(/\D/g, '');
const telHref = p => { let d = digits(p); if (d.startsWith('90')) d = d.slice(2); if (d.startsWith('0')) d = d.slice(1); return d ? 'tel:+90' + d : '#'; };
const waHref = p => { let d = digits(p); if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10) d = '90' + d; return 'https://wa.me/' + d; };
const dateTR = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : esc(s); };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const safeHref = h => /^(#|\/|https?:|tel:|mailto:)/i.test(String(h || '').trim()) ? String(h).trim() : '#';

/* ================= VERİLER ================= */
const CITY = ST.city || '';
const L = (SITE.listings || []).slice();
const POSTS = (SITE.posts || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
const AGENTS = SITE.agents || [];
const LOC = SITE.locations || [];
const DISTRICTS = Object.fromEntries(LOC.map(x => [x.name, x.neighborhoods || []]));
const STATUSES = ST.statuses || [];
const D = Object.fromEntries(STATUSES.map(s => [s.key, s.label]));
const TYPES = ST.types || [];
const typeOf = k => TYPES.find(t => t.key === k) || { key: k, label: k, isLand: false };
const T = k => up(typeOf(k).label);
const byId = id => L.find(x => x.id === +id);
const isArsa = l => !!typeOf(l.t).isLand;
const CUR = ST.currency || 'TL';
const price = l => fmt(l.price) + ' ' + CUR;
const suffixOf = l => (STATUSES.find(s => s.key === l.d) || {}).suffix || '';
const agentOf = l => AGENTS.find(a => a.id === +l.ag) || AGENTS[0] || { name: ST.siteName, phone: (CT.phones || [])[0]?.number || '', mail: CT.email || '' };
const PHONE1 = (CT.phones || [])[0]?.number || '';
const RECENT_KEY = 'pe_recent';

/* ================= ORTAK PARÇALAR ================= */
const logoHtml = (inv = false) => {
  const lg = ST.logo || {}, src = inv ? (lg.imageInverse || lg.image) : lg.image;
  return src ? `<img class="logo-img" src="${esc(vimg(src, 512))}" alt="${esc(ST.siteName)}">`
    : `<span class="logo-box"><b>${esc(lg.bold)}</b> ${esc(lg.rest)}</span>`;
};
const band = (title, crumbs, extra = '', big = false) => `
  <section class="band${big ? ' big' : ''}"><div class="wrap band-row">
    <div><h1>${esc(title)}</h1><nav class="crumbs" aria-label="Sayfa yolu"><a href="#/">Anasayfa</a>${crumbs.map(c => Array.isArray(c) ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span>${esc(c)}</span>`).join('')}</nav></div>
    ${extra}
  </div></section>`;

const card = (l, i = 0) => `
  <a class="card rv" style="--d:${(i % 4) * .08}s" href="#/ilan/${l.id}">
    <div class="card-img ph">${img((l.imgs || [])[0], l.title)}<span class="tag">${esc(l.sub)} | ${esc(T(l.t))}</span></div>
    <div class="card-t">${esc(l.title)}</div>
    <div class="card-r"><span>${esc(CITY)}, ${esc(l.ilce)}</span><span>${fmt(l.m2)} m2</span></div>
    <div class="card-r" style="margin-top:14px"><span class="price">${price(l)}</span><span class="incele">İncele</span></div>
  </a>`;

function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : ''); t.innerHTML = ic(err ? 'x' : 'check') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 350); }, 3200);
}

/* ================= ÜST / ALT BÖLÜM ================= */
const hrefKey = h => {
  const [p, qs] = String(h || '').replace(/^#/, '').split('?');
  const page = p.split('/').filter(Boolean)[0] || 'home';
  return page === 'ilanlar' ? 'ilanlar:' + (new URLSearchParams(qs || '').get('d') || '') : page;
};
function renderChrome() {
  const H = ST.header || {}, menu = ST.menu || [];
  const hdr = $('#hdr');
  hdr.classList.toggle('novt', !H.showValueTab);
  hdr.innerHTML = `
  <div class="hdr-bar">
    <div class="wrap hdr-in">
      <button class="m-burger" id="mOpen" aria-label="Menüyü aç" aria-controls="mm" aria-expanded="false"><i></i><i></i><i></i></button>
      <a href="#/" class="logo" aria-label="${esc(ST.siteName)} anasayfa">${logoHtml()}</a>
      <nav class="nav" aria-label="Ana menü"><ul>
        ${menu.map(m => (m.children || []).length
          ? `<li class="has-dd"><a href="${esc(safeHref(m.href))}" data-nav="${esc(hrefKey(m.href))}">${esc(m.label)} ${ic('down', 'chev')}</a><div class="dd">${m.children.map(c => `<a href="${esc(safeHref(c.href))}">${esc(c.label)}</a>`).join('')}</div></li>`
          : `<li><a href="${esc(safeHref(m.href))}" data-nav="${esc(hrefKey(m.href))}">${esc(m.label)}</a></li>`).join('')}
      </ul></nav>
      ${H.allListingsLabel ? `<a href="#/ilanlar" class="all-link">${ic('menu')}${esc(H.allListingsLabel)}</a>` : ''}
      ${PHONE1 ? `<a href="${telHref(PHONE1)}" class="hdr-call"><span>${esc(CT.callLabel)}</span><b>${esc(PHONE1)}</b></a>
      <a href="${telHref(PHONE1)}" class="m-call" aria-label="Telefon">${ic('phone')}</a>` : ''}
    </div>
  </div>
  ${H.showValueTab ? `<a href="${esc(safeHref(H.valueTabLink))}" class="value-tab">${ic('value')}<b>${esc(H.valueTabTop)}</b><br>${esc(H.valueTabText)}</a>` : ''}`;

  $('#mm').innerHTML = `
  <button class="mm-close" id="mClose" aria-label="Menüyü kapat">${ic('x')}</button>
  <ul>${menu.map((m, i) => (m.children || []).length
    ? `<li style="--i:${i}" class="mm-dd"><button aria-expanded="false">${esc(m.label)} ${ic('down', 'chev')}</button>
        <div class="mm-sub"><div><a href="${esc(safeHref(m.href))}">Tümünü Gör</a>${m.children.map(c => `<a href="${esc(safeHref(c.href))}">${esc(c.label)}</a>`).join('')}</div></div></li>`
    : `<li style="--i:${i}"><a href="${esc(safeHref(m.href))}" data-nav="${esc(hrefKey(m.href))}">${esc(m.label)}</a></li>`).join('')}</ul>
  <div class="mm-foot">${(ST.mobileButtons || []).map(b => `<a href="${esc(safeHref(b.href))}" class="btn ${b.style === 'ghost' ? 'btn-ghost' : 'btn-red'} btn-pill">${b.style === 'ghost' ? '' : ic('menu')}${esc(b.label)}</a>`).join('')}</div>`;

  const F = ST.footer || {};
  const SOC = { fb: ['Facebook', 'fb', 'f'], ig: ['Instagram', 'ig', ''], tw: ['X / Twitter', 'tw', 'f'], yt: ['YouTube', 'yt', ''], pt: ['Pinterest', 'pt', ''], in: ['LinkedIn', 'in', 'f'], tt: ['TikTok', 'tt', 'f'], wa: ['WhatsApp', 'whatsapp', 'f'] };
  $('#ftr').innerHTML = `
  <div class="ftr-box rv">
    <div class="ftr-grid">
      <div>
        <a href="#/" class="logo inv big">${logoHtml(true)}</a>
        <p class="slog">${esc(F.slogan)}</p>
        <p>${inl(F.licenseText)}</p>
      </div>
      <div><h4>${ic('pin')}${esc(F.addressTitle)}</h4><p>${inl(CT.address)}</p></div>
      <div><h4>${ic('phone')}${esc(F.phonesTitle)}</h4>
        <ul>${(CT.phones || []).map(p => `<li><a href="${telHref(p.number)}">${esc(p.number)}</a></li>`).join('')}${CT.email ? `<li><a href="mailto:${esc(CT.email)}">${esc(CT.email)}</a></li>` : ''}</ul></div>
      <div><h4>${ic('share')}${esc(F.socialTitle)}</h4>
        <div class="soc">${(ST.social || []).filter(s => s.url && SOC[s.type]).map(s => `<a href="${esc(safeHref(s.url))}" target="_blank" rel="noopener" aria-label="${SOC[s.type][0]}">${ic(SOC[s.type][1], SOC[s.type][2])}</a>`).join('')}</div></div>
    </div>
    <div class="ftr-b">${inl(tpl(F.copyright, { yil: new Date().getFullYear(), site: ST.siteName }))}</div>
  </div>`;

  const W = ST.whatsappButton || {}, wa = $('#wa');
  if (W.show && CT.whatsapp) { wa.href = waHref(CT.whatsapp); wa.innerHTML = `${ic('whatsapp', 'f')}<span class="txt"><b>${esc(W.title)}</b><span>${esc(W.text)}</span></span>`; }
  else wa.remove();

  $('#msgT').textContent = C.iletisim?.messageModalTitle || 'Mesaj Gönder';
}
renderChrome();

/* Basit kaydırıcı (kart / haber) */
let cleanups = [], resizers = [];
addEventListener('resize', () => resizers.forEach(f => f()));
function makeSlider(root, { perView = () => 1, auto = 0, dots = null, prev = null, next = null } = {}) {
  if (!root) return;
  const track = $('.s-track', root), n = track.children.length;
  let i = 0, pv = 1, timer = null;
  const max = () => Math.max(0, n - Math.floor(pv));
  const go = k => {
    const m = max(); i = k > m ? 0 : k < 0 ? m : k;
    track.style.transform = `translateX(${-i * 100 / pv}%)`;
    if (dots) $$('button', dots).forEach((b, j) => b.classList.toggle('on', j === i));
  };
  const layout = () => {
    pv = perView(); track.style.setProperty('--pv', pv);
    if (innerWidth < 640 && root.classList.contains('slider')) pv = 1 / .88;
    if (dots) dots.innerHTML = n ? Array.from({ length: max() + 1 }, (_, j) => `<button aria-label="Slayt ${j + 1}"></button>`).join('') : '';
    go(Math.min(i, max()));
  };
  dots && dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { go($$('button', dots).indexOf(b)); restart(); } });
  prev && prev.addEventListener('click', () => { go(i - 1); restart(); });
  next && next.addEventListener('click', () => { go(i + 1); restart(); });
  let x0 = null, moved = false;
  root.addEventListener('pointerdown', e => { x0 = e.clientX; moved = false; });
  root.addEventListener('pointermove', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 8) moved = true; });
  root.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 50) { go(i + (dx < 0 ? 1 : -1)); restart(); } x0 = null; });
  root.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  const restart = () => { clearInterval(timer); if (auto && !RM && n > 1) timer = setInterval(() => go(i + 1), auto); };
  root.addEventListener('mouseenter', () => clearInterval(timer));
  root.addEventListener('mouseleave', restart);
  layout(); restart();
  cleanups.push(() => clearInterval(timer));
  resizers.push(layout);
}

/* ================= SAYFALAR ================= */
const PAGES = {};

/* ---------- ANASAYFA ---------- */
PAGES.home = () => {
  const H = C.home || {};
  const slides = (H.slides || []).filter(s => s.img || s.text);
  const featured = [...L].sort((a, b) => (!!b.featured - !!a.featured) || String(b.date).localeCompare(String(a.date))).slice(0, +H.featuredCount || 8);
  return `
  <div class="wrap hero-wrap">
    <div class="hero" id="hero">
      ${slides.map((s, i) => `<div class="slide${i ? '' : ' on'}"><div class="slide-bg"${i ? ` data-bg="${esc(s.img || '')}"` : ` style="${esc(bgVars(s.img))}"`}></div><div class="slogan">${inl(s.text)}</div></div>`).join('')}
      <div class="h-icons" id="hIcons">
        ${(H.tiles || []).map(t => `<a href="${esc(safeHref(t.href))}"><div class="h-icon">${ic(t.icon || 'h-search')}</div><span>${inl(t.label)}</span></a>`).join('')}
      </div>
      <div class="h-dots" id="hDots">${slides.length > 1 ? slides.map((_, i) => `<button class="${i ? '' : 'on'}" aria-label="Slayt ${i + 1}"></button>`).join('') : ''}</div>
    </div>
    ${H.choiceLabel ? `<div class="secim" id="secim"><span>${esc(H.choiceLabel)}</span></div>` : ''}
  </div>

  <div class="wrap">
    ${featured.length ? `<h2 class="line-t feat-t rv"><span>${inl(H.featuredTitle)}</span></h2>
    <div class="slider" id="featSlider"><div class="s-track">${featured.map((l, i) => `<div>${card(l, i)}</div>`).join('')}</div></div>
    <div class="s-dots" id="featDots"></div>` : ''}

    <section class="intro rv">
      <div class="intro-card">
        <h2>${inl(H.intro?.title)}</h2>
        <p>${inl(H.intro?.text)}</p>
        ${H.intro?.linkLabel ? `<a class="more" href="${esc(safeHref(H.intro.linkHref))}">${ic('arrow')} ${esc(H.intro.linkLabel)}</a>` : ''}
      </div>
      <div class="pages">
        <div class="pages-head"><h2 class="sec-t">${inl(H.pagesTitle)}</h2>${H.pagesButton ? `<a class="btn btn-blue" href="${esc(safeHref(H.pagesButtonHref))}">${ic('menu')} ${esc(H.pagesButton)}</a>` : ''}</div>
        <ul>${(H.featuredPages || []).map(p => `<li><a href="${esc(safeHref(p.href))}"><span>${esc(p.label)}</span>${ic('right')}</a></li>`).join('')}</ul>
      </div>
    </section>

    <section class="dual">
      <div class="rv">
        ${POSTS.length ? `<div class="dual-h"><h2 class="sec-t">${inl(H.newsTitle)}</h2><div class="arrows"><button id="nPrev" aria-label="Önceki">${ic('left')}</button><button id="nNext" aria-label="Sonraki">${ic('right')}</button></div></div>
        <div class="news-s" id="newsSlider"><div class="s-track">${POSTS.map(p => `
          <div><div class="news-slide"><div class="ph">${img(p.img, p.title, true, 'thumb')}</div>
            <div><h3>${esc(p.title)}</h3><p>${esc(p.ex)}</p><a class="more" href="#/sektorden/${esc(p.slug)}">${ic('arrow')} Devamını oku</a></div></div></div>`).join('')}</div></div>` : ''}
      </div>
      <div class="rv" style="--d:.1s">
        <div class="dual-h"><h2 class="sec-t">${inl(H.servicesTitle)}</h2></div>
        <ul class="svc-list">${(H.services || []).map(s => `<li><span class="dot">${ic('house')}</span>${esc(s)}</li>`).join('')}</ul>
        ${H.servicesLinkLabel ? `<div class="svc-all"><a class="more" href="${esc(safeHref(H.servicesLinkHref))}">${ic('arrow')} ${esc(H.servicesLinkLabel)}</a></div>` : ''}
      </div>
    </section>
  </div>`;
};
PAGES.home.init = () => {
  const slides = $$('#hero .slide'), dots = $$('#hDots button');
  let k = 0, t;
  // Diğer slaytların görseli ancak sırası gelince (bir sonraki önceden) yüklenir: açılışta tek büyük görsel iner
  const load = i => { const b = slides[i] && $('.slide-bg', slides[i]); if (b && b.dataset.bg !== undefined) { b.setAttribute('style', bgVars(b.dataset.bg)); delete b.dataset.bg; } };
  const show = j => { k = (j + slides.length) % slides.length; load(k); load((k + 1) % slides.length); slides.forEach((s, i) => s.classList.toggle('on', i === k)); dots.forEach((d, i) => d.classList.toggle('on', i === k)); };
  if (slides.length > 1) document.readyState === 'complete' ? setTimeout(() => load(1), 800) : addEventListener('load', () => load(1), { once: true });
  const run = () => { clearInterval(t); if (!RM && slides.length > 1) t = setInterval(() => show(k + 1), Math.max(2, +(C.home?.slideInterval) || 6) * 1000); };
  dots.forEach((d, i) => d.addEventListener('click', () => { show(i); run(); }));
  run(); cleanups.push(() => clearInterval(t));
  $('#secim') && $('#secim').addEventListener('click', () => { const h = $('#hIcons'); h.classList.remove('pulse'); void h.offsetWidth; h.classList.add('pulse'); });
  makeSlider($('#featSlider'), { perView: () => innerWidth > 1280 ? 4 : innerWidth > 959 ? 3 : 2, auto: 5000, dots: $('#featDots') });
  makeSlider($('#newsSlider'), { prev: $('#nPrev'), next: $('#nNext'), auto: 7000 });
};

/* ---------- KURUMSAL ---------- */
PAGES.kurumsal = () => {
  const K = C.kurumsal || {}, hero = K.hero || {}, ab = K.about || {}, why = K.why || {}, rg = K.regions || {}, vm = K.vm || {}, fq = K.faq || {}, ku = K.kunye || {}, cta = K.cta || {};
  const stat = s => {
    const num = !s.noCount && /^\d+$/.test(String(s.value).trim());
    return `<div class="k-stat"><b${num ? ` data-count="${esc(s.value)}" data-suf="${esc(s.suffix)}"` : ''}>${num ? '0' : esc(s.value) + esc(s.suffix)}</b><span>${esc(s.label)}</span></div>`;
  };
  return `
  ${band(K.bandTitle, [K.bandTitle])}
  <div class="narrow">
    <section class="k-hero rv">
      ${hero.pill ? `<span class="pill">${esc(hero.pill)}</span>` : ''}
      <h2>${inl(hero.title)}</h2>
      <p>${inl(hero.text)}</p>
      <div class="k-stats">${(hero.stats || []).map(stat).join('')}</div>
    </section>

    <section class="k-sec rv">
      ${ab.pill ? `<span class="pill">${esc(ab.pill)}</span>` : ''}
      <h2>${inl(ab.title)}</h2>
      ${md(ab.text)}
      ${ab.boxTitle || ab.boxText ? `<div class="k-box">${ab.boxPill ? `<span class="pill">${esc(ab.boxPill)}</span>` : ''}<h3>${inl(ab.boxTitle)}</h3><p>${inl(ab.boxText)}</p></div>` : ''}
    </section>

    ${(why.cards || []).length ? `<section class="k-sec rv">
      ${why.pill ? `<span class="pill">${esc(why.pill)}</span>` : ''}
      <h2>${inl(why.title)}</h2>
      <div class="k-grid">${why.cards.map(c => `<div class="k-card"><span class="em">${esc(c.emoji)}</span><h4>${esc(c.title)}</h4><p>${inl(c.text)}</p></div>`).join('')}</div>
    </section>` : ''}

    ${(rg.items || []).length ? `<section class="k-sec rv">
      ${rg.pill ? `<span class="pill">${esc(rg.pill)}</span>` : ''}
      <h2>${inl(rg.title)}</h2>
      <p>${inl(rg.text)}</p>
      <div class="k-ilce">${rg.items.map(r => `<a href="${esc(safeHref(r.href))}"><b>${esc(r.name)}</b><span>${esc(r.text)} »</span></a>`).join('')}</div>
    </section>` : ''}

    ${vm.vision || vm.mission ? `<section class="k-sec rv">
      ${vm.pill ? `<span class="pill">${esc(vm.pill)}</span>` : ''}
      <h2>${inl(vm.title)}</h2>
      <div class="k-vm">
        <div><span class="pill">${esc(vm.visionLabel)}</span><p>${inl(vm.vision)}</p></div>
        <div><span class="pill">${esc(vm.missionLabel)}</span><p>${inl(vm.mission)}</p></div>
      </div>
    </section>` : ''}

    <section class="k-sec rv">
      ${(fq.items || []).length ? `${fq.pill ? `<span class="pill">${esc(fq.pill)}</span>` : ''}
      <h2>${inl(fq.title)}</h2>
      <div class="faq">${fq.items.map(f => `<div class="faq-i"><button class="faq-q" aria-expanded="false">${esc(f.q)}<i>+</i></button><div class="faq-a"><div><p>${inl(f.a)}</p></div></div></div>`).join('')}</div>` : ''}
      ${(ku.rows || []).length ? `<dl class="kunye"><h3>${esc(ku.title)}</h3>${ku.rows.map(r => `<div><dt>${esc(r.k)}</dt><dd>${inl(r.v)}</dd></div>`).join('')}</dl>` : ''}
      ${cta.title ? `<div class="k-cta">
        <h2>${inl(cta.title)}</h2>
        <p>${inl(cta.text)}</p>
        <div class="row">${cta.btn1Label ? `<a class="btn btn-lime btn-pill" href="${esc(safeHref(cta.btn1Href))}">${esc(cta.btn1Label)}</a>` : ''}${cta.btn2Label ? `<a class="btn btn-ghost btn-pill" href="${esc(safeHref(cta.btn2Href))}">${esc(cta.btn2Label)}</a>` : ''}</div>
      </div>` : ''}
    </section>
  </div>`;
};
PAGES.kurumsal.init = () => {
  $$('.faq-q').forEach(b => b.addEventListener('click', () => {
    const it = b.parentElement, open = !it.classList.contains('open');
    it.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
  }));
};

/* ---------- İLANLAR ---------- */
PAGES.ilanlar = (q) => {
  const IL = C.ilanlar || {}, PER = Math.max(1, +IL.perPage || 8);
  const f = { d: q.get('d') || '', t: q.get('t') || '', ilce: q.get('ilce') || '', mah: q.get('mah') || '', q: q.get('q') || '', min: +q.get('min') || 0, max: +q.get('max') || 0, s: q.get('s') || 'new', p: Math.max(1, +q.get('p') || 1) };
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  let list = L.filter(l => (!f.d || l.d === f.d) && (!f.t || l.t === f.t) && (!f.ilce || l.ilce === f.ilce) && (!f.mah || l.mah === f.mah)
    && (!f.min || l.price >= f.min) && (!f.max || l.price <= f.max)
    && (!words.length || words.every(w => norm([l.id, l.title, l.ilce, l.mah, l.sub, T(l.t), D[l.d]].join(' ')).includes(w))));
  list.sort({ new: (a, b) => String(b.date).localeCompare(String(a.date)), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price }[f.s] || (() => 0));
  const pages = Math.max(1, Math.ceil(list.length / PER)), p = Math.min(f.p, pages);
  const shown = list.slice((p - 1) * PER, p * PER);
  const area = f.mah ? `${f.ilce} ${f.mah}` : f.ilce || CITY;
  const opt = (v, txt, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(txt)}</option>`;
  const title = [f.d && D[f.d], f.t && cap(typeOf(f.t).label)].filter(Boolean).join(' ');
  const V = { sehir: CITY, baslik: title, bolge: area, adet: list.length, site: ST.siteName, domain: ST.domain || location.host };
  return `
  <section class="search-band"><div class="wrap"><h1>${esc(title ? tpl(IL.titleFiltered, V) : IL.titleAll)}</h1></div></section>
  <div class="wrap">
    <form class="search-box" id="sForm" autocomplete="off">
      <div class="s-row r1">
        <select class="sel" name="d" aria-label="Emlak Durumu">${opt('', 'Emlak Durumu', f.d)}${STATUSES.map(s => opt(s.key, s.label, f.d)).join('')}</select>
        <select class="sel" name="t" aria-label="Emlak Türü">${opt('', 'Emlak Türü', f.t)}${TYPES.map(t => opt(t.key, up(t.label), f.t)).join('')}</select>
        <select class="sel" aria-label="İl" disabled><option>${esc(CITY)}</option></select>
        <select class="sel" name="ilce" id="sIlce" aria-label="İlçe">${opt('', 'İlçe Seçiniz', f.ilce)}${Object.keys(DISTRICTS).map(k => opt(k, k, f.ilce)).join('')}</select>
      </div>
      <div class="s-row r2">
        <select class="sel" name="mah" id="sMah" aria-label="Mahalle"${f.ilce ? '' : ' disabled'}>${opt('', 'Mahalle Seçiniz', f.mah)}${(DISTRICTS[f.ilce] || []).map(m => opt(m, m, f.mah)).join('')}</select>
        <input class="inp" name="q" value="${esc(f.q)}" placeholder="İlan no yada kelime ile ara" aria-label="Kelime">
        <input class="inp" name="min" inputmode="numeric" value="${f.min ? fmt(f.min) : ''}" placeholder="Min-Fiyat" aria-label="Minimum fiyat" data-money>
        <input class="inp" name="max" inputmode="numeric" value="${f.max ? fmt(f.max) : ''}" placeholder="Max-Fiyat" aria-label="Maksimum fiyat" data-money>
        <select class="sel" name="s" aria-label="Sıralama">${opt('new', 'Yeni', f.s)}${opt('asc', 'Ucuz', f.s)}${opt('desc', 'Pahalı', f.s)}</select>
        <button class="s-btn" type="submit">${ic('search')} ARA</button>
      </div>
    </form>
    <p class="result">${inl(tpl(IL.resultText, V))}</p>
    <div class="grid">${shown.length ? shown.map(card).join('') : `<div class="empty">${ic('search')}<p>${esc(IL.emptyText)}</p><a href="#/ilanlar" class="btn btn-navy" style="margin-top:16px">Tüm İlanları Gör</a></div>`}</div>
    ${pages > 1 ? `<div class="pager">${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === p ? 'on' : ''}" data-page="${i + 1}">${i + 1}</button>`).join('')}</div>` : '<div class="pager"><button class="on">1</button></div>'}
    ${IL.alert ? `<div class="alert" id="ilanAlert">${inl(tpl(IL.alert, V))}<button aria-label="Kapat">${ic('x')}</button></div>` : ''}
    ${IL.seoText ? `<div class="seo"><h2>${esc(area)}</h2><h3>${esc(tpl(IL.seoTitle, V))}</h3><p>${inl(tpl(IL.seoText, V))}</p></div>` : ''}
  </div>`;
};
PAGES.ilanlar.init = (q) => {
  const form = $('#sForm');
  $('#sIlce').addEventListener('change', e => {
    const m = $('#sMah'); m.innerHTML = '<option value="">Mahalle Seçiniz</option>' + (DISTRICTS[e.target.value] || []).map(x => `<option>${esc(x)}</option>`).join('');
    m.disabled = !e.target.value;
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form), p = new URLSearchParams();
    for (const [k, v] of fd) { let val = String(v).trim(); if (k === 'min' || k === 'max') val = val.replace(/\D/g, ''); if (val && !(k === 's' && val === 'new')) p.set(k, val); }
    location.hash = '#/ilanlar' + (p.toString() ? '?' + p : '');
  });
  $$('[data-page]').forEach(b => b.addEventListener('click', () => { q.set('p', b.dataset.page); location.hash = '#/ilanlar?' + q; }));
  const al = $('#ilanAlert button'); al && al.addEventListener('click', e => e.currentTarget.parentElement.remove());
};

/* ---------- İLAN DETAY ---------- */
const ytId = u => (String(u || '').match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/)([\w-]{11})/) || [])[1];
PAGES.ilan = (q, id) => {
  const l = byId(id), IC = C.ilan || {};
  if (!l) return band('İlan bulunamadı', ['İlanlar']) + `<div class="wrap" style="padding-block:60px"><div class="empty">${ic('search')}<p>Aradığınız ilan yayından kaldırılmış olabilir.</p><a href="#/ilanlar" class="btn btn-navy" style="margin-top:16px">Tüm İlanlar</a></div></div>`;
  const ag = agentOf(l), imgs = l.imgs || [];
  const url = location.href.split('#')[0] + '#/ilan/' + l.id;
  const rows = [['İlan No', l.id], ['Emlak Durumu', D[l.d]], ['İl', CITY], ['İlçe', l.ilce], ['Mahalle', l.mah ? l.mah + ' mah.' : ''], ['Metrekare', fmt(l.m2)]];
  if (isArsa(l)) rows.push(['İmar Durumu', l.imar], ['Emsal', l.emsal], ['Ada / Parsel', l.ada]);
  else rows.push(['Oda Sayısı', l.oda], ['Bina Yaşı', +l.yas === 0 ? 'Sıfır' : l.yas], ['Bulunduğu Kat', l.kat], ['Isınma', l.isinma], ['Emlağın Durumu', l.durum]);
  rows.push(['Tapu Durumu', l.tapu]);
  const lines = isArsa(l)
    ? [`${fmt(l.m2)} m² ${String(l.sub || '').toLocaleLowerCase('tr-TR')}`, l.imar && `İmar durumu: ${l.imar}`, l.tapu, ...(l.feats || [])]
    : [l.oda && `${l.oda} kullanım planı`, l.net ? `Net ${l.net} m² | Brüt ${l.m2} m²` : `Brüt ${l.m2} m²`, +l.yas === 0 ? 'Sıfır bina' : `${l.yas} yıllık bina`,
       l.katlar ? (/villa|müstakil/i.test(l.sub) ? `${l.katlar} katlı müstakil ${String(l.sub).toLocaleLowerCase('tr-TR')}` : `${l.katlar} katlı binanın ${String(l.kat || '').toLocaleLowerCase('tr-TR')}`) : '', ...(l.feats || [])];
  const recent = store.get(RECENT_KEY, []).map(byId).filter(Boolean).slice(0, 3);
  const score = x => (x.t === l.t) * 2 + (x.d === l.d) + (x.ilce === l.ilce);
  const similar = L.filter(x => x.id !== l.id).sort((a, b) => score(b) - score(a)).slice(0, 4);
  const hasMap = l.lat && l.lng;
  const mapSrc = hasMap ? `https://www.openstreetmap.org/export/embed.html?bbox=${l.lng - .012},${l.lat - .007},${+l.lng + .012},${+l.lat + .007}&layer=mapnik&marker=${l.lat},${l.lng}` : '';
  const yt = ytId(l.video);
  const vid = yt ? `<iframe title="Video" data-src="https://www.youtube-nocookie.com/embed/${yt}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : /\.(mp4|webm)$/i.test(l.video || '') ? `<video controls preload="none" src="${esc(l.video)}"></video>`
    : `<div class="bg" style="background-image:url('${esc(vimg(imgs[0] || '', 1024))}')"></div><div style="position:relative"><button class="play" id="vPlay" aria-label="Video">${ic('play', 'f')}</button><b>${esc(IC.videoTitle)}</b><p style="font-size:13px;opacity:.75">${esc(IC.videoText)}</p></div>`;
  const suf = suffixOf(l);
  return `
  ${band(l.title, [CITY, l.ilce, l.mah ? l.mah + ' mah.' : '', D[l.d], cap(typeOf(l.t).label)].filter(Boolean),
    `<div class="share">Paylaş:
      <a class="fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Facebook">${ic('fb', 'f')}</a>
      <a class="tw" href="https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(l.title)}" target="_blank" rel="noopener" aria-label="Twitter">${ic('tw', 'f')}</a>
      <button class="cp" data-copy="${esc(url)}" aria-label="Bağlantıyı kopyala">${ic('link')}</button></div>`, true)}
  <div class="wrap detail">
    <div>
      <div class="m-tabs" role="tablist">
        <button class="on" data-tab="foto">${ic('camera')}Fotoğraf</button>
        ${hasMap ? `<button data-tab="konum">${ic('pin')}Konum</button>` : ''}
        <button data-tab="video">${ic('video')}Video</button>
      </div>
      <div class="panel on" data-panel="foto">
        <div class="gal-card">
          <div class="gal" id="gal"><div class="gal-track">${imgs.map((p, i) => `<div class="ph">${img(p, l.title + ' fotoğraf ' + (i + 1), i > 0, 'full')}</div>`).join('') || '<div class="ph"></div>'}</div></div>
          ${imgs.length > 1 ? `<button class="gal-nav p" aria-label="Önceki fotoğraf">${ic('left')}</button>
          <button class="gal-nav n" aria-label="Sonraki fotoğraf">${ic('right')}</button>` : ''}
        </div>
        ${imgs.length > 1 ? `<div class="thumbs" id="thumbs">${imgs.map((p, i) => `<button class="ph${i ? '' : ' on'}" data-i="${i}" aria-label="Fotoğraf ${i + 1}">${img(p, '', true, 'thumb')}</button>`).join('')}</div>` : ''}
      </div>
      ${hasMap ? `<div class="panel" data-panel="konum"><div class="map-box"><iframe title="İlan konumu" data-src="${mapSrc}"></iframe></div></div>` : ''}
      <div class="panel" data-panel="video"><div class="vid-box">${vid}</div></div>

      <h2 class="h-line">AÇIKLAMA</h2>
      <div class="desc">
        ${l.head ? `<p class="t">${esc(l.head)}</p>` : ''}
        ${l.desc ? `<div class="lead">${md(l.desc)}</div>` : ''}
        <p>📍 ${esc([l.mah, l.ilce].filter(Boolean).join(', '))} / ${esc(CITY)}</p>
        ${lines.filter(Boolean).map(x => `<p>✅ ${esc(x)}</p>`).join('')}
        ${(l.ozel || []).length ? `<p>🏠 ${esc(T(l.t))} ÖZELLİKLERİ</p>${l.ozel.map(x => `<p>✔ ${esc(x)}</p>`).join('')}` : ''}
        ${ag.phone ? `<p>📞 ${esc(IC.contactLine)} ${esc(ag.phone)}</p>` : ''}
      </div>
    </div>
    <aside>
      <div class="side-card">
        <div class="price-box">${price(l)}${suf ? ` <small style="font-size:14px;color:#888">${esc(suf)}</small>` : ''}</div>
        <div class="agent">
          <div>${ag.photo ? `<img class="agent-ph" src="${esc(vimg(ag.photo, 512))}" alt="" loading="lazy">` : ic('user')}<span>${esc(ag.name)}${ag.title ? `<br><small style="color:#999">${esc(ag.title)}</small>` : ''}</span></div>
          ${ag.phone ? `<a href="${telHref(ag.phone)}">${ic('mobile')}${esc(ag.phone)}</a>` : ''}
          ${ag.mail ? `<a href="mailto:${esc(ag.mail)}">${ic('mail')}${esc(ag.mail)}</a>` : ''}
          <button class="btn btn-white" data-msg="${l.id}">${ic('chat')}Mesaj Gönder</button>
        </div>
        <dl class="info">${rows.filter(r => r[1] !== undefined && r[1] !== '' && r[1] !== null).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
      <div class="side-card recent">
        <h3>${esc(IC.recentTitle)}</h3>
        ${(recent.length ? recent : [l]).map(r => `<a class="recent-item" href="#/ilan/${r.id}"><b>${esc(r.title)}</b>
          <div class="card-r"><span>${esc(CITY)}, ${esc(r.ilce)}</span><span>${fmt(r.m2)} m2</span></div>
          <div class="card-r"><span class="price">${price(r)}</span><span class="incele">İncele</span></div></a>`).join('')}
      </div>
    </aside>
  </div>
  ${similar.length ? `<div class="wrap">
    <h2 class="line-t"><span>${inl(IC.similarTitle)}</span></h2>
    <div class="grid">${similar.map(card).join('')}</div>
  </div>` : ''}`;
};
PAGES.ilan.init = (q, id) => {
  const l = byId(id); if (!l) return;
  store.set(RECENT_KEY, [l.id, ...store.get(RECENT_KEY, []).filter(x => x !== l.id)].slice(0, 6));
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    $$('[data-panel]').forEach(p => p.classList.toggle('on', p.dataset.panel === b.dataset.tab));
    const fr = $(`[data-panel="${b.dataset.tab}"] iframe`); if (fr && !fr.src && fr.dataset.src) fr.src = fr.dataset.src;
  }));
  const vp = $('#vPlay'); vp && vp.addEventListener('click', () => openMsg(l, 'Video tur talebi', 'video'));
  const track = $('#gal .gal-track'), n = (l.imgs || []).length, th = $$('#thumbs button');
  if (n < 2) return;
  let i = 0;
  const ahead = k => prefetch([1, 2, -1].map(d => [l.imgs[(k + d + n) % n], 'full'])); // sıradaki fotoğraflar hazır beklesin
  ahead(0);
  const go = k => {
    i = (k + n) % n; track.style.transform = `translateX(${-i * 100}%)`; ahead(i);
    th.forEach((b, j) => b.classList.toggle('on', j === i));
    const b = th[i], s = b && b.parentElement; s && s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' });
  };
  $('.gal-nav.p').addEventListener('click', () => go(i - 1));
  $('.gal-nav.n').addEventListener('click', () => go(i + 1));
  th.forEach(b => b.addEventListener('click', () => go(+b.dataset.i)));
  let x0 = null; const g = $('#gal');
  g.addEventListener('pointerdown', e => x0 = e.clientX);
  g.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) go(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  const key = e => { if (!$('[data-panel="foto"].on') || e.target.matches('input,textarea,select') || $('.modal.open')) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); };
  document.addEventListener('keydown', key); cleanups.push(() => document.removeEventListener('keydown', key));
};

/* ---------- SEKTÖRDEN ---------- */
PAGES.sektorden = (q, slug) => {
  const SK = C.sektorden || {};
  if (slug) {
    const p = POSTS.find(x => x.slug === slug);
    if (!p) return band('Yazı bulunamadı', [['Sektörden', '#/sektorden']]);
    return `${band(p.title, [['Sektörden', '#/sektorden'], p.title])}
    <div class="wrap article">
      <article class="rv">${p.img ? `<div class="cover ph">${img(p.img, p.title, false, 'full')}</div>` : ''}<small style="color:#999">${dateTR(p.date)}</small><div class="prose">${md(p.body)}</div>
        ${SK.ctaLabel ? `<p style="margin-top:24px"><a href="${esc(safeHref(SK.ctaHref))}" class="btn btn-red btn-pill">${esc(SK.ctaLabel)}</a></p>` : ''}</article>
      <aside class="aside rv" style="--d:.1s"><h4>${esc(SK.asideTitle)}</h4>${POSTS.filter(x => x !== p).map(x => `<a href="#/sektorden/${esc(x.slug)}"><div class="ph">${img(x.img, '', true, 'thumb')}</div><span>${esc(x.title)}</span></a>`).join('')}</aside>
    </div>`;
  }
  return `${band(SK.bandTitle, ['Sektörden'])}
  <div class="wrap blog-grid">${POSTS.map((p, i) => `
    <a class="post rv" style="--d:${(i % 3) * .08}s" href="#/sektorden/${esc(p.slug)}">
      <div class="post-top"><div class="ph">${img(p.img, p.title, true, 'thumb')}</div><div><h3>${esc(p.title)}</h3><small>${dateTR(p.date)}</small></div></div>
      <p>${esc(p.ex)}</p><span class="more">${ic('arrow')} Devamını oku</span>
    </a>`).join('') || `<div class="empty">${ic('search')}<p>Henüz yazı eklenmemiş.</p></div>`}</div>`;
};

/* ---------- DEĞERLEME ---------- */
PAGES.degerleme = () => {
  const V = C.degerleme || {};
  return `
  ${band(V.bandTitle, [V.bandTitle])}
  <div class="wrap val">
    <div class="prose rv">${md(V.body)}</div>
    <div class="val-card rv" style="--d:.1s">
      <h3>${esc(V.formTitle)}</h3>
      <p>${esc(V.formText)}</p>
      <form class="form" id="vForm">
        <div class="f-in"><select name="t" aria-label="Emlak türü">${(V.types || []).map(t => `<option value="${+t.k || 1}">${esc(t.label)}</option>`).join('')}</select></div>
        <div class="f-in"><select name="ilce" aria-label="İlçe">${LOC.filter(x => +x.m2Price).map(k => `<option>${esc(k.name)}</option>`).join('')}</select></div>
        <div class="f-in"><input name="m2" type="number" min="30" max="5000" value="120" aria-label="Brüt metrekare" placeholder="Brüt m²"></div>
        <div class="f-in"><input name="yas" type="number" min="0" max="60" value="5" aria-label="Bina yaşı" placeholder="Bina yaşı"></div>
        <div class="f-in"><select name="kat" aria-label="Kat">${(V.floors || []).map(t => `<option value="${+t.k || 1}">${esc(t.label)}</option>`).join('')}</select></div>
        <button class="btn btn-red btn-pill" type="submit">${esc(V.buttonLabel)}</button>
      </form>
      <div class="v-out" id="vOut"><div><div class="v-res"><span>${esc(V.resultLabel)}</span><b id="vRange">—</b><small>${esc(V.resultNote)}</small></div>
        ${V.ctaLabel ? `<a href="${esc(safeHref(V.ctaHref))}" class="btn btn-navy btn-pill" style="width:100%;margin-top:12px">${esc(V.ctaLabel)}</a>` : ''}</div></div>
    </div>
  </div>`;
};
PAGES.degerleme.init = () => {
  const V = C.degerleme || {};
  const BASE = Object.fromEntries(LOC.map(x => [x.name, +x.m2Price || 0]));
  $('#vForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target), btn = $('button', e.target);
    const m2 = Math.max(30, Math.min(5000, +f.get('m2') || 0)), yas = Math.max(0, Math.min(60, +f.get('yas') || 0));
    const ageK = Math.max((+V.minAgeFactor || 62) / 100, 1 - yas * (+V.ageFactor || 1.4) / 100);
    const est = m2 * (BASE[f.get('ilce')] || 0) * +f.get('t') * +f.get('kat') * ageK;
    const sp = (+V.spread || 7) / 100;
    const lo = Math.round(est * (1 - sp) / 10000) * 10000, hi = Math.round(est * (1 + sp) / 10000) * 10000;
    btn.classList.add('loading');
    setTimeout(() => {
      btn.classList.remove('loading'); $('#vOut').classList.add('show');
      const el = $('#vRange'), t0 = performance.now();
      const step = t => { const p = Math.min(1, (t - t0) / 1000), k = 1 - Math.pow(1 - p, 3); el.textContent = `${fmt(lo * k)} – ${fmt(hi * k)} ${CUR}`; if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, 600);
  });
};

/* ---------- İLETİŞİM ---------- */
PAGES.iletisim = (q) => {
  const I = C.iletisim || {};
  const konu = ((I.topics || []).find(t => t.key === q.get('konu')) || {}).text || '';
  const hasMap = CT.mapLat && CT.mapLng;
  return `
  ${band(I.bandTitle, [I.bandTitle])}
  <div class="wrap contact">
    <div class="rv">
      <h2>${esc(I.infoTitle)}</h2>
      ${CT.address ? `<p class="c-row">${ic('pin')}<span>${inl(CT.address)}</span></p>` : ''}
      ${(CT.phones || []).map((p, i) => `<p class="c-row${i ? '' : ' big'}">${ic('phone')}<a href="${telHref(p.number)}">${esc(p.number)}</a></p>`).join('')}
      ${CT.whatsapp ? `<p class="c-row">${ic('whatsapp', 'f')}<a href="${waHref(CT.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a></p>` : ''}
      ${CT.email ? `<p class="c-row">${ic('mail')}<a href="mailto:${esc(CT.email)}">${esc(CT.email)}</a></p>` : ''}
      ${CT.hours ? `<p class="c-row">${ic('user')}<span>${esc(CT.hours)}</span></p>` : ''}
      ${hasMap ? `<div class="map"><iframe title="Ofis konumu" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${CT.mapLng - .02}%2C${CT.mapLat - .012}%2C${+CT.mapLng + .02}%2C${+CT.mapLat + .012}&amp;layer=mapnik&amp;marker=${CT.mapLat}%2C${CT.mapLng}"></iframe></div>` : ''}
    </div>
    <div class="rv" style="--d:.1s">
      <h2>${esc(I.formTitle)}</h2>
      <form class="form" id="cForm" novalidate>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="f-in"><input name="ad" placeholder="Adınız" aria-label="Adınız" required><span class="err">Lütfen adınızı yazın.</span></div>
        <div class="f-in"><input name="soyad" placeholder="Soyadınız" aria-label="Soyadınız" required><span class="err">Lütfen soyadınızı yazın.</span></div>
        <div class="f-in"><input name="email" type="email" placeholder="E-Mail Adresiniz" aria-label="E-posta" required><span class="err">Geçerli bir e-posta adresi girin.</span></div>
        <div class="f-in"><input name="tel" type="tel" placeholder="Telefon Numaranız" aria-label="Telefon" data-phone required><span class="err">Telefon numarası 0 5xx xxx xx xx biçiminde olmalı.</span></div>
        <div class="f-in"><textarea name="mesaj" placeholder="Mesajınız" aria-label="Mesajınız" required>${esc(konu)}</textarea><span class="err">Mesajınız en az 10 karakter olmalı.</span></div>
        <div class="f-foot">
          <label class="chk"><input type="checkbox" name="kvkk"> <span><a data-kvkk>${esc(I.kvkkLabel)}</a> Okudum, Onaylıyorum.</span></label>
          <button class="btn btn-red btn-pill" type="submit" style="min-width:126px">GÖNDER</button>
        </div>
      </form>
    </div>
  </div>`;
};
PAGES.iletisim.init = (q) => {
  const I = C.iletisim || {};
  $('#cForm').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target;
    if (!validate(f)) return;
    const v = n => f.elements[n].value.trim();
    send(f, { type: q.get('konu') === 'degerleme' ? 'degerleme' : 'iletisim', name: v('ad') + ' ' + v('soyad'), email: v('email'), phone: v('tel'), message: v('mesaj'), extra: q.get('konu') || '', website: v('website') }, I.successText);
  });
  $('[data-kvkk]').addEventListener('click', e => { e.preventDefault(); openInfo(I.kvkkTitle, I.kvkkText); });
};

/* ================= FORMLAR ================= */
function maskPhone(v) {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('90')) d = d.slice(2);
  if (d.startsWith('0')) d = d.slice(1);
  d = d.slice(0, 10);
  const p = [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
  return p.length ? '0' + p.join(' ') : '';
}
document.addEventListener('input', e => {
  if (e.target.matches('[data-phone]')) e.target.value = maskPhone(e.target.value);
  if (e.target.matches('[data-money]')) { const d = e.target.value.replace(/\D/g, '').slice(0, 11); e.target.value = d ? fmt(+d) : ''; }
  const w = e.target.closest('.f-in.bad'); if (w) w.classList.remove('bad');
  if (e.target.name === 'kvkk') e.target.closest('.chk').classList.remove('bad');
});
function validate(form) {
  let ok = true;
  $$('.f-in', form).forEach(w => {
    const f = $('input,textarea', w); if (!f || !f.required) return;
    const v = f.value.trim();
    let good = !!v;
    if (good && f.type === 'email') good = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (good && f.hasAttribute('data-phone')) good = v.replace(/\D/g, '').length === 11;
    if (good && f.tagName === 'TEXTAREA') good = v.length >= 10;
    w.classList.toggle('bad', !good);
    if (!good && ok) { f.focus(); ok = false; }
  });
  const k = $('[name=kvkk]', form);
  if (k && !k.checked) { k.closest('.chk').classList.add('bad'); if (ok) toast('Lütfen KVKK metnini onaylayın.', true); ok = false; }
  return ok;
}
async function send(form, payload, msg, after) {
  const b = $('[type=submit]', form); b.classList.add('loading');
  try {
    const r = await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Gönderilemedi');
    form.reset(); toast(msg || 'Mesajınız alındı.'); after && after();
    track('Form Gönderildi', { tur: payload.type || 'iletisim' });
  } catch (err) { toast(err.message || 'Mesaj gönderilemedi, lütfen telefonla ulaşın.', true); }
  finally { b.classList.remove('loading'); }
}

/* Modallar */
const modal = $('#msgModal'), info = $('#infoModal');
let msgCtx = null;
const openModal = m => { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock'); };
const closeModal = m => { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); if (!$('.modal.open') && !$('#mm.open')) document.body.classList.remove('lock'); };
function openMsg(l, prefix = '', type = 'ilan') {
  msgCtx = { l, type };
  $('#msgSub').textContent = `${l.id} numaralı ilan: ${l.title}`;
  $('#msgForm [name=mesaj]').value = `${prefix ? prefix + ' – ' : ''}Merhaba, ${l.id} numaralı ilan hakkında bilgi almak istiyorum.`;
  openModal(modal);
  setTimeout(() => $('#msgForm [name=ad]').focus(), 200);
}
function openInfo(title, text) { $('#infoT').textContent = title || ''; $('#infoBody').innerHTML = md(text); openModal(info); }
$$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-mclose]')) closeModal(m); }));
$('#msgForm').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (!validate(f) || !msgCtx) return;
  send(f, { type: msgCtx.type, listingId: msgCtx.l.id, name: f.elements.ad.value.trim(), phone: f.elements.tel.value.trim(), message: f.elements.mesaj.value.trim(), website: f.elements.website.value },
    C.iletisim?.messageSuccess, () => closeModal(modal));
});

/* ================= GENEL TIKLAMALAR ================= */
document.addEventListener('click', e => {
  const m = e.target.closest('[data-msg]'); if (m) { const l = byId(m.dataset.msg); l && openMsg(l); return; }
  const c = e.target.closest('[data-copy]');
  if (c) {
    const t = c.dataset.copy;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('İlan bağlantısı kopyalandı'), () => {
      const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); toast('İlan bağlantısı kopyalandı'); } catch {} a.remove();
    });
  }
});

/* ================= MOBİL MENÜ ================= */
const mm = $('#mm');
const setMenu = open => {
  mm.classList.toggle('open', open); mm.setAttribute('aria-hidden', !open);
  $('#mOpen').setAttribute('aria-expanded', open);
  document.body.classList.toggle('lock', open);
  if (open) setTimeout(() => $('#mClose').focus(), 100);
};
$('#mOpen').addEventListener('click', () => setMenu(true));
$('#mClose').addEventListener('click', () => setMenu(false));
mm.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
$$('.mm-dd>button').forEach(b => b.addEventListener('click', () => {
  const li = b.parentElement, open = !li.classList.contains('open');
  $$('.mm-dd.open').forEach(x => x !== li && x.classList.remove('open'));
  li.classList.toggle('open', open); b.setAttribute('aria-expanded', open);
}));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const o = $('.modal.open'); if (o) closeModal(o); else if (mm.classList.contains('open')) setMenu(false); } });
addEventListener('resize', () => { if (innerWidth > 959 && mm.classList.contains('open')) setMenu(false); });

/* ================= SCROLL ================= */
const toTop = $('#toTop');
const onScroll = () => {
  document.body.classList.toggle('stuck', scrollY > 140);
  toTop.classList.toggle('show', scrollY > 600);
};
addEventListener('scroll', onScroll, { passive: true });
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

const io = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  $$('[data-count]', en.target).forEach(countUp);
  io.unobserve(en.target);
}), { threshold: .12, rootMargin: '0px 0px -30px 0px' });
function countUp(el) {
  const to = +el.dataset.count, suf = el.dataset.suf || '', t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / 1500); el.textContent = fmt(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ================= YÖNLENDİRİCİ ================= */
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('err'); }, true);
const TITLES = { kurumsal: 'Kurumsal', ilanlar: 'İlanlar', ilan: 'İlan Detayı', sektorden: 'Sektörden', degerleme: 'Gayrimenkul Değerleme', iletisim: 'İletişim' };
function route() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const name = PAGES[parts[0]] ? parts[0] : 'home';
  const q = new URLSearchParams(qs || '');
  cleanups.forEach(f => f()); cleanups = []; resizers = [];
  const app = $('#app');
  app.innerHTML = `<div class="page">${PAGES[name](q, parts[1])}</div>`;
  PAGES[name].init && PAGES[name].init(q, parts[1]);
  const navKey = name === 'ilanlar' ? 'ilanlar:' + (q.get('d') || '') : name === 'ilan' ? 'ilanlar:' + (byId(parts[1])?.d || '') : name;
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === navKey));
  const l = name === 'ilan' && byId(parts[1]);
  const p = name === 'sektorden' && parts[1] && POSTS.find(x => x.slug === parts[1]);
  document.title = name === 'home' ? (ST.seo?.title || ST.siteName) : `${l ? l.title : p ? p.title : TITLES[name]} | ${ST.siteName}`;
  $$('.rv').forEach(el => { if (!el.classList.contains('in')) io.observe(el); });
  $$('a.card[href^="#/ilan/"]').forEach(a => pfIo.observe(a));
  scrollTo({ top: 0, behavior: 'auto' });
  pageview(name, parts[1], q);
}

/* ================= ANALİTİK (Vercel Web Analytics) =================
   Betik yalnızca Vercel'de yüklenir (sunucu ekler). Hash sayfaları gerçek yol gibi raporlanır:
   #/ilan/1001 → /ilan/1001 (grup: /ilan/[id]). Kişisel veri gönderilmez. */
let lastView = '';
// Raporlanan adreste hash kısmı (#/iletisim?konu=…) tekrar etmesin: yol zaten pageview ile veriliyor
if (typeof window.va === 'function') window.va('beforeSend', ev => Object.assign({}, ev, { url: String(ev.url).split('#')[0] }));
function pageview(name, param, q) {
  if (typeof window.va !== 'function') return;
  const d = name === 'ilanlar' ? q.get('d') : '';
  const route = name === 'home' ? '/' : name === 'ilan' ? '/ilan/[id]' : name === 'sektorden' && param ? '/sektorden/[yazi]' : d ? '/ilanlar/[durum]' : '/' + name;
  const path = name === 'home' ? '/' : '/' + [name, param || d].filter(Boolean).map(encodeURIComponent).join('/');
  if (path === lastView) return; // filtre/sayfa değişimi yeni görüntüleme sayılmaz
  lastView = path;
  try { window.va('pageview', { route, path }); } catch {}
}
function track(name, data) {
  if (typeof window.va !== 'function') return;
  try { window.va('event', { name, data }); } catch {}
}
const pageName = () => (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'anasayfa');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a) return;
  const h = a.getAttribute('href') || '';
  if (/^tel:/i.test(h)) track('Telefon Tıklandı', { sayfa: pageName() });
  else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(h)) track('WhatsApp Tıklandı', { sayfa: pageName() });
});
/* ================= ÖNCEDEN İNDİRME TETİKLERİ ================= */
const listingImgs = l => l ? [[(l.imgs || [])[0], 'full'], [(l.imgs || [])[1], 'full'], ...(l.imgs || []).slice(0, 6).map(s => [s, 'thumb'])] : [];
function prefetchHref(h) {
  const [p, qs] = String(h || '').replace(/^#/, '').split('?'), parts = p.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  if (parts[0] === 'ilan') return prefetch(listingImgs(byId(parts[1])));
  if (parts[0] === 'sektorden' && parts[1]) { const x = POSTS.find(y => y.slug === parts[1]); return x && prefetch([[x.img, 'full']]); }
  if (parts[0] === 'ilanlar') {
    const q = new URLSearchParams(qs || ''), d = q.get('d'), t = q.get('t');
    prefetch(L.filter(l => (!d || l.d === d) && (!t || l.t === t)).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4).map(l => [(l.imgs || [])[0], 'card']));
  }
}
const onIntent = e => { const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (a) prefetchHref(a.getAttribute('href')); };
document.addEventListener('pointerover', onIntent, { passive: true });
document.addEventListener('touchstart', onIntent, { passive: true });
document.addEventListener('focusin', onIntent);
// Ekrana giren ilan kartlarının detay kapağı (kart tıklanırsa galeri hazır olsun)
const pfIo = new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  pfIo.unobserve(en.target);
  const l = byId((en.target.getAttribute('href') || '').split('/').pop());
  l && prefetch([[(l.imgs || [])[0], 'full']]);
}), { rootMargin: '150px' });

/* ================= ZİYARETÇİ ÖNBELLEĞİ (public/sw.js) =================
   İkinci ziyarette sayfa önbellekten anında açılır; service worker arkada güncel sürüme bakar.
   Değişiklik varsa ("site-updated"): ziyaretçi henüz bir şeye dokunmadıysa sayfa hemen yenilenir
   (önbellek zaten güncel, yenileme anlıktır), dokunduysa bir sonraki sayfa geçişinde yenilenir. */
let siteStale = false, touched = false;
const T0 = performance.now();
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { touched = true; }, { once: true, passive: true }));
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'site-updated') return;
    if (!touched && performance.now() - T0 < 6000 && !$('.modal.open')) location.reload();
    else siteStale = true;
  });
  const reg = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  document.readyState === 'complete' ? reg() : addEventListener('load', reg, { once: true });
}
addEventListener('hashchange', () => { if (siteStale) location.reload(); else route(); });
route(); onScroll();
})();
