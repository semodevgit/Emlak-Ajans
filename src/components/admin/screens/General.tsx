'use client';
/* Genel Ayarlar: footer yazıları ve WhatsApp butonu */
import Link from 'next/link';
import type { Settings } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import { adminPath } from '../links';
import { useDocs } from '../use-docs';

export function General() {
  useHead({ title: 'Genel Ayarlar', crumbs: ['Ayarlar'] });
  const { data } = useAdmin();
  const { putSettings } = useDocs();
  return (
    <Editor source={data.settings} save={w => putSettings(w as Settings)}
      intro={<>Alt bölüm (footer) yazıları ve WhatsApp butonu. Marka adı, logo, iletişim, sosyal medya ve SEO için <Link href={adminPath('marka')} style={{ color: 'var(--link)', fontWeight: 600 }}>Marka Bilgileri</Link> sayfasını kullanın.</>}
      sections={[
        { title: 'Alt Bölüm (Footer)', icon: 'layers', fields: [
          { k: 'footer.licenseText', l: 'Logo altı metin', t: 'inline' },
          { k: 'footer.addressTitle', l: 'Adres başlığı', w: 3 }, { k: 'footer.phonesTitle', l: 'Telefon başlığı', w: 3 }, { k: 'footer.socialTitle', l: 'Sosyal medya başlığı', w: 3 },
          { k: 'footer.copyright', l: 'Telif satırı', h: <><code>{'{yil}'}</code> bu yıla, <code>{'{marka}'}</code> marka adınıza dönüşür.</> }
        ] },
        { title: 'WhatsApp Butonu', icon: 'phone', fields: [
          { k: 'whatsappButton.show', l: 'Görünürlük', t: 'check', w: 3, text: 'Sağ altta göster' }, { k: 'whatsappButton.title', l: 'Kalın yazı', w: 3 }, { k: 'whatsappButton.text', l: 'Alt yazı', w: 3 }
        ] }
      ]} />
  );
}
