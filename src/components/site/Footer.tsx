/* Alt bölüm (sunucuda çizilir) */
import { Icon } from '@/components/icons/Icon';
import { Inline } from '@/shared/markdown';
import { telHref, tpl, waHref } from '@/shared/format';
import type { Settings } from '@/types/domain';
import { LogoMark } from './Logo';
import { SmartLink } from './SmartLink';

/** Sosyal ağ türü → [ad, ikon, dolgulu mu] */
const SOCIAL: Record<string, [string, string, string]> = {
  fb: ['Facebook', 'fb', 'f'], ig: ['Instagram', 'ig', ''], tw: ['X / Twitter', 'tw', 'f'], yt: ['YouTube', 'yt', ''],
  pt: ['Pinterest', 'pt', ''], in: ['LinkedIn', 'in', 'f'], tt: ['TikTok', 'tt', 'f'], wa: ['WhatsApp', 'whatsapp', 'f']
};

export function Footer({ settings }: { settings: Settings }) {
  const F = settings.footer || {}, CT = settings.contact || {};
  return (
    <footer className="wrap ftr">
      <div className="ftr-box rv">
        <div className="ftr-grid">
          <div>
            <SmartLink href="/" className="logo inv big"><LogoMark settings={settings} inverse /></SmartLink>
            <p className="slog">{F.slogan}</p>
            <p><Inline text={F.licenseText} /></p>
          </div>
          <div><h4><Icon name="pin" />{F.addressTitle}</h4><p><Inline text={CT.address} /></p></div>
          <div>
            <h4><Icon name="phone" />{F.phonesTitle}</h4>
            <ul>
              {(CT.phones || []).map((p, i) => <li key={i}><a href={telHref(p.number)}>{p.number}</a></li>)}
              {CT.email && <li><a href={`mailto:${CT.email}`}>{CT.email}</a></li>}
            </ul>
          </div>
          <div>
            <h4><Icon name="share" />{F.socialTitle}</h4>
            <div className="soc">
              {(settings.social || []).filter(s => s.url && SOCIAL[s.type]).map((s, i) => (
                <SmartLink key={i} href={s.url} target="_blank" rel="noopener" aria-label={SOCIAL[s.type][0]}>
                  <Icon name={SOCIAL[s.type][1]} className={SOCIAL[s.type][2]} />
                </SmartLink>
              ))}
            </div>
          </div>
        </div>
        <div className="ftr-b"><Inline text={tpl(F.copyright, { yil: new Date().getFullYear(), site: settings.siteName })} /></div>
      </div>
    </footer>
  );
}

export function WhatsAppButton({ settings }: { settings: Settings }) {
  const W = settings.whatsappButton || {}, wa = settings.contact?.whatsapp;
  if (!W.show || !wa) return null;
  return (
    <a className="wa" href={waHref(wa)} target="_blank" rel="noopener" aria-label="WhatsApp destek">
      <Icon name="whatsapp" className="f" /><span className="txt"><b>{W.title}</b><span>{W.text}</span></span>
    </a>
  );
}
