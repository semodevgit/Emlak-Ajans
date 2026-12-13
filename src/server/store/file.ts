/* ============================================================
   Yerel depolama sürücüsü
   - Veriler:   data/*.json
   - Görseller: public/uploads/
   Yerel geliştirme içindir. Vercel'de dosya sistemi salt okunur
   olduğundan orada "readOnly" açılır: yazılanlar bellekte kalır
   (yalnızca DEMO kurulumları için uygundur).
   ============================================================ */
import fs from 'node:fs';
import path from 'node:path';
import type { Message, MediaFile } from '@/types/domain';
import { HttpError } from '../http-error';
import type { Store } from './types';

export const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.ico']);

export function fileStore({ root, readOnly }: { root: string; readOnly: boolean }): Store {
  const DATA_DIR = path.join(root, 'data');
  const UPLOAD_DIR = path.join(root, 'public', 'uploads');
  if (!readOnly) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  const file = (n: string) => path.join(DATA_DIR, n + '.json');
  const mem: Record<string, unknown> = {}; // salt okunur modda yazılanlar burada kalır

  function read<T = unknown>(n: string): T | undefined {
    if (n in mem) return mem[n] as T;
    try { return JSON.parse(fs.readFileSync(file(n), 'utf8')) as T; } catch { return undefined; }
  }
  function write(n: string, v: unknown) {
    if (readOnly) { mem[n] = v; return; }
    const p = file(n), tmp = `${p}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(v, null, 2), 'utf8');
    fs.renameSync(tmp, p); // yarım yazılmış dosya oluşmaz
  }

  const msgs = () => read<Message[]>('messages') || [];

  function walk(dir: string, out: MediaFile[] = []) {
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else if (IMG_EXT.has(path.extname(e.name).toLowerCase())) {
        const st = fs.statSync(p);
        out.push({ url: '/uploads/' + path.relative(UPLOAD_DIR, p).split(path.sep).join('/'), size: st.size, mtime: st.mtimeMs });
      }
    }
    return out;
  }

  return {
    kind: 'file',
    readOnly,
    uploadDir: UPLOAD_DIR,
    meta: {},

    async loadDocs(names) {
      const out: Record<string, unknown> = {};
      for (const n of names) out[n] = read(n);
      return out;
    },
    async saveDoc(n, v) { write(n, v); },
    async saveDocs(docs) { for (const [n, v] of Object.entries(docs)) write(n, v); },

    messages: {
      async list() { return msgs(); },
      async add(m) {
        const all = msgs(); all.unshift(m);
        if (all.length > 5000) all.length = 5000;
        write('messages', all);
        return m;
      },
      async update(id, patch) {
        const all = msgs(), m = all.find(x => x.id === id);
        if (!m) return null;
        Object.assign(m, patch); write('messages', all);
        return m;
      },
      async readAll() { const all = msgs(); all.forEach(m => { m.read = true; }); write('messages', all); },
      async remove(id) { write('messages', msgs().filter(x => x.id !== id)); },
      async replaceAll(list) { write('messages', list); }
    },

    media: {
      async list() { return walk(UPLOAD_DIR); },
      async remove(url) {
        if (!String(url).startsWith('/uploads/')) throw new HttpError(400, 'Geçersiz dosya.');
        const p = path.resolve(UPLOAD_DIR, decodeURIComponent(url.slice('/uploads/'.length)));
        if (!p.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(p)) throw new HttpError(404, 'Dosya bulunamadı.');
        if (readOnly) return;
        fs.unlinkSync(p);
      }
    }
  };
}
