/* ============================================================
   Yedekleme: { app: 'emlak-ajans', version: 2, ...belgeler, messages }
   Eski 'platinemlak' yedekleri de kabul edilir.
   ============================================================ */
import type { Db, Message } from '@/types/domain';
import * as brand from './brand';
import { BACKUP_APPS, BACKUP_SECTIONS } from './config';
import { putMany } from './db';
import { HttpError, isPlainObject } from './http';
import { store } from './store';

const ARRAY_SECTIONS = new Set(['locations', 'agents', 'listings', 'posts', 'messages']);

export async function buildBackup(db: Db) {
  const out: Record<string, unknown> = { app: 'emlak-ajans', version: 2, date: new Date().toISOString() };
  for (const n of BACKUP_SECTIONS) out[n] = n === 'messages' ? await store.messages.list() : db[n];
  return out;
}

export async function restoreBackup(db: Db, body: unknown) {
  if (!isPlainObject(body) || !BACKUP_APPS.includes(String(body.app))) throw new HttpError(400, 'Bu dosya geçerli bir site yedeği değil.');
  for (const n of BACKUP_SECTIONS) {
    if (body[n] === undefined) continue;
    if (ARRAY_SECTIONS.has(n) !== Array.isArray(body[n])) throw new HttpError(400, `Yedekte "${n}" bölümü bozuk.`);
  }
  const docs: Record<string, unknown> = {};
  for (const n of BACKUP_SECTIONS) if (body[n] !== undefined && n !== 'messages') docs[n] = body[n];
  // Geri yüklenen ayarlarda marka sürümü silinir: geçiş yeniden çalışsın
  if (isPlainObject(docs.settings)) {
    delete docs.settings._brandV;
    const tmp = { settings: docs.settings, content: docs.content || db.content, posts: docs.posts || db.posts } as unknown as brand.BrandDocs;
    if (brand.migrate(tmp)) Object.assign(docs, tmp);
  }
  await putMany(db, docs as Partial<Db>);
  if (body.messages !== undefined) await store.messages.replaceAll(body.messages as Message[]);
}
