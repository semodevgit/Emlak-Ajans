/* eslint-disable @next/next/no-img-element */
import { small } from '@/shared/images';
import type { AdminBrand } from '@/types/admin';

export function AdminLogo({ brand, inverse = false }: { brand: AdminBrand; inverse?: boolean }) {
  const lg = brand.logo || {}, src = inverse ? lg.imageInverse || lg.image : lg.image;
  if (src) return <img className="logo-img" src={small(src)} alt={brand.siteName} />;
  return <span className={`logo-box${inverse ? ' inv' : ''}`}><b>{lg.bold}</b> {lg.rest}</span>;
}
