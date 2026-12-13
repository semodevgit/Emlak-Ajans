'use client';
/* Yedekleme: tüm veriyi JSON olarak indirme ve geri yükleme */
import { api } from '@/client/admin-api';
import { chooseFiles } from '@/client/upload';
import { Icon } from '@/components/icons/Icon';
import { useAdmin, useHead } from '../AdminProvider';

export function Backup() {
  useHead({ title: 'Yedekleme', crumbs: ['Ayarlar'] });
  const { data, reload, toast, ask } = useAdmin();

  async function restore() {
    const file = (await chooseFiles(false, '.json,application/json'))?.[0];
    if (!file) return;
    let j: { date?: string };
    try { j = JSON.parse(await file.text()); }
    catch { return toast('Dosya okunamadı (geçerli bir JSON değil).', true); }
    if (!await ask(<><b>{file.name}</b> geri yüklenecek{j.date ? ` (yedek tarihi: ${new Date(j.date).toLocaleString('tr-TR')})` : ''}.<br /><br />Mevcut tüm veriler bu yedekteki verilerle değiştirilecek. Devam edilsin mi?</>, { ok: 'Geri yükle' })) return;
    try { await api('POST', '/api/admin/restore', j); await reload(); toast('Yedek geri yüklendi.'); }
    catch (e) { toast((e as Error).message, true); }
  }

  return (
    <>
      <div className="page-intro"><p>Sitenin tüm verisi tek bir dosya olarak indirilebilir ve geri yüklenebilir. {data.env.storage === 'remote'
        ? 'Görseller bulut depoda kalır; yedekte yalnızca adresleri bulunur.'
        : <>Görseller <code>public/uploads</code> klasöründedir; onları ayrıca kopyalayın.</>}</p></div>
      <div className="dash">
        <div className="card"><div className="card-h"><span className="num"><Icon name="download" /></span><div><h2>Yedek Al</h2><p>İlanlar, yazılar, ayarlar, sayfa içerikleri ve mesajlar</p></div></div>
          <div className="card-b"><a className="btn btn-navy" href="/api/admin/backup" download><Icon name="download" />Yedeği İndir (.json)</a></div></div>
        <div className="card"><div className="card-h"><span className="num"><Icon name="upload" /></span><div><h2>Yedekten Geri Yükle</h2><p>Mevcut verilerin üzerine yazılır.</p></div></div>
          <div className="card-b"><button className="btn btn-danger" onClick={restore}><Icon name="upload" />Yedek Dosyası Seç…</button></div></div>
      </div>
    </>
  );
}
