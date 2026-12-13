'use client';
/* Kök düzen de çizilemediyse (ör. veri servisi kapalı): bağımsız sade sayfa */
export default function GlobalError({ reset }: { error: Error; reset(): void }) {
  return (
    <html lang="tr">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, color: '#1a2245' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 22 }}>Site şu an açılamadı</h1>
          <p style={{ color: '#666' }}>Lütfen biraz sonra tekrar deneyin.</p>
          <button onClick={reset} style={{ marginTop: 12, padding: '10px 22px', borderRadius: 30, border: 0, background: '#1a2245', color: '#fff', cursor: 'pointer' }}>Tekrar dene</button>
        </div>
      </body>
    </html>
  );
}
