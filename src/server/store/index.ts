/* ============================================================
   Depolama seçimi
   | Koşul                       | Sürücü                              |
   | DATA_API_KEY tanımlı        | remote (anahtar) — Vercel dışı      |
   | Vercel'de ve DEMO değil     | remote (OIDC) — varsayılan kurulum  |
   | Vercel'de + DEMO            | file, readOnly (bellekte kalır)     |
   | Yerel                       | file (data/*.json, public/uploads)  |
   ============================================================ */
import { getVercelOidcTokenSync } from '@vercel/oidc';
import { DATA_API_TIMEOUT_MS, DATA_API_URL, DEMO, IS_VERCEL } from '../config';
import { fileStore } from './file';
import { remoteStore } from './remote';
import type { Store } from './types';

/**
 * Vercel her isteğe o projenin imzalı kimliğini (x-vercel-oidc-token, < 1 saat) ekler.
 * @vercel/oidc bu başlığı Vercel'in istek bağlamından okur: jeton YALNIZCA o isteğin
 * zincirinde görünür, istekler arasında paylaşılmaz. Başlık yoksa (build) VERCEL_OIDC_TOKEN.
 * Uyarı: "son görülen jeton" gibi paylaşılan bir değişken yazmayın; sahte jeton gönderen
 * biri başka ziyaretçilerin isteklerini bozabilir.
 */
function requestOidcToken() {
  try { return getVercelOidcTokenSync(); } catch { return ''; }
}

function createStore(): Store {
  if (process.env.DATA_API_KEY) {
    return remoteStore({ url: DATA_API_URL, token: () => process.env.DATA_API_KEY || '', timeoutMs: DATA_API_TIMEOUT_MS, oidc: false });
  }
  if (IS_VERCEL && !DEMO) {
    return remoteStore({ url: DATA_API_URL, token: requestOidcToken, timeoutMs: DATA_API_TIMEOUT_MS, oidc: true });
  }
  return fileStore({ root: process.cwd(), readOnly: IS_VERCEL });
}

/* Sunucu örneği başına tek sürücü (geliştirmede modül yeniden yüklense de korunur) */
const g = globalThis as unknown as { __emlakStore?: Store };
export const store: Store = (g.__emlakStore ??= createStore());

export type { Store, SignedUpload, UploadRequest } from './types';
