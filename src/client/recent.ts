/** Son bakılan ilanlar (tarayıcıda, localStorage) */
const KEY = 'pe_recent';

export function recentIds(): number[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.map(Number) : []; } catch { return []; }
}

export function rememberListing(id: number) {
  try { localStorage.setItem(KEY, JSON.stringify([id, ...recentIds().filter(x => x !== id)].slice(0, 6))); } catch { /* gizli sekme */ }
}
