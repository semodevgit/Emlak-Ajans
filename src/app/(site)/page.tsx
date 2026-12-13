/* Anasayfa */
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { HeroSlider } from '@/components/site/HeroSlider';
import { ListingCard } from '@/components/site/ListingCard';
import { SiteImage } from '@/components/site/SiteImage';
import { Slider } from '@/components/site/Slider';
import { SmartLink } from '@/components/site/SmartLink';
import { byDateDesc } from '@/shared/catalog';
import { paths } from '@/shared/links';
import { Inline } from '@/shared/markdown';
import { getSite } from '@/server/site';

export default async function HomePage() {
  const { settings: ST, content, listings, posts, catalog } = await getSite();
  const H = content.home || {};
  const city = ST.city || '';
  const slides = (H.slides || []).filter(s => s.img || s.text);
  const featured = [...listings]
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || byDateDesc(a, b))
    .slice(0, Number(H.featuredCount) || 8);
  const news = [...posts].sort(byDateDesc);

  return (
    <>
      <HeroSlider slides={slides} tiles={H.tiles || []} interval={Number(H.slideInterval) || 6} choiceLabel={H.choiceLabel} />

      <div className="wrap">
        <section className="intro rv">
          <div className="intro-card">
            <h2><Inline text={H.intro?.title} /></h2>
            <p><Inline text={H.intro?.text} /></p>
            {H.intro?.linkLabel && <SmartLink className="more" href={H.intro.linkHref}><Icon name="arrow" /> {H.intro.linkLabel}</SmartLink>}
          </div>
          <div className="pages">
            <div className="pages-head">
              <h2 className="sec-t"><Inline text={H.pagesTitle} /></h2>
              {H.pagesButton && <SmartLink className="btn btn-blue" href={H.pagesButtonHref}><Icon name="menu" /> {H.pagesButton}</SmartLink>}
            </div>
            <ul>
              {(H.featuredPages || []).map((p, i) => <li key={i}><SmartLink href={p.href}><span>{p.label}</span><Icon name="right" /></SmartLink></li>)}
            </ul>
          </div>
        </section>

        {featured.length > 0 && <>
          <h2 className="line-t rv"><span><Inline text={H.featuredTitle} /></span></h2>
          <Slider className="slider" perView={[[1280, 4], [959, 3], [0, 2]]} auto={5000} dots>
            {featured.map((l, i) => <ListingCard key={l.id} l={l} i={i} city={city} catalog={catalog} />)}
          </Slider>
        </>}

        <section className="dual">
          <div className="rv">
            {news.length > 0 && (
              <Slider className="news-s" auto={7000} heading={<h2 className="sec-t"><Inline text={H.newsTitle} /></h2>}>
                {news.map(p => (
                  <div key={p.id} className="news-slide">
                    <div className="ph"><SiteImage src={p.img} alt={p.title} kind="thumb" /></div>
                    <div>
                      <h3>{p.title}</h3>
                      <p>{p.ex}</p>
                      <Link className="more" href={paths.post(p.slug)}><Icon name="arrow" /> Devamını oku</Link>
                    </div>
                  </div>
                ))}
              </Slider>
            )}
          </div>
          <div className="rv" style={{ '--d': '.1s' } as React.CSSProperties}>
            <div className="dual-h"><h2 className="sec-t"><Inline text={H.servicesTitle} /></h2></div>
            <ul className="svc-list">
              {(H.services || []).map((s, i) => <li key={i}><span className="dot"><Icon name="house" /></span>{s}</li>)}
            </ul>
            {H.servicesLinkLabel && <div className="svc-all"><SmartLink className="more" href={H.servicesLinkHref}><Icon name="arrow" /> {H.servicesLinkLabel}</SmartLink></div>}
          </div>
        </section>
      </div>
    </>
  );
}
