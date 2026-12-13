/* 404: site düzeni içinde, anasayfaya ve ilanlara yönlendirir */
import Link from 'next/link';
import { Band } from '@/components/site/Band';
import { EmptyState } from '@/components/site/ListingCard';
import { paths } from '@/shared/links';

export default function NotFound() {
  return (
    <>
      <Band title="Sayfa bulunamadı" crumbs={['404']} />
      <div className="wrap" style={{ paddingBlock: 60 }}>
        <EmptyState text="Aradığınız sayfa taşınmış ya da kaldırılmış olabilir.">
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16 }}>
            <Link href="/" className="btn btn-navy">Anasayfa</Link>
            <Link href={paths.listings()} className="btn btn-red">İlanlar</Link>
          </div>
        </EmptyState>
      </div>
    </>
  );
}
