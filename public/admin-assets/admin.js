/* ============================================================
   PlatinEmlak – Yönetici paneli
   Giriş + sol menülü panel. Tüm veriler /api/admin üzerinden
   data/*.json dosyalarına yazılır.
   ============================================================ */
(() => {
'use strict';
const BRAND = window.__BRAND__ || {};

/* ================= YARDIMCILAR ================= */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const ic = (n, c = '') => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const fmt = n => new Intl.NumberFormat('tr-TR').format(Math.round(+n || 0));
const clone = o => JSON.parse(JSON.stringify(o ?? null));
const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const getP = (o, p) => String(p).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
const setP = (o, p, v) => { const ks = String(p).split('.'); let a = o; ks.slice(0, -1).forEach(k => { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; a = a[k]; }); a[ks[ks.length - 1]] = v; };
const today = () => new Date().toISOString().slice(0, 10);
const dateTR = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : esc(s); };
const ago = iso => {
  const d = new Date(iso), s = (Date.now() - d) / 1000;
  if (s < 60) return 'az önce'; if (s < 3600) return Math.floor(s / 60) + ' dk önce'; if (s < 86400) return Math.floor(s / 3600) + ' sa önce';
  if (s < 86400 * 7) return Math.floor(s / 86400) + ' gün önce';
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' });
};
const slugify = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const norm = s => String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
const digits = s => String(s || '').replace(/\D/g, '');
const telHref = p => { let d = digits(p); if (d.startsWith('90')) d = d.slice(2); if (d.startsWith('0')) d = d.slice(1); return 'tel:+90' + d; };
const waHref = p => { let d = digits(p); if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10) d = '90' + d; return 'https://wa.me/' + d; };
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB';
function md(src) {
  return String(src || '').replace(/\r/g, '').split(/\n{2,}/).map(b => {
    b = b.trim(); if (!b) return '';
    const lines = b.split('\n'), h = lines[0].match(/^(#{2,4})\s+(.+)$/);
    if (h) return `<h${h[1].length}>${inl(h[2])}</h${h[1].length}>` + (lines.length > 1 ? md(lines.slice(1).join('\n')) : '');
    if (lines.every(l => /^\s*[-*•]\s+/.test(l))) return `<ul>${lines.map(l => `<li>${inl(l.replace(/^\s*[-*•]\s+/, ''))}</li>`).join('')}</ul>`;
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map(l => `<li>${inl(l.replace(/^\s*\d+[.)]\s+/, ''))}</li>`).join('')}</ol>`;
    return `<p>${inl(b)}</p>`;
  }).join('');
}
const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
let uid = 0;

function toast(msg, err = false) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : ''); t.innerHTML = ic(err ? 'x' : 'check') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, err ? 4500 : 2800);
}

/* ================= API ================= */
async function api(method, url, body) {
  const opt = { method, headers: {} };
  if (body instanceof FormData) opt.body = body;
  else if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const r = await fetch(url, opt);
  let j = null; try { j = await r.json(); } catch {}
  if (r.status === 401 && !url.endsWith('/login')) { dirty = false; showLogin('Oturum süreniz doldu, lütfen tekrar giriş yapın.'); throw new Error('Oturum süresi doldu.'); }
  if (!r.ok) throw new Error((j && j.error) || `İşlem başarısız (${r.status})`);
  return j;
}
async function withBtn(btn, fn) {
  btn && btn.classList.add('loading');
  try { return await fn(); } catch (e) { toast(e.message, true); throw e; } finally { btn && btn.classList.remove('loading'); }
}

/* ================= GÖRSEL SIKIŞTIRMA =================
   Her fotoğraf tarayıcıda, yüklenmeden önce 3 boyuta (uzun kenar 1920 / 1024 / 512 px) küçültülür
   ve WebP'ye çevrilir (tarayıcı WebP üretemiyorsa JPEG; saydam PNG'ler PNG kalır). Dosya adları:
   <ad>~1920.webp, <ad>~1024.webp, <ad>~512.webp. İçeriğe yalnızca ~1920 adresi yazılır; site bu
   addan srcset üretir ve ziyaretçi ekranına yeten en küçük dosyayı indirir (bkz. site.js img()).
   - Kalite: önce q=0.82; dosya boyut bütçesini aşarsa 0.77 → 0.72 (altına inilmez: çamurlaşmasın).
   - Küçültme kademeli yarılama ile yapılır (tek adımda küçültmenin yaptığı tırtık/bulanıklık olmaz),
     küçük boyutlara hafif keskinleştirme uygulanır.
   - EXIF (konum vb.) yeniden kodlamada silinir. GIF (animasyon) ve ICO olduğu gibi yüklenir. */
const IMG_SIZES = [1920, 1024, 512];
const IMG_BUDGET = { 1920: 380e3, 1024: 150e3, 512: 55e3 };
const VAR_RE = /~(1920|1024|512)\.(webp|jpe?g|png)$/i;
const small = u => VAR_RE.test(u || '') ? u.replace(VAR_RE, '~512.$2') : u; // panel önizlemeleri için 512 px
let webpOk;
async function canWebp() {
  if (webpOk === undefined) {
    const c = document.createElement('canvas'); c.width = c.height = 2;
    const b = await new Promise(r => c.toBlob(r, 'image/webp', .8)).catch(() => null);
    webpOk = !!b && b.type === 'image/webp';
  }
  return webpOk;
}
function scaleTo(src, w, h) {
  let cur = src, cw = src.width, ch = src.height;
  while (cw / 2 >= w * 1.05) {
    const n = document.createElement('canvas'); n.width = Math.round(cw / 2); n.height = Math.round(ch / 2);
    const x = n.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cur, 0, 0, n.width, n.height); cur = n; cw = n.width; ch = n.height;
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const x = out.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(cur, 0, 0, w, h);
  return out;
}
function sharpen(c, a) { // hafif keskinleştirme (3x3 çekirdek), kenarlara dokunmaz
  const x = c.getContext('2d', { willReadFrequently: true }), { width: w, height: h } = c;
  if (w < 3 || h < 3) return;
  const im = x.getImageData(0, 0, w, h), s = im.data, o = new Uint8ClampedArray(s), k = 1 + 4 * a;
  for (let y = 1; y < h - 1; y++) for (let i = (y * w + 1) * 4, e = (y * w + w - 1) * 4; i < e; i += 4)
    for (let ch = 0; ch < 3; ch++) { const p = i + ch; o[p] = s[p] * k - a * (s[p - 4] + s[p + 4] + s[p - w * 4] + s[p + w * 4]); }
  im.data.set(o); x.putImageData(im, 0, 0);
}
function hasAlpha(src) {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, 48, 48);
  const d = x.getImageData(0, 0, 48, 48).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}
async function encode(c, type, budget) {
  if (type === 'image/png') return new Promise(r => c.toBlob(r, type));
  let b = null;
  for (const q of [.82, .77, .72]) { b = await new Promise(r => c.toBlob(r, type, q)); if (!b || b.size <= budget) break; }
  return b;
}
/* Bir dosyadan yüklenecek dosyaları üretir: [~1920, ~1024, ~512] ya da sıkıştırılamazsa [orijinal] */
async function optimize(file, base, only) {
  if (!/^image\/(jpeg|png|webp|avif|bmp|heic|heif)$/i.test(file.type) && !/\.(heic|heif)$/i.test(file.name)) return [file];
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { try { bmp = await createImageBitmap(file); } catch { return [file]; } }
  try {
    const alpha = /png|webp|avif/i.test(file.type) && hasAlpha(bmp);
    const type = await canWebp() ? 'image/webp' : alpha ? 'image/png' : 'image/jpeg';
    const ext = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' }[type];
    const long = Math.max(bmp.width, bmp.height), out = [];
    for (const s of only ? [only] : IMG_SIZES) {
      const k = Math.min(1, s / long), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
      const c = scaleTo(bmp, w, h);
      if (k < .7 && s < 1920) sharpen(c, s === 512 ? .14 : .1);
      let blob = await encode(c, type, IMG_BUDGET[s] || IMG_BUDGET[1920]);
      // Zaten küçük ve aynı türde bir dosyaysa yeniden kodlamak yerine orijinali kullan
      if (k === 1 && file.type === type && file.size <= (blob?.size || Infinity)) blob = file;
      if (!blob) return [file];
      out.push(new File([blob], only ? `${base}.${ext}` : `${base}~${s}.${ext}`, { type }));
    }
    return out;
  } finally { bmp.close && bmp.close(); }
}
const fileBase = (name, used) => {
  let b = String(name).replace(/\.[^.]+$/, '').replace(/~\d+$/, '').replace(/[^\p{L}\d_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'gorsel';
  for (let i = 2, o = b; used.has(b.toLowerCase()); i++) b = `${o}-${i}`;
  used.add(b.toLowerCase()); return b;
};
async function uploadFiles(list) {
  const files = [...list].filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
  if (!files.length) { toast('Lütfen görsel dosyası seçin.', true); return []; }
  toast(`${files.length} görsel sıkıştırılıyor…`);
  const used = new Set(), groups = [];
  // Demo'da görseller bellekte tutulur: tek, orta boy dosya yeter
  for (const f of files) groups.push(await optimize(f, fileBase(f.name, used), DATA?.env?.demo ? 1024 : 0));
  const before = files.reduce((a, f) => a + f.size, 0), after = groups.reduce((a, g) => a + g[0].size, 0);
  const out = (await sendGroups(groups)).filter(Boolean);
  toast(after < before * .9 ? `${out.length} görsel yüklendi · ${kb(before)} → ${kb(after)}` : `${out.length} görsel yüklendi.`);
  return out;
}
/* Gruplar (her biri bir fotoğrafın boyutları) yüklenir; her grubun ilk (en büyük) adresi döner */
async function sendGroups(groups) {
  const out = [];
  // Sunucu istek başına en fazla 40 dosya kabul eder: gruplar bölünmeden 39 dosyalık parçalara ayrılır
  for (let i = 0; i < groups.length;) {
    const part = [];
    for (let n = 0; i < groups.length && (!part.length || n + groups[i].length <= 39); n += groups[i++].length) part.push(groups[i]);
    const flat = part.flat();
    const urls = DATA?.env?.uploadMode === 'direct' ? await uploadDirect(flat) : (await api('POST', '/api/admin/upload', flat.reduce((fd, f) => (fd.append('files', f), fd), new FormData()))).files;
    let k = 0; for (const g of part) { out.push(urls[k]); k += g.length; }
  }
  return out;
}
/* Eski görselleri dönüştürme: boyut sürümü olmayan her görsel indirilir, sıkıştırılıp yeni adla
   yüklenir, içerikteki bütün adresleri yenisiyle değiştirilir (sunucu: /media/replace), sonra eski
   orijinal silinir. 6'şarlı partiler: sekme yarıda kapansa bile biten partiler kalıcıdır. */
async function optimizeOld(list, step) {
  let done = 0, failed = 0, before = 0, after = 0;
  const used = new Set();
  for (let i = 0; i < list.length; i += 6) {
    const batch = list.slice(i, i + 6), groups = [], olds = [];
    for (const x of batch) {
      try {
        const r = await fetch(x.url, { cache: 'no-store' });
        if (!r.ok) throw new Error();
        const b = await r.blob(), name = decodeURIComponent(x.url.split('/').pop().split('?')[0]).replace(/-[a-z0-9]{10,}(?=\.\w+$)/i, '');
        const g = await optimize(new File([b], name, { type: b.type || 'image/jpeg' }), fileBase(name, used));
        if (g.length < 2) { failed++; continue; }
        groups.push(g); olds.push(x);
      } catch { failed++; }
    }
    if (groups.length) {
      const urls = await sendGroups(groups), map = {};
      groups.forEach((g, j) => { if (urls[j]) { map[olds[j].url] = urls[j]; before += olds[j].size; after += g.reduce((a, f) => a + f.size, 0); } });
      const r = await api('POST', '/api/admin/media/replace', { map });
      for (const n of r.changed || []) if (r[n]) DATA[n] = r[n];
      for (const u of Object.keys(map)) await api('DELETE', '/api/admin/media?url=' + encodeURIComponent(u)).catch(() => {});
    }
    done += batch.length; step(done);
  }
  return { failed, before, after };
}
/* Doğrudan yükleme: sunucudan imzalı adres alınır, dosya tarayıcıdan doğrudan depoya
   (Cloudflare R2 ya da Supabase Storage) gider. Sunucu yalnızca izin verir.
   R2: ham PUT, imzaya dahil başlıklar (tür, önbellek) aynen gönderilir. Supabase: FormData. */
async function uploadDirect(files) {
  const MAX = 15 * 1024 * 1024;
  const big = files.find(f => f.size > MAX);
  if (big) throw new Error(`${big.name} 15 MB sınırını aşıyor.`);
  const { items } = await api('POST', '/api/admin/upload/sign', { files: files.map(f => ({ name: f.name, type: f.type, size: f.size })), caps: ['put'] });
  const out = new Array(files.length);
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const i = next++, it = items[i];
      let r;
      if (it.method === 'PUT' && it.headers) r = await fetch(it.uploadUrl, { method: 'PUT', body: files[i], headers: it.headers });
      else {
        const fd = new FormData(); fd.append('cacheControl', '31536000'); fd.append('', files[i]);
        r = await fetch(it.uploadUrl, { method: 'PUT', body: fd, headers: { 'x-upsert': 'false' } });
      }
      if (!r.ok) throw new Error(`${files[i].name} yüklenemedi (${r.status}).`);
      out[i] = it.url;
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker)); // aynı anda en fazla 4 dosya
  return out;
}
/* Görselleri yeni depoya taşıma (ör. Supabase → Cloudflare R2): boyut sürümleri olduğu gibi
   (yeniden sıkıştırmadan) indirilip yeni depoya yüklenir, içerikteki adresler değiştirilir
   (/media/replace), sonra eskileri silinir. 6'şarlı partiler; yarıda kalırsa biten partiler kalıcı. */
async function moveOld(list, step) {
  let done = 0, failed = 0, moved = 0;
  const used = new Set();
  for (let i = 0; i < list.length; i += 6) {
    const batch = list.slice(i, i + 6), groups = [], olds = [];
    for (const x of batch) {
      try {
        const m = x.url.match(/^(.+)~(1920|1024|512)\.(webp|jpe?g|png)$/i);
        if (!m) throw new Error();
        const name = decodeURIComponent(m[1].split('/').pop()).replace(/-[a-z0-9]{10,}$/i, ''), base = fileBase(name, used);
        const g = [];
        for (const s of [1920, 1024, 512]) {
          const r = await fetch(`${m[1]}~${s}.${m[3]}`, { cache: 'no-store' });
          if (!r.ok) { if (s === 1920) throw new Error(); continue; } // küçük boyutu eksikse olanlar taşınır
          const b = await r.blob();
          g.push(new File([b], `${base}~${s}.${m[3].toLowerCase()}`, { type: b.type || 'image/webp' }));
        }
        groups.push(g); olds.push(x);
      } catch { failed++; }
    }
    if (groups.length) {
      const urls = await sendGroups(groups), map = {};
      groups.forEach((g, j) => { if (urls[j]) { map[olds[j].url] = urls[j]; moved++; } });
      const r = await api('POST', '/api/admin/media/replace', { map });
      for (const n of r.changed || []) if (r[n]) DATA[n] = r[n];
      for (const u of Object.keys(map)) await api('DELETE', '/api/admin/media?url=' + encodeURIComponent(u)).catch(() => {});
    }
    done += batch.length; step(done);
  }
  return { failed, moved };
}
function chooseFiles(multiple) {
  return new Promise(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.multiple = !!multiple;
    i.onchange = () => res(i.files); i.click();
  });
}

/* ================= MODAL ================= */
const MD = $('#modal');
function openModal({ title, body, foot = '', wide = false }) {
  const d = $('.modal-d', MD);
  MD.classList.toggle('wide', wide);
  d.innerHTML = `<div class="modal-h"><h3>${esc(title)}</h3><button class="icon-btn" data-x aria-label="Kapat">${ic('x')}</button></div><div class="modal-b"></div>${foot ? `<div class="modal-f">${foot}</div>` : ''}`;
  const b = $('.modal-b', d); typeof body === 'string' ? (b.innerHTML = body) : b.appendChild(body);
  MD.classList.add('open'); MD.setAttribute('aria-hidden', 'false');
  return d;
}
function closeModal() { MD.classList.remove('open'); MD.setAttribute('aria-hidden', 'true'); MD._onClose && MD._onClose(); MD._onClose = null; }
MD.addEventListener('click', e => { if (e.target === MD || e.target.closest('[data-x]')) closeModal(); });
function ask(msg, { ok = 'Evet', danger = true, title = 'Emin misiniz?' } = {}) {
  return new Promise(res => {
    const d = openModal({ title, body: `<p style="font-size:14px">${msg}</p>`, foot: `<button class="btn btn-light btn-sm" data-n>Vazgeç</button><button class="btn ${danger ? 'btn-red' : 'btn-navy'} btn-sm" data-y>${esc(ok)}</button>` });
    MD._onClose = () => res(false);
    $('[data-n]', d).onclick = () => closeModal();
    $('[data-y]', d).onclick = () => { MD._onClose = null; closeModal(); res(true); };
    setTimeout(() => $('[data-y]', d).focus(), 50);
  });
}

/* Medya seçici */
async function pickMedia(multiple = false) {
  return new Promise(async res => {
    const body = h(`<div class="picker"><div class="drop" data-drop>${ic('upload')}<div><b>Görselleri buraya sürükleyin</b> veya <button class="btn btn-navy btn-xs" data-up>Bilgisayardan yükle</button></div></div><div class="media" data-grid><div class="loader" style="min-height:120px"><i></i></div></div></div>`);
    const d = openModal({ title: multiple ? 'Görselleri seçin' : 'Görsel seçin', body, wide: true, foot: `<span style="margin-right:auto;font-size:12.5px;color:var(--muted)" data-cnt></span><button class="btn btn-light btn-sm" data-n>İptal</button><button class="btn btn-red btn-sm" data-y>Seç</button>` });
    const sel = new Set(); let files = [];
    MD._onClose = () => res([]);
    const draw = () => {
      $('[data-grid]', d).innerHTML = files.length ? files.map(f => `<div class="m-it${sel.has(f.url) ? ' sel' : ''}" data-u="${esc(f.url)}"><div class="im" style="background-image:url('${esc(f.thumb || small(f.url))}')"></div><div class="inf"><span>${esc(f.url.split('/').pop())}</span><span>${kb(f.size)}</span></div></div>`).join('')
        : `<div class="empty" style="grid-column:1/-1">${ic('image')}<p>Henüz görsel yok. Yukarıdan yükleyin.</p></div>`;
      $('[data-cnt]', d).textContent = sel.size ? `${sel.size} görsel seçildi` : '';
    };
    const load = async () => { files = (await api('GET', '/api/admin/media')).files; draw(); };
    const add = async fl => { const urls = await uploadFiles(fl); urls.forEach(u => { if (!multiple) sel.clear(); sel.add(u); }); await load(); };
    $('[data-grid]', d).addEventListener('click', e => {
      const it = e.target.closest('.m-it'); if (!it) return;
      const u = it.dataset.u;
      if (multiple) sel.has(u) ? sel.delete(u) : sel.add(u); else { sel.clear(); sel.add(u); }
      draw();
    });
    $('[data-grid]', d).addEventListener('dblclick', e => { if (!multiple && e.target.closest('.m-it')) $('[data-y]', d).click(); });
    $('[data-up]', d).onclick = async () => add(await chooseFiles(true));
    dropZone($('[data-drop]', d), add);
    $('[data-n]', d).onclick = () => closeModal();
    $('[data-y]', d).onclick = () => { MD._onClose = null; closeModal(); res([...sel]); };
    load().catch(e => toast(e.message, true));
  });
}
function dropZone(elm, onFiles) {
  elm.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); elm.classList.add('over'); } });
  elm.addEventListener('dragleave', () => elm.classList.remove('over'));
  elm.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); elm.classList.remove('over'); onFiles(e.dataTransfer.files).catch?.(err => toast(err.message, true)); });
}

/* ================= DURUM ================= */
let DATA = null, dirty = false, currentSave = null, lastHash = location.hash;
const S = () => DATA.settings;
function setDirty(v) {
  dirty = v;
  const sb = $('.savebar'); if (!sb) return;
  sb.classList.toggle('dirty', v);
  $('.st', sb).textContent = v ? 'Kaydedilmemiş değişiklikler var' : 'Tüm değişiklikler kaydedildi';
  $$('[data-revert]', sb).forEach(b => b.disabled = !v);
}
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && currentSave) { e.preventDefault(); currentSave(); }
  if (e.key === 'Escape' && MD.classList.contains('open')) closeModal();
});
/* Panelden siteye giden bağlantılar önbelleği atlasın: yapılan değişiklik hemen görünür */
document.addEventListener('click', e => {
  const a = e.target.closest('a[target="_blank"]');
  if (!a || !/^\/(#|$|\?)/.test(a.getAttribute('href') || '')) return;
  const [p, hash = ''] = a.getAttribute('href').split('#');
  a.href = `/?v=${Date.now().toString(36)}${hash ? '#' + hash : ''}`;
  setTimeout(() => a.setAttribute('href', p + (hash ? '#' + hash : '')), 0);
}, true);

/* ================= GİRİŞ EKRANI ================= */
const logoHtml = (inv = false) => {
  const lg = BRAND.logo || {}, src = inv ? (lg.imageInverse || lg.image) : lg.image;
  return src ? `<img class="logo-img" src="${esc(src)}" alt="${esc(BRAND.siteName)}">` : `<span class="logo-box${inv ? ' inv' : ''}"><b>${esc(lg.bold)}</b> ${esc(lg.rest)}</span>`;
};
function showLogin(msg = '') {
  document.title = `Giriş | ${BRAND.siteName || 'Yönetici'}`;
  document.body.classList.remove('nav-open');
  $('#root').innerHTML = `
  <div class="login">
    <div class="login-art" style="background-image:url('${esc(BRAND.loginImage || '')}')">
      <div class="login-art-in">
        <a href="/">${logoHtml(true)}</a>
        <div><h2>${inl(BRAND.loginTitle || 'Yönetici Paneli')}</h2><p>${esc(BRAND.loginText || '')}</p></div>
        <small style="opacity:.6">© ${new Date().getFullYear()} ${esc(BRAND.siteName)}</small>
      </div>
    </div>
    <div class="login-side">
      <form class="login-box" id="loginForm" novalidate>
        ${logoHtml()}
        <h1>Giriş Yap</h1>
        <p>Yönetici paneline erişmek için bilgilerinizi girin.</p>
        <div id="loginErr">${msg ? `<div class="login-err">${esc(msg)}</div>` : ''}</div>
        ${BRAND.demo ? `<div class="help" style="display:flex;align-items:center;gap:12px;justify-content:space-between"><span><b>Demo giriş bilgileri</b><br>${esc(BRAND.demo.email)} · ${esc(BRAND.demo.password)}</span><button type="button" class="btn btn-navy btn-xs" id="demoFill">Doldur</button></div>` : ''}
        <div class="fld"><label for="lEmail">E-posta</label><input class="inp" id="lEmail" type="email" autocomplete="username" placeholder="ornek@mail.com" required></div>
        <div class="fld"><label for="lPw">Şifre</label><div class="pw-wrap"><input class="inp" id="lPw" type="password" autocomplete="current-password" placeholder="••••••••" required><button type="button" id="pwEye" aria-label="Şifreyi göster">${ic('eye')}</button></div></div>
        <button class="btn btn-red btn-block" type="submit">Giriş Yap</button>
        <div class="login-foot"><a href="/">← Siteye dön</a></div>
      </form>
    </div>
  </div>`;
  const f = $('#loginForm');
  setTimeout(() => $('#lEmail').focus(), 50);
  if (BRAND.demo) $('#demoFill').onclick = () => { $('#lEmail').value = BRAND.demo.email; $('#lPw').value = BRAND.demo.password; $('[type=submit]', f).focus(); };
  $('#pwEye').onclick = () => { const p = $('#lPw'), s = p.type === 'password'; p.type = s ? 'text' : 'password'; $('#pwEye').innerHTML = ic(s ? 'eye-off' : 'eye'); };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#lEmail').value.trim(), password = $('#lPw').value;
    if (!email || !password) { $('#loginErr').innerHTML = '<div class="login-err">E-posta ve şifre gerekli.</div>'; return; }
    const b = $('[type=submit]', f); b.classList.add('loading');
    try {
      await api('POST', '/api/admin/login', { email, password });
      await loadData(); showPanel();
    } catch (err) { $('#loginErr').innerHTML = `<div class="login-err">${esc(err.message)}</div>`; }
    finally { b.classList.remove('loading'); }
  });
}

/* ================= PANEL ================= */
const NAV = [
  ['Marka', [['marka', 'Marka Bilgileri', 'star']]],
  ['Genel', [['panel', 'Gösterge Paneli', 'dash'], ['mesajlar', 'Mesajlar', 'inbox']]],
  ['İçerik', [['ilanlar', 'İlanlar', 'house'], ['yazilar', 'Sektörden (Blog)', 'doc'], ['danismanlar', 'Danışmanlar', 'users']]],
  ['Sayfalar', [['anasayfa', 'Anasayfa', 'home'], ['kurumsal', 'Kurumsal', 'building'], ['ilan-sayfalari', 'İlan & Blog Sayfaları', 'list'], ['degerleme', 'Değerleme', 'calc'], ['iletisim', 'İletişim', 'phone']]],
  ['Site Yapısı', [['menu', 'Menü & Üst Bölüm', 'menu'], ['konumlar', 'İl / İlçe / Mahalle', 'pin'], ['tipler', 'Emlak Tipleri', 'tag'], ['medya', 'Medya Kütüphanesi', 'image']]],
  ['Ayarlar', [['genel', 'Genel Ayarlar', 'gear'], ['tema', 'Renkler & Tema', 'palette'], ['hesap', 'Hesap & Şifre', 'key'], ['yedek', 'Yedekleme', 'db']]]
];
async function loadData() { DATA = await api('GET', '/api/admin/data'); }
const unread = () => DATA.messages.filter(m => !m.read).length;
function showPanel() {
  buildLinks();
  $('#root').innerHTML = `
  <aside class="side" id="side">
    <div class="side-top"><a href="#/panel" id="sideLogo">${logoHtml(true)}<small>Yönetici Paneli</small></a></div>
    <nav class="side-nav" id="sideNav">${NAV.map(([g, items]) => `<div class="side-g">${g}</div>${items.map(([k, l, i]) => `<a href="#/${k}" data-k="${k}">${ic(i)}<span>${l}</span>${k === 'mesajlar' ? '<span class="badge" id="unreadBadge" hidden></span>' : ''}</a>`).join('')}`).join('')}</nav>
    <div class="side-bot">
      <a href="/" target="_blank" rel="noopener">${ic('ext')}Siteyi Görüntüle</a>
      <button id="logout">${ic('logout')}Çıkış Yap</button>
    </div>
  </aside>
  <div class="scrim" id="scrim"></div>
  <div class="main">
    <header class="top"><div class="top-in">
      <button class="burger" id="burger" aria-label="Menü">${ic('menu')}</button>
      <div><div class="crumb" id="crumb"></div><h1 id="ttl"></h1></div>
      <div class="top-r">
        <a class="btn btn-light btn-sm" id="viewLink" href="/" target="_blank" rel="noopener">${ic('eye')}<span>Siteyi Gör</span></a>
        <div class="who"><i>${esc((DATA.email || 'A')[0].toUpperCase())}</i><span>${esc(DATA.email)}</span></div>
      </div>
    </div></header>
    <section class="content" id="content"></section>
  </div>`;
  $('#burger').onclick = () => document.body.classList.toggle('nav-open');
  $('#scrim').onclick = () => document.body.classList.remove('nav-open');
  $('#logout').onclick = async () => {
    if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) return;
    dirty = false; await api('POST', '/api/admin/logout').catch(() => {}); showLogin();
  };
  updateBadge();
  if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/panel');
  lastHash = location.hash;
  route();
}
function updateBadge() { const b = $('#unreadBadge'); if (!b) return; const n = unread(); b.hidden = !n; b.textContent = n; }

addEventListener('hashchange', () => {
  if (!DATA || !$('#content')) return;
  if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Sayfadan çıkılsın mı?')) { history.replaceState(null, '', lastHash); return; }
  setDirty(false); lastHash = location.hash; route();
});

function setHead(title, crumbs = [], view = '/') {
  $('#ttl').textContent = title;
  $('#crumb').innerHTML = ['<a href="#/panel">Panel</a>', ...crumbs.map(c => Array.isArray(c) ? `<a href="${c[1]}">${esc(c[0])}</a>` : esc(c))].join(' / ');
  $('#viewLink').href = view;
  document.title = `${title} | ${S().siteName} Yönetici`;
}
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  const name = ROUTES[parts[0]] ? parts[0] : 'panel';
  currentSave = null; dirty = false;
  $$('#sideNav a').forEach(a => a.classList.toggle('on', a.dataset.k === name));
  document.body.classList.remove('nav-open');
  const old = $('#content'), c = old.cloneNode(false); old.replaceWith(c);
  try { ROUTES[name](c, parts[1]); } catch (e) { console.error(e); c.innerHTML = `<div class="card"><div class="empty">${ic('x')}<p>Sayfa yüklenemedi: ${esc(e.message)}</p></div></div>`; }
  scrollTo(0, 0);
}

/* ================= FORM OLUŞTURUCU =================
   Alan tanımı: { k:'yol.anahtar', l:'Etiket', t:'tür', w:2|3|4, h:'ipucu', ...}
   Türler: text, number, money, date, email, url, link, textarea, inline, md, select, datalist,
           check, color, image, images, lines, list, coords, icon, sep
   ===================================================== */
let LINKS = [];
function buildLinks() {
  const st = S().statuses || [], ty = S().types || [];
  LINKS = [['#/', 'Anasayfa'], ['#/kurumsal', 'Kurumsal'], ['#/ilanlar', 'Tüm ilanlar'], ['#/sektorden', 'Sektörden (blog)'], ['#/degerleme', 'Değerleme'], ['#/iletisim', 'İletişim']];
  st.forEach(s => { LINKS.push([`#/ilanlar?d=${s.key}`, `${s.label} ilanlar`]); ty.forEach(t => LINKS.push([`#/ilanlar?d=${s.key}&t=${t.key}`, `${s.label} ${t.label}`])); });
  ty.forEach(t => LINKS.push([`#/ilanlar?t=${t.key}`, `Tüm ${t.label}`]));
  DATA.locations.forEach(l => LINKS.push([`#/ilanlar?ilce=${encodeURIComponent(l.name)}`, `${l.name} ilanları`]));
  (DATA.content.iletisim?.topics || []).forEach(t => LINKS.push([`#/iletisim?konu=${t.key}`, `İletişim – ${t.text}`]));
  DATA.posts.forEach(p => LINKS.push([`#/sektorden/${p.slug}`, `Yazı: ${p.title}`]));
}
const linkList = () => { let dl = $('#linkList'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'linkList'; document.body.appendChild(dl); } dl.innerHTML = LINKS.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); return 'linkList'; };

const resolveOpts = (o, obj) => (typeof o === 'function' ? o(obj) : o || []).map(x => Array.isArray(x) ? x : typeof x === 'object' ? [x.value, x.label] : [x, x]);
const HOME_ICONS = ['h-search', 'h-key', 'h-hand', 'h-sign', 'value'];

function grid(defs, obj, ctx) {
  const g = document.createElement('div'); g.className = 'fgrid';
  for (const f of defs) { if (f.show && !f.show(obj)) continue; g.appendChild(field(f, obj, ctx)); }
  return g;
}
function block(defs, obj, ctx) {
  const w = document.createElement('div');
  const draw = () => w.replaceChildren(grid(defs, obj, { ...ctx, redraw: draw }));
  draw(); return w;
}
function field(f, obj, ctx) {
  const id = 'f' + (++uid);
  const wrap = document.createElement('div');
  wrap.className = 'fld' + (f.w ? ' w' + f.w : '') + (f.t === 'sep' ? ' sep' : '');
  if (f.t === 'sep') { wrap.innerHTML = `<h4>${esc(f.l)}</h4>${f.h ? `<div class="hint">${f.h}</div>` : ''}`; return wrap; }
  const get = () => getP(obj, f.k);
  const set = (v, re = true) => { setP(obj, f.k, v); f.onSet && f.onSet(v, obj); ctx.change(); if (f.re && re) ctx.redraw(); };
  const lbl = f.l ? `<label for="${id}">${esc(f.l)}${f.req ? ' <span style="color:var(--red)">*</span>' : ''}</label>` : '';
  const hint = f.h ? `<div class="hint">${f.h}</div>` : '';
  const val = get();
  const T = f.t || 'text';
  const ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';

  if (['text', 'email', 'url', 'date', 'link', 'datalist', 'tel'].includes(T)) {
    let list = '';
    if (T === 'link') list = ` list="${linkList()}"`;
    if (T === 'datalist') { const dl = 'dl' + id; list = ` list="${dl}"`; wrap._dl = `<datalist id="${dl}">${resolveOpts(f.o, obj).map(([v]) => `<option value="${esc(v)}">`).join('')}</datalist>`; }
    const type = T === 'date' ? 'date' : T === 'email' ? 'email' : 'text';
    wrap.innerHTML = `${lbl}<input class="inp" id="${id}" type="${type}" value="${esc(val ?? '')}"${ph}${list}${f.max ? ` maxlength="${f.max}"` : ''}${f.ro ? ' readonly tabindex="-1" style="background:var(--soft)"' : ''}>${wrap._dl || ''}${hint}`;
    $('input', wrap).addEventListener('input', e => set(e.target.value, false));
    $('input', wrap).addEventListener('change', e => f.re && ctx.redraw());
    if (T === 'link') wrap.insertAdjacentHTML('beforeend', f.h ? '' : `<div class="hint">Önerilerden seçebilir ya da tam bağlantı (https://…) yazabilirsiniz.</div>`);
  }
  else if (T === 'number' || T === 'money') {
    const money = T === 'money';
    const show = v => v === '' || v == null ? '' : money ? fmt(v) : v;
    wrap.innerHTML = `${lbl}<div class="${f.suf ? 'inp-g' : ''}"><input class="inp" id="${id}" ${money ? 'inputmode="numeric"' : `type="number" step="${f.step || 'any'}"${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}`} value="${esc(show(val))}"${ph}>${f.suf ? `<span>${esc(f.suf)}</span>` : ''}</div>${hint}`;
    const inp = $('input', wrap);
    inp.addEventListener('input', () => {
      if (money) { const d = inp.value.replace(/\D/g, '').slice(0, 13); inp.value = d ? fmt(+d) : ''; set(d ? +d : 0, false); }
      else set(inp.value === '' ? '' : +inp.value, false);
    });
  }
  else if (T === 'textarea' || T === 'inline') {
    wrap.innerHTML = `${lbl}<textarea class="ta" id="${id}" rows="${f.rows || (T === 'inline' ? 2 : 4)}"${ph}>${esc(val ?? '')}</textarea>${hint || (T === 'inline' ? `<div class="hint"><code>**kalın**</code> ile vurgulayın, Enter ile alt satıra geçin.</div>` : '')}`;
    $('textarea', wrap).addEventListener('input', e => set(e.target.value, false));
  }
  else if (T === 'md') {
    wrap.innerHTML = `${lbl}<div class="md-tools"><button type="button" data-m="h2">Başlık</button><button type="button" data-m="h3">Alt başlık</button><button type="button" data-m="b">Kalın</button><button type="button" data-m="ul">• Madde</button><button type="button" data-m="ol">1. Numaralı</button><span class="sp"></span><button type="button" data-m="pv">${ic('eye')} Önizle</button></div>
      <textarea class="ta" id="${id}" rows="${f.rows || 10}">${esc(val ?? '')}</textarea><div class="md-prev" hidden></div>
      ${hint || `<div class="hint">Paragrafları boş satırla ayırın. <code>## Başlık</code>, <code>- madde</code>, <code>1. madde</code>, <code>**kalın**</code> kullanabilirsiniz.</div>`}`;
    const ta = $('textarea', wrap), pv = $('.md-prev', wrap);
    ta.addEventListener('input', () => { set(ta.value, false); if (!pv.hidden) pv.innerHTML = md(ta.value); });
    $('.md-tools', wrap).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const m = b.dataset.m;
      if (m === 'pv') { pv.hidden = !pv.hidden; ta.hidden = !pv.hidden ? true : false; if (!pv.hidden) pv.innerHTML = md(ta.value) || '<p style="color:#999">Boş</p>'; b.innerHTML = pv.hidden ? `${ic('eye')} Önizle` : `${ic('edit')} Düzenle`; return; }
      const s = ta.selectionStart, en = ta.selectionEnd, sel = ta.value.slice(s, en);
      const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
      let ins, pos;
      if (m === 'b') { ins = `**${sel || 'kalın metin'}**`; ta.setRangeText(ins, s, en, 'end'); }
      else {
        const pre = { h2: '## ', h3: '### ', ul: '- ', ol: '1. ' }[m];
        const block = (sel || (m.startsWith('h') ? 'Başlık' : 'Madde')).split('\n').map((l, i) => (m === 'ol' ? `${i + 1}. ` : pre) + l).join('\n');
        const before = ta.value.slice(0, s), need = before && !before.endsWith('\n\n') ? (before.endsWith('\n') ? '\n' : '\n\n') : '';
        ins = need + block + '\n\n'; ta.setRangeText(ins, s, en, 'end');
      }
      ta.focus(); set(ta.value, false);
    });
  }
  else if (T === 'select') {
    const opts = resolveOpts(f.o, obj);
    if (val != null && val !== '' && !opts.some(o => String(o[0]) === String(val))) opts.unshift([val, `${val} (listede yok)`]);
    wrap.innerHTML = `${lbl}<select class="sel" id="${id}">${f.empty ? `<option value="">${esc(f.empty)}</option>` : ''}${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${hint}`;
    $('select', wrap).addEventListener('change', e => { const o = opts.find(x => String(x[0]) === e.target.value); set(o && typeof o[0] === 'number' ? +e.target.value : e.target.value); });
  }
  else if (T === 'check') {
    wrap.innerHTML = `${f.l ? `<div class="lbl">${esc(f.l)}</div>` : ''}<label class="sw"><input type="checkbox" id="${id}"${val ? ' checked' : ''}><i></i><span>${esc(f.text || 'Açık')}</span></label>${hint}`;
    $('input', wrap).addEventListener('change', e => set(e.target.checked));
  }
  else if (T === 'color') {
    const v = val || '#000000';
    wrap.innerHTML = `${lbl}<div class="color-g"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000')}" aria-label="${esc(f.l)} renk seçici"><input class="inp" id="${id}" value="${esc(v)}" maxlength="30"></div>${hint}`;
    const [cp, tx] = $$('input', wrap);
    cp.addEventListener('input', () => { tx.value = cp.value; set(cp.value, false); });
    tx.addEventListener('input', () => { if (/^#[0-9a-f]{6}$/i.test(tx.value)) cp.value = tx.value; set(tx.value.trim(), false); });
  }
  else if (T === 'icon') {
    wrap.innerHTML = `${lbl}<div class="icon-pick">${HOME_ICONS.map(n => `<button type="button" data-n="${n}" class="${val === n ? 'on' : ''}" aria-label="${n}"><svg class="ic" viewBox="0 0 48 48" style="stroke-width:1.6"><use href="#i-${n}"/></svg></button>`).join('')}</div>${hint}`;
    $('.icon-pick', wrap).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', wrap).forEach(x => x.classList.toggle('on', x === b)); set(b.dataset.n, false); });
  }
  else if (T === 'lines') {
    const arr = Array.isArray(val) ? val : [];
    wrap.innerHTML = `${lbl}<textarea class="ta" id="${id}" rows="${f.rows || Math.min(10, Math.max(3, arr.length + 1))}"${ph}>${esc(arr.join('\n'))}</textarea>${hint || '<div class="hint">Her satıra bir madde yazın.</div>'}`;
    $('textarea', wrap).addEventListener('input', e => set(e.target.value.split('\n').map(s => s.trim()).filter(Boolean), false));
  }
  else if (T === 'image') {
    const draw = () => {
      const v = get();
      wrap.innerHTML = `${lbl}<div class="img1"><div class="pv${v ? ' has' : ''}" style="${v ? `background-image:url('${esc(small(v))}')` : ''}">${v ? '' : ic('image')}</div>
        <div class="acts"><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-navy btn-sm" data-a="up">${ic('upload')}Yükle</button><button type="button" class="btn btn-light btn-sm" data-a="lib">${ic('image')}Kütüphane</button>${v ? `<button type="button" class="btn btn-danger btn-sm" data-a="rm">${ic('trash')}Kaldır</button>` : ''}</div>
        ${v ? `<small>${esc(v)}</small>` : `<small>${esc(f.ph || 'Görsel seçilmedi')}</small>`}</div></div>${hint}`;
    };
    draw();
    wrap.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      try {
        if (a === 'up') { const u = await uploadFiles(await chooseFiles(false)); if (u[0]) { set(u[0], false); draw(); } }
        if (a === 'lib') { const u = await pickMedia(false); if (u[0]) { set(u[0], false); draw(); } }
        if (a === 'rm') { set('', false); draw(); }
      } catch (err) { toast(err.message, true); }
    });
    dropZone(wrap, async fl => { const u = await uploadFiles(fl); if (u[0]) { set(u[0], false); draw(); } });
  }
  else if (T === 'images') {
    if (!Array.isArray(val)) setP(obj, f.k, []);
    const arr = get();
    wrap.innerHTML = `${lbl}<div class="gallery"></div>${hint || '<div class="hint">İlk görsel kapak fotoğrafıdır. Sırayı değiştirmek için sürükleyip bırakın.</div>'}`;
    const g = $('.gallery', wrap);
    const draw = () => {
      g.innerHTML = arr.map((u, i) => `<div class="g-it" draggable="true" data-i="${i}"><img src="${esc(small(u))}" alt="" loading="lazy">${i === 0 ? '<span class="cov">Kapak</span>' : ''}
        <div class="ga">${i ? `<button type="button" data-a="cover" title="Kapak yap">${ic('star')}</button><button type="button" data-a="left" title="Sola taşı">${ic('left')}</button>` : ''}${i < arr.length - 1 ? `<button type="button" data-a="right" title="Sağa taşı">${ic('right')}</button>` : ''}<button type="button" data-a="del" title="Kaldır">${ic('trash')}</button></div></div>`).join('')
        + `<button type="button" class="g-add" data-a="up">${ic('upload')}Fotoğraf yükle<small style="font-weight:400">veya buraya sürükleyin</small></button><button type="button" class="g-add" data-a="lib">${ic('image')}Kütüphaneden seç</button>`;
    };
    draw();
    const changed = () => { ctx.change(); draw(); };
    g.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, i = +b.closest('[data-i]')?.dataset.i;
      try {
        if (a === 'up') { arr.push(...await uploadFiles(await chooseFiles(true))); changed(); }
        if (a === 'lib') { arr.push(...(await pickMedia(true)).filter(u => !arr.includes(u))); changed(); }
        if (a === 'del') { arr.splice(i, 1); changed(); }
        if (a === 'cover') { arr.unshift(...arr.splice(i, 1)); changed(); }
        if (a === 'left') { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; changed(); }
        if (a === 'right') { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; changed(); }
      } catch (err) { toast(err.message, true); }
    });
    let from = null;
    g.addEventListener('dragstart', e => { const it = e.target.closest('.g-it'); if (!it) return; from = +it.dataset.i; it.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'x'); });
    g.addEventListener('dragend', () => { from = null; $$('.g-it', g).forEach(x => x.classList.remove('drag', 'over')); });
    g.addEventListener('dragover', e => {
      const it = e.target.closest('.g-it, .g-add');
      if (from !== null && e.target.closest('.g-it')) { e.preventDefault(); $$('.g-it', g).forEach(x => x.classList.toggle('over', x === e.target.closest('.g-it'))); }
      else if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); it && it.classList.add('over'); }
    });
    g.addEventListener('drop', async e => {
      e.preventDefault();
      if (from !== null) { const to = +(e.target.closest('.g-it')?.dataset.i ?? from); const [m] = arr.splice(from, 1); arr.splice(to, 0, m); from = null; changed(); return; }
      if (e.dataTransfer.files.length) { try { arr.push(...await uploadFiles(e.dataTransfer.files)); changed(); } catch (err) { toast(err.message, true); } }
    });
  }
  else if (T === 'coords') {
    const lat = () => getP(obj, f.lat), lng = () => getP(obj, f.lng);
    wrap.innerHTML = `${lbl}<div class="fgrid" style="gap:10px">
      <div class="fld w2"><input class="inp" data-p placeholder="Koordinat yapıştırın: 38.7205, 35.4826"></div>
      <div class="fld w4" style="display:flex;gap:10px"><div class="inp-g" style="flex:1"><input class="inp" type="number" step="any" data-lat value="${esc(lat() ?? '')}"><span>Enlem</span></div><div class="inp-g" style="flex:1"><input class="inp" type="number" step="any" data-lng value="${esc(lng() ?? '')}"><span>Boylam</span></div></div>
    </div><div class="map-prev"><iframe title="Harita önizleme" loading="lazy"></iframe></div>
    <div class="hint">Google Haritalar'da konuma sağ tıklayıp ilk satırdaki koordinatı kopyalayın ve yukarıdaki kutuya yapıştırın.</div>`;
    const fr = $('iframe', wrap); let t;
    const upd = () => { clearTimeout(t); t = setTimeout(() => { const a = +lat(), b = +lng(); fr.src = a && b ? `https://www.openstreetmap.org/export/embed.html?bbox=${b - .01},${a - .006},${b + .01},${a + .006}&layer=mapnik&marker=${a},${b}` : 'about:blank'; }, 500); };
    $('[data-lat]', wrap).addEventListener('input', e => { setP(obj, f.lat, e.target.value === '' ? '' : +e.target.value); ctx.change(); upd(); });
    $('[data-lng]', wrap).addEventListener('input', e => { setP(obj, f.lng, e.target.value === '' ? '' : +e.target.value); ctx.change(); upd(); });
    $('[data-p]', wrap).addEventListener('input', e => {
      const m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/); if (!m) return;
      setP(obj, f.lat, +m[1]); setP(obj, f.lng, +m[2]); $('[data-lat]', wrap).value = m[1]; $('[data-lng]', wrap).value = m[2]; ctx.change(); upd(); e.target.value = '';
      toast('Koordinat alındı.');
    });
    upd();
  }
  else if (T === 'list') {
    if (!Array.isArray(val)) setP(obj, f.k, []);
    const arr = get();
    wrap.innerHTML = `${f.l ? `<div class="lbl">${esc(f.l)} <span style="color:var(--muted);font-weight:500">(${arr.length})</span></div>` : ''}<div class="rep${f.flat ? ' flat' : ''}"></div>${hint}`;
    const box = $('.rep', wrap), cnt = f.l ? $('.lbl span', wrap) : null;
    const title = (it, i) => (f.title ? f.title(it, i) : '') || `${f.item || 'Öğe'} ${i + 1}`;
    const ctrls = i => f.fixed ? '' : `<button type="button" class="icon-btn" data-r="up" title="Yukarı" ${i ? '' : 'disabled'}>${ic('up')}</button><button type="button" class="icon-btn" data-r="down" title="Aşağı" ${i < arr.length - 1 ? '' : 'disabled'}>${ic('down')}</button><button type="button" class="icon-btn del" data-r="del" title="Sil">${ic('trash')}</button>`;
    const draw = open => {
      box.innerHTML = '';
      arr.forEach((item, i) => {
        if (item == null || typeof item !== 'object') arr[i] = item = {};
        const it = document.createElement('div'); it.dataset.i = i;
        if (f.flat) {
          it.className = 'rep-it';
          it.appendChild(block(f.f, item, ctx));
          it.insertAdjacentHTML('beforeend', `<div style="display:flex;flex-shrink:0">${ctrls(i)}</div>`);
        } else {
          it.className = 'rep-it' + (i === open || f.open ? '' : ' closed');
          const th = f.thumb ? f.thumb(item) : null;
          it.innerHTML = `<div class="rep-h"><span class="i">${i + 1}</span>${f.thumb ? `<span class="th" style="${th ? `background-image:url('${esc(small(th))}')` : ''}"></span>` : ''}<span class="t">${esc(title(item, i))}</span>${ctrls(i)}${ic('down', 'chev')}</div>`;
          const body = document.createElement('div'); body.className = 'rep-b';
          body.appendChild(block(f.f, item, { ...ctx, change: () => { ctx.change(); $('.t', it).textContent = title(item, i); if (f.thumb) { const t2 = f.thumb(item); $('.th', it).style.backgroundImage = t2 ? `url('${small(t2)}')` : ''; } } }));
          it.appendChild(body);
        }
        box.appendChild(it);
      });
      if (!f.fixed) box.insertAdjacentHTML('beforeend', `<button type="button" class="btn btn-light btn-sm rep-add" data-r="add">${ic('plus')}${esc(f.add || 'Yeni ekle')}</button>`);
      if (cnt) cnt.textContent = `(${arr.length})`;
    };
    draw(-1);
    box.addEventListener('click', async e => {
      const b = e.target.closest('[data-r]');
      if (!b) { const hd = e.target.closest('.rep-h'); if (hd && hd.parentElement.parentElement === box) hd.parentElement.classList.toggle('closed'); return; }
      const itEl = b.closest('.rep-it'); if (itEl && itEl.parentElement !== box && b.dataset.r !== 'add') return;
      if (b.dataset.r === 'add' && b.parentElement !== box) return;
      e.stopPropagation();
      const i = itEl ? +itEl.dataset.i : -1, a = b.dataset.r;
      if (a === 'up') { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; ctx.change(); draw(i - 1); }
      if (a === 'down') { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; ctx.change(); draw(i + 1); }
      if (a === 'del') {
        const warn = f.delWarn ? f.delWarn(arr[i]) : '';
        if (await ask(warn || `“${esc(title(arr[i], i))}” silinsin mi?`, { ok: 'Sil' })) { arr.splice(i, 1); ctx.change(); draw(-1); }
      }
      if (a === 'add') { arr.push(f.new ? f.new(arr) : {}); ctx.change(); draw(arr.length - 1); const last = box.children[arr.length - 1]; last && last.scrollIntoView({ behavior: 'smooth', block: 'center' }); const fi = last && $('input,textarea', last); fi && setTimeout(() => fi.focus(), 300); }
    });
  }
  return wrap;
}

/* ---------- Bölümlü düzenleyici (kaydet çubuğu ile) ---------- */
function editor(c, { intro = '', help = '', sections, get, save, after }) {
  let work = clone(get());
  const render = () => {
    c.innerHTML = '';
    if (intro) c.appendChild(h(`<div class="page-intro"><p>${intro}</p></div>`));
    const bar = h(`<div class="savebar"><span class="st">Tüm değişiklikler kaydedildi</span><div class="r"><button class="btn btn-ghost btn-sm" data-revert disabled>${ic('undo')}Geri al</button><button class="btn btn-red btn-sm" data-save>${ic('save')}Kaydet <span class="kbd" style="background:rgba(255,255,255,.2);border:0;color:#fff">Ctrl+S</span></button></div></div>`);
    c.appendChild(bar);
    if (help) c.appendChild(h(`<div class="help">${help}</div>`));
    if (sections.length > 2) c.appendChild(h(`<div class="chips">${sections.map((s, i) => `<button class="chip" data-go="${i}">${esc(s.title)}</button>`).join('')}</div>`));
    const ctx = { change: () => setDirty(true) };
    sections.forEach((s, i) => {
      const card = h(`<div class="card${s.collapsed ? ' collapsible collapsed' : ''}" id="sec${i}"><div class="card-h">${s.icon ? `<span class="num">${ic(s.icon)}</span>` : ''}<div><h2>${esc(s.title)}</h2>${s.desc ? `<p>${s.desc}</p>` : ''}</div>${s.collapsed ? `<span class="r">${ic('down', 'chev')}</span>` : ''}</div><div class="card-b"></div></div>`);
      $('.card-b', card).appendChild(block(s.fields, work, ctx));
      if (s.collapsed) $('.card-h', card).onclick = () => card.classList.toggle('collapsed');
      c.appendChild(card);
    });
    $$('[data-go]', c).forEach(b => b.onclick = () => { const el = $('#sec' + b.dataset.go, c); el.classList.remove('collapsed'); scrollTo({ top: el.getBoundingClientRect().top + scrollY - 150, behavior: 'smooth' }); });
    $('[data-revert]', bar).onclick = async () => { if (await ask('Kaydedilmemiş değişiklikler geri alınsın mı?', { ok: 'Geri al' })) { work = clone(get()); setDirty(false); render(); } };
    $('[data-save]', bar).onclick = () => doSave();
    after && after(c, work, () => { const y = scrollY; render(); setDirty(true); scrollTo(0, y); });
  };
  const doSave = async () => {
    const btn = $('[data-save]', c);
    await withBtn(btn, async () => {
      // 'reload': sunucu veriyi değiştirdiyse (ör. logo yazısı yeni adı aldı) form güncel haliyle yenilenir
      if (await save(work) === 'reload') { work = clone(get()); const y = scrollY; render(); scrollTo(0, y); }
      setDirty(false); buildLinks(); toast('Değişiklikler kaydedildi.');
    });
  };
  currentSave = () => doSave().catch(() => {});
  render();
}
const putSettings = async s => { const r = await api('PUT', '/api/admin/settings', s); DATA.settings = r.data; };
const putContent = async cn => { const r = await api('PUT', '/api/admin/content', cn); DATA.content = r.data; };
const putLocations = async l => { const r = await api('PUT', '/api/admin/locations', l); DATA.locations = r.data; };
/* İçeriğin bir bölümünü düzenleyen kısayol */
const contentPart = key => ({ get: () => ({ [key]: DATA.content[key] || {} }), save: async w => putContent({ ...DATA.content, [key]: w[key] }) });

/* ================= SAYFALAR ================= */
const ROUTES = {};
const T_LABEL = k => (S().types || []).find(t => t.key === k)?.label || k;
const D_LABEL = k => (S().statuses || []).find(t => t.key === k)?.label || k;
const isLand = k => !!(S().types || []).find(t => t.key === k)?.isLand;
const CUR = () => S().currency || 'TL';
const MSG_T = { iletisim: 'İletişim Formu', ilan: 'İlan Mesajı', video: 'Video Tur Talebi', degerleme: 'Değerleme Talebi' };

/* ---------- GÖSTERGE PANELİ ---------- */
ROUTES.panel = async c => {
  setHead('Gösterge Paneli');
  try { await loadData(); updateBadge(); } catch {}
  const L = DATA.listings, act = L.filter(l => l.active !== false), st = S().statuses || [];
  const recentL = [...L].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 6);
  const msgs = DATA.messages.slice(0, 6);
  c.innerHTML = `
  <div class="page-intro"><p>Hoş geldiniz! Buradan <b>${esc(S().siteName)}</b> sitesindeki her şeyi yönetebilirsiniz: ilanlar, sayfa metinleri, menüler, renkler ve daha fazlası.</p></div>
  <div class="stats">
    <a class="stat" href="#/ilanlar"><span class="ico">${ic('house')}</span><div><b>${act.length}</b><span>Yayındaki ilan (toplam ${L.length})</span></div></a>
    ${st.slice(0, 2).map((s, i) => `<a class="stat" href="#/ilanlar?d=${esc(s.key)}"><span class="ico ${i ? 'b' : 'r'}">${ic('tag')}</span><div><b>${act.filter(l => l.d === s.key).length}</b><span>${esc(s.label)} ilan</span></div></a>`).join('')}
    <a class="stat" href="#/mesajlar"><span class="ico g">${ic('inbox')}</span><div><b>${unread()}</b><span>Okunmamış mesaj (toplam ${DATA.messages.length})</span></div></a>
  </div>
  <div class="dash">
    <div>
      <div class="card"><div class="card-h"><div><h2>Son Mesajlar</h2><p>İletişim ve ilan formlarından gelen talepler</p></div><div class="r"><a class="btn btn-light btn-sm" href="#/mesajlar">Tümü</a></div></div>
        <ul class="mini-list">${msgs.length ? msgs.map(m => `<li><a href="#/mesajlar" style="display:flex;gap:14px;align-items:center;flex:1;min-width:0"><span class="badge" style="margin:0;${m.read ? 'background:var(--soft);color:var(--muted)' : ''}">${m.read ? '✓' : 'Yeni'}</span><div class="mt"><b>${esc(m.name)} · <span style="font-weight:500;color:var(--muted)">${esc(MSG_T[m.type] || m.type)}</span></b><small>${esc(m.message.slice(0, 90))}</small></div></a><small style="color:var(--muted);white-space:nowrap">${ago(m.date)}</small></li>`).join('') : `<li><div class="empty" style="padding:30px;width:100%">${ic('inbox')}<p>Henüz mesaj yok.</p></div></li>`}</ul>
      </div>
      <div class="card"><div class="card-h"><div><h2>Son Eklenen İlanlar</h2></div><div class="r"><a class="btn btn-red btn-sm" href="#/ilanlar/yeni">${ic('plus')}Yeni İlan</a></div></div>
        <ul class="mini-list">${recentL.map(l => `<li><a href="#/ilanlar/${l.id}" style="display:flex;gap:14px;align-items:center;flex:1;min-width:0"><img class="thumb" src="${esc(small((l.imgs || [])[0] || ''))}" alt=""><div class="mt"><b>${esc(l.title)}</b><small>#${l.id} · ${esc(l.ilce)} · ${fmt(l.price)} ${CUR()}</small></div></a><span class="pill ${l.d === 'satilik' ? 'sat' : 'kir'}">${esc(D_LABEL(l.d))}</span></li>`).join('')}</ul>
      </div>
    </div>
    <div>
      <div class="card"><div class="card-h"><div><h2>Hızlı İşlemler</h2></div></div>
        <div class="quick">
          <a href="#/ilanlar/yeni">${ic('plus')}Yeni ilan ekle</a>
          <a href="#/yazilar/yeni">${ic('doc')}Yeni yazı yaz</a>
          <a href="#/anasayfa">${ic('home')}Anasayfayı düzenle</a>
          <a href="#/tema">${ic('palette')}Renkleri değiştir</a>
          <a href="#/genel">${ic('phone')}İletişim bilgileri</a>
          <a href="#/medya">${ic('image')}Görsel yükle</a>
          <a href="#/menu">${ic('menu')}Menüyü düzenle</a>
          <a href="#/yedek">${ic('download')}Yedek al</a>
        </div>
      </div>
      <div class="card"><div class="card-h"><div><h2>Site Özeti</h2></div></div>
        <ul class="mini-list">
          <li><div class="mt"><b>Blog yazısı</b></div><b>${DATA.posts.length}</b></li>
          <li><div class="mt"><b>Danışman</b></div><b>${DATA.agents.length}</b></li>
          <li><div class="mt"><b>İlçe / mahalle</b></div><b>${DATA.locations.length} / ${DATA.locations.reduce((a, l) => a + (l.neighborhoods || []).length, 0)}</b></li>
          <li><div class="mt"><b>Öne çıkan ilan</b></div><b>${L.filter(l => l.featured).length}</b></li>
          <li><div class="mt"><b>Taslak (yayında olmayan) ilan</b></div><b>${L.length - act.length}</b></li>
        </ul>
      </div>
    </div>
  </div>`;
};

/* ---------- MESAJLAR ---------- */
ROUTES.mesajlar = async c => {
  setHead('Mesajlar', ['Genel']);
  c.innerHTML = '<div class="loader"><i></i></div>';
  try { await loadData(); updateBadge(); } catch {}
  let filter = 'all', q = '', open = null;
  const draw = () => {
    const all = DATA.messages;
    const list = all.filter(m => (filter === 'all' || (filter === 'unread' ? !m.read : m.type === filter)) && (!q || norm([m.name, m.phone, m.email, m.message, m.listingTitle, m.listingId].join(' ')).includes(norm(q))));
    const types = Object.keys(MSG_T).filter(t => all.some(m => m.type === t));
    c.innerHTML = `
    <div class="page-intro"><p>Sitedeki iletişim formu, ilan “Mesaj Gönder” penceresi ve video tur talepleri buraya düşer.</p>
      <div style="display:flex;gap:8px"><button class="btn btn-light btn-sm" id="mRefresh">${ic('undo')}Yenile</button><button class="btn btn-navy btn-sm" id="mAll" ${unread() ? '' : 'disabled'}>${ic('check')}Tümünü okundu yap</button></div></div>
    <div class="chips">
      <button class="chip${filter === 'all' ? ' on' : ''}" data-f="all">Tümü <span class="n">${all.length}</span></button>
      <button class="chip${filter === 'unread' ? ' on' : ''}" data-f="unread">Okunmamış <span class="n">${unread()}</span></button>
      ${types.map(t => `<button class="chip${filter === t ? ' on' : ''}" data-f="${t}">${MSG_T[t]} <span class="n">${all.filter(m => m.type === t).length}</span></button>`).join('')}
    </div>
    <div class="card"><div class="tbl-tools"><div class="search grow">${ic('search')}<input class="inp" id="mq" placeholder="İsim, telefon, mesaj veya ilan no ara…" value="${esc(q)}"></div></div>
      <div id="mList">${list.length ? list.map(m => `
        <div class="msg${m.read ? '' : ' unread'}" data-id="${m.id}">
          <span class="dot"></span>
          <div style="min-width:0"><div class="mh"><b>${esc(m.name)}</b><span class="pill gray">${esc(MSG_T[m.type] || m.type)}</span>${m.listingId ? `<span class="pill kir">İlan #${m.listingId}</span>` : ''}</div>
            ${open === m.id ? '' : `<div class="prev">${esc(m.message)}</div>`}</div>
          <time title="${esc(new Date(m.date).toLocaleString('tr-TR'))}">${ago(m.date)}</time>
          ${open === m.id ? `<div class="msg-d">
            <div class="meta">
              ${m.phone ? `<a href="${telHref(m.phone)}">${ic('phone')} ${esc(m.phone)}</a><a href="${waHref(m.phone)}" target="_blank" rel="noopener">${ic('wa', 'f')} WhatsApp</a>` : ''}
              ${m.email ? `<a href="mailto:${esc(m.email)}">${ic('mail')} ${esc(m.email)}</a>` : ''}
              ${m.listingId ? `<a href="/#/ilan/${m.listingId}" target="_blank" rel="noopener">${ic('ext')} ${esc(m.listingTitle || 'İlanı gör')}</a><a href="#/ilanlar/${m.listingId}">${ic('edit')} İlanı düzenle</a>` : ''}
              <span style="color:var(--muted)">${esc(new Date(m.date).toLocaleString('tr-TR'))}</span>
            </div>
            <div class="body">${esc(m.message)}</div>
            <div class="row"><button class="btn btn-light btn-sm" data-unread>${ic('mail')}Okunmadı işaretle</button><button class="btn btn-danger btn-sm" data-del>${ic('trash')}Sil</button></div>
          </div>` : ''}
        </div>`).join('') : `<div class="empty">${ic('inbox')}<p>${all.length ? 'Bu filtreye uygun mesaj yok.' : 'Henüz mesaj gelmedi.'}</p></div>`}</div>
    </div>`;
    $$('[data-f]', c).forEach(b => b.onclick = () => { filter = b.dataset.f; draw(); });
    const mq = $('#mq'); mq.oninput = () => { q = mq.value; const p = mq.selectionStart; draw(); const n = $('#mq'); n.focus(); n.setSelectionRange(p, p); };
    $('#mRefresh').onclick = async () => { await loadData(); updateBadge(); draw(); toast('Mesajlar yenilendi.'); };
    $('#mAll').onclick = async () => { await api('POST', '/api/admin/messages/read-all'); DATA.messages.forEach(m => m.read = true); updateBadge(); draw(); };
    $('#mList').onclick = async e => {
      const row = e.target.closest('.msg'); if (!row) return;
      const m = DATA.messages.find(x => x.id === row.dataset.id);
      if (e.target.closest('[data-del]')) { if (await ask('Bu mesaj kalıcı olarak silinsin mi?', { ok: 'Sil' })) { await api('DELETE', '/api/admin/messages/' + m.id); DATA.messages = DATA.messages.filter(x => x !== m); open = null; updateBadge(); draw(); toast('Mesaj silindi.'); } return; }
      if (e.target.closest('[data-unread]')) { await api('PATCH', '/api/admin/messages/' + m.id, { read: false }); m.read = false; open = null; updateBadge(); draw(); return; }
      if (e.target.closest('.msg-d')) return;
      open = open === m.id ? null : m.id;
      if (open && !m.read) { m.read = true; updateBadge(); api('PATCH', '/api/admin/messages/' + m.id, { read: true }).catch(() => {}); }
      draw();
    };
  };
  draw();
};

/* ---------- İLANLAR ---------- */
ROUTES.ilanlar = (c, id) => id ? listingEdit(c, id) : listingList(c);
function listingList(c) {
  setHead('İlanlar', ['İçerik'], '/#/ilanlar');
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const F = { q: '', d: qs.get('d') || '', t: '', ilce: '', act: '', sort: 'new', p: 1 };
  const PER = 20;
  const draw = () => {
    let list = DATA.listings.filter(l => (!F.d || l.d === F.d) && (!F.t || l.t === F.t) && (!F.ilce || l.ilce === F.ilce)
      && (!F.act || (F.act === 'on' ? l.active !== false : F.act === 'off' ? l.active === false : !!l.featured))
      && (!F.q || norm([l.id, l.title, l.ilce, l.mah, l.sub].join(' ')).includes(norm(F.q))));
    list.sort({ new: (a, b) => String(b.date).localeCompare(String(a.date)), old: (a, b) => String(a.date).localeCompare(String(b.date)), pd: (a, b) => b.price - a.price, pa: (a, b) => a.price - b.price, id: (a, b) => b.id - a.id }[F.sort]);
    const pages = Math.max(1, Math.ceil(list.length / PER)); F.p = Math.min(F.p, pages);
    const shown = list.slice((F.p - 1) * PER, F.p * PER);
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
    c.innerHTML = `
    <div class="page-intro"><p>Tüm satılık ve kiralık ilanlarınız. Yıldız ile anasayfada öne çıkarın, anahtar ile yayından kaldırın.</p><a class="btn btn-red" href="#/ilanlar/yeni">${ic('plus')}Yeni İlan Ekle</a></div>
    <div class="card">
      <div class="tbl-tools">
        <div class="search grow">${ic('search')}<input class="inp" id="lq" placeholder="İlan no, başlık, ilçe veya mahalle ara…" value="${esc(F.q)}"></div>
        <select class="sel" data-k="d">${opt('', 'Tüm durumlar', F.d)}${(S().statuses || []).map(s => opt(s.key, s.label, F.d)).join('')}</select>
        <select class="sel" data-k="t">${opt('', 'Tüm türler', F.t)}${(S().types || []).map(s => opt(s.key, s.label, F.t)).join('')}</select>
        <select class="sel" data-k="ilce">${opt('', 'Tüm ilçeler', F.ilce)}${DATA.locations.map(s => opt(s.name, s.name, F.ilce)).join('')}</select>
        <select class="sel" data-k="act">${opt('', 'Hepsi', F.act)}${opt('on', 'Yayında', F.act)}${opt('off', 'Yayında değil', F.act)}${opt('fav', 'Öne çıkanlar', F.act)}</select>
        <select class="sel" data-k="sort">${opt('new', 'En yeni', F.sort)}${opt('old', 'En eski', F.sort)}${opt('pd', 'Fiyat (yüksek)', F.sort)}${opt('pa', 'Fiyat (düşük)', F.sort)}${opt('id', 'İlan no', F.sort)}</select>
      </div>
      ${shown.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Görsel</th><th>İlan</th><th class="hide-sm">Durum</th><th class="hide-md">Fiyat</th><th class="hide-md">Tarih</th><th>Yayında</th><th title="Anasayfada öne çıkar">Öne Çıkan</th><th></th></tr></thead><tbody>
        ${shown.map(l => `<tr data-id="${l.id}">
          <td><a href="#/ilanlar/${l.id}"><img class="thumb" src="${esc(small((l.imgs || [])[0] || ''))}" alt="" loading="lazy"></a></td>
          <td><a class="ttl" href="#/ilanlar/${l.id}">${esc(l.title || '(başlıksız)')}</a><div class="sub">#${l.id} · ${esc(l.ilce)}${l.mah ? ' / ' + esc(l.mah) : ''} · ${fmt(l.m2)} m² · ${esc(l.sub || T_LABEL(l.t))}</div></td>
          <td class="hide-sm"><span class="pill ${l.d === (S().statuses || [])[0]?.key ? 'sat' : 'kir'}">${esc(D_LABEL(l.d))}</span><div class="sub" style="margin-top:4px">${esc(T_LABEL(l.t))}</div></td>
          <td class="hide-md" style="font-weight:700;white-space:nowrap">${fmt(l.price)} ${CUR()}</td>
          <td class="hide-md sub">${dateTR(l.date)}</td>
          <td><label class="sw" title="Yayında"><input type="checkbox" data-act ${l.active !== false ? 'checked' : ''}><i></i></label></td>
          <td><button class="star${l.featured ? ' on' : ''}" data-fav aria-label="Öne çıkar">${l.featured ? '★' : '☆'}</button></td>
          <td><div class="acts"><a class="icon-btn" href="/#/ilan/${l.id}" target="_blank" rel="noopener" title="Sitede gör">${ic('eye')}</a><a class="icon-btn" href="#/ilanlar/${l.id}" title="Düzenle">${ic('edit')}</a><button class="icon-btn" data-dup title="Kopyala">${ic('dup')}</button><button class="icon-btn del" data-del title="Sil">${ic('trash')}</button></div></td>
        </tr>`).join('')}</tbody></table></div>` : `<div class="empty">${ic('house')}<p>${DATA.listings.length ? 'Filtreye uygun ilan bulunamadı.' : 'Henüz ilan eklenmemiş.'}</p><a class="btn btn-red btn-sm" href="#/ilanlar/yeni">${ic('plus')}Yeni İlan</a></div>`}
      <div class="list-foot"><span>${list.length} ilan listeleniyor</span>${pages > 1 ? `<div class="pager" style="padding:0">${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === F.p ? 'on' : ''}" data-p="${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}</div>
    </div>`;
    const lq = $('#lq'); lq.oninput = () => { F.q = lq.value; F.p = 1; const p = lq.selectionStart; draw(); const n = $('#lq'); n.focus(); n.setSelectionRange(p, p); };
    $$('[data-k]', c).forEach(s => s.onchange = () => { F[s.dataset.k] = s.value; F.p = 1; draw(); });
    $$('[data-p]', c).forEach(b => b.onclick = () => { F.p = +b.dataset.p; draw(); });
    $$('tbody tr', c).forEach(tr => {
      const l = DATA.listings.find(x => x.id === +tr.dataset.id);
      const upd = async patch => { const r = await api('PUT', '/api/admin/listings/' + l.id, { ...l, ...patch }); Object.assign(l, r.item); };
      $('[data-act]', tr).onchange = async e => { try { await upd({ active: e.target.checked }); toast(e.target.checked ? 'İlan yayına alındı.' : 'İlan yayından kaldırıldı.'); } catch (err) { toast(err.message, true); e.target.checked = !e.target.checked; } };
      $('[data-fav]', tr).onclick = async () => { try { await upd({ featured: !l.featured }); draw(); toast(l.featured ? 'Anasayfada öne çıkarıldı.' : 'Öne çıkanlardan çıkarıldı.'); } catch (err) { toast(err.message, true); } };
      $('[data-dup]', tr).onclick = async () => {
        const copy = clone(l); delete copy.id; copy.title += ' (Kopya)'; copy.active = false; copy.featured = false; copy.date = today();
        try { const r = await api('POST', '/api/admin/listings', copy); DATA.listings.unshift(r.item); toast(`Kopya oluşturuldu (#${r.item.id}, yayında değil).`); location.hash = '#/ilanlar/' + r.item.id; } catch (err) { toast(err.message, true); }
      };
      $('[data-del]', tr).onclick = async () => {
        if (!await ask(`<b>#${l.id}</b> – ${esc(l.title)}<br><br>Bu ilan kalıcı olarak silinecek. Yalnızca gizlemek istiyorsanız “Yayında” anahtarını kapatın.`, { ok: 'Kalıcı olarak sil' })) return;
        try { await api('DELETE', '/api/admin/listings/' + l.id); DATA.listings = DATA.listings.filter(x => x !== l); draw(); toast('İlan silindi.'); } catch (err) { toast(err.message, true); }
      };
    });
  };
  draw();
}
function listingEdit(c, id) {
  const isNew = id === 'yeni';
  const src = isNew ? null : DATA.listings.find(l => l.id === +id);
  if (!isNew && !src) { setHead('İlan bulunamadı', [['İlanlar', '#/ilanlar']]); c.innerHTML = `<div class="card"><div class="empty">${ic('house')}<p>${esc(id)} numaralı ilan bulunamadı.</p><a class="btn btn-navy btn-sm" href="#/ilanlar">İlanlara dön</a></div></div>`; return; }
  const st = S().statuses || [], ty = S().types || [], O = S().options || {};
  const nextId = DATA.listings.reduce((m, l) => Math.max(m, +l.id || 0), 1000) + 1;
  const blank = { id: nextId, title: '', d: st[0]?.key || '', t: ty[0]?.key || '', sub: '', ilce: DATA.locations[0]?.name || '', mah: '', price: 0, m2: 0, net: 0, oda: '', kat: '', katlar: 0, yas: 0, isinma: '', durum: '', tapu: '', imar: '', emsal: '', ada: '', date: today(), lat: '', lng: '', ag: DATA.agents[0]?.id || '', imgs: [], head: '', desc: '', feats: [], ozel: [], video: '', active: true, featured: false };
  setHead(isNew ? 'Yeni İlan' : `İlan #${src.id}`, [['İlanlar', '#/ilanlar']], isNew ? '/#/ilanlar' : `/#/ilan/${src.id}`);
  const land = o => isLand(o.t), notLand = o => !isLand(o.t);
  editor(c, {
    intro: isNew ? 'Yeni ilan bilgilerini doldurun ve kaydedin. Kaydetmeden önce “Yayında” anahtarıyla görünürlüğü seçebilirsiniz.' : `<a href="/#/ilan/${src.id}" target="_blank" rel="noopener" style="color:var(--navy2);font-weight:600">${ic('ext')} Bu ilanı sitede görüntüle</a>`,
    get: () => isNew ? blank : src,
    sections: [
      { title: 'Temel Bilgiler', icon: 'house', fields: [
        { k: 'title', l: 'İlan başlığı', req: true, ph: "Örn: Talas Mevlana'da Havuzlu Satılık 4+1 Villa", max: 160 },
        { k: 'id', l: 'İlan No', t: 'number', w: 3, step: 1, h: 'Sitede ve linkte görünen numara.' },
        { k: 'd', l: 'Emlak durumu', t: 'select', w: 3, o: st.map(s => [s.key, s.label]) },
        { k: 't', l: 'Emlak türü', t: 'select', w: 3, o: ty.map(s => [s.key, s.label]), re: true },
        { k: 'sub', l: 'Alt tür / etiket', t: 'datalist', w: 3, o: ['Daire', 'Dubleks', 'Villa', 'Müstakil Ev', 'Rezidans', 'Ofis', 'Dükkan', 'Depo', 'Tarla', 'Konut İmarlı', 'Ticari Arsa', 'Bağ-Bahçe'], h: 'Kart üzerindeki kırmızı etikette görünür.' },
        { k: 'price', l: 'Fiyat', t: 'money', w: 3, suf: CUR() },
        { k: 'date', l: 'İlan tarihi', t: 'date', w: 3 },
        { k: 'ag', l: 'Danışman', t: 'select', w: 3, o: DATA.agents.map(a => [a.id, a.name]), h: '<a href="#/danismanlar">Danışmanları düzenle</a>' },
        { k: 'active', l: 'Görünürlük', t: 'check', w: 3, text: 'Sitede yayında' },
        { k: 'featured', l: 'Anasayfa', t: 'check', w: 3, text: 'Öne çıkan ilanlarda göster' }
      ] },
      { title: 'Konum', icon: 'pin', fields: [
        { k: 'ilce', l: 'İlçe', t: 'select', w: 2, o: DATA.locations.map(l => l.name), re: true, onSet: (v, o) => { const n = DATA.locations.find(l => l.name === v)?.neighborhoods || []; if (!n.includes(o.mah)) o.mah = n[0] || ''; } },
        { k: 'mah', l: 'Mahalle', t: 'select', w: 2, empty: 'Seçiniz', o: o => DATA.locations.find(l => l.name === o.ilce)?.neighborhoods || [], h: 'Listede yoksa <a href="#/konumlar">İl / İlçe / Mahalle</a> sayfasından ekleyin.' },
        { t: 'coords', l: 'Harita konumu', lat: 'lat', lng: 'lng' }
      ] },
      { title: 'Özellikler', icon: 'list', fields: [
        { k: 'm2', l: 'Brüt alan', t: 'number', w: 3, suf: 'm²', min: 0 },
        { k: 'net', l: 'Net alan', t: 'number', w: 3, suf: 'm²', min: 0, show: notLand },
        { k: 'oda', l: 'Oda sayısı', t: 'datalist', w: 3, o: O.oda || [], show: notLand },
        { k: 'kat', l: 'Bulunduğu kat', t: 'text', w: 3, ph: 'Örn: 3. Kat', show: notLand },
        { k: 'katlar', l: 'Binadaki kat sayısı', t: 'number', w: 3, min: 0, show: notLand },
        { k: 'yas', l: 'Bina yaşı', t: 'number', w: 3, min: 0, h: '0 = Sıfır bina', show: notLand },
        { k: 'isinma', l: 'Isınma', t: 'datalist', w: 3, o: O.isinma || [], show: notLand },
        { k: 'durum', l: 'Emlağın durumu', t: 'datalist', w: 3, o: O.durum || [], show: notLand },
        { k: 'imar', l: 'İmar durumu', t: 'datalist', w: 3, o: O.imar || [], show: land },
        { k: 'emsal', l: 'Emsal', t: 'text', w: 3, ph: 'Örn: 1.20', show: land },
        { k: 'ada', l: 'Ada / Parsel', t: 'text', w: 3, ph: 'Örn: 221 / 7', show: land },
        { k: 'tapu', l: 'Tapu durumu', t: 'datalist', w: 3, o: O.tapu || [] }
      ] },
      { title: 'Fotoğraflar', icon: 'image', desc: 'Büyük fotoğraflar yüklenirken otomatik olarak küçültülür.', fields: [{ k: 'imgs', t: 'images' }] },
      { title: 'Açıklama', icon: 'doc', fields: [
        { k: 'head', l: 'Açıklama başlığı', ph: 'Açıklamanın en üstünde büyük harfle görünür' },
        { k: 'desc', l: 'Detaylı açıklama (isteğe bağlı)', t: 'md', rows: 6 },
        { k: 'feats', l: 'Öne çıkan özellikler (✅)', t: 'lines', w: 2 },
        { k: 'ozel', l: 'Ek özellikler (✔)', t: 'lines', w: 2 }
      ] },
      { title: 'Video', icon: 'eye', fields: [{ k: 'video', l: 'Video bağlantısı', t: 'url', ph: 'https://www.youtube.com/watch?v=…', h: 'YouTube bağlantısı yapıştırın. Boş bırakılırsa ziyaretçi “video tur talep et” butonu görür.' }] }
    ],
    save: async w => {
      if (!String(w.title || '').trim()) throw new Error('İlan başlığı boş olamaz.');
      if (isNew) { const r = await api('POST', '/api/admin/listings', w); DATA.listings.unshift(r.item); setDirty(false); history.replaceState(null, '', '#/ilanlar/' + r.item.id); lastHash = location.hash; route(); }
      else { const r = await api('PUT', '/api/admin/listings/' + src.id, w); Object.assign(src, r.item); Object.keys(src).forEach(k => { if (!(k in r.item)) delete src[k]; }); if (r.item.id !== +id) { setDirty(false); history.replaceState(null, '', '#/ilanlar/' + r.item.id); lastHash = location.hash; route(); } }
    }
  });
  if (isNew) setDirty(true);
}

/* ---------- YAZILAR ---------- */
ROUTES.yazilar = (c, id) => id ? postEdit(c, id) : postList(c);
function postList(c) {
  setHead('Sektörden (Blog)', ['İçerik'], '/#/sektorden');
  const draw = () => {
    const list = [...DATA.posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    c.innerHTML = `
    <div class="page-intro"><p>“Sektörden” sayfasında ve anasayfadaki haber kaydırıcısında görünen yazılar.</p><a class="btn btn-red" href="#/yazilar/yeni">${ic('plus')}Yeni Yazı</a></div>
    <div class="card">${list.length ? `<table class="tbl"><thead><tr><th>Görsel</th><th>Başlık</th><th class="hide-sm">Tarih</th><th>Yayında</th><th></th></tr></thead><tbody>
      ${list.map(p => `<tr data-id="${p.id}"><td><a href="#/yazilar/${p.id}"><img class="thumb" src="${esc(small(p.img || ''))}" alt=""></a></td>
        <td><a class="ttl" href="#/yazilar/${p.id}">${esc(p.title)}</a><div class="sub">${esc(p.ex || '')}</div></td>
        <td class="hide-sm sub">${dateTR(p.date)}</td>
        <td><label class="sw"><input type="checkbox" data-pub ${p.published !== false ? 'checked' : ''}><i></i></label></td>
        <td><div class="acts"><a class="icon-btn" href="/#/sektorden/${esc(p.slug)}" target="_blank" rel="noopener" title="Sitede gör">${ic('eye')}</a><a class="icon-btn" href="#/yazilar/${p.id}" title="Düzenle">${ic('edit')}</a><button class="icon-btn del" data-del title="Sil">${ic('trash')}</button></div></td></tr>`).join('')}
    </tbody></table>` : `<div class="empty">${ic('doc')}<p>Henüz yazı yok.</p><a class="btn btn-red btn-sm" href="#/yazilar/yeni">${ic('plus')}İlk yazıyı yaz</a></div>`}</div>`;
    $$('tbody tr', c).forEach(tr => {
      const p = DATA.posts.find(x => x.id === +tr.dataset.id);
      $('[data-pub]', tr).onchange = async e => { try { const r = await api('PUT', '/api/admin/posts/' + p.id, { ...p, published: e.target.checked }); Object.assign(p, r.item); toast(p.published ? 'Yazı yayında.' : 'Yazı gizlendi.'); } catch (err) { toast(err.message, true); } };
      $('[data-del]', tr).onclick = async () => { if (!await ask(`“${esc(p.title)}” yazısı kalıcı olarak silinsin mi?`, { ok: 'Sil' })) return; await api('DELETE', '/api/admin/posts/' + p.id); DATA.posts = DATA.posts.filter(x => x !== p); buildLinks(); draw(); toast('Yazı silindi.'); };
    });
  };
  draw();
}
function postEdit(c, id) {
  const isNew = id === 'yeni', src = isNew ? null : DATA.posts.find(p => p.id === +id);
  if (!isNew && !src) { c.innerHTML = `<div class="card"><div class="empty"><p>Yazı bulunamadı.</p><a class="btn btn-navy btn-sm" href="#/yazilar">Yazılara dön</a></div></div>`; return; }
  setHead(isNew ? 'Yeni Yazı' : src.title, [['Sektörden', '#/yazilar']], isNew ? '/#/sektorden' : `/#/sektorden/${src.slug}`);
  editor(c, {
    get: () => isNew ? { title: '', slug: '', date: today(), published: true, img: '', ex: '', body: '' } : src,
    sections: [
      { title: 'Yazı Bilgileri', icon: 'doc', fields: [
        { k: 'title', l: 'Başlık', req: true },
        { k: 'slug', l: 'Bağlantı (slug)', w: 2, ph: 'Boş bırakılırsa başlıktan oluşturulur', h: 'Adres: <code>/#/sektorden/<b>slug</b></code>. Değiştirirseniz eski bağlantılar çalışmaz.' },
        { k: 'date', l: 'Tarih', t: 'date', w: 4 },
        { k: 'published', l: 'Durum', t: 'check', w: 2, text: 'Yayında' },
        { k: 'img', l: 'Kapak görseli', t: 'image' },
        { k: 'ex', l: 'Kısa özet', t: 'textarea', rows: 2, h: 'Listelerde ve anasayfa kaydırıcısında görünür.' }
      ] },
      { title: 'İçerik', icon: 'edit', fields: [{ k: 'body', l: 'Yazı metni', t: 'md', rows: 18 }] }
    ],
    save: async w => {
      if (!String(w.title || '').trim()) throw new Error('Başlık boş olamaz.');
      if (isNew) { const r = await api('POST', '/api/admin/posts', w); DATA.posts.unshift(r.item); setDirty(false); history.replaceState(null, '', '#/yazilar/' + r.item.id); lastHash = location.hash; route(); }
      else { const r = await api('PUT', '/api/admin/posts/' + src.id, w); Object.assign(src, r.item); }
    }
  });
  if (isNew) setDirty(true);
}

/* ---------- DANIŞMANLAR ---------- */
ROUTES.danismanlar = c => {
  setHead('Danışmanlar', ['İçerik']);
  editor(c, {
    intro: 'İlan detay sayfasında görünen danışman bilgileri. Her ilana bir danışman atanır.',
    get: () => ({ agents: DATA.agents }),
    sections: [{ title: 'Danışman Listesi', icon: 'users', fields: [{
      k: 'agents', t: 'list', item: 'Danışman', add: 'Yeni danışman', title: a => a.name, thumb: a => a.photo,
      new: arr => ({ id: arr.reduce((m, a) => Math.max(m, +a.id || 0), 0) + 1, name: '', title: 'Gayrimenkul Danışmanı', phone: '', mail: '', photo: '' }),
      delWarn: a => { const n = DATA.listings.filter(l => +l.ag === +a.id).length; return n ? `<b>${esc(a.name)}</b> ${n} ilana atanmış. Silinirse bu ilanlarda ilk danışman gösterilir. Devam edilsin mi?` : ''; },
      f: [
        { k: 'name', l: 'Ad Soyad', w: 2 }, { k: 'title', l: 'Unvan', w: 2 },
        { k: 'phone', l: 'Telefon', t: 'tel', w: 2 }, { k: 'mail', l: 'E-posta', t: 'email', w: 2 },
        { k: 'photo', l: 'Fotoğraf (isteğe bağlı)', t: 'image' }
      ]
    }] }],
    save: async w => { await api('PUT', '/api/admin/agents', w.agents); DATA.agents = clone(w.agents); }
  });
};

/* ---------- ANASAYFA ---------- */
ROUTES.anasayfa = c => {
  setHead('Anasayfa', ['Sayfalar'], '/#/');
  editor(c, {
    ...contentPart('home'),
    intro: 'Anasayfadaki tüm bölümler. Metinlerde <code>**kelime**</code> yazarak kalın vurgu yapabilirsiniz.',
    sections: [
      { title: 'Slayt (Büyük Görsel Alanı)', icon: 'image', fields: [
        { k: 'home.slides', t: 'list', item: 'Slayt', add: 'Slayt ekle', title: s => (s.text || '').replace(/\*\*/g, '').split('\n').join(' '), thumb: s => s.img, f: [
          { k: 'img', l: 'Arka plan görseli', t: 'image' }, { k: 'text', l: 'Slogan', t: 'inline' }] },
        { k: 'home.slideInterval', l: 'Slayt geçiş süresi', t: 'number', w: 3, suf: 'saniye', min: 2 }
      ] },
      { title: 'Hızlı Seçim Kutuları', icon: 'layers', desc: 'Slaytın üzerindeki 4 ikonlu kutu.', fields: [
        { k: 'home.tiles', t: 'list', item: 'Kutu', add: 'Kutu ekle', title: s => (s.label || '').replace(/\n/g, ' '), f: [
          { k: 'icon', l: 'İkon', t: 'icon' }, { k: 'label', l: 'Yazı', t: 'inline', w: 2 }, { k: 'href', l: 'Bağlantı', t: 'link', w: 2 }] },
        { k: 'home.choiceLabel', l: 'Sol kenardaki kırmızı sekme yazısı', w: 2, h: 'Boş bırakılırsa sekme gizlenir.' }
      ] },
      { title: 'Öne Çıkan İlanlar', icon: 'star', desc: 'Slaytın hemen altında görünür.', fields: [
        { k: 'home.featuredTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: 'home.featuredCount', l: 'Gösterilecek ilan sayısı', t: 'number', w: 2, min: 1, max: 24 },
        { t: 'sep', l: 'Bilgi', h: 'İlan düzenleme ekranında “Öne çıkan ilanlarda göster” seçilen ilanlar önce, ardından en yeni ilanlar listelenir.' }
      ] },
      { title: 'Tanıtım Kartı', icon: 'doc', fields: [
        { k: 'home.intro.title', l: 'Başlık', t: 'inline', w: 2 }, { k: 'home.intro.text', l: 'Metin', t: 'textarea', w: 4, rows: 3 },
        { k: 'home.intro.linkLabel', l: 'Bağlantı yazısı', w: 2 }, { k: 'home.intro.linkHref', l: 'Bağlantı adresi', t: 'link', w: 4 }
      ] },
      { title: 'Öne Çıkan Sayfalar', icon: 'list', fields: [
        { k: 'home.pagesTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: 'home.pagesButton', l: 'Buton yazısı', w: 2 }, { k: 'home.pagesButtonHref', l: 'Buton bağlantısı', t: 'link', w: 2 },
        { k: 'home.featuredPages', t: 'list', flat: true, add: 'Bağlantı ekle', f: [{ k: 'label', l: 'Yazı', w: 2, ph: 'Bağlantı yazısı' }, { k: 'href', l: 'Adres', t: 'link', w: 4, ph: '#/ilanlar?…' }] }
      ] },
      { title: 'Sektörden & Hizmetlerimiz', icon: 'building', fields: [
        { k: 'home.newsTitle', l: 'Sektörden başlığı', t: 'inline', w: 2 }, { k: 'home.servicesTitle', l: 'Hizmetler başlığı', t: 'inline', w: 2 },
        { k: 'home.services', l: 'Hizmetler', t: 'lines', w: 4 },
        { k: 'home.servicesLinkLabel', l: 'Alt bağlantı yazısı', w: 2 }, { k: 'home.servicesLinkHref', l: 'Alt bağlantı adresi', t: 'link', w: 2 }
      ] }
    ]
  });
};

/* ---------- KURUMSAL ---------- */
ROUTES.kurumsal = c => {
  setHead('Kurumsal', ['Sayfalar'], '/#/kurumsal');
  const P = 'kurumsal.';
  editor(c, {
    ...contentPart('kurumsal'),
    intro: 'Hakkımızda sayfasının tüm bölümleri. Başlıklarda <code>**vurgu**</code> neon renkte görünür.',
    sections: [
      { title: 'Sayfa Başlığı & Giriş', icon: 'building', fields: [
        { k: P + 'bandTitle', l: 'Sayfa başlığı (lacivert bant)' },
        { k: P + 'hero.pill', l: 'Üst etiket', w: 2 }, { k: P + 'hero.title', l: 'Büyük başlık', t: 'inline', w: 4 },
        { k: P + 'hero.text', l: 'Giriş metni', t: 'textarea', rows: 3 },
        { k: P + 'hero.stats', l: 'İstatistik kutuları', t: 'list', item: 'Kutu', add: 'Kutu ekle', title: s => `${s.value || ''}${s.suffix || ''} – ${s.label || ''}`, f: [
          { k: 'value', l: 'Değer', w: 3, h: 'Sayı ise sayarak artar.' }, { k: 'suffix', l: 'Ek', w: 3, ph: '+ Yıl' }, { k: 'label', l: 'Açıklama', w: 3 }, { k: 'noCount', l: 'Animasyon', t: 'check', w: 3, text: 'Sayma animasyonu kapalı' }] }
      ] },
      { title: 'Hakkımızda', icon: 'doc', fields: [
        { k: P + 'about.pill', l: 'Etiket', w: 2 }, { k: P + 'about.title', l: 'Başlık', t: 'inline', w: 4 },
        { k: P + 'about.text', l: 'Metin', t: 'md', rows: 8 },
        { t: 'sep', l: 'Mor vurgu kutusu' },
        { k: P + 'about.boxPill', l: 'Etiket', w: 2 }, { k: P + 'about.boxTitle', l: 'Başlık', w: 4 }, { k: P + 'about.boxText', l: 'Metin', t: 'inline', rows: 4 }
      ] },
      { title: 'Neden Biz Kartları', icon: 'layers', fields: [
        { k: P + 'why.pill', l: 'Etiket', w: 2 }, { k: P + 'why.title', l: 'Başlık', t: 'inline', w: 4 },
        { k: P + 'why.cards', t: 'list', item: 'Kart', add: 'Kart ekle', title: s => `${s.emoji || ''} ${s.title || ''}`, f: [{ k: 'emoji', l: 'Emoji', w: 3, max: 8 }, { k: 'title', l: 'Başlık', w: 4 }, { k: 'text', l: 'Metin', t: 'textarea', rows: 3 }] }
      ] },
      { title: 'Hizmet Bölgeleri', icon: 'pin', fields: [
        { k: P + 'regions.pill', l: 'Etiket', w: 2 }, { k: P + 'regions.title', l: 'Başlık', t: 'inline', w: 4 }, { k: P + 'regions.text', l: 'Açıklama', t: 'textarea', rows: 2 },
        { k: P + 'regions.items', t: 'list', flat: true, add: 'Bölge ekle', f: [{ k: 'name', l: 'Bölge', w: 2, ph: 'Bölge adı' }, { k: 'text', l: 'Açıklama', w: 2, ph: 'Kısa açıklama' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 2, ph: '#/ilanlar?ilce=…' }] }
      ] },
      { title: 'Vizyon & Misyon', icon: 'eye', fields: [
        { k: P + 'vm.pill', l: 'Etiket', w: 2 }, { k: P + 'vm.title', l: 'Başlık', t: 'inline', w: 4 },
        { k: P + 'vm.visionLabel', l: 'Vizyon etiketi', w: 2 }, { k: P + 'vm.vision', l: 'Vizyon metni', t: 'textarea', w: 4, rows: 3 },
        { k: P + 'vm.missionLabel', l: 'Misyon etiketi', w: 2 }, { k: P + 'vm.mission', l: 'Misyon metni', t: 'textarea', w: 4, rows: 3 }
      ] },
      { title: 'Sık Sorulan Sorular', icon: 'list', fields: [
        { k: P + 'faq.pill', l: 'Etiket', w: 2 }, { k: P + 'faq.title', l: 'Başlık', t: 'inline', w: 4 },
        { k: P + 'faq.items', t: 'list', item: 'Soru', add: 'Soru ekle', title: s => s.q, f: [{ k: 'q', l: 'Soru' }, { k: 'a', l: 'Cevap', t: 'textarea', rows: 3 }] }
      ] },
      { title: 'Resmi Bilgiler (Künye)', icon: 'tag', fields: [
        { k: P + 'kunye.title', l: 'Başlık', w: 2 },
        { k: P + 'kunye.rows', t: 'list', flat: true, add: 'Satır ekle', f: [{ k: 'k', l: 'Başlık', w: 2, ph: 'Başlık' }, { k: 'v', l: 'Değer', w: 4, ph: 'Değer' }] }
      ] },
      { title: 'Çağrı Kutusu (Sayfa Sonu)', icon: 'phone', fields: [
        { k: P + 'cta.title', l: 'Başlık', t: 'inline' }, { k: P + 'cta.text', l: 'Metin', t: 'textarea', rows: 2 },
        { k: P + 'cta.btn1Label', l: '1. buton yazısı', w: 2 }, { k: P + 'cta.btn1Href', l: '1. buton bağlantısı', t: 'link', w: 4 },
        { k: P + 'cta.btn2Label', l: '2. buton yazısı', w: 2 }, { k: P + 'cta.btn2Href', l: '2. buton bağlantısı', t: 'link', w: 4 }
      ] }
    ]
  });
};

/* ---------- İLAN & BLOG SAYFALARI ---------- */
ROUTES['ilan-sayfalari'] = c => {
  setHead('İlan & Blog Sayfaları', ['Sayfalar'], '/#/ilanlar');
  editor(c, {
    get: () => ({ ilanlar: DATA.content.ilanlar || {}, ilan: DATA.content.ilan || {}, sektorden: DATA.content.sektorden || {} }),
    save: w => putContent({ ...DATA.content, ...w }),
    help: '<b>Yer tutucular:</b> metinlerde şunları kullanabilirsiniz → <code>{sehir}</code> şehir adı, <code>{baslik}</code> seçilen durum + tür (ör. “Satılık Daire”), <code>{bolge}</code> seçilen ilçe/mahalle ya da şehir, <code>{adet}</code> bulunan ilan sayısı, <code>{site}</code> site adı, <code>{domain}</code> alan adı.',
    sections: [
      { title: 'İlan Listeleme / Arama Sayfası', icon: 'search', fields: [
        { k: 'ilanlar.titleAll', l: 'Başlık (filtre yokken)', w: 2 }, { k: 'ilanlar.titleFiltered', l: 'Başlık (filtre varken)', w: 2 }, { k: 'ilanlar.perPage', l: 'Sayfa başına ilan', t: 'number', w: 2, min: 4, max: 48 },
        { k: 'ilanlar.resultText', l: 'Sonuç satırı', t: 'inline' },
        { k: 'ilanlar.emptyText', l: 'Sonuç bulunamadı metni' },
        { k: 'ilanlar.alert', l: 'Turuncu bilgi kutusu', t: 'inline', h: 'Boş bırakılırsa gizlenir.' },
        { k: 'ilanlar.seoTitle', l: 'Alt bilgi kutusu başlığı' }, { k: 'ilanlar.seoText', l: 'Alt bilgi kutusu metni', t: 'textarea', rows: 3, h: 'Boş bırakılırsa kutu gizlenir.' }
      ] },
      { title: 'İlan Detay Sayfası', icon: 'house', fields: [
        { k: 'ilan.contactLine', l: 'Açıklama sonundaki iletişim satırı', w: 3 }, { k: 'ilan.recentTitle', l: '“Son gezdiklerim” başlığı', w: 3 },
        { k: 'ilan.videoTitle', l: 'Video kutusu başlığı', w: 2 }, { k: 'ilan.videoText', l: 'Video kutusu metni', w: 4 },
        { k: 'ilan.similarTitle', l: 'Benzer ilanlar başlığı', t: 'inline', w: 3 }
      ] },
      { title: 'Sektörden (Blog) Sayfası', icon: 'doc', fields: [
        { k: 'sektorden.bandTitle', l: 'Liste sayfası başlığı' },
        { k: 'sektorden.asideTitle', l: 'Yan sütun başlığı', w: 2 }, { k: 'sektorden.ctaLabel', l: 'Yazı sonu buton yazısı', w: 2 }, { k: 'sektorden.ctaHref', l: 'Buton bağlantısı', t: 'link', w: 2 }
      ] }
    ]
  });
};

/* ---------- DEĞERLEME ---------- */
ROUTES.degerleme = c => {
  setHead('Değerleme', ['Sayfalar'], '/#/degerleme');
  const P = 'degerleme.';
  editor(c, {
    get: () => ({ degerleme: DATA.content.degerleme || {}, locs: DATA.locations }),
    save: async w => { await putContent({ ...DATA.content, degerleme: w.degerleme }); await putLocations(w.locs); },
    intro: 'Gayrimenkul değerleme sayfası ve ücretsiz ön değerleme hesaplayıcısı.',
    sections: [
      { title: 'Sayfa İçeriği', icon: 'doc', fields: [{ k: P + 'bandTitle', l: 'Sayfa başlığı' }, { k: P + 'body', l: 'Sol sütun metni', t: 'md', rows: 16 }] },
      { title: 'Hesaplama Kutusu Metinleri', icon: 'calc', fields: [
        { k: P + 'formTitle', l: 'Başlık', w: 2 }, { k: P + 'formText', l: 'Alt metin', w: 4 },
        { k: P + 'buttonLabel', l: 'Buton yazısı', w: 2 }, { k: P + 'resultLabel', l: 'Sonuç başlığı', w: 2 }, { k: P + 'resultNote', l: 'Sonuç notu', w: 2 },
        { k: P + 'ctaLabel', l: 'Sonuç altı buton', w: 2 }, { k: P + 'ctaHref', l: 'Buton bağlantısı', t: 'link', w: 4 }
      ] },
      { title: 'İlçe m² Birim Fiyatları', icon: 'pin', desc: 'Hesaplamada kullanılan ilçe bazlı ortalama m² fiyatı. 0 girilen ilçe formda görünmez.', fields: [
        { k: 'locs', t: 'list', flat: true, fixed: true, f: [{ k: 'name', l: 'İlçe', w: 3, ro: true }, { k: 'm2Price', l: 'm² fiyatı', t: 'money', w: 3, suf: CUR() + ' / m²' }] }
      ] },
      { title: 'Hesaplama Katsayıları', icon: 'gear', collapsed: true, desc: 'Tahmini değer = m² × ilçe fiyatı × tür katsayısı × kat katsayısı × yaş katsayısı', fields: [
        { k: P + 'spread', l: 'Aralık genişliği (±)', t: 'number', w: 3, suf: '%', min: 0, max: 50 },
        { k: P + 'ageFactor', l: 'Yıllık yaş indirimi', t: 'number', w: 3, suf: '%', step: .1, min: 0 },
        { k: P + 'minAgeFactor', l: 'En düşük yaş katsayısı', t: 'number', w: 3, suf: '%', min: 0, max: 100 },
        { k: P + 'types', l: 'Emlak türleri', t: 'list', flat: true, add: 'Tür ekle', new: () => ({ label: '', k: 1 }), f: [{ k: 'label', l: 'Tür', w: 4, ph: 'Tür adı' }, { k: 'k', l: 'Katsayı', t: 'number', w: 2, step: .01 }] },
        { k: P + 'floors', l: 'Kat seçenekleri', t: 'list', flat: true, add: 'Seçenek ekle', new: () => ({ label: '', k: 1 }), f: [{ k: 'label', l: 'Kat', w: 4, ph: 'Seçenek adı' }, { k: 'k', l: 'Katsayı', t: 'number', w: 2, step: .01 }] }
      ] }
    ]
  });
};

/* ---------- İLETİŞİM ---------- */
ROUTES.iletisim = c => {
  setHead('İletişim Sayfası', ['Sayfalar'], '/#/iletisim');
  const P = 'iletisim.';
  editor(c, {
    ...contentPart('iletisim'),
    help: 'Adres, telefon, e-posta ve harita konumu <a href="#/genel"><b>Genel Ayarlar → İletişim Bilgileri</b></a> bölümündedir.',
    sections: [
      { title: 'Sayfa Metinleri', icon: 'phone', fields: [
        { k: P + 'bandTitle', l: 'Sayfa başlığı', w: 2 }, { k: P + 'infoTitle', l: 'Sol sütun başlığı', w: 2 }, { k: P + 'formTitle', l: 'Form başlığı', w: 2 },
        { k: P + 'successText', l: 'Form gönderilince çıkan mesaj' }
      ] },
      { title: 'Hazır Konu Metinleri', icon: 'list', desc: 'Bağlantıda <code>?konu=anahtar</code> varsa mesaj kutusu bu metinle dolu açılır (ör. anasayfadaki “Satmak İstiyorum”).', fields: [
        { k: P + 'topics', t: 'list', flat: true, add: 'Konu ekle', f: [{ k: 'key', l: 'Anahtar', w: 2, ph: 'anahtar' }, { k: 'text', l: 'Metin', w: 4, ph: 'Mesaj kutusuna yazılacak metin' }] }
      ] },
      { title: 'KVKK Metni', icon: 'doc', fields: [
        { k: P + 'kvkkLabel', l: 'Onay kutusundaki bağlantı yazısı', w: 3 }, { k: P + 'kvkkTitle', l: 'Pencere başlığı', w: 3 }, { k: P + 'kvkkText', l: 'Metin', t: 'md', rows: 10 }
      ] },
      { title: 'İlan Mesaj Penceresi', icon: 'mail', fields: [
        { k: P + 'messageModalTitle', l: 'Pencere başlığı', w: 2 }, { k: P + 'messageSuccess', l: 'Gönderilince çıkan mesaj', w: 4 }
      ] }
    ]
  });
};

/* ---------- MENÜ & ÜST BÖLÜM ---------- */
ROUTES.menu = c => {
  setHead('Menü & Üst Bölüm', ['Site Yapısı']);
  editor(c, {
    get: () => S(), save: putSettings,
    intro: 'Sitenin üst menüsü, açılır alt menüler, mobil menü butonları ve sağ üstteki kırmızı değerleme sekmesi.',
    sections: [
      { title: 'Ana Menü', icon: 'menu', desc: 'Alt menüsü olan öğeler masaüstünde açılır liste, mobilde akordeon olarak görünür.', fields: [
        { k: 'menu', t: 'list', item: 'Menü', add: 'Menü öğesi ekle', title: m => `${m.label || ''}${(m.children || []).length ? `  (${m.children.length} alt menü)` : ''}`, new: () => ({ label: '', href: '#/', children: [] }), f: [
          { k: 'label', l: 'Yazı', w: 2 }, { k: 'href', l: 'Bağlantı', t: 'link', w: 4 },
          { k: 'children', l: 'Alt menü', t: 'list', flat: true, add: 'Alt menü ekle', new: () => ({ label: '', href: '' }), f: [{ k: 'label', l: 'Yazı', w: 2, ph: 'Yazı' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 4, ph: '#/ilanlar?…' }] }
        ] }
      ] },
      { title: 'Üst Bölüm', icon: 'home', fields: [
        { k: 'header.allListingsLabel', l: '“Tüm İlanlar” bağlantısı', w: 3, h: 'Boş bırakılırsa gizlenir.' }, { k: 'contact.callLabel', l: 'Telefon üstü yazı', w: 3 },
        { t: 'sep', l: 'Kırmızı değerleme sekmesi (sağ üst)' },
        { k: 'header.showValueTab', l: 'Görünürlük', t: 'check', w: 2, text: 'Sekmeyi göster' },
        { k: 'header.valueTabTop', l: 'Kalın satır', w: 2 }, { k: 'header.valueTabText', l: 'Alt yazı', w: 2 },
        { k: 'header.valueTabLink', l: 'Bağlantı', t: 'link', w: 3 }
      ] },
      { title: 'Mobil Menü Butonları', icon: 'phone', fields: [
        { k: 'mobileButtons', t: 'list', flat: true, add: 'Buton ekle', new: () => ({ label: '', href: '#/', style: 'red' }), f: [{ k: 'label', l: 'Yazı', w: 2, ph: 'Yazı' }, { k: 'href', l: 'Bağlantı', t: 'link', w: 2, ph: 'Bağlantı' }, { k: 'style', l: 'Stil', t: 'select', w: 2, o: [['red', 'Kırmızı'], ['ghost', 'Çerçeveli']] }] }
      ] }
    ]
  });
};

/* ---------- KONUMLAR ---------- */
ROUTES.konumlar = c => {
  setHead('İl / İlçe / Mahalle', ['Site Yapısı']);
  editor(c, {
    get: () => ({ city: S().city, locs: DATA.locations }),
    save: async w => { await putSettings({ ...S(), city: w.city }); await putLocations(w.locs); },
    intro: 'Arama formundaki ilçe ve mahalle listeleri, ilan konumları ve değerleme hesaplayıcısı bu listeyi kullanır.',
    sections: [
      { title: 'Şehir', icon: 'globe', fields: [{ k: 'city', l: 'Şehir adı', w: 2, h: 'Sitede “Kayseri, Talas” gibi yerlerde görünür.' }] },
      { title: 'İlçeler ve Mahalleler', icon: 'pin', fields: [{
        k: 'locs', t: 'list', item: 'İlçe', add: 'İlçe ekle', title: l => `${l.name || ''} — ${(l.neighborhoods || []).length} mahalle`, new: () => ({ name: '', m2Price: 0, neighborhoods: [] }),
        delWarn: l => { const n = DATA.listings.filter(x => x.ilce === l.name).length; return n ? `<b>${esc(l.name)}</b> ilçesinde ${n} ilan var. İlçeyi silmek ilanları silmez ama aramada bu ilçe seçilemez. Devam edilsin mi?` : ''; },
        f: [{ k: 'name', l: 'İlçe adı', w: 3 }, { k: 'm2Price', l: 'Değerleme m² fiyatı', t: 'money', w: 3, suf: CUR() }, { k: 'neighborhoods', l: 'Mahalleler', t: 'lines', rows: 6 }]
      }] }
    ]
  });
};

/* ---------- EMLAK TİPLERİ ---------- */
ROUTES.tipler = c => {
  setHead('Emlak Tipleri', ['Site Yapısı']);
  editor(c, {
    get: () => S(),
    save: async w => {
      await putSettings(w);
      const ks = new Set((w.statuses || []).map(s => s.key)), kt = new Set((w.types || []).map(s => s.key));
      const bad = DATA.listings.filter(l => !ks.has(l.d) || !kt.has(l.t)).length;
      if (bad) toast(`Uyarı: ${bad} ilan artık var olmayan bir durum/tür anahtarı kullanıyor. Bu ilanları düzenleyin.`, true);
    },
    help: '<b>Anahtar</b> değeri sitedeki bağlantılarda kullanılır (ör. <code>#/ilanlar?d=satilik</code>). Mevcut ilanlar anahtarla eşleştiği için anahtarı değiştirmek yerine yalnızca <b>görünen adı</b> değiştirmeniz önerilir.',
    sections: [
      { title: 'Emlak Durumları', icon: 'tag', fields: [{ k: 'statuses', t: 'list', flat: true, add: 'Durum ekle', new: () => ({ key: '', label: '', suffix: '' }), f: [
        { k: 'key', l: 'Anahtar', w: 2, ph: 'anahtar (ör. satilik)' }, { k: 'label', l: 'Görünen ad', w: 2, ph: 'Görünen ad' }, { k: 'suffix', l: 'Fiyat eki', w: 2, ph: 'Fiyat eki (ör. / ay)' }] }] },
      { title: 'Emlak Türleri', icon: 'house', desc: '“Arsa türü” işaretli türlerde oda, kat, bina yaşı gizlenir; imar, emsal, ada/parsel gösterilir.', fields: [{ k: 'types', t: 'list', flat: true, add: 'Tür ekle', new: () => ({ key: '', label: '', isLand: false }), f: [
        { k: 'key', l: 'Anahtar', w: 2, ph: 'anahtar (ör. daire)' }, { k: 'label', l: 'Görünen ad', w: 2, ph: 'Görünen ad' }, { k: 'isLand', l: 'Arsa', t: 'check', w: 2, text: 'Arsa / tarla türü' }] }] },
      { title: 'Hazır Seçenek Listeleri', icon: 'list', desc: 'İlan düzenleme ekranında açılan öneri listeleri.', fields: [
        { k: 'options.oda', l: 'Oda sayıları', t: 'lines', w: 2 }, { k: 'options.isinma', l: 'Isınma tipleri', t: 'lines', w: 2 }, { k: 'options.durum', l: 'Emlak durumları', t: 'lines', w: 2 },
        { k: 'options.tapu', l: 'Tapu durumları', t: 'lines', w: 2 }, { k: 'options.imar', l: 'İmar durumları', t: 'lines', w: 2 },
        { k: 'currency', l: 'Para birimi', w: 2, ph: 'TL', h: 'Fiyatların yanında görünür.' }
      ] }
    ]
  });
};

/* ---------- MEDYA ---------- */
ROUTES.medya = async c => {
  setHead('Medya Kütüphanesi', ['Site Yapısı']);
  let files = [], f = 'all', q = '';
  const draw = () => {
    const list = files.filter(x => (f === 'all' || (f === 'unused' ? !x.used : x.used)) && (!q || x.url.toLowerCase().includes(q.toLowerCase())));
    const total = files.reduce((a, x) => a + x.size, 0);
    const old = DATA.env?.demo ? [] : files.filter(x => !x.variants && /\.(jpe?g|png|webp|avif|bmp)$/i.test(x.url));
    // Birincil depo dışında (ör. R2'ye geçmeden önce Supabase'e yüklenmiş) duran, boyut sürümlü görseller
    const mb = DATA.env?.mediaBase || '';
    const away = DATA.env?.demo || !mb || DATA.env?.uploadMode !== 'direct' ? [] : files.filter(x => x.variants && /^https?:/.test(x.url) && !x.url.startsWith(mb + '/'));
    c.innerHTML = `
    <div class="page-intro"><p>${DATA.env?.storage === 'remote' ? 'Bu siteye ait, bulut depoda (CDN) duran tüm görseller.' : 'Sunucuda <code>public/uploads</code> klasöründe duran tüm görseller.'} ${files.length} görsel · ${kb(total)}<br><small style="color:var(--muted)">Yüklenen fotoğraflar otomatik sıkıştırılır (WebP, 3 boyut); ziyaretçi ekranına uygun boyutu indirir.</small></p><div style="display:flex;gap:8px;flex-wrap:wrap">${old.length ? `<button class="btn btn-navy" id="mOpt" title="Eski, sıkıştırılmamış görselleri dönüştürür">${ic('image')}${old.length} eski görseli optimize et</button>` : ''}${away.length ? `<button class="btn btn-navy" id="mMove" title="Eski depodaki görselleri yeni (ücretsiz trafikli) depoya taşır">${ic('upload')}${away.length} görseli yeni depoya taşı</button>` : ''}<button class="btn btn-red" id="mUp">${ic('upload')}Görsel Yükle</button></div></div>
    <div class="drop" id="mDrop">${ic('upload')}<div><b>Görselleri buraya sürükleyip bırakın</b><br><small>JPG, PNG, WEBP, GIF, AVIF · en fazla 15 MB</small></div></div>
    <div class="chips">
      <button class="chip${f === 'all' ? ' on' : ''}" data-f="all">Tümü <span class="n">${files.length}</span></button>
      <button class="chip${f === 'used' ? ' on' : ''}" data-f="used">Kullanılan <span class="n">${files.filter(x => x.used).length}</span></button>
      <button class="chip${f === 'unused' ? ' on' : ''}" data-f="unused">Kullanılmayan <span class="n">${files.filter(x => !x.used).length}</span></button>
      <div class="search" style="margin-left:auto;min-width:240px">${ic('search')}<input class="inp" id="mq" style="height:32px" placeholder="Dosya adı ara" value="${esc(q)}"></div>
    </div>
    <div class="media">${list.map(x => `<div class="m-it" data-u="${esc(x.url)}"><a class="im" href="${esc(x.url)}" target="_blank" rel="noopener" style="display:block;background-image:url('${esc(x.thumb || small(x.url))}')"></a>
      <div class="inf"><span title="${esc(x.url)}">${esc(x.url.split('/').pop())}</span>${x.used ? `<span class="pill ok">${x.used}× kullanılıyor</span>` : `<span class="pill gray">${kb(x.size)}</span>`}</div>
      <div class="ma"><button data-copy title="Adresi kopyala">${ic('copy')}</button><button data-del title="Sil">${ic('trash')}</button></div></div>`).join('') || `<div class="empty" style="grid-column:1/-1">${ic('image')}<p>Görsel bulunamadı.</p></div>`}</div>`;
    $('#mUp').onclick = async () => { try { await uploadFiles(await chooseFiles(true)); await load(); } catch (e) { toast(e.message, true); } };
    const ob = $('#mOpt');
    if (ob) ob.onclick = async () => {
      const sz = old.reduce((a, x) => a + x.size, 0);
      if (!await ask(`<b>${old.length} görsel (${kb(sz)})</b> sıkıştırılıp 3 boyutlu WebP'ye çevrilecek. Sitedeki bütün adresleri kendiliğinden güncellenir, eski büyük dosyalar silinir.<br><br>İşlem bu tarayıcıda yapılır; bitene kadar bu sekmeyi kapatmayın.`, { ok: 'Optimize et', danger: false, title: 'Görselleri optimize et' })) return;
      ob.disabled = true; ob.classList.add('loading');
      try {
        const r = await optimizeOld(old, n => { ob.lastChild.textContent = ` ${n} / ${old.length}`; });
        toast(`Bitti · ${kb(r.before)} → ${kb(r.after)}${r.failed ? ` · ${r.failed} görsel dönüştürülemedi` : ''}`, !!r.failed && !r.before);
      } catch (e) { toast(e.message, true); }
      await load();
    };
    const mv = $('#mMove');
    if (mv) mv.onclick = async () => {
      const sz = away.reduce((a, x) => a + x.size, 0);
      if (!await ask(`<b>${away.length} görsel (${kb(sz)})</b> yeni görsel deposuna taşınacak. Görseller yeniden sıkıştırılmaz, olduğu gibi taşınır; sitedeki bütün adresleri kendiliğinden güncellenir, eski depodaki kopyaları silinir.<br><br>İşlem bu tarayıcıda yapılır; bitene kadar bu sekmeyi kapatmayın.`, { ok: 'Taşı', danger: false, title: 'Görselleri yeni depoya taşı' })) return;
      mv.disabled = true; mv.classList.add('loading');
      try {
        const r = await moveOld(away, n => { mv.lastChild.textContent = ` ${n} / ${away.length}`; });
        toast(`Bitti · ${r.moved} görsel taşındı${r.failed ? ` · ${r.failed} görsel taşınamadı` : ''}`, !!r.failed && !r.moved);
      } catch (e) { toast(e.message, true); }
      await load();
    };
    dropZone($('#mDrop'), async fl => { await uploadFiles(fl); await load(); });
    $$('[data-f]', c).forEach(b => b.onclick = () => { f = b.dataset.f; draw(); });
    const mq = $('#mq'); mq.oninput = () => { q = mq.value; const p = mq.selectionStart; draw(); const n = $('#mq'); n.focus(); n.setSelectionRange(p, p); };
    $$('.m-it', c).forEach(it => {
      const u = it.dataset.u, x = files.find(y => y.url === u);
      $('[data-copy]', it).onclick = () => { navigator.clipboard?.writeText(u).then(() => toast('Adres kopyalandı.'), () => toast(u)); };
      $('[data-del]', it).onclick = async () => {
        if (!await ask(x.used ? `<b>Bu görsel sitede ${x.used} yerde kullanılıyor!</b><br>Silerseniz o yerlerde görsel boş görünür. Yine de silinsin mi?` : 'Bu görsel kalıcı olarak silinsin mi?', { ok: 'Sil' })) return;
        try { await api('DELETE', '/api/admin/media?url=' + encodeURIComponent(u)); toast('Görsel silindi.'); await load(); } catch (e) { toast(e.message, true); }
      };
    });
  };
  const load = async () => { files = (await api('GET', '/api/admin/media')).files; draw(); };
  c.innerHTML = '<div class="loader"><i></i></div>';
  load().catch(e => toast(e.message, true));
};

/* ---------- MARKA BİLGİLERİ ----------
   Marka ile ilgili her şey tek yerde. Kaydedince:
   - ayarlar tek seferde güncellenir,
   - içeriklerde düz yazılmış eski marka adı {marka} değişkenine çevrilir,
   - site tüm sayfalarda yeni bilgiyi gösterir. */
const BRAND_KEYS = ['siteName', 'city', 'domain', 'logo', 'favicon', 'seo', 'contact', 'social', 'admin', 'footer'];
const tokenHelp = () => Object.entries(DATA.env?.tokens || { marka: 'Marka adı' }).map(([k, l]) => `<code>{${k}}</code> ${esc(l)}`).join(' · ');
function applyBrand() {
  const s = S();
  Object.assign(BRAND, { siteName: s.siteName, logo: s.logo, loginImage: s.admin?.loginImage, loginTitle: s.admin?.loginTitle, loginText: s.admin?.loginText });
  const sl = $('#sideLogo'); if (sl) sl.innerHTML = `${logoHtml(true)}<small>Yönetici Paneli</small>`;
}
ROUTES.marka = c => {
  setHead('Marka Bilgileri', ['Marka']);
  editor(c, {
    get: () => S(),
    save: async w => {
      const body = {}; BRAND_KEYS.forEach(k => { if (w[k] !== undefined) body[k] = w[k]; });
      const r = await api('PUT', '/api/admin/brand', body);
      DATA.settings = { ...r.settings, theme: DATA.settings.theme }; DATA.content = r.content; DATA.posts = r.posts; if (r.agents) DATA.agents = r.agents;
      applyBrand(); setHead('Marka Bilgileri', ['Marka']);
      if (r.cityLeft?.length) setTimeout(() => openModal({ title: 'Şehir adı güncellendi',
        body: `<p style="font-size:14px">Eksiz geçen “${esc(r.oldCity)}” ifadeleri otomatik olarak yeni şehre çevrildi. “${esc(r.oldCity)}’de, ${esc(r.oldCity)}’nin” gibi <b>ekli</b> kullanımlar Türkçe ek uyumu bozulmasın diye değiştirilmedi. Şu bölümleri gözden geçirin:</p><ul style="font-size:14px;margin:10px 0 0 18px;list-style:disc">${r.cityLeft.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`,
        foot: '<button class="btn btn-navy btn-sm" data-x>Tamam</button>' }), 300);
      return 'reload';
    },
    intro: 'Markanızla ilgili her şey burada. Kaydettiğinizde ad, logo, iletişim ve SEO bilgileri <b>sitenin tüm sayfalarında</b> aynı anda güncellenir.',
    help: `<b>Metinlerde marka adını elle yazmayın.</b> Sayfa metinlerinde, blog yazılarında ve SEO başlığında bunun yerine değişken kullanın; site gösterilirken otomatik doldurulur:<br>${tokenHelp()}<br><small>Kaydederken içeriklerde düz yazılmış eski marka adınız bulunursa otomatik olarak <code>{marka}</code> değişkenine çevrilir.</small>`,
    sections: [
      { title: 'Marka Kimliği', icon: 'star', fields: [
        { k: 'siteName', l: 'Marka adı', w: 2, h: 'Sekme başlıklarında, footer’da ve <code>{marka}</code> geçen tüm metinlerde görünür.' },
        { k: 'city', l: 'Şehir', w: 2, h: 'İlan kartlarında, aramada ve <code>{sehir}</code> geçen metinlerde görünür.' },
        { k: 'domain', l: 'Alan adı', w: 2, ph: 'ornekemlak.com.tr' },
        { k: 'footer.slogan', l: 'Slogan', w: 2, h: 'Footer’da logonun altında görünür.' }
      ] },
      { title: 'Logo & Sekme İkonu', icon: 'image', fields: [
        { t: 'sep', l: 'Yazı logosu', h: 'Görsel logo yüklemezseniz bu yazılar çerçeveli logo olarak görünür.' },
        { k: 'logo.bold', l: 'Kalın kısım (renkli)', w: 3 }, { k: 'logo.rest', l: 'Devamı', w: 3 },
        { t: 'sep', l: 'Görsel logo (isteğe bağlı)' },
        { k: 'logo.image', l: 'Logo (açık zemin için)', t: 'image', w: 2 }, { k: 'logo.imageInverse', l: 'Logo (koyu zemin / footer için)', t: 'image', w: 2 }, { k: 'favicon', l: 'Sekme ikonu (favicon)', t: 'image', w: 2, ph: 'Kare PNG veya ICO' }
      ] },
      { title: 'İletişim Bilgileri', icon: 'phone', fields: [
        { k: 'contact.phones', l: 'Telefon numaraları', t: 'list', flat: true, add: 'Telefon ekle', new: () => ({ number: '' }), f: [{ k: 'number', l: 'Telefon', ph: '0555 000 00 00' }], h: 'İlk numara üst menüde ve iletişim sayfasında büyük görünür.' },
        { k: 'contact.whatsapp', l: 'WhatsApp numarası', t: 'tel', w: 2 }, { k: 'contact.email', l: 'E-posta', t: 'email', w: 2 }, { k: 'contact.hours', l: 'Çalışma saatleri', w: 2 },
        { k: 'contact.address', l: 'Adres', t: 'textarea', rows: 2, w: 4 }, { k: 'contact.license', l: 'Yetki belgesi no', w: 2 },
        { t: 'coords', l: 'Ofis harita konumu (iletişim sayfası)', lat: 'contact.mapLat', lng: 'contact.mapLng' }
      ] },
      { title: 'Sosyal Medya', icon: 'users', fields: [
        { k: 'social', t: 'list', flat: true, add: 'Hesap ekle', new: () => ({ type: 'ig', url: '' }), f: [
          { k: 'type', l: 'Platform', t: 'select', w: 2, o: [['fb', 'Facebook'], ['ig', 'Instagram'], ['tw', 'X / Twitter'], ['yt', 'YouTube'], ['in', 'LinkedIn'], ['tt', 'TikTok'], ['pt', 'Pinterest'], ['wa', 'WhatsApp']] },
          { k: 'url', l: 'Adres', t: 'url', w: 4, ph: 'https://instagram.com/…' }] }
      ] },
      { title: 'Arama Motoru (SEO)', icon: 'search', fields: [
        { k: 'seo.title', l: 'Anasayfa başlığı', max: 120, h: 'Ör. <code>{marka} | {sehir} Emlak – Satılık & Kiralık</code>' },
        { k: 'seo.description', l: 'Açıklama', t: 'textarea', rows: 2, h: 'Google arama sonuçlarında görünen kısa açıklama (150–160 karakter önerilir).' }
      ] },
      { title: 'Yönetici Giriş Ekranı', icon: 'key', collapsed: true, fields: [
        { k: 'admin.loginImage', l: 'Sol taraftaki görsel', t: 'image' }, { k: 'admin.loginTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: 'admin.loginText', l: 'Metin', t: 'textarea', rows: 2, w: 4 }
      ] }
    ]
  });
};

/* ---------- GENEL AYARLAR ---------- */
ROUTES.genel = c => {
  setHead('Genel Ayarlar', ['Ayarlar']);
  editor(c, {
    get: () => S(), save: putSettings,
    intro: 'Alt bölüm (footer) yazıları ve WhatsApp butonu. Marka adı, logo, iletişim, sosyal medya ve SEO için <a href="#/marka" style="color:var(--link);font-weight:600">Marka Bilgileri</a> sayfasını kullanın.',
    sections: [
      { title: 'Alt Bölüm (Footer)', icon: 'layers', fields: [
        { k: 'footer.licenseText', l: 'Logo altı metin', t: 'inline', w: 3 },
        { k: 'footer.addressTitle', l: 'Adres başlığı', w: 2 }, { k: 'footer.phonesTitle', l: 'Telefon başlığı', w: 2 }, { k: 'footer.socialTitle', l: 'Sosyal medya başlığı', w: 2 },
        { k: 'footer.copyright', l: 'Telif satırı', h: '<code>{yil}</code> bu yıla, <code>{marka}</code> marka adınıza dönüşür.' }
      ] },
      { title: 'WhatsApp Butonu', icon: 'phone', fields: [
        { k: 'whatsappButton.show', l: 'Görünürlük', t: 'check', w: 2, text: 'Sağ altta göster' }, { k: 'whatsappButton.title', l: 'Kalın yazı', w: 2 }, { k: 'whatsappButton.text', l: 'Alt yazı', w: 2 }
      ] }
    ]
  });
};

/* ---------- TEMA ---------- */
const THEME_FIELDS = [
  ['Ana Renkler', [['red', 'Ana vurgu rengi', 'Butonlar, logo, etiketler, aktif menü'], ['redD', 'Vurgu – üzerine gelince', 'Butonların hover rengi'], ['navy2', 'Lacivert', 'Menü yazıları, footer, koyu butonlar'], ['navy', 'Koyu lacivert', 'Slayt zemini, hover'], ['band', 'Sayfa başlık bandı', 'Sayfa üstündeki koyu şerit']]],
  ['Metin & Zemin', [['text', 'Gövde metni', ''], ['ink', 'Koyu başlık / fiyat', ''], ['muted', 'Soluk metin', ''], ['line', 'Ayırıcı çizgi', ''], ['soft', 'Açık zemin', 'Kutuların gri zemini'], ['link', 'İlan açıklama metni', '']]],
  ['Detay Renkleri', [['blueSoft', '“İncele” etiketi zemini', ''], ['blue', '“İncele” etiketi yazısı', ''], ['btnBlue', 'Mavi buton', '“Tümünü Gör” butonu'], ['wa', 'WhatsApp butonu', '']]],
  ['Kurumsal Sayfa', [['purple', 'Koyu mor', ''], ['purple2', 'Mor (geçiş)', ''], ['lime', 'Neon vurgu', 'Etiketler ve vurgular']]]
];
const PRESETS = [
  ['Platin Kırmızı', { red: '#e3121a', redD: '#c40e15', navy: '#1a2245', navy2: '#242d59', band: '#1c2350' }],
  ['Okyanus Mavisi', { red: '#1f6fe5', redD: '#1557ba', navy: '#0f1e3a', navy2: '#16294d', band: '#132445' }],
  ['Zümrüt Yeşili', { red: '#0f9d6b', redD: '#0b7d55', navy: '#10241e', navy2: '#163229', band: '#132b23' }],
  ['Kraliyet Altını', { red: '#c8962e', redD: '#a77a1f', navy: '#1b1b22', navy2: '#26262f', band: '#202028' }],
  ['Bordo', { red: '#9e1b32', redD: '#7f1528', navy: '#221a24', navy2: '#2f2431', band: '#281e2a' }]
];
const FONTS = ['Montserrat', 'Poppins', 'Inter', 'Roboto', 'Open Sans', 'Nunito', 'Raleway', 'Lato', 'Manrope', 'Plus Jakarta Sans', 'DM Sans', 'Outfit', 'Rubik', 'Work Sans'];
ROUTES.tema = c => {
  setHead('Renkler & Tema', ['Ayarlar']);
  const VARS = { navy: 'navy', navy2: 'navy2', band: 'band', red: 'red', redD: 'red-d', text: 'text', ink: 'ink', muted: 'muted', line: 'line', soft: 'soft', blueSoft: 'blue-soft', blue: 'blue', link: 'link', btnBlue: 'btn-blue', lime: 'lime', purple: 'purple', purple2: 'purple2', wa: 'wa' };
  const cssOf = t => Object.entries(VARS).map(([k, v]) => t[k] ? `--${v}:${t[k]}` : '').filter(Boolean).join(';');
  const preview = t => `
    <div class="tprev" style="${esc(cssOf(t))};font-family:'${esc(t.font)}',sans-serif">
      <div class="tp-h"><span class="logo-box" style="font-size:14px;border-color:var(--red);color:var(--navy2)"><b style="color:var(--red)">${esc(S().logo?.bold)}</b> ${esc(S().logo?.rest)}</span><div class="tp-nav" style="color:var(--navy2)"><span style="color:var(--red)">Anasayfa</span><span>Satılık</span><span>Kiralık</span></div></div>
      <div class="tp-band" style="background:var(--band)"><b>Satılık Daire İlanları</b><small>Anasayfa / İlanlar</small></div>
      <div class="tp-b" style="background:#fff">
        <div class="tp-card"><div class="tp-img"><span class="tp-tag" style="background:var(--red)">VİLLA | DAİRE</span></div>
          <div style="font-weight:700;font-size:11.5px;color:var(--ink);margin-top:8px">HAVUZLU SATILIK 4+1 VİLLA</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;color:var(--text)"><b style="color:var(--ink)">12.750.000 ${esc(CUR())}</b><span style="background:var(--blue-soft);color:var(--blue);font-weight:700;padding:1px 8px">İncele</span></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="btn btn-sm" style="background:var(--red);color:#fff">Kırmızı Buton</span><span class="btn btn-sm" style="background:var(--navy2);color:#fff">Lacivert</span><span class="btn btn-sm" style="background:var(--btn-blue);color:#fff;border-radius:30px">Tümünü Gör</span></div>
        <div class="tp-k" style="background:linear-gradient(135deg,var(--purple),var(--purple2))"><span class="tp-pill" style="background:var(--lime);color:var(--purple)">Kurumsal</span><div style="font-weight:700;font-size:15px;margin-top:8px">18 Yılı Aşkın <span style="color:var(--lime)">Güvenle Satış</span></div></div>
        <div style="background:var(--soft);border-radius:10px;padding:10px;font-size:11px;color:var(--muted)">Açık zemin · <span style="color:var(--link)">ilan açıklaması</span></div>
      </div>
      <div class="tp-f" style="background:var(--navy2)">Footer · © ${new Date().getFullYear()} <span style="float:right;background:var(--wa);padding:2px 8px;border-radius:6px">WhatsApp</span></div>
    </div>`;
  editor(c, {
    get: () => S(), save: async w => { await putSettings(w); applyTheme(w.theme); },
    intro: 'Sitenin tüm renkleri ve yazı tipi. Değişiklikler sağdaki önizlemede anında görünür; kaydettiğinizde sitede ve bu panelde uygulanır.',
    sections: [
      { title: 'Hazır Paletler', icon: 'palette', fields: [{ t: 'sep', l: 'Tek tıkla uygula', h: '<div class="presets" id="presets"></div>' }] },
      { title: 'Yazı Tipi', icon: 'doc', fields: [{ k: 'theme.font', l: 'Google Fonts yazı tipi', t: 'select', w: 3, o: FONTS }] },
      ...THEME_FIELDS.map(([title, list]) => ({ title, icon: 'palette', fields: list.map(([k, l, hnt]) => ({ k: 'theme.' + k, l, t: 'color', w: 3, h: hnt })) }))
    ],
    after: (cc, work, redraw) => {
      if (!work.theme) work.theme = clone(DATA.defaults.theme);
      const wrap = h(`<div class="theme-grid"><div></div><div><div class="tp-slot"></div><button class="btn btn-light btn-sm btn-block" id="tReset" style="margin-top:14px">${ic('undo')}Varsayılan renklere dön</button></div></div>`);
      const cards = $$(':scope > .card', cc); cards[0].before(wrap); cards.forEach(x => wrap.firstElementChild.appendChild(x));
      const slot = $('.tp-slot', wrap); const upd = () => slot.innerHTML = preview(work.theme);
      upd(); cc.addEventListener('input', upd); cc.addEventListener('change', upd);
      $('#presets', cc).innerHTML = PRESETS.map(([n, p], i) => `<button type="button" class="preset" data-p="${i}"><i>${['red', 'navy2', 'band'].map(k => `<span style="background:${p[k]}"></span>`).join('')}</i>${n}</button>`).join('');
      $('#presets', cc).onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; Object.assign(work.theme, PRESETS[+b.dataset.p][1]); redraw(); toast(`“${PRESETS[+b.dataset.p][0]}” uygulandı. Kaydetmeyi unutmayın.`); };
      $('#tReset', cc).onclick = () => { Object.assign(work.theme, clone(DATA.defaults.theme)); redraw(); };
    }
  });
};
function applyTheme(t) {
  const VARS = { navy: 'navy', navy2: 'navy2', band: 'band', red: 'red', redD: 'red-d', text: 'text', ink: 'ink', muted: 'muted', line: 'line', soft: 'soft', blueSoft: 'blue-soft', blue: 'blue', link: 'link', btnBlue: 'btn-blue', lime: 'lime', purple: 'purple', purple2: 'purple2', wa: 'wa' };
  const s = $('#themeVars'); if (!s) return;
  s.textContent = `:root{${Object.entries(VARS).map(([k, v]) => t[k] ? `--${v}:${t[k]}` : '').filter(Boolean).join(';')}}body{font-family:'${t.font}',system-ui,sans-serif}`;
  if (t.font && !$(`link[data-font="${t.font}"]`)) document.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" data-font="${esc(t.font)}" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(t.font).replace(/%20/g, '+')}:wght@300;400;500;600;700;800&display=swap">`);
}

/* ---------- HESAP ---------- */
ROUTES.hesap = c => {
  setHead('Hesap & Şifre', ['Ayarlar']);
  c.innerHTML = `
  <div class="page-intro"><p>Yönetici paneline giriş bilgileriniz. Şifre veritabanında şifrelenmiş (scrypt) olarak saklanır.</p></div>
  <div class="card" style="max-width:720px"><div class="card-h"><span class="num">${ic('key')}</span><div><h2>Giriş Bilgileri</h2><p>Değişiklik için mevcut şifrenizi girmeniz gerekir.</p></div></div>
    <form class="card-b" id="accF" autocomplete="off"><div class="fgrid">
      <div class="fld"><label for="aE">E-posta</label><input class="inp" id="aE" type="email" value="${esc(DATA.email)}" autocomplete="username"></div>
      <div class="fld w2"><label for="aN">Yeni şifre</label><input class="inp" id="aN" type="password" placeholder="Değiştirmeyecekseniz boş bırakın" autocomplete="new-password"></div>
      <div class="fld w2"><label for="aN2">Yeni şifre (tekrar)</label><input class="inp" id="aN2" type="password" autocomplete="new-password"></div>
      <div class="fld w2"><label for="aC">Mevcut şifre <span style="color:var(--red)">*</span></label><input class="inp" id="aC" type="password" autocomplete="current-password" required></div>
      <div class="fld"><button class="btn btn-red" type="submit">${ic('save')}Bilgileri Güncelle</button></div>
    </div></form></div>`;
  $('#accF').onsubmit = async e => {
    e.preventDefault();
    const email = $('#aE').value.trim(), np = $('#aN').value, np2 = $('#aN2').value, cur = $('#aC').value;
    if (!cur) return toast('Mevcut şifrenizi girin.', true);
    if (np !== np2) return toast('Yeni şifreler eşleşmiyor.', true);
    await withBtn($('[type=submit]', e.target), async () => {
      const r = await api('PUT', '/api/admin/account', { currentPassword: cur, email, newPassword: np || undefined });
      DATA.email = r.email; $('.who span').textContent = r.email; $('.who i').textContent = r.email[0].toUpperCase();
      e.target.reset(); $('#aE').value = r.email; toast(np ? 'Şifre ve bilgiler güncellendi.' : 'Bilgiler güncellendi.');
    }).catch(() => {});
  };
};

/* ---------- YEDEKLEME ---------- */
ROUTES.yedek = c => {
  setHead('Yedekleme', ['Ayarlar']);
  c.innerHTML = `
  <div class="page-intro"><p>Sitenin tüm verisi tek bir dosya olarak indirilebilir ve geri yüklenebilir. ${DATA.env?.storage === 'remote' ? 'Görseller bulut depoda kalır; yedekte yalnızca adresleri bulunur.' : 'Görseller <code>public/uploads</code> klasöründedir; onları ayrıca kopyalayın.'}</p></div>
  <div class="dash">
    <div class="card"><div class="card-h"><span class="num">${ic('download')}</span><div><h2>Yedek Al</h2><p>İlanlar, yazılar, ayarlar, sayfa içerikleri ve mesajlar</p></div></div>
      <div class="card-b"><a class="btn btn-navy" href="/api/admin/backup" download>${ic('download')}Yedeği İndir (.json)</a></div></div>
    <div class="card"><div class="card-h"><span class="num">${ic('upload')}</span><div><h2>Yedekten Geri Yükle</h2><p>Mevcut verilerin üzerine yazılır.</p></div></div>
      <div class="card-b"><button class="btn btn-danger" id="rBtn">${ic('upload')}Yedek Dosyası Seç…</button></div></div>
  </div>`;
  $('#rBtn').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      try {
        const j = JSON.parse(await i.files[0].text());
        if (!await ask(`<b>${esc(i.files[0].name)}</b> geri yüklenecek${j.date ? ` (yedek tarihi: ${esc(new Date(j.date).toLocaleString('tr-TR'))})` : ''}.<br><br>Mevcut tüm veriler bu yedekteki verilerle değiştirilecek. Devam edilsin mi?`, { ok: 'Geri yükle' })) return;
        await api('POST', '/api/admin/restore', j); await loadData(); buildLinks(); updateBadge(); toast('Yedek geri yüklendi.');
      } catch (e) { toast(e.message.startsWith('Unexpected') ? 'Dosya okunamadı (geçerli bir JSON değil).' : e.message, true); }
    };
    i.click();
  };
};

/* ================= BAŞLAT ================= */
(async () => {
  try {
    const r = await fetch('/api/admin/me').then(x => x.json());
    if (!r.loggedIn) return showLogin();
    await loadData(); buildLinks(); showPanel();
  } catch { showLogin(); }
})();
})();
