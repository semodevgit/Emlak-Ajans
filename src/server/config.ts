/* ============================================================
   Çalışma ortamı. Kurulum sıfır ayarlıdır: Vercel'de yalnızca
   ADMIN_EMAIL ve ADMIN_PASSWORD girilir, gerisi buradaki
   varsayılanlardan gelir. Yeni ZORUNLU ortam değişkeni eklemeyin.
   ============================================================ */
import pkg from '../../package.json';

export const IS_VERCEL = !!process.env.VERCEL;

/** DEMO=1 ya da package.json içinde "demo": true → yazma istekleri kaydedilmez */
export const DEMO = process.env.DEMO ? process.env.DEMO === '1' : !!(pkg as { demo?: boolean }).demo;

/** Veri servisi adresi koda gömülü: müşteri kurulumunda hiçbir ayar gerekmez */
export const DEFAULT_DATA_API = 'https://emlak-veritabani.vercel.app';
export const DATA_API_URL = process.env.DATA_API_URL || DEFAULT_DATA_API;
export const DATA_API_TIMEOUT_MS = Number(process.env.DATA_API_TIMEOUT_MS) || 10000;

/** Panel girişi: env yoksa (yerel) varsayılan; demoda ekranda gösterilen hesap */
export const DEFAULT_ADMIN = DEMO
  ? { email: 'demo@demoemlak.com', password: 'demo1234' }
  : { email: process.env.ADMIN_EMAIL || 'platinemlak@gmail.com', password: process.env.ADMIN_PASSWORD || 'platinadmin' };

/** Vercel Web Analytics: yalnızca Vercel'de ve VERCEL_ANALYTICS=0 değilse */
export const ANALYTICS_ENABLED = IS_VERCEL && process.env.VERCEL_ANALYTICS !== '0';

/** Belge adları (veri servisinde her site için birer JSON belgesi) */
export const DOC_NAMES = ['settings', 'content', 'locations', 'agents', 'listings', 'posts', 'admin'] as const;

/** Yedeğe giren bölümler: admin yerine mesajlar */
export const BACKUP_SECTIONS = ['settings', 'content', 'locations', 'agents', 'listings', 'posts', 'messages'] as const;
export const BACKUP_APPS = ['emlak-ajans', 'platinemlak'];
