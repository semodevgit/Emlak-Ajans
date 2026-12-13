/* ============================================================
   Görsel yükleme hattı (yalnız tarayıcı)

   SIKIŞTIRMA: Her fotoğraf yüklenmeden önce tarayıcıda 3 boyuta
   (uzun kenar 1920 / 1024 / 512 px) küçültülür ve WebP'ye çevrilir
   (tarayıcı WebP üretemiyorsa JPEG; saydam PNG → PNG). Adlar:
   <ad>~1920.webp, <ad>~1024.webp, <ad>~512.webp. İçeriğe yalnızca ~1920
   adresi yazılır; site bu addan srcset kurar.
   - Kalite önce 0.82; bütçe aşılırsa 0.77 → 0.72 (altına inilmez).
   - Kademeli yarılama ile küçültme, küçük boyutlarda hafif keskinleştirme.
   - EXIF (konum vb.) yeniden kodlamada silinir. GIF/ICO olduğu gibi gider.

   YÜKLEME:
   - direct: imzalı adres alınır, dosya tarayıcıdan doğrudan depoya gider
     (R2: ham PUT + imzalı başlıklar AYNEN; Supabase: FormData). Aynı anda 4.
   - local:  /api/admin/upload (yerel geliştirme ve demo).
   Bir istek en fazla 40 dosya: gruplar bölünmeden 39'luk parçalara ayrılır.
   ============================================================ */
import { api } from './admin-api';
import { kb } from '@/shared/format';
import { VAR_URL_RE } from '@/shared/images';

export interface UploadEnv { uploadMode: 'local' | 'direct'; demo: boolean }

const IMG_SIZES = [1920, 1024, 512] as const;
const IMG_BUDGET: Record<number, number> = { 1920: 380e3, 1024: 150e3, 512: 55e3 };
const MAX_FILE = 15 * 1024 * 1024;

let webpOk: boolean | undefined;
async function canWebp() {
  if (webpOk === undefined) {
    const c = document.createElement('canvas'); c.width = c.height = 2;
    const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/webp', 0.8)).catch(() => null);
    webpOk = !!b && b.type === 'image/webp';
  }
  return webpOk;
}

function scaleTo(src: CanvasImageSource & { width: number; height: number }, w: number, h: number) {
  let cur: CanvasImageSource = src, cw = src.width, ch = src.height;
  while (cw / 2 >= w * 1.05) { // kademeli yarılama: tek adımda küçültmenin tırtığı olmaz
    const n = document.createElement('canvas'); n.width = Math.round(cw / 2); n.height = Math.round(ch / 2);
    const x = n.getContext('2d')!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cur, 0, 0, n.width, n.height); cur = n; cw = n.width; ch = n.height;
  }
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const x = out.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(cur, 0, 0, w, h);
  return out;
}

/** Hafif keskinleştirme (3x3 çekirdek), kenarlara dokunmaz */
function sharpen(c: HTMLCanvasElement, a: number) {
  const x = c.getContext('2d', { willReadFrequently: true })!, { width: w, height: h } = c;
  if (w < 3 || h < 3) return;
  const im = x.getImageData(0, 0, w, h), s = im.data, o = new Uint8ClampedArray(s), k = 1 + 4 * a;
  for (let y = 1; y < h - 1; y++) for (let i = (y * w + 1) * 4, e = (y * w + w - 1) * 4; i < e; i += 4)
    for (let ch = 0; ch < 3; ch++) { const p = i + ch; o[p] = s[p] * k - a * (s[p - 4] + s[p + 4] + s[p - w * 4] + s[p + w * 4]); }
  im.data.set(o); x.putImageData(im, 0, 0);
}

function hasAlpha(src: CanvasImageSource) {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(src, 0, 0, 48, 48);
  const d = x.getImageData(0, 0, 48, 48).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

async function encode(c: HTMLCanvasElement, type: string, budget: number) {
  if (type === 'image/png') return new Promise<Blob | null>(r => c.toBlob(r, type));
  let b: Blob | null = null;
  for (const q of [0.82, 0.77, 0.72]) { b = await new Promise<Blob | null>(r => c.toBlob(r, type, q)); if (!b || b.size <= budget) break; }
  return b;
}

/** Bir dosyadan yüklenecek dosyaları üretir: [~1920, ~1024, ~512] ya da sıkıştırılamazsa [orijinal] */
export async function optimize(file: File, base: string, only = 0): Promise<File[]> {
  if (!/^image\/(jpeg|png|webp|avif|bmp|heic|heif)$/i.test(file.type) && !/\.(heic|heif)$/i.test(file.name)) return [file];
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { try { bmp = await createImageBitmap(file); } catch { return [file]; } }
  try {
    const alpha = /png|webp|avif/i.test(file.type) && hasAlpha(bmp);
    const type = (await canWebp()) ? 'image/webp' : alpha ? 'image/png' : 'image/jpeg';
    const ext = ({ 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' } as Record<string, string>)[type];
    const long = Math.max(bmp.width, bmp.height), out: File[] = [];
    for (const s of only ? [only] : IMG_SIZES) {
      const k = Math.min(1, s / long), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
      const c = scaleTo(bmp, w, h);
      if (k < 0.7 && s < 1920) sharpen(c, s === 512 ? 0.14 : 0.1);
      let blob: Blob | null = await encode(c, type, IMG_BUDGET[s] || IMG_BUDGET[1920]);
      // Zaten küçük ve aynı türde bir dosyaysa yeniden kodlamak yerine orijinali kullan
      if (k === 1 && file.type === type && file.size <= (blob?.size ?? Infinity)) blob = file;
      if (!blob) return [file];
      out.push(new File([blob], only ? `${base}.${ext}` : `${base}~${s}.${ext}`, { type }));
    }
    return out;
  } finally { bmp.close?.(); }
}

/** Güvenli, benzersiz dosya kökü */
export function fileBase(name: string, used: Set<string>) {
  let b = String(name).replace(/\.[^.]+$/, '').replace(/~\d+$/, '').replace(/[^\p{L}\d_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'gorsel';
  for (let i = 2, o = b; used.has(b.toLowerCase()); i++) b = `${o}-${i}`;
  used.add(b.toLowerCase());
  return b;
}

interface SignedItem { url: string; uploadUrl: string; method?: string; headers?: Record<string, string> }

/** Doğrudan yükleme: dosya tarayıcıdan depoya gider; sunucu yalnızca izin (imza) verir */
async function uploadDirect(files: File[]) {
  const big = files.find(f => f.size > MAX_FILE);
  if (big) throw new Error(`${big.name} 15 MB sınırını aşıyor.`);
  const { items } = await api<{ items: SignedItem[] }>('POST', '/api/admin/upload/sign', {
    files: files.map(f => ({ name: f.name, type: f.type, size: f.size })), caps: ['put']
  });
  const out: string[] = new Array(files.length);
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const i = next++, it = items[i];
      let r: Response;
      if (it.method === 'PUT' && it.headers) {
        // R2: content-type ve cache-control imzaya dahildir; başlıklar değiştirilmeden gönderilir
        r = await fetch(it.uploadUrl, { method: 'PUT', body: files[i], headers: it.headers });
      } else {
        const fd = new FormData(); fd.append('cacheControl', '31536000'); fd.append('', files[i]);
        r = await fetch(it.uploadUrl, { method: 'PUT', body: fd, headers: { 'x-upsert': 'false' } });
      }
      if (!r.ok) throw new Error(`${files[i].name} yüklenemedi (${r.status}).`);
      out[i] = it.url;
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, files.length) }, worker));
  return out;
}

/** Gruplar (her biri bir fotoğrafın boyutları) yüklenir; her grubun ilk (en büyük) adresi döner */
export async function sendGroups(groups: File[][], env: UploadEnv) {
  const out: string[] = [];
  for (let i = 0; i < groups.length;) {
    const part: File[][] = [];
    for (let n = 0; i < groups.length && (!part.length || n + groups[i].length <= 39); n += groups[i++].length) part.push(groups[i]);
    const flat = part.flat();
    const urls = env.uploadMode === 'direct'
      ? await uploadDirect(flat)
      : (await api<{ files: string[] }>('POST', '/api/admin/upload', flat.reduce((fd, f) => (fd.append('files', f), fd), new FormData()))).files;
    let k = 0;
    for (const g of part) { out.push(urls[k]); k += g.length; }
  }
  return out;
}

/** Seçilen dosyaları sıkıştırıp yükler. notify: ilerleme/sonuç bildirimi */
export async function uploadFiles(list: FileList | File[] | null, env: UploadEnv, notify: (msg: string, err?: boolean) => void) {
  const files = [...(list || [])].filter(f => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name));
  if (!files.length) { if (list?.length) notify('Lütfen görsel dosyası seçin.', true); return []; }
  notify(`${files.length} görsel sıkıştırılıyor…`);
  const used = new Set<string>(), groups: File[][] = [];
  // Demo'da görseller bellekte tutulur: tek, orta boy dosya yeter
  for (const f of files) groups.push(await optimize(f, fileBase(f.name, used), env.demo ? 1024 : 0));
  const before = files.reduce((a, f) => a + f.size, 0), after = groups.reduce((a, g) => a + g[0].size, 0);
  const out = (await sendGroups(groups, env)).filter(Boolean);
  notify(after < before * 0.9 ? `${out.length} görsel yüklendi · ${kb(before)} → ${kb(after)}` : `${out.length} görsel yüklendi.`);
  return out;
}

export function chooseFiles(multiple: boolean, accept = 'image/*') {
  return new Promise<FileList | null>(res => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
    i.onchange = () => res(i.files);
    i.click();
  });
}

/* ---------- Toplu araçlar (Medya sayfası) ----------
   6'şarlı partiler: sekme yarıda kapansa bile biten partiler kalıcıdır.
   Her parti: indir → (sıkıştır) → yükle → /media/replace → eskileri sil. */
type ReplaceResult = { changed?: string[] } & Record<string, unknown>;
interface OldFile { url: string; size: number }

async function replaceAndClean(map: Record<string, string>) {
  const r = await api<ReplaceResult>('POST', '/api/admin/media/replace', { map });
  for (const u of Object.keys(map)) await api('DELETE', '/api/admin/media?url=' + encodeURIComponent(u)).catch(() => {});
  return r;
}

/** Eski (boyut sürümü olmayan) görselleri sıkıştırıp 3 boyutlu WebP'ye çevirir */
export async function optimizeOld(list: OldFile[], env: UploadEnv, step: (done: number) => void, onDocs: (r: ReplaceResult) => void) {
  let done = 0, failed = 0, before = 0, after = 0;
  const used = new Set<string>();
  for (let i = 0; i < list.length; i += 6) {
    const batch = list.slice(i, i + 6), groups: File[][] = [], olds: OldFile[] = [];
    for (const x of batch) {
      try {
        const r = await fetch(x.url, { cache: 'no-store' });
        if (!r.ok) throw new Error();
        const b = await r.blob();
        const name = decodeURIComponent(x.url.split('/').pop()!.split('?')[0]).replace(/-[a-z0-9]{10,}(?=\.\w+$)/i, '');
        const g = await optimize(new File([b], name, { type: b.type || 'image/jpeg' }), fileBase(name, used));
        if (g.length < 2) { failed++; continue; }
        groups.push(g); olds.push(x);
      } catch { failed++; }
    }
    if (groups.length) {
      const urls = await sendGroups(groups, env), map: Record<string, string> = {};
      groups.forEach((g, j) => { if (urls[j]) { map[olds[j].url] = urls[j]; before += olds[j].size; after += g.reduce((a, f) => a + f.size, 0); } });
      onDocs(await replaceAndClean(map));
    }
    done += batch.length; step(done);
  }
  return { failed, before, after };
}

/** Boyut sürümlü görselleri yeniden sıkıştırmadan yeni depoya taşır (ör. Supabase → R2) */
export async function moveOld(list: OldFile[], env: UploadEnv, step: (done: number) => void, onDocs: (r: ReplaceResult) => void) {
  let done = 0, failed = 0, moved = 0;
  const used = new Set<string>();
  for (let i = 0; i < list.length; i += 6) {
    const batch = list.slice(i, i + 6), groups: File[][] = [], olds: OldFile[] = [];
    for (const x of batch) {
      try {
        const m = x.url.match(VAR_URL_RE);
        if (!m) throw new Error();
        const name = decodeURIComponent(m[1].split('/').pop()!).replace(/-[a-z0-9]{10,}$/i, ''), base = fileBase(name, used);
        const g: File[] = [];
        for (const s of IMG_SIZES) {
          const r = await fetch(`${m[1]}~${s}.${m[3]}`, { cache: 'no-store' });
          if (!r.ok) { if (s === 1920) throw new Error(); continue; } // küçük boyutu eksikse olanlar taşınır
          const b = await r.blob();
          g.push(new File([b], `${base}~${s}.${m[3].toLowerCase()}`, { type: b.type || 'image/webp' }));
        }
        groups.push(g); olds.push(x);
      } catch { failed++; }
    }
    if (groups.length) {
      const urls = await sendGroups(groups, env), map: Record<string, string> = {};
      groups.forEach((_, j) => { if (urls[j]) { map[olds[j].url] = urls[j]; moved++; } });
      onDocs(await replaceAndClean(map));
    }
    done += batch.length; step(done);
  }
  return { failed, moved };
}
