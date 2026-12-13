'use client';
/* Dosya sürükle-bırak alanı */
import { useState, type ReactNode } from 'react';

export function DropZone({ onFiles, children }: { onFiles(files: FileList): void; children: ReactNode }) {
  const [over, setOver] = useState(false);
  return (
    <div className={`drop${over ? ' over' : ''}`}
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); setOver(false); onFiles(e.dataTransfer.files); }}>
      {children}
    </div>
  );
}
