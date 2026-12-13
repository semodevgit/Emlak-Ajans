'use client';
/* Panel penceresi (onay, medya seçici, bilgi). Esc ve dış tıklama kapatır. */
import { useEffect, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';

export function AdminModal({ title, children, foot, wide = false, onClose }: {
  title: string; children: ReactNode; foot?: ReactNode; wide?: boolean; onClose(): void;
}) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div className={`modal open${wide ? ' wide' : ''}`} aria-hidden="false" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-d" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-h"><h3>{title}</h3><button className="icon-btn" aria-label="Kapat" onClick={onClose}><Icon name="x" /></button></div>
        <div className="modal-b">{children}</div>
        {foot && <div className="modal-f">{foot}</div>}
      </div>
    </div>
  );
}
