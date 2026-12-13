/* ============================================================
   Medya kütüphanesi
   Görseller HİÇBİR sunucu fonksiyonundan geçmez (remote modda):
   panel imzalı adres alır, dosyayı doğrudan depoya (R2 / Supabase)
   yükler; ziyaretçi deponun CDN'inden okur. Burada yalnızca liste,
   silme ve içerikteki adres değişimi var. Yerel modda (geliştirme)
   dosyalar public/uploads/YYYY-MM/ altına yazılır.
   ============================================================ */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Db, MediaFile } from '@/types/domain';
import { slugify } from '@/shared/format';
import { safeUrl, VAR_NAME_RE, VAR_URL_RE, VARIANT_SIZES } from '@/shared/images';
import { putMany } from './db';
import { HttpError } from './http';
import { store } from './store';
import { IMG_EXT } from './store/file';

/** Görsel adreslerinin geçebileceği belgeler */
export const MEDIA_DOCS = ['settings', 'content', 'listings', 'posts', 'agents'] as const;
const MAX_FILE = 15 * 1024 * 1024;

const jsonEscaped = (s: string) => JSON.stringify(s).slice(1, -1);

/**
 * Bir fotoğrafın boyutları (~1920/~1024/~512) tek kayıt olarak döner: url = en büyüğü
 * (içerikte geçen adres), thumb = en küçüğü, size = toplam. used = içerikte kaç yerde geçtiği
 * (metin araması: yaklaşık). Örnek görseller (/uploads/seed/) listede gösterilmez.
 */
export async function listMedia(db: Db): Promise<MediaFile[]> {
  const all = JSON.stringify(MEDIA_DOCS.map(k => db[k]));
  const groups = new Map<string, MediaFile & { w: number; tw: number }>();
  for (const f of await store.media.list()) {
    if (f.url.startsWith('/uploads/seed/')) continue;
    const m = f.url.match(VAR_URL_RE), key = m ? m[1] + '|' + m[3].toLowerCase() : f.url;
    const g = groups.get(key);
    if (!g) { groups.set(key, { ...f, w: m ? +m[2] : 0, thumb: f.url, tw: m ? +m[2] : 0 }); continue; }
    g.size += f.size; g.mtime = Math.max(g.mtime, f.mtime);
    if (m && +m[2] > g.w) { g.url = f.url; g.w = +m[2]; }
    if (m && +m[2] < g.tw) { g.thumb = f.url; g.tw = +m[2]; }
  }
  return [...groups.values()]
    .map(({ w, tw: _tw, ...f }) => ({ ...f, variants: w > 0, used: all.split(jsonEscaped(f.url)).length - 1 }))
    .sort((a, b) => b.mtime - a.mtime);
}

/** Görseli ve (varsa) aynı fotoğrafın diğer boyutlarını siler */
export async function removeMedia(url: string) {
  await store.media.remove(url);
  if (!VAR_URL_RE.test(url)) return;
  for (const s of VARIANT_SIZES) {
    const u = url.replace(VAR_URL_RE, `$1~${s}.$3`);
    if (u !== url) await store.media.remove(u).catch(() => {});
  }
}

/**
 * Eski görsel adreslerini yenileriyle BÜTÜN belgelerde değiştirir (optimize / depo taşıma).
 * Yeni adres boyut sürümlü olmalı ve güvenli bir adres olmalı.
 */
export async function replaceMediaUrls(db: Db, map: unknown, persist: boolean) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw new HttpError(400, 'Geçersiz istek.');
  const pairs = Object.entries(map).slice(0, 200).filter((p): p is [string, string] => {
    const [a, b] = p;
    return typeof a === 'string' && typeof b === 'string' && !!a && a.length < 600 && b.length < 600 && a !== b
      && !!safeUrl(a) && !!safeUrl(b) && VAR_URL_RE.test(b);
  });
  const docs: Partial<Db> = {};
  for (const k of MEDIA_DOCS) {
    let s = JSON.stringify(db[k]);
    const before = s;
    for (const [a, b] of pairs) s = s.split(jsonEscaped(a)).join(jsonEscaped(b));
    if (s !== before) (docs as Record<string, unknown>)[k] = JSON.parse(s);
  }
  if (Object.keys(docs).length && persist) await putMany(db, docs);
  return { changed: Object.keys(docs), docs };
}

/* ---------- Yerel yükleme (yalnız file modu) ---------- */
const newStem = (base: string) =>
  `${slugify(base, 'gorsel').slice(0, 40)}-${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;

/**
 * Panel aynı fotoğrafın boyutlarını "<ad>~1920.webp, <ad>~1024.webp…" diye yollar:
 * hepsi aynı kökü paylaşır (site srcset'i bu sözleşmeye dayanır).
 */
export async function saveLocalUploads(files: File[]) {
  if (!store.uploadDir || store.readOnly) throw new HttpError(400, 'Bu kurulumda görseller doğrudan depoya yüklenir.');
  const d = new Date();
  const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const dir = path.join(store.uploadDir, month);
  fs.mkdirSync(dir, { recursive: true });
  const stems: Record<string, string> = {};
  const out: string[] = [];
  for (const f of files.slice(0, 40)) {
    const ext = path.extname(f.name).toLowerCase();
    if (!IMG_EXT.has(ext) || !/^image\//.test(f.type)) continue;
    if (f.size > MAX_FILE) throw new HttpError(400, 'Dosya 15 MB sınırını aşıyor.');
    const base = path.basename(f.name, ext), m = base.match(VAR_NAME_RE);
    const stem = m ? (stems[m[1]] ??= newStem(m[1])) : newStem(base);
    const name = `${stem}${m ? '~' + m[2] : ''}${ext}`;
    fs.writeFileSync(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    out.push(`/uploads/${month}/${name}`);
  }
  if (!out.length) throw new HttpError(400, 'Yalnızca JPG, PNG, WEBP, GIF, AVIF veya ICO görseller yüklenebilir.');
  return out;
}
