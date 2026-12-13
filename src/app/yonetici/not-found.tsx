import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';

export default function AdminNotFound() {
  return (
    <div className="card"><div className="empty"><Icon name="x" /><p>Bu panel sayfası bulunamadı.</p>
      <Link className="btn btn-navy btn-sm" href="/yonetici">Panele dön</Link></div></div>
  );
}
