'use client';
/* Danışmanlar: ilan detayında görünen kişi bilgileri */
import { api } from '@/client/admin-api';
import { clone } from '@/shared/format';
import type { Agent } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';

export function Agents() {
  useHead({ title: 'Danışmanlar', crumbs: ['İçerik'] });
  const { data, setData } = useAdmin();
  return (
    <Editor
      intro="İlan detay sayfasında görünen danışman bilgileri. Her ilana bir danışman atanır."
      source={{ agents: data.agents }}
      save={async w => { await api('PUT', '/api/admin/agents', w.agents); setData(d => ({ ...d, agents: clone(w.agents as Agent[]) })); }}
      sections={[{ title: 'Danışman Listesi', icon: 'users', fields: [{
        k: 'agents', t: 'list', item: 'Danışman', add: 'Yeni danışman', title: a => a.name, thumb: a => a.photo,
        new: arr => ({ id: arr.reduce((m, a) => Math.max(m, +a.id || 0), 0) + 1, name: '', title: 'Gayrimenkul Danışmanı', phone: '', mail: '', photo: '' }),
        delWarn: a => {
          const n = data.listings.filter(l => Number(l.ag) === Number(a.id)).length;
          return n ? <><b>{a.name}</b> {n} ilana atanmış. Silinirse bu ilanlarda ilk danışman gösterilir. Devam edilsin mi?</> : null;
        },
        f: [
          { k: 'name', l: 'Ad Soyad', w: 2 }, { k: 'title', l: 'Unvan', w: 2 },
          { k: 'phone', l: 'Telefon', t: 'tel', w: 2 }, { k: 'mail', l: 'E-posta', t: 'email', w: 2 },
          { k: 'photo', l: 'Fotoğraf (isteğe bağlı)', t: 'image' }
        ]
      }] }]} />
  );
}
