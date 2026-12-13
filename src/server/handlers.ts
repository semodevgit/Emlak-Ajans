/* ============================================================
   Tekrarlanan yönetici uçları için route handler üreticileri.
   app/api/admin/<ad>/route.ts dosyaları bunları dışa aktarır; böylece
   her dosya yalnızca hangi belgeyi/koleksiyonu sunduğunu söyler.
   ============================================================ */
import type { Db } from '@/types/domain';
import { adminRoute } from './auth';
import { type CollectionName, createItem, removeItem, replaceAll, updateItem } from './collections';
import { DEMO } from './config';
import { put } from './db';
import { demoSaveItem } from './demo';
import { HttpError, isPlainObject, json, readJson } from './http';

/* ---------- Tek parça belgeler: settings, content, locations (tam değiştirme) ---------- */
type WholeDoc = 'settings' | 'content' | 'locations';

export function documentRoutes(name: WholeDoc) {
  return {
    PUT: adminRoute(async ({ req, db }) => {
      const v = await readJson(req);
      const ok = name === 'locations' ? Array.isArray(v) : isPlainObject(v);
      if (!ok) throw new HttpError(400, 'Geçersiz veri.');
      // Marka sürümü sunucuya aittir: istemciden geleni yok say
      if (name === 'settings') (v as Db['settings'])._brandV = db.settings._brandV;
      if (!DEMO) await put(db, name, v as never);
      return json({ ok: true, data: v });
    })
  };
}

/* ---------- Liste koleksiyonları: listings, posts, agents ---------- */
export function collectionRoutes(n: CollectionName) {
  return {
    /** Yeni kayıt */
    POST: adminRoute(async ({ req, db }) => {
      const body = await readJson(req);
      const item = DEMO ? demoSaveItem(db, n, body) : await createItem(db, n, body);
      return json({ ok: true, item });
    }),
    /** Toplu sıralama / değişiklik */
    PUT: adminRoute(async ({ req, db }) => {
      const body = await readJson(req);
      if (!DEMO) await replaceAll(db, n, body);
      return json({ ok: true });
    })
  };
}

export function collectionItemRoutes(n: CollectionName) {
  const idOf = (p: { id: string }) => {
    const id = Number(p.id);
    if (!Number.isFinite(id)) throw new HttpError(404, 'Kayıt bulunamadı.');
    return id;
  };
  return {
    PUT: adminRoute<{ id: string }>(async ({ req, db, params }) => {
      const id = idOf(params), body = await readJson(req);
      const item = DEMO ? demoSaveItem(db, n, body, id) : await updateItem(db, n, id, body);
      return json({ ok: true, item });
    }),
    DELETE: adminRoute<{ id: string }>(async ({ db, params }) => {
      if (!DEMO) await removeItem(db, n, idOf(params));
      return json({ ok: true });
    })
  };
}
