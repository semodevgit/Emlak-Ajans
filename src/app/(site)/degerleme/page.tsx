/* Gayrimenkul değerleme */
import type { Metadata } from 'next';
import { Band } from '@/components/site/Band';
import { ValuationForm } from '@/components/site/ValuationForm';
import { Markdown } from '@/shared/markdown';
import { getSite } from '@/server/site';

export const metadata: Metadata = { title: 'Gayrimenkul Değerleme' };

export default async function ValuationPage() {
  const { content, locations, catalog } = await getSite();
  const V = content.degerleme || {};
  return (
    <>
      <Band title={V.bandTitle} crumbs={[V.bandTitle || '']} />
      <div className="wrap val">
        <div className="prose rv"><Markdown src={V.body} /></div>
        <ValuationForm V={V} locations={locations} currency={catalog.currency} />
      </div>
    </>
  );
}
