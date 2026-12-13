'use client';
/* İletişim formu. ?konu=… ile gelindiyse mesaj o konuyla hazır gelir. */
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { sendMessage } from '@/client/forms';
import type { ContactPageContent } from '@/types/domain';
import { Honeypot, TextAreaField, TextField, useForm } from './form-fields';
import { useSite } from './SiteProvider';

export function ContactForm({ I }: { I: ContactPageContent }) {
  const { toast, openInfo } = useSite();
  const konu = useSearchParams().get('konu') || '';
  const form = useForm({ ad: '', soyad: '', email: '', tel: '', mesaj: '', website: '' },
    { ad: 'text', soyad: 'text', email: 'email', tel: 'phone', mesaj: 'message' });
  const [kvkk, setKvkk] = useState(false);
  const [kvkkBad, setKvkkBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const { set } = form;

  useEffect(() => {
    const text = (I.topics || []).find(t => t.key === konu)?.text;
    if (text) set('mesaj', text);
  }, [konu, I.topics, set]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.validate()) return;
    if (!kvkk) { setKvkkBad(true); toast('Lütfen KVKK metnini onaylayın.', true); return; }
    setBusy(true);
    try {
      const v = form.values;
      await sendMessage({
        type: konu === 'degerleme' ? 'degerleme' : 'iletisim',
        name: `${v.ad.trim()} ${v.soyad.trim()}`, email: v.email.trim(), phone: v.tel.trim(), message: v.mesaj.trim(),
        extra: konu, website: v.website
      });
      form.reset(); setKvkk(false);
      toast(I.successText || 'Mesajınız alındı.');
    } catch (err) {
      toast((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" noValidate onSubmit={submit}>
      <Honeypot value={form.values.website} onValue={v => form.set('website', v)} />
      <TextField {...form.field('ad')} placeholder="Adınız" aria-label="Adınız" error="Lütfen adınızı yazın." />
      <TextField {...form.field('soyad')} placeholder="Soyadınız" aria-label="Soyadınız" error="Lütfen soyadınızı yazın." />
      <TextField {...form.field('email')} type="email" placeholder="E-Mail Adresiniz" aria-label="E-posta" error="Geçerli bir e-posta adresi girin." />
      <TextField {...form.field('tel')} phone type="tel" placeholder="Telefon Numaranız" aria-label="Telefon" error="Telefon numarası 0 5xx xxx xx xx biçiminde olmalı." />
      <TextAreaField {...form.field('mesaj')} placeholder="Mesajınız" aria-label="Mesajınız" error="Mesajınız en az 10 karakter olmalı." />
      <div className="f-foot">
        <label className={`chk${kvkkBad ? ' bad' : ''}`}>
          <input type="checkbox" checked={kvkk} onChange={e => { setKvkk(e.target.checked); setKvkkBad(false); }} />{' '}
          <span><a href="#" onClick={e => { e.preventDefault(); openInfo(I.kvkkTitle || '', I.kvkkText || ''); }}>{I.kvkkLabel}</a> Okudum, Onaylıyorum.</span>
        </label>
        <button className={`btn btn-red btn-pill${busy ? ' loading' : ''}`} type="submit" style={{ minWidth: 126 }}>GÖNDER</button>
      </div>
    </form>
  );
}
