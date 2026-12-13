'use client';
/* Renkler & Tema: hazır paletler, yazı tipi, renkler ve canlı önizleme */
import { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { clone } from '@/shared/format';
import { googleFontHref, safeFont, themeVars } from '@/shared/theme';
import type { Settings, Theme as ThemeT } from '@/types/domain';
import { useAdmin, useHead } from '../AdminProvider';
import { Editor } from '../editor/Editor';
import type { Obj, Section, Update } from '../editor/types';
import { useDocs } from '../use-docs';

const THEME_FIELDS: [string, [key: keyof ThemeT, label: string, hint: string][]][] = [
  ['Ana Renkler', [['red', 'Ana vurgu rengi', 'Butonlar, logo, etiketler, aktif menü'], ['redD', 'Vurgu – üzerine gelince', 'Butonların hover rengi'], ['navy2', 'Lacivert', 'Menü yazıları, footer, koyu butonlar'], ['navy', 'Koyu lacivert', 'Slayt zemini, hover'], ['band', 'Sayfa başlık bandı', 'Sayfa üstündeki koyu şerit']]],
  ['Metin & Zemin', [['text', 'Gövde metni', ''], ['ink', 'Koyu başlık / fiyat', ''], ['muted', 'Soluk metin', ''], ['line', 'Ayırıcı çizgi', ''], ['soft', 'Açık zemin', 'Kutuların gri zemini'], ['link', 'İlan açıklama metni', '']]],
  ['Detay Renkleri', [['blueSoft', '“İncele” etiketi zemini', ''], ['blue', '“İncele” etiketi yazısı', ''], ['btnBlue', 'Mavi buton', '“Tümünü Gör” butonu'], ['wa', 'WhatsApp butonu', '']]],
  ['Kurumsal Sayfa', [['purple', 'Koyu mor', ''], ['purple2', 'Mor (geçiş)', ''], ['lime', 'Neon vurgu', 'Etiketler ve vurgular']]]
];
const PRESETS: [string, Partial<ThemeT>][] = [
  ['Platin Kırmızı', { red: '#e3121a', redD: '#c40e15', navy: '#1a2245', navy2: '#242d59', band: '#1c2350' }],
  ['Okyanus Mavisi', { red: '#1f6fe5', redD: '#1557ba', navy: '#0f1e3a', navy2: '#16294d', band: '#132445' }],
  ['Zümrüt Yeşili', { red: '#0f9d6b', redD: '#0b7d55', navy: '#10241e', navy2: '#163229', band: '#132b23' }],
  ['Kraliyet Altını', { red: '#c8962e', redD: '#a77a1f', navy: '#1b1b22', navy2: '#26262f', band: '#202028' }],
  ['Bordo', { red: '#9e1b32', redD: '#7f1528', navy: '#221a24', navy2: '#2f2431', band: '#281e2a' }]
];
const FONTS = ['Montserrat', 'Poppins', 'Inter', 'Roboto', 'Open Sans', 'Nunito', 'Raleway', 'Lato', 'Manrope', 'Plus Jakarta Sans', 'DM Sans', 'Outfit', 'Rubik', 'Work Sans'];

/** Önizlemede seçilen yazı tipi yüklü olsun */
function useFont(font: string) {
  useEffect(() => {
    const f = safeFont(font);
    if (document.querySelector(`link[data-font="${f}"]`)) return;
    const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: googleFontHref(f) });
    l.dataset.font = f;
    document.head.appendChild(l);
  }, [font]);
}

function Preview({ theme, settings }: { theme: Partial<ThemeT>; settings: Settings }) {
  useFont(theme.font || '');
  const vars = Object.fromEntries(themeVars(theme).split(';').filter(Boolean).map(x => x.split(':') as [string, string]));
  const cur = settings.currency || 'TL';
  return (
    <div className="tprev" style={{ ...vars, fontFamily: `'${safeFont(theme.font)}',sans-serif` }}>
      <div className="tp-h">
        <span className="logo-box" style={{ fontSize: 14, borderColor: 'var(--red)', color: 'var(--navy2)' }}><b style={{ color: 'var(--red)' }}>{settings.logo?.bold}</b> {settings.logo?.rest}</span>
        <div className="tp-nav" style={{ color: 'var(--navy2)' }}><span style={{ color: 'var(--red)' }}>Anasayfa</span><span>Satılık</span><span>Kiralık</span></div>
      </div>
      <div className="tp-band" style={{ background: 'var(--band)' }}><b>Satılık Daire İlanları</b><small>Anasayfa / İlanlar</small></div>
      <div className="tp-b" style={{ background: '#fff' }}>
        <div className="tp-card">
          <div className="tp-img"><span className="tp-tag" style={{ background: 'var(--red)' }}>VİLLA | DAİRE</span></div>
          <div style={{ fontWeight: 700, fontSize: 11.5, color: 'var(--ink)', marginTop: 8 }}>HAVUZLU SATILIK 4+1 VİLLA</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, fontSize: 11, color: 'var(--text)' }}>
            <b style={{ color: 'var(--ink)' }}>12.750.000 {cur}</b><span style={{ background: 'var(--blue-soft)', color: 'var(--blue)', fontWeight: 700, padding: '1px 8px' }}>İncele</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="btn btn-sm" style={{ background: 'var(--red)', color: '#fff' }}>Kırmızı Buton</span>
          <span className="btn btn-sm" style={{ background: 'var(--navy2)', color: '#fff' }}>Lacivert</span>
          <span className="btn btn-sm" style={{ background: 'var(--btn-blue)', color: '#fff', borderRadius: 30 }}>Tümünü Gör</span>
        </div>
        <div className="tp-k" style={{ background: 'linear-gradient(135deg,var(--purple),var(--purple2))' }}>
          <span className="tp-pill" style={{ background: 'var(--lime)', color: 'var(--purple)' }}>Kurumsal</span>
          <div style={{ fontWeight: 700, fontSize: 15, marginTop: 8 }}>18 Yılı Aşkın <span style={{ color: 'var(--lime)' }}>Güvenle Satış</span></div>
        </div>
        <div style={{ background: 'var(--soft)', borderRadius: 10, padding: 10, fontSize: 11, color: 'var(--muted)' }}>Açık zemin · <span style={{ color: 'var(--link)' }}>ilan açıklaması</span></div>
      </div>
      <div className="tp-f" style={{ background: 'var(--navy2)' }}>Footer · © {new Date().getFullYear()} <span style={{ float: 'right', background: 'var(--wa)', padding: '2px 8px', borderRadius: 6 }}>WhatsApp</span></div>
    </div>
  );
}

export function Theme() {
  useHead({ title: 'Renkler & Tema', crumbs: ['Ayarlar'] });
  const { data, toast } = useAdmin();
  const { putSettings } = useDocs();
  const setTheme = (update: Update, t: Partial<ThemeT>) => update(o => ({ ...o, theme: { ...o.theme, ...t } }));

  const sections: Section[] = [
    { title: 'Hazır Paletler', icon: 'palette', fields: [{ t: 'custom', render: (_o, update) => (
      <>
        <div className="lbl">Tek tıkla uygula</div>
        <div className="presets">{PRESETS.map(([n, p]) => (
          <button type="button" key={n} className="preset" onClick={() => { setTheme(update, p); toast(`“${n}” uygulandı. Kaydetmeyi unutmayın.`); }}>
            <i>{(['red', 'navy2', 'band'] as const).map(k => <span key={k} style={{ background: p[k] }} />)}</i>{n}
          </button>
        ))}</div>
      </>
    ) }] },
    { title: 'Yazı Tipi', icon: 'doc', fields: [{ k: 'theme.font', l: 'Google Fonts yazı tipi', t: 'select', w: 3, o: FONTS }] },
    ...THEME_FIELDS.map(([title, list]): Section => ({ title, icon: 'palette', fields: list.map(([k, l, h]) => ({ k: `theme.${k}`, l, t: 'color' as const, w: 3 as const, h })) }))
  ];

  return (
    <Editor source={{ ...data.settings, theme: data.settings.theme || clone(data.defaults.theme) }} sections={sections}
      save={(w: Obj) => putSettings(w as Settings)}
      intro="Sitenin tüm renkleri ve yazı tipi. Değişiklikler sağdaki önizlemede anında görünür; kaydettiğinizde sitede ve bu panelde uygulanır."
      aside={(work, update) => (
        <>
          <Preview theme={work.theme || {}} settings={data.settings} />
          <button className="btn btn-light btn-sm btn-block" style={{ marginTop: 14 }} onClick={() => setTheme(update, clone(data.defaults.theme))}>
            <Icon name="undo" />Varsayılan renklere dön
          </button>
        </>
      )} />
  );
}
