/* Kurumsal sayfa */
import type { Metadata } from 'next';
import { Band } from '@/components/site/Band';
import { Faq } from '@/components/site/Faq';
import { SmartLink } from '@/components/site/SmartLink';
import { Inline, Markdown } from '@/shared/markdown';
import { getSite } from '@/server/site';

export const metadata: Metadata = { title: 'Kurumsal' };

const Pill = ({ text }: { text?: string }) => (text ? <span className="pill">{text}</span> : null);

export default async function AboutPage() {
  const { content } = await getSite();
  const K = content.kurumsal || {};
  const hero = K.hero || {}, ab = K.about || {}, why = K.why || {}, rg = K.regions || {}, vm = K.vm || {}, fq = K.faq || {}, ku = K.kunye || {}, cta = K.cta || {};

  return (
    <>
      <Band title={K.bandTitle} crumbs={[K.bandTitle || '']} />
      <div className="narrow">
        <section className="k-hero rv">
          <Pill text={hero.pill} />
          <h2><Inline text={hero.title} /></h2>
          <p><Inline text={hero.text} /></p>
          <div className="k-stats">
            {(hero.stats || []).map((s, i) => {
              // Düz sayılar ekrana girince sayarak artar
              const num = !s.noCount && /^\d+$/.test(String(s.value).trim());
              return (
                <div key={i} className="k-stat">
                  {num ? <b data-count={s.value} data-suf={s.suffix || ''}>0</b> : <b>{s.value}{s.suffix}</b>}
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="k-sec rv">
          <Pill text={ab.pill} />
          <h2><Inline text={ab.title} /></h2>
          <Markdown src={ab.text} />
          {(ab.boxTitle || ab.boxText) && (
            <div className="k-box"><Pill text={ab.boxPill} /><h3><Inline text={ab.boxTitle} /></h3><p><Inline text={ab.boxText} /></p></div>
          )}
        </section>

        {!!why.cards?.length && (
          <section className="k-sec rv">
            <Pill text={why.pill} />
            <h2><Inline text={why.title} /></h2>
            <div className="k-grid">
              {why.cards.map((c, i) => <div key={i} className="k-card"><span className="em">{c.emoji}</span><h4>{c.title}</h4><p><Inline text={c.text} /></p></div>)}
            </div>
          </section>
        )}

        {!!rg.items?.length && (
          <section className="k-sec rv">
            <Pill text={rg.pill} />
            <h2><Inline text={rg.title} /></h2>
            <p><Inline text={rg.text} /></p>
            <div className="k-ilce">
              {rg.items.map((r, i) => <SmartLink key={i} href={r.href}><b>{r.name}</b><span>{r.text} »</span></SmartLink>)}
            </div>
          </section>
        )}

        {(vm.vision || vm.mission) && (
          <section className="k-sec rv">
            <Pill text={vm.pill} />
            <h2><Inline text={vm.title} /></h2>
            <div className="k-vm">
              <div><span className="pill">{vm.visionLabel}</span><p><Inline text={vm.vision} /></p></div>
              <div><span className="pill">{vm.missionLabel}</span><p><Inline text={vm.mission} /></p></div>
            </div>
          </section>
        )}

        <section className="k-sec rv">
          {!!fq.items?.length && <>
            <Pill text={fq.pill} />
            <h2><Inline text={fq.title} /></h2>
            <Faq items={fq.items} />
          </>}
          {!!ku.rows?.length && (
            <dl className="kunye">
              <h3>{ku.title}</h3>
              {ku.rows.map((r, i) => <div key={i}><dt>{r.k}</dt><dd><Inline text={r.v} /></dd></div>)}
            </dl>
          )}
          {cta.title && (
            <div className="k-cta">
              <h2><Inline text={cta.title} /></h2>
              <p><Inline text={cta.text} /></p>
              <div className="row">
                {cta.btn1Label && <SmartLink className="btn btn-lime btn-pill" href={cta.btn1Href}>{cta.btn1Label}</SmartLink>}
                {cta.btn2Label && <SmartLink className="btn btn-ghost btn-pill" href={cta.btn2Href}>{cta.btn2Label}</SmartLink>}
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
