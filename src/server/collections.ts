/* ============================================================
   Liste koleksiyonları: ilanlar, yazılar, danışmanlar
   Kayıtlar bir belge içinde dizi olarak tutulur; ekleme/güncelleme/
   silme bütün diziyi yeniden yazar (put).
   ============================================================ */
import type { Agent, Db, Listing, Post } from '@/types/domain';
import { slugify, today } from '@/shared/format';
import { put } from './db';
import { HttpError } from './http';

export const COLLECTIONS = ['listings', 'posts', 'agents'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];
type Item = Listing | Post | Agent;
type Raw = Record<string, unknown>;

/** İlan numaraları 1000'den başlar */
const idFloor = (n: CollectionName) => (n === 'listings' ? 1000 : 0);
export const nextId = (db: Db, n: CollectionName) => (db[n] as Item[]).reduce((m, x) => Math.max(m, Number(x.id) || 0), idFloor(n)) + 1;

/** Gelen kaydı türüne göre düzeltir: yazıya benzersiz slug, ilana sayısal alanlar */
export function prepare(db: Db, n: CollectionName, raw: Raw, id: number): Item {
  const item = { ...raw, id } as Raw;
  if (n === 'posts') {
    const base = slugify(item.slug || item.title);
    let s = base, i = 2;
    while (db.posts.some(p => p.slug === s && p.id !== id)) s = `${base}-${i++}`;
    item.slug = s;
  }
  if (n === 'listings') {
    for (const k of ['price', 'm2', 'net', 'katlar', 'yas', 'lat', 'lng', 'ag']) {
      if (item[k] !== undefined && item[k] !== '') item[k] = Number(item[k]) || 0;
    }
    for (const k of ['imgs', 'feats', 'ozel']) if (!Array.isArray(item[k])) item[k] = [];
    if (!item.date) item.date = today();
  }
  return item as unknown as Item;
}

const asObject = (v: unknown): Raw => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new HttpError(400, 'Geçersiz veri.');
  return v as Raw;
};

export async function createItem(db: Db, n: CollectionName, body: unknown) {
  const raw = asObject(body);
  const wanted = Number(raw.id);
  const list = db[n] as Item[];
  const id = wanted && !list.some(x => x.id === wanted) ? wanted : nextId(db, n);
  const item = prepare(db, n, raw, id);
  await put(db, n, [item, ...list] as never);
  return item;
}

export async function updateItem(db: Db, n: CollectionName, id: number, body: unknown) {
  const list = (db[n] as Item[]).slice();
  const i = list.findIndex(x => x.id === id);
  if (i < 0) throw new HttpError(404, 'Kayıt bulunamadı.');
  const raw = asObject(body);
  let newId = id;
  // İlan numarası değiştirilebilir (çakışma kontrolüyle)
  if (n === 'listings' && Number(raw.id) && Number(raw.id) !== id) {
    if (list.some(x => x.id === Number(raw.id))) throw new HttpError(400, `${raw.id} numaralı başka bir ilan zaten var.`);
    newId = Number(raw.id);
  }
  list[i] = prepare(db, n, raw, newId);
  await put(db, n, list as never);
  return list[i];
}

export async function removeItem(db: Db, n: CollectionName, id: number) {
  const list = (db[n] as Item[]).filter(x => x.id !== id);
  if (list.length === (db[n] as Item[]).length) throw new HttpError(404, 'Kayıt bulunamadı.');
  await put(db, n, list as never);
}

/** Toplu sıralama / değişiklik (danışmanlar listesi gibi) */
export async function replaceAll(db: Db, n: CollectionName, body: unknown) {
  if (!Array.isArray(body)) throw new HttpError(400, 'Geçersiz veri.');
  await put(db, n, body as never);
}
