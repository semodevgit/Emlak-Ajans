/* ============================================================
   DEMO kurulumu: yazma istekleri "başarılı gibi" yanıtlanır, hiçbir
   şey kaydedilmez. Panel normal çalışıyormuş gibi görünür.
   ============================================================ */
import type { Db } from '@/types/domain';
import { clone } from '@/shared/format';
import { type CollectionName, prepare } from './collections';

const demoIds: Partial<Record<CollectionName, number>> = {};

/** Liste koleksiyonuna ekleme/güncelleme: kaydedilmeden hazırlanmış kayıt döner */
export function demoSaveItem(db: Db, n: CollectionName, body: unknown, id?: number) {
  const item = clone((body || {}) as Record<string, unknown>);
  let newId = id || Number(item.id);
  if (!id || !newId) {
    const max = (db[n] as { id: number }[]).reduce((m, x) => Math.max(m, Number(x.id) || 0), n === 'listings' ? 1000 : 0);
    demoIds[n] = Math.max(demoIds[n] || max, max) + 1;
    newId = demoIds[n]!;
  }
  if (n === 'listings' && id && Number(item.id)) newId = Number(item.id);
  return prepare(db, n, item, newId);
}

/** Demo yüklemesi: görseller veri adresi (data:) olarak döner; bellekte kalır, kalıcı değildir */
export async function demoUploads(files: File[]) {
  const out: string[] = [];
  for (const f of files.slice(0, 20)) {
    if (!/^image\//.test(f.type) || f.type === 'image/svg+xml' || f.size > 3 * 1024 * 1024) continue;
    out.push(`data:${f.type};base64,${Buffer.from(await f.arrayBuffer()).toString('base64')}`);
  }
  return out;
}
