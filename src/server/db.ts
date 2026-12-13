/* ============================================================
   Veri katmanı
   - loadDb():  bütün belgeleri tek istekte okur; eksikleri varsayılanla
                tohumlar, marka geçişini ve ADMIN env senkronunu çalıştırır,
                değişeni TEK toplu yazımla kaydeder.
   - getDb():   ziyaretçi okumaları kısa süre önbellekli (remote: 5 sn).
                Yönetici istekleri HER ZAMAN { fresh: true } kullanır:
                başka bir örnekte yapılan değişikliği ezmemek için.
   - put/putMany: depoya yazar, bellekteki db'yi ve önbelleği günceller.
   ============================================================ */
import DEFAULTS from '@/content/defaults';
import type { Db, DocName } from '@/types/domain';
import { clone } from '@/shared/format';
import * as brand from './brand';
import { DOC_NAMES } from './config';
import { adminEnvFingerprint, newAdmin } from './password';
import { store } from './store';

const CACHE_TTL = process.env.CACHE_TTL_MS !== undefined ? Number(process.env.CACHE_TTL_MS) : store.kind === 'remote' ? 5000 : 0;

/* Örnek başına önbellek (geliştirmede modül yeniden yüklense de korunur) */
type CacheState = { db: Db | null; at: number; inflight: Promise<Db> | null };
const g = globalThis as unknown as { __emlakDb?: CacheState };
const state: CacheState = (g.__emlakDb ??= { db: null, at: 0, inflight: null });

const SEEDS: Record<Exclude<DocName, 'admin'>, unknown> = {
  settings: DEFAULTS.settings, content: DEFAULTS.content, locations: DEFAULTS.locations,
  agents: DEFAULTS.agents, listings: DEFAULTS.listings, posts: DEFAULTS.posts
};

async function loadDb(): Promise<Db> {
  const docs = await store.loadDocs(DOC_NAMES);
  const db = {} as Record<DocName, unknown>;
  const changed: Partial<Record<DocName, unknown>> = {};
  for (const n of DOC_NAMES) {
    if (docs[n] == null) { db[n] = n === 'admin' ? newAdmin() : clone(SEEDS[n]); changed[n] = db[n]; }
    else db[n] = docs[n];
  }
  const typed = db as unknown as Db;

  // ADMIN_EMAIL / ADMIN_PASSWORD değiştiyse giriş bilgileri sıfırlanır (içerik korunur)
  const fp = adminEnvFingerprint();
  if (fp && typed.admin.envFp !== fp) { typed.admin = { ...newAdmin(), envFp: fp }; changed.admin = typed.admin; }

  // Sürümlü marka geçişi (idempotent)
  if (brand.migrate(typed)) Object.assign(changed, { settings: typed.settings, content: typed.content, posts: typed.posts, agents: typed.agents });

  // Örnek görsellerin eski .jpg adresleri → sıkıştırılmış WebP boyut sürümleri (bir kez yazılır)
  for (const n of ['settings', 'content', 'listings', 'posts', 'agents'] as const) {
    const s = JSON.stringify(typed[n]);
    if (!s || !s.includes('/uploads/seed/')) continue;
    const t = s.replace(/\/uploads\/seed\/([a-z0-9]+)\.jpg/g, '/uploads/seed/$1~1920.webp');
    if (t !== s) { (typed as unknown as Record<string, unknown>)[n] = JSON.parse(t); changed[n] = typed[n]; }
  }

  if (Object.keys(changed).length) await store.saveDocs(changed); // ilk kurulum / tek seferlik geçiş
  return typed;
}

export async function getDb({ fresh = false } = {}): Promise<Db> {
  if (!fresh && state.db && Date.now() - state.at < CACHE_TTL) return state.db;
  // Ortak yükleme başarısızsa, ona katılan istek KENDİ kimliğiyle taze dener (bu davranışı koruyun)
  if (!fresh && state.inflight) return state.inflight.catch(() => getDb({ fresh: true }));
  const p = loadDb().then(db => { state.db = db; state.at = Date.now(); return db; });
  if (!fresh) {
    state.inflight = p;
    p.finally(() => { if (state.inflight === p) state.inflight = null; }).catch(() => {});
  }
  return p;
}

export async function put<K extends DocName>(db: Db, name: K, value: Db[K]) {
  await store.saveDoc(name, value);
  db[name] = value;
  state.db = db; state.at = Date.now();
}

export async function putMany(db: Db, docs: Partial<Db>) {
  await store.saveDocs(docs);
  Object.assign(db, docs);
  state.db = db; state.at = Date.now();
}

export { store };
