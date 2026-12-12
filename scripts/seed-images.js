/* Örnek ilan / slayt görsellerini Unsplash'ten indirip public/uploads/seed/ içine kaydeder.
   Kullanım: npm run seed-images  (yalnızca bir kez; mevcut dosyalar atlanır) */
const fs = require('fs'), path = require('path');
const P = {
  liv1:'1522708323590-d24dbb6b0267', liv2:'1560448204-e02f11c3d0e2', liv3:'1502672260266-1c1ef2d93688', liv4:'1493809842364-78817add7ffb',
  kit1:'1484154218962-a197022b5858', kit2:'1556909114-f6e7ad7d3136', bed:'1505691938895-1758d7feb511', hall:'1600210492486-724fe5c67fb0',
  ext1:'1600596542815-ffad4c1539a9', ext2:'1600585154340-be6161a56a0c', ext4:'1512917774080-9991f1c4c750', ext7:'1613490493576-7fde63acd811',
  city:'1486406146926-c627a92ad1ab', field1:'1500382017468-9049fed747ef', field2:'1464226184884-fa280b87c399', mount:'1506905925346-21bda4d32df4',
  off1:'1497366216548-37526070297c', off2:'1497366811353-6870744d04b2', shop:'1441986300917-64674bd600d8',
  keys:'1560518883-ce09059eeffa', sign:'1582407947304-fd86f028f716', deal:'1600585154340-be6161a56a0c'
};
const dir = path.join(__dirname, '..', 'public', 'uploads', 'seed');
fs.mkdirSync(dir, { recursive: true });
(async () => {
  for (const [k, id] of Object.entries(P)) {
    const out = path.join(dir, k + '.jpg');
    if (fs.existsSync(out)) { console.log('var  ', k); continue; }
    const w = ['keys', 'ext4', 'city', 'ext7'].includes(k) ? 1800 : 1200;
    try {
      const r = await fetch(`https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72&fm=jpg`);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
      console.log('indi ', k);
    } catch (e) { console.log('HATA ', k, e.message); }
  }
})();
