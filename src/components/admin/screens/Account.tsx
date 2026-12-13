'use client';
/* Hesap & Şifre: e-posta ve şifre değişikliği (mevcut şifre zorunlu) */
import { useState } from 'react';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { useAdmin, useHead } from '../AdminProvider';

export function Account() {
  useHead({ title: 'Hesap & Şifre', crumbs: ['Ayarlar'] });
  const { data, setData, toast } = useAdmin();
  const [email, setEmail] = useState(data.email);
  const [np, setNp] = useState('');
  const [np2, setNp2] = useState('');
  const [cur, setCur] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!cur) return toast('Mevcut şifrenizi girin.', true);
    if (np !== np2) return toast('Yeni şifreler eşleşmiyor.', true);
    setBusy(true);
    try {
      const r = await api<{ email: string }>('PUT', '/api/admin/account', { currentPassword: cur, email: email.trim(), newPassword: np || undefined });
      setData(d => ({ ...d, email: r.email }));
      setEmail(r.email); setNp(''); setNp2(''); setCur('');
      toast(np ? 'Şifre ve bilgiler güncellendi.' : 'Bilgiler güncellendi.');
    } catch (err) { toast((err as Error).message, true); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="page-intro"><p>Yönetici paneline giriş bilgileriniz. Şifre veritabanında şifrelenmiş (scrypt) olarak saklanır.</p></div>
      <div className="card" style={{ maxWidth: 720 }}>
        <div className="card-h"><span className="num"><Icon name="key" /></span><div><h2>Giriş Bilgileri</h2><p>Değişiklik için mevcut şifrenizi girmeniz gerekir.</p></div></div>
        <form className="card-b" autoComplete="off" onSubmit={submit}><div className="fgrid">
          <div className="fld"><label htmlFor="aE">E-posta</label><input className="inp" id="aE" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="fld w2"><label htmlFor="aN">Yeni şifre</label><input className="inp" id="aN" type="password" placeholder="Değiştirmeyecekseniz boş bırakın" autoComplete="new-password" value={np} onChange={e => setNp(e.target.value)} /></div>
          <div className="fld w2"><label htmlFor="aN2">Yeni şifre (tekrar)</label><input className="inp" id="aN2" type="password" autoComplete="new-password" value={np2} onChange={e => setNp2(e.target.value)} /></div>
          <div className="fld w2"><label htmlFor="aC">Mevcut şifre <span style={{ color: 'var(--red)' }}>*</span></label><input className="inp" id="aC" type="password" autoComplete="current-password" required value={cur} onChange={e => setCur(e.target.value)} /></div>
          <div className="fld"><button className={`btn btn-red${busy ? ' loading' : ''}`} disabled={busy} type="submit"><Icon name="save" />Bilgileri Güncelle</button></div>
        </div></form>
      </div>
    </>
  );
}
