/* Blog yazısı */
import type { Metadata } from 'next';
import Link from 'next/link';
import { Band } from '@/components/site/Band';
import { SiteImage } from '@/components/site/SiteImage';
import { SmartLink } from '@/components/site/SmartLink';
import { byDateDesc } from '@/shared/catalog';
import { dateTR } from '@/shared/format';
import { variant } from '@/shared/images';
import { paths } from '@/shared/links';
import { Markdown } from '@/shared/markdown';
import { getSite } from '@/server/site';

type Props = { params: Promise<{ slug: string }> };

async function findPost(slug: string) {
  const site = await getSite();
  const s = decodeURIComponent(slug);
  return { site, post: site.posts.find(p => p.slug === s) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post } = await findPost((await params).slug);
  if (!post) return { title: 'Yazı bulunamadı' };
  return { title: post.title, description: post.ex || undefined, openGraph: post.img ? { images: [variant(post.img, 1024)] } : undefined };
}

export default async function PostPage({ params }: Props) {
  const { site, post } = await findPost((await params).slug);
  if (!post) return <Band title="Yazı bulunamadı" crumbs={[['Sektörden', paths.blog]]} />;
  const SK = site.content.sektorden || {};
  const others = [...site.posts].sort(byDateDesc).filter(x => x.id !== post.id);
  return (
    <>
      <Band title={post.title} crumbs={[['Sektörden', paths.blog], post.title]} />
      <div className="wrap article">
        <article className="rv">
          {post.img && <div className="cover ph"><SiteImage src={post.img} alt={post.title} lazy={false} kind="full" /></div>}
          <small style={{ color: '#999' }}>{dateTR(post.date)}</small>
          <div className="prose"><Markdown src={post.body} /></div>
          {SK.ctaLabel && <p style={{ marginTop: 24 }}><SmartLink href={SK.ctaHref} className="btn btn-red btn-pill">{SK.ctaLabel}</SmartLink></p>}
        </article>
        <aside className="aside rv" style={{ '--d': '.1s' } as React.CSSProperties}>
          <h4>{SK.asideTitle}</h4>
          {others.map(x => (
            <Link key={x.id} href={paths.post(x.slug)}><div className="ph"><SiteImage src={x.img} kind="thumb" /></div><span>{x.title}</span></Link>
          ))}
        </aside>
      </div>
    </>
  );
}
