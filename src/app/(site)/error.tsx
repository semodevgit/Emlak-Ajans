'use client';
/* Beklenmeyen hata (ör. veri servisine ulaşılamadı): sade bir uyarı + yeniden dene */
export default function SiteError({ reset }: { error: Error; reset(): void }) {
  return (
    <div className="wrap" style={{ paddingBlock: 80, textAlign: 'center' }}>
      <h1 style={{ fontSize: 22, marginBottom: 10 }}>Site şu an açılamadı</h1>
      <p style={{ color: '#666', marginBottom: 20 }}>Lütfen biraz sonra tekrar deneyin.</p>
      <button className="btn btn-navy btn-pill" onClick={reset}>Tekrar dene</button>
    </div>
  );
}
