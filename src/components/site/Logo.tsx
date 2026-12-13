/* Logo: görsel varsa görsel (512 px), yoksa "KALIN devamı" yazısı */
/* eslint-disable @next/next/no-img-element */
import { variant } from '@/shared/images';
import type { Settings } from '@/types/domain';

export function LogoMark({ settings, inverse = false }: { settings: Settings; inverse?: boolean }) {
  const lg = settings.logo || {};
  const src = inverse ? lg.imageInverse || lg.image : lg.image;
  if (src) return <img className="logo-img" src={variant(src, 512)} alt={settings.siteName} />;
  return <span className="logo-box"><b>{lg.bold}</b> {lg.rest}</span>;
}
