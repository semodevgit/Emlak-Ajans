'use client';
/* İlan mesajı / video tur talebi penceresi */
import { useEffect, useRef, useState } from 'react';
import { sendMessage } from '@/client/forms';
import type { MessageType } from '@/types/domain';
import { Honeypot, TextAreaField, TextField, useForm } from './form-fields';
import { Modal, useSite } from './SiteProvider';

interface Target { id: number; title: string; prefix?: string; type?: MessageType }

export function MessageModal({ target, onClose }: { target: Target | null; onClose(): void }) {
  const { toast, messageModalTitle, messageSuccess } = useSite();
  const form = useForm({ ad: '', tel: '', mesaj: '', website: '' }, { ad: 'text', tel: 'phone', mesaj: 'message' });
  const [busy, setBusy] = useState(false);
  const last = useRef(target);
  if (target) last.current = target;
  const t = target || last.current;
  const { set } = form;

  // Pencere her açıldığında mesaj ilan bilgisiyle hazır gelir
  useEffect(() => {
    if (!target) return;
    set('mesaj', `${target.prefix ? target.prefix + ' – ' : ''}Merhaba, ${target.id} numaralı ilan hakkında bilgi almak istiyorum.`);
    const f = setTimeout(() => document.querySelector<HTMLInputElement>('#msgForm [name=ad]')?.focus(), 200);
    return () => clearTimeout(f);
  }, [target, set]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!t || !form.validate()) return;
    setBusy(true);
    try {
      const v = form.values;
      await sendMessage({ type: t.type || 'ilan', listingId: t.id, name: v.ad.trim(), phone: v.tel.trim(), message: v.mesaj.trim(), website: v.website });
      form.reset();
      toast(messageSuccess || 'Mesajınız alındı.');
      onClose();
    } catch (err) {
      toast((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!target} onClose={onClose} labelId="msgT">
      <h3 id="msgT">{messageModalTitle}</h3>
      <p>{t ? `${t.id} numaralı ilan: ${t.title}` : ''}</p>
      <form className="form" id="msgForm" noValidate onSubmit={submit}>
        <Honeypot value={form.values.website} onValue={v => form.set('website', v)} />
        <TextField {...form.field('ad')} placeholder="Adınız Soyadınız" aria-label="Adınız Soyadınız" error="Lütfen adınızı yazın." />
        <TextField {...form.field('tel')} phone type="tel" placeholder="Telefon Numaranız" aria-label="Telefon" error="Geçerli bir telefon numarası girin." />
        <TextAreaField {...form.field('mesaj')} placeholder="Mesajınız" aria-label="Mesajınız" error="Mesajınız en az 10 karakter olmalı." />
        <button className={`btn btn-red btn-pill${busy ? ' loading' : ''}`} type="submit">GÖNDER</button>
      </form>
    </Modal>
  );
}
