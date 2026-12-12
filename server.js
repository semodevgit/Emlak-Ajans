/* Yerel çalıştırma: npm start  (Vercel'de api/index.js kullanılır) */
'use strict';
try { process.loadEnvFile('.env'); } catch {} // .env varsa yükle (Node 20.12+)
const app = require('./app');

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  let name = 'Site';
  try { name = (await app.getDb()).settings.siteName; } catch (e) { console.error('  Veri yüklenemedi:', e.message); }
  console.log(`\n  ${name} çalışıyor (${app.store.kind === 'remote' ? 'Supabase veri servisi' : 'yerel JSON'}):`);
  console.log(`  Site      → http://localhost:${PORT}`);
  console.log(`  Yönetici  → http://localhost:${PORT}/yonetici\n`);
});
