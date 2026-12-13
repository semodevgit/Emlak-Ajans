'use client';
/* Yönetici giriş ekranı */
import { useEffect, useRef, useState } from 'react';
import { api } from '@/client/admin-api';
import { Icon } from '@/components/icons/Icon';
import { Inline } from '@/shared/markdown';
import type { AdminBrand } from '@/types/admin';
import { AdminLogo } from './Logo';

export function Login({ brand, message, onDone }: { brand: AdminBrand; message: string; toast(m: string, e?: boolean): void; onDone(): Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(message);
  const [busy, setBusy] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setErr(message); }, [message]);
  useEffect(() => { const t = setTimeout(() => emailRef.current?.focus(), 50); return () => clearTimeout(t); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) { setErr('E-posta ve şifre gerekli.'); return; }
    setBusy(true);
    try {
      await api('POST', '/api/admin/login', { email: email.trim(), password });
      await onDone();
    } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="login">
      <div className="login-art" style={{ backgroundImage: brand.loginImage ? `url(${JSON.stringify(brand.loginImage)})` : undefined }}>
        <div className="login-art-in">
          <a href="/"><AdminLogo brand={brand} inverse /></a>
          <div><h2><Inline text={brand.loginTitle || 'Yönetici Paneli'} /></h2><p>{brand.loginText}</p></div>
          <small style={{ opacity: 0.6 }}>© {new Date().getFullYear()} {brand.siteName}</small>
        </div>
      </div>
      <div className="login-side">
        <form className="login-box" noValidate onSubmit={submit}>
          <AdminLogo brand={brand} />
          <h1>Giriş Yap</h1>
          <p>Yönetici paneline erişmek için bilgilerinizi girin.</p>
          {err && <div className="login-err">{err}</div>}
          {brand.demo && (
            <div className="help" style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
              <span><b>Demo giriş bilgileri</b><br />{brand.demo.email} · {brand.demo.password}</span>
              <button type="button" className="btn btn-navy btn-xs" onClick={() => { setEmail(brand.demo!.email); setPassword(brand.demo!.password); submitRef.current?.focus(); }}>Doldur</button>
            </div>
          )}
          <div className="fld"><label htmlFor="lEmail">E-posta</label>
            <input ref={emailRef} className="inp" id="lEmail" type="email" autoComplete="username" placeholder="ornek@mail.com" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="fld"><label htmlFor="lPw">Şifre</label>
            <div className="pw-wrap">
              <input className="inp" id="lPw" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" aria-label="Şifreyi göster" onClick={() => setShow(s => !s)}><Icon name={show ? 'eye-off' : 'eye'} /></button>
            </div>
          </div>
          <button ref={submitRef} className={`btn btn-red btn-block${busy ? ' loading' : ''}`} type="submit">Giriş Yap</button>
          <div className="login-foot"><a href="/">← Siteye dön</a></div>
        </form>
      </div>
    </div>
  );
}
