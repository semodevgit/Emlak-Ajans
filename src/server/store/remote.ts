/* ============================================================
   Uzak depolama sürücüsü → Emlak-Veritabani API'si
   Site, Vercel'in imzalı proje kimliğiyle (OIDC) ya da DATA_API_KEY
   anahtarıyla konuşur. API hangi site olduğunu bu kimlikten kendisi
   çıkarır; site kimliği istekte gönderilmez. Bu sayede bir site başka
   bir sitenin verisine hiçbir şekilde erişemez.
   ============================================================ */
import { HttpError } from '../http-error';
import type { Store } from './types';

interface Options {
  url: string;
  /** Her çağrıda o anki isteğin kimliğini verir (istekler arasında paylaşılmaz) */
  token: () => string;
  timeoutMs: number;
  oidc: boolean;
}

export function remoteStore({ url, token, timeoutMs, oidc }: Options): Store {
  const base = url.replace(/\/+$/, '');

  async function call<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
    const key = token();
    if (!key) {
      throw new HttpError(503, 'Vercel proje kimliği (OIDC) bulunamadı. Vercel → Settings → Security → "Secure backend access with OIDC federation" açık olmalı.');
    }
    let r: Response;
    try {
      r = await fetch(base + path, {
        method,
        headers: { authorization: 'Bearer ' + key, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (cause) {
      throw new HttpError(503, 'Veri servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin.', { cause });
    }
    let j: { error?: string } | null = null;
    try { j = await r.json(); } catch { /* gövdesiz yanıt */ }
    if (!r.ok) {
      // Kimlik hatası yönetici oturumuyla karışmasın: 401/403 → 502 (panel "oturum düştü" sanıp çıkış yapmasın)
      const auth = r.status === 401 || r.status === 403;
      const msg = auth
        ? `Veri servisi bu siteyi kabul etmedi: ${j?.error || r.status}${oidc ? '' : ' (DATA_API_KEY)'}`
        : j?.error || `Veri servisi hatası (${r.status}).`;
      throw new HttpError(auth || r.status >= 500 ? 502 : r.status, msg, { expose: true });
    }
    return (j || {}) as T;
  }

  const store: Store = {
    kind: 'remote',
    readOnly: false,
    meta: {},

    async loadDocs(names) {
      const j = await call<{ docs?: Record<string, unknown>; meta?: Store['meta'] }>('GET', '/v1/docs?names=' + encodeURIComponent(names.join(',')));
      if (j.meta) store.meta = j.meta; // { publicBase, mediaBases } → görsel CDN adresleri
      return j.docs || {};
    },
    saveDoc: (n, v) => call('PUT', '/v1/docs/' + encodeURIComponent(n), { data: v }),
    saveDocs: docs => call('PUT', '/v1/docs', { docs }),

    messages: {
      list: async () => (await call<{ items?: [] }>('GET', '/v1/messages?limit=5000')).items || [],
      add: async m => (await call<{ item?: typeof m }>('POST', '/v1/messages', m)).item,
      update: async (id, patch) => (await call<{ item?: null }>('PATCH', '/v1/messages/' + encodeURIComponent(id), patch)).item,
      readAll: () => call('POST', '/v1/messages/read-all'),
      remove: id => call('DELETE', '/v1/messages/' + encodeURIComponent(id)),
      replaceAll: list => call('PUT', '/v1/messages', { items: list })
    },

    media: {
      list: async () => (await call<{ files?: [] }>('GET', '/v1/media')).files || [],
      remove: u => call('DELETE', '/v1/media?url=' + encodeURIComponent(u)),
      // caps: panelin bildiği yükleme biçimleri ('put' = Cloudflare R2'ye ham PUT)
      sign: async (files, caps = []) => (await call<{ items?: [] }>('POST', '/v1/media/sign', { files, caps })).items || []
    }
  };
  return store;
}
