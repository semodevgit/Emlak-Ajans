/* ============================================================
   Uzak depolama sürücüsü → Emlak-Veritabani API'si
   Site, Vercel'in imzalı proje kimliğiyle (OIDC) ya da DATA_API_KEY
   anahtarıyla konuşur. API hangi site olduğunu bu kimlikten kendisi
   çıkarır; site kimliği istekte gönderilmez. Bu sayede bir site başka
   bir sitenin verisine hiçbir şekilde erişemez.
   ============================================================ */
'use strict';

module.exports = function remoteStore({ url, key, timeoutMs = 10000, oidc = false }) {
  const base = String(url).replace(/\/+$/, '');

  async function call(method, p, body) {
    const token = key();
    if (!token) {
      const e = new Error('Vercel proje kimliği (OIDC) bulunamadı. Vercel → Settings → Security → "Secure backend access with OIDC federation" açık olmalı.');
      e.status = 503; throw e;
    }
    let r;
    try {
      r = await fetch(base + p, {
        method,
        headers: { authorization: 'Bearer ' + token, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (err) {
      const e = new Error('Veri servisine ulaşılamadı. Lütfen biraz sonra tekrar deneyin.');
      e.status = 503; e.cause = err; throw e;
    }
    let j = null; try { j = await r.json(); } catch {}
    if (!r.ok) {
      // Anahtar hatası yönetici oturumuyla karışmasın: 401/403 → 502
      const auth = r.status === 401 || r.status === 403;
      const e = new Error(auth ? `Veri servisi bu siteyi kabul etmedi: ${(j && j.error) || r.status}` + (oidc ? '' : ' (DATA_API_KEY)') : (j && j.error) || `Veri servisi hatası (${r.status}).`);
      e.status = auth ? 502 : r.status >= 500 ? 502 : r.status;
      throw e;
    }
    return j;
  }

  const store = {
    kind: 'remote',
    readOnly: false,
    meta: {},

    async loadDocs(names) {
      const j = await call('GET', '/v1/docs?names=' + encodeURIComponent(names.join(',')));
      if (j.meta) store.meta = j.meta; // { publicBase } → görsel CDN adresi
      return j.docs || {};
    },
    saveDoc: (n, v) => call('PUT', '/v1/docs/' + encodeURIComponent(n), { data: v }),
    saveDocs: docs => call('PUT', '/v1/docs', { docs }),

    messages: {
      list: async () => (await call('GET', '/v1/messages?limit=5000')).items || [],
      add: async m => (await call('POST', '/v1/messages', m)).item,
      update: async (id, patch) => (await call('PATCH', '/v1/messages/' + encodeURIComponent(id), patch)).item,
      readAll: () => call('POST', '/v1/messages/read-all'),
      remove: id => call('DELETE', '/v1/messages/' + encodeURIComponent(id)),
      replaceAll: list => call('PUT', '/v1/messages', { items: list })
    },

    media: {
      list: async () => (await call('GET', '/v1/media')).files || [],
      remove: url => call('DELETE', '/v1/media?url=' + encodeURIComponent(url)),
      // Tarayıcının görseli doğrudan depoya yüklemesi için imzalı adresler.
      // caps: panelin bildiği yükleme biçimleri ('put' = Cloudflare R2'ye ham PUT)
      sign: async (files, caps = []) => (await call('POST', '/v1/media/sign', { files, caps })).items || []
    }
  };
  return store;
};
