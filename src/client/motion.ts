/** Kullanıcı hareket azaltma istiyorsa otomatik kaydırma/animasyon yapılmaz */
export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
