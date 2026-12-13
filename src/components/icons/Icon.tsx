/* ============================================================
   İkonlar: sayfada bir kez basılan <symbol> sprite'ı + <Icon name>.
   Sprite statik ve koda gömülüdür (kullanıcı verisi içermez).
   ============================================================ */
import { ADMIN_SPRITE } from './admin-sprite';
import { SITE_SPRITE } from './site-sprite';

export function Icon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <svg className={`ic ${className}`.trim()} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  );
}

export function IconSprite({ set }: { set: 'site' | 'admin' }) {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: set === 'site' ? SITE_SPRITE : ADMIN_SPRITE }} />
  );
}
