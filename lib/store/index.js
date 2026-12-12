'use strict';
const { AsyncLocalStorage } = require('async_hooks');
const fileStore = require('./file');
const remoteStore = require('./remote');

/* Veri servisi adresi koda gömülü: müşteri kurulumunda hiçbir ayar gerekmez. */
const DEFAULT_DATA_API = 'https://emlak-veritabani.vercel.app';

/* Hangi depolama?
   - Vercel'de (demo değilse): Emlak-Veritabani. Site, Vercel'in her projeye verdiği
     imzalı kimlikle (OIDC) bağlanır; anahtar gerekmez. Her Vercel projesi ayrı bir sitedir.
   - DATA_API_KEY verilmişse (Vercel dışı sunucu): anahtarla aynı servis.
   - Yerelde: data/*.json dosyaları.  Demo: salt okunur dosyalar. */
function createStore({ root, isVercel, demo }) {
  const url = process.env.DATA_API_URL || DEFAULT_DATA_API;
  const timeoutMs = +process.env.DATA_API_TIMEOUT_MS || 10000;
  if (process.env.DATA_API_KEY) return remoteStore({ url, key: () => process.env.DATA_API_KEY, timeoutMs });
  if (isVercel && !demo) {
    // Vercel her isteğe güncel kimliği x-vercel-oidc-token başlığıyla ekler (1 saatten kısa ömürlü).
    // Her istek yalnızca KENDİ kimliğini kullanır; istekler arasında paylaşılmaz.
    const als = new AsyncLocalStorage();
    const store = remoteStore({ url, key: () => als.getStore() || process.env.VERCEL_OIDC_TOKEN || '', timeoutMs, oidc: true });
    store.withToken = (t, fn) => (t ? als.run(t, fn) : fn());
    return store;
  }
  return fileStore({ root, readOnly: !!isVercel });
}

module.exports = { createStore, DEFAULT_DATA_API };
