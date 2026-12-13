/* İletişim */
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Icon } from '@/components/icons/Icon';
import { Band } from '@/components/site/Band';
import { ContactForm } from '@/components/site/ContactForm';
import { telHref, waHref } from '@/shared/format';
import { Inline } from '@/shared/markdown';
import { getSite } from '@/server/site';

export const metadata: Metadata = { title: 'İletişim' };

export default async function ContactPage() {
  const { settings, content } = await getSite();
  const I = content.iletisim || {}, CT = settings.contact || {};
  const lat = Number(CT.mapLat), lng = Number(CT.mapLng);
  const hasMap = !!(lat && lng);
  return (
    <>
      <Band title={I.bandTitle} crumbs={[I.bandTitle || '']} />
      <div className="wrap contact">
        <div className="rv">
          <h2>{I.infoTitle}</h2>
          {CT.address && <p className="c-row"><Icon name="pin" /><span><Inline text={CT.address} /></span></p>}
          {(CT.phones || []).map((p, i) => <p key={i} className={`c-row${i ? '' : ' big'}`}><Icon name="phone" /><a href={telHref(p.number)}>{p.number}</a></p>)}
          {CT.whatsapp && <p className="c-row"><Icon name="whatsapp" className="f" /><a href={waHref(CT.whatsapp)} target="_blank" rel="noopener">WhatsApp</a></p>}
          {CT.email && <p className="c-row"><Icon name="mail" /><a href={`mailto:${CT.email}`}>{CT.email}</a></p>}
          {CT.hours && <p className="c-row"><Icon name="user" /><span>{CT.hours}</span></p>}
          {hasMap && (
            <div className="map">
              <iframe title="Ofis konumu" loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.02}%2C${lat - 0.012}%2C${lng + 0.02}%2C${lat + 0.012}&layer=mapnik&marker=${lat}%2C${lng}`} />
            </div>
          )}
        </div>
        <div className="rv" style={{ '--d': '.1s' } as React.CSSProperties}>
          <h2>{I.formTitle}</h2>
          <Suspense><ContactForm I={I} /></Suspense>
        </div>
      </div>
    </>
  );
}
