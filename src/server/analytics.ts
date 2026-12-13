/* ============================================================
   Vercel Web Analytics ayarları (yalnızca Vercel'de).
   Analytics açıkken Vercel betik adresini VERCEL_OBSERVABILITY_*
   değişkenleriyle verir; yoksa varsayılan /_vercel/insights.
   Proje başına Vercel → Analytics → Enable gerekir (kod açamaz);
   kapalıysa betik 404 alır, site etkilenmez.
   ============================================================ */
import { ANALYTICS_ENABLED } from './config';

const SAFE_PATH = /^(\/[\w\-./]*|https:\/\/[\w.-]+\/[\w\-./]*)$/;
const pick = (v: unknown) => (typeof v === 'string' && SAFE_PATH.test(v) ? v : undefined);

export function analyticsConfig() {
  if (!ANALYTICS_ENABLED) return null;
  let cfg: { analytics?: Record<string, unknown> } = {};
  try { cfg = JSON.parse(process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG || '{}'); } catch { /* yok */ }
  const a = cfg.analytics || {};
  const base = (process.env.VERCEL_OBSERVABILITY_BASEPATH || '').replace(/\/+$/, '');
  return {
    scriptSrc: pick(a.scriptSrc) || (base && pick(`${base}/insights/script.js`)) || undefined,
    viewEndpoint: pick(a.viewEndpoint),
    eventEndpoint: pick(a.eventEndpoint)
  };
}
