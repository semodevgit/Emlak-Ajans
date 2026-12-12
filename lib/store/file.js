/* ============================================================
   Yerel depolama sürücüsü
   - Veriler:   data/*.json
   - Görseller: public/uploads/
   Yerel geliştirme içindir. Vercel'de dosya sistemi salt okunur
   olduğundan orada "readOnly" açılır: veriler bellekte tutulur
   (yalnızca DEMO kurulumları için uygundur).
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const IMG_EXT = { '.jpg': 1, '.jpeg': 1, '.png': 1, '.webp': 1, '.gif': 1, '.avif': 1, '.ico': 1 };

module.exports = function fileStore({ root, readOnly = false }) {
  const DATA_DIR = path.join(root, 'data');
  const UPLOAD_DIR = path.join(root, 'public', 'uploads');
  if (!readOnly) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  const file = n => path.join(DATA_DIR, n + '.json');
  const mem = {}; // salt okunur modda yazılanlar burada kalır

  function read(n) {
    if (n in mem) return mem[n];
    try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return undefined; }
  }
  function write(n, v) {
    if (readOnly) { mem[n] = v; return; }
    const p = file(n), tmp = `${p}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(v, null, 2), 'utf8');
    fs.renameSync(tmp, p); // yarım yazılmış dosya oluşmaz
  }

  const msgs = () => read('messages') || [];

  function walk(dir, out = []) {
    let entries; try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p, out);
      else if (IMG_EXT[path.extname(e.name).toLowerCase()]) {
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
      const out = {};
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
        write('messages', all); return m;
      },
      async update(id, patch) {
        const all = msgs(), m = all.find(x => x.id === id);
        if (!m) return null;
        Object.assign(m, patch); write('messages', all); return m;
      },
      async readAll() { const all = msgs(); all.forEach(m => { m.read = true; }); write('messages', all); },
      async remove(id) { write('messages', msgs().filter(x => x.id !== id)); },
      async replaceAll(list) { write('messages', list); }
    },

    media: {
      async list() { return walk(UPLOAD_DIR); },
      async remove(url) {
        if (!String(url).startsWith('/uploads/')) { const e = new Error('Geçersiz dosya.'); e.status = 400; throw e; }
        const p = path.resolve(UPLOAD_DIR, decodeURIComponent(url.slice('/uploads/'.length)));
        if (!p.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(p)) { const e = new Error('Dosya bulunamadı.'); e.status = 404; throw e; }
        if (readOnly) return;
        fs.unlinkSync(p);
      }
    }
  };
};
