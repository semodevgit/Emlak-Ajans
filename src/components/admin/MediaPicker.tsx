'use client';
/* Medya kütüphanesinden görsel seçme penceresi (yükleme de buradan yapılabilir) */
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { kb } from '@/shared/format';
import { small } from '@/shared/images';
import type { MediaFile } from '@/types/domain';
import { AdminModal } from './AdminModal';
import { useAdmin } from './AdminProvider';
import { DropZone } from './DropZone';

export function MediaPicker({ multiple, onClose }: { multiple: boolean; onClose(urls: string[]): void }) {
  const { upload, uploadPick, toast } = useAdmin();
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [sel, setSel] = useState<string[]>([]);

  const load = useCallback(async () => {
    try { setFiles((await api<{ files: MediaFile[] }>('GET', '/api/admin/media')).files); }
    catch (e) { toast((e as Error).message, true); setFiles([]); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const added = async (urls: Promise<string[]>) => {
    const u = await urls;
    if (u.length) setSel(s => (multiple ? [...s, ...u.filter(x => !s.includes(x))] : [u[0]]));
    await load();
  };
  const toggle = (u: string) => setSel(s => (multiple ? (s.includes(u) ? s.filter(x => x !== u) : [...s, u]) : [u]));
  const cancel = useCallback(() => onClose([]), [onClose]);

  return (
    <AdminModal wide title={multiple ? 'Görselleri seçin' : 'Görsel seçin'} onClose={cancel}
      foot={<>
        <span style={{ marginRight: 'auto', fontSize: 12.5, color: 'var(--muted)' }}>{sel.length ? `${sel.length} görsel seçildi` : ''}</span>
        <button className="btn btn-light btn-sm" onClick={cancel}>İptal</button>
        <button className="btn btn-red btn-sm" onClick={() => onClose(sel)}>Seç</button>
      </>}>
      <div className="picker">
        <DropZone onFiles={fl => added(upload(fl))}>
          <Icon name="upload" />
          <div><b>Görselleri buraya sürükleyin</b> veya <button type="button" className="btn btn-navy btn-xs" onClick={() => added(uploadPick(true))}>Bilgisayardan yükle</button></div>
        </DropZone>
        <div className="media">
          {files === null ? <div className="loader" style={{ minHeight: 120 }}><i /></div>
            : files.length ? files.map(f => (
              <div key={f.url} className={`m-it${sel.includes(f.url) ? ' sel' : ''}`} onClick={() => toggle(f.url)}
                onDoubleClick={() => { if (!multiple) onClose([f.url]); }}>
                <div className="im" style={{ backgroundImage: `url(${JSON.stringify(f.thumb || small(f.url))})` }} />
                <div className="inf"><span>{f.url.split('/').pop()}</span><span>{kb(f.size)}</span></div>
              </div>
            )) : <div className="empty" style={{ gridColumn: '1/-1' }}><Icon name="image" /><p>Henüz görsel yok. Yukarıdan yükleyin.</p></div>}
        </div>
      </div>
    </AdminModal>
  );
}
