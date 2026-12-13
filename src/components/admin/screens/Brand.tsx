'use client';
/* ============================================================
   Marka Bilgileri: markayla ilgili her şey tek yerde.
   Kaydedince sunucu (PUT /api/admin/brand):
   - ayarları tek seferde günceller,
   - içeriklerde düz yazılmış eski adı {marka}, eksiz şehir adını {sehir} yapar,
   - elle değiştirilmediyse logo yazısını ve e-posta alan adını eşitler.
   Form sunucunun döndürdüğü veriyle yeniden kurulur; yoksa ikinci
   kayıtta eski logo/e-posta geri yazılırdı.
   ============================================================ */
import type { Settings } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj } from '../editor/types';
import { useDocs } from '../use-docs';

const BRAND_KEYS = ['siteName', 'city', 'domain', 'logo', 'favicon', 'seo', 'contact', 'social', 'admin', 'footer'] as const;
const SOCIAL: [string, string][] = [['fb', 'Facebook'], ['ig', 'Instagram'], ['tw', 'X / Twitter'], ['yt', 'YouTube'], ['in', 'LinkedIn'], ['tt', 'TikTok'], ['pt', 'Pinterest'], ['wa', 'WhatsApp']];

export function Brand() {
  useHead({ title: 'Marka Bilgileri', crumbs: ['Marka'] });
  const { data, setBrand, alert } = useAdmin();
  const { putBrand } = useDocs();
  const tokens = Object.entries(data.env.tokens || { marka: 'Marka adı' });

  const save = async (w: Obj) => {
    const body: Obj = {};
    for (const k of BRAND_KEYS) if (w[k] !== undefined) body[k] = w[k];
    const r = await putBrand(body as Partial<Settings>);
    const s = r.settings;
    setBrand({ siteName: s.siteName, logo: s.logo, loginImage: s.admin?.loginImage, loginTitle: s.admin?.loginTitle, loginText: s.admin?.loginText });
    const left = r.cityLeft || [];
    if (left.length) setTimeout(() => alert('Şehir adı güncellendi', (
      <>
        <p>Eksiz geçen “{r.oldCity}” ifadeleri otomatik olarak yeni şehre çevrildi. “{r.oldCity}’de, {r.oldCity}’nin” gibi <b>ekli</b> kullanımlar Türkçe ek uyumu bozulmasın diye değiştirilmedi. Şu bölümleri gözden geçirin:</p>
        <ul style={{ margin: '10px 0 0 18px', listStyle: 'disc' }}>{left.map(x => <li key={x}>{x}</li>)}</ul>
      </>
    )), 300);
    return { ...s, theme: data.settings.theme } as Obj;
  };

  return (
    <Editor source={data.settings} save={save}
      intro={<>Markanızla ilgili her şey burada. Kaydettiğinizde ad, logo, iletişim ve SEO bilgileri <b>sitenin tüm sayfalarında</b> aynı anda güncellenir.</>}
      help={<>
        <b>Metinlerde marka adını elle yazmayın.</b> Sayfa metinlerinde, blog yazılarında ve SEO başlığında bunun yerine değişken kullanın; site gösterilirken otomatik doldurulur:<br />
        {tokens.map(([k, l], i) => <span key={k}>{i > 0 && ' · '}<code>{`{${k}}`}</code> {l}</span>)}<br />
        <small>Kaydederken içeriklerde düz yazılmış eski marka adınız bulunursa otomatik olarak <code>{'{marka}'}</code> değişkenine çevrilir.</small>
      </>}
      sections={[
        { title: 'Marka Kimliği', icon: 'star', fields: [
          { k: 'siteName', l: 'Marka adı', w: 2, h: <>Sekme başlıklarında, footer’da ve <code>{'{marka}'}</code> geçen tüm metinlerde görünür.</> },
          { k: 'city', l: 'Şehir', w: 2, h: <>İlan kartlarında, aramada ve <code>{'{sehir}'}</code> geçen metinlerde görünür.</> },
          { k: 'domain', l: 'Alan adı', w: 2, ph: 'ornekemlak.com.tr' },
          { k: 'footer.slogan', l: 'Slogan', w: 2, h: 'Footer’da logonun altında görünür.' }
        ] },
        { title: 'Logo & Sekme İkonu', icon: 'image', fields: [
          { t: 'sep', l: 'Yazı logosu', h: 'Görsel logo yüklemezseniz bu yazılar çerçeveli logo olarak görünür.' },
          { k: 'logo.bold', l: 'Kalın kısım (renkli)', w: 2 }, { k: 'logo.rest', l: 'Devamı', w: 2 },
          { t: 'sep', l: 'Görsel logo (isteğe bağlı)' },
          { k: 'logo.image', l: 'Logo (açık zemin için)', t: 'image', w: 3 }, { k: 'logo.imageInverse', l: 'Logo (koyu zemin / footer için)', t: 'image', w: 3 },
          { k: 'favicon', l: 'Sekme ikonu (favicon)', t: 'image', w: 3, ph: 'Kare PNG veya ICO' }
        ] },
        { title: 'İletişim Bilgileri', icon: 'phone', fields: [
          { k: 'contact.phones', l: 'Telefon numaraları', t: 'list', flat: true, add: 'Telefon ekle', new: () => ({ number: '' }),
            f: [{ k: 'number', l: 'Telefon', ph: '0555 000 00 00' }], h: 'İlk numara üst menüde ve iletişim sayfasında büyük görünür.' },
          { k: 'contact.whatsapp', l: 'WhatsApp numarası', t: 'tel', w: 3 }, { k: 'contact.email', l: 'E-posta', t: 'email', w: 3 }, { k: 'contact.hours', l: 'Çalışma saatleri', w: 3 },
          { k: 'contact.address', l: 'Adres', t: 'textarea', rows: 2, w: 4 }, { k: 'contact.license', l: 'Yetki belgesi no', w: 3 },
          { t: 'coords', l: 'Ofis harita konumu (iletişim sayfası)', lat: 'contact.mapLat', lng: 'contact.mapLng' }
        ] },
        { title: 'Sosyal Medya', icon: 'users', fields: [
          { k: 'social', t: 'list', flat: true, add: 'Hesap ekle', new: () => ({ type: 'ig', url: '' }), f: [
            { k: 'type', l: 'Platform', t: 'select', w: 2, o: SOCIAL },
            { k: 'url', l: 'Adres', t: 'url', w: 4, ph: 'https://instagram.com/…' }] }
        ] },
        { title: 'Arama Motoru (SEO)', icon: 'search', fields: [
          { k: 'seo.title', l: 'Anasayfa başlığı', max: 120, h: <>Ör. <code>{'{marka} | {sehir} Emlak – Satılık & Kiralık'}</code></> },
          { k: 'seo.description', l: 'Açıklama', t: 'textarea', rows: 2, h: 'Google arama sonuçlarında görünen kısa açıklama (150–160 karakter önerilir).' }
        ] },
        { title: 'Yönetici Giriş Ekranı', icon: 'key', collapsed: true, fields: [
          { k: 'admin.loginImage', l: 'Sol taraftaki görsel', t: 'image' }, { k: 'admin.loginTitle', l: 'Başlık', t: 'inline', w: 2 }, { k: 'admin.loginText', l: 'Metin', t: 'textarea', rows: 2, w: 4 }
        ] }
      ]} />
  );
}
