import { useState } from 'react';
import { FiMessageCircle, FiInstagram, FiMail, FiNavigation, FiMapPin, FiClock, FiSend, FiCheckCircle } from 'react-icons/fi';
import { STORE } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { contactApi } from '../../services';
import { Field } from '../../components/common/Form';
import { useToast } from '../../components/common/ToastContext';
import { isValidPhone } from '../../utils/format';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { Page, PageHead, Section, SectionHead } from '../../components/customer/PublicUI';
import { Badge, CardTitle } from '../../components/common/Feedback';
import { btn, card, cn, inputCls } from '../../utils/ui';

/** Status buka/tutup berdasarkan jam operasional (WITA, UTC+8). */
function isOpenNow() {
  const now = new Date();
  const wita = new Date(now.getTime() + (now.getTimezoneOffset() + 480) * 60000);
  const day = wita.getDay();
  const minutes = wita.getHours() * 60 + wita.getMinutes();
  return day >= 1 && day <= 6 && minutes >= 8 * 60 && minutes < 17 * 60;
}

const TONES = {
  wa: 'bg-[#e6f9ee] text-[#1aa957]',
  ig: 'bg-[#fde7f3] text-[#d6246e]',
  mail: 'bg-sky-soft text-link',
};

export default function Kontak() {
  const open = isOpenNow();
  const content = useContent();
  const contacts = [
    { title: 'WhatsApp', value: content.phone_display, action: 'Chat', href: waLink(`Halo ${STORE.name}, saya mau bertanya.`, content.whatsapp), icon: FiMessageCircle, tone: 'wa' },
    { title: 'Instagram', value: `@${content.instagram}`, action: 'Follow', href: `https://instagram.com/${content.instagram}`, icon: FiInstagram, tone: 'ig' },
    { title: 'Email', value: content.email, action: 'Kirim', href: `mailto:${content.email}`, icon: FiMail, tone: 'mail' },
  ];

  return (
    <Page>
      <PageHead title="Hubungi Kami" subtitle="Silakan hubungi kami untuk info dan pemesanan." />

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <div>
          <div className="grid grid-cols-3 gap-2">
            {contacts.map((c) => (
              <div key={c.title} className={cn(card, 'flex min-w-0 flex-col items-center gap-0.5 px-1.5 pt-3 pb-2 text-center lg:px-3 lg:pt-5 lg:pb-3.5')}>
                <span className={cn('mb-1.5 grid size-10 place-items-center rounded-full text-lg', TONES[c.tone])}>
                  <c.icon />
                </span>
                <strong className="text-[12.5px] lg:text-[15px]">{c.title}</strong>
                <small className="text-[9.5px] break-all text-muted lg:text-xs">{c.value}</small>
                <a href={c.href} target="_blank" rel="noreferrer" className={btn('soft', 'sm', cn('mt-2 h-7 w-full rounded-[14px] text-[11px] lg:h-[34px] lg:text-[12.5px]', TONES[c.tone]))}>
                  {c.action}
                </a>
              </div>
            ))}
          </div>

          <Section>
            <div className={cn(card, 'p-3')}>
              <CardTitle icon={FiClock} title="Jam Operasional" action={<Badge tone={open ? 'success' : 'danger'} dot={false}>{open ? 'Buka' : 'Tutup'}</Badge>} />
              {content.hours.map((h) => (
                <div key={h.day} className="flex justify-between border-t border-line-3 py-2.5 text-xs">
                  <span className="text-muted">{h.day}</span>
                  <strong className={cn('font-extrabold', !h.open && 'text-danger')}>{h.time}</strong>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <Section className="lg:pt-0">
          <SectionHead title="Lokasi Kami" />
          <div className={cn(card, 'overflow-hidden')}>
            <div className="relative h-40 overflow-hidden bg-[#e2efe5] lg:h-[260px]">
              <iframe
                title="Peta lokasi Capullet"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${encodeURIComponent(content.address)}&output=embed`}
                className="size-full border-0"
              />
              <a href={content.maps_url} target="_blank" rel="noreferrer" className={btn('outline', 'sm', 'absolute right-2.5 bottom-2.5 h-7 rounded-[14px] border-0 text-[11px] shadow-soft')}>
                <FiNavigation /> Buka Maps
              </a>
            </div>
            <div className="flex flex-col gap-1.5 p-3">
              <strong className="text-[13px]">{content.maps_name}</strong>
              <div className="flex items-center gap-1 text-[11px] font-bold">
                5,0 <span className="tracking-[1px] text-star">★★★★★</span>
              </div>
              <div className="flex items-start gap-2 text-[11px] text-muted">
                <FiMapPin aria-hidden className="mt-px shrink-0 text-link" />
                <span>{content.address}</span>
              </div>
            </div>
          </div>
        </Section>
      </div>

      <ContactForm />
    </Page>
  );
}

const EMPTY = { name: '', email: '', phone: '', message: '' };

/** Formulir pesan – tersimpan di tabel kontak dan dibaca admin di "Pesan Masuk". */
function ContactForm() {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nama wajib diisi';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Email tidak valid';
    if (form.phone.trim() && !isValidPhone(form.phone)) errs.phone = 'Nomor telepon tidak valid';
    if (form.message.trim().length < 10) errs.message = 'Pesan minimal 10 karakter';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      await contactApi.send(form);
      setForm(EMPTY);
      setSent(true);
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Section>
      <SectionHead title="Kirim Pesan" subtitle="Punya pertanyaan, pesanan untuk acara, atau ajakan kerja sama? Tulis di sini." />
      <div className={cn(card, 'p-3.5 lg:p-6')}>
        {sent ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <FiCheckCircle className="text-3xl text-success" aria-hidden />
            <strong className="text-sm">Pesan terkirim!</strong>
            <p className="text-xs text-muted">Terima kasih, kami akan membalas melalui email atau WhatsApp Anda.</p>
            <button type="button" className={btn('soft', 'sm', 'mt-1')} onClick={() => setSent(false)}>
              Kirim pesan lain
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-x-4 lg:grid-cols-3">
            <Field label="Nama" error={errors.name} htmlFor="ct-name">
              <input className={inputCls} id="ct-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama Anda" maxLength={100} />
            </Field>
            <Field label="Email" error={errors.email} htmlFor="ct-email">
              <input className={inputCls} id="ct-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@email.com" maxLength={100} />
            </Field>
            <Field label="No. WhatsApp" hint="Opsional" error={errors.phone} htmlFor="ct-phone">
              <input className={inputCls} id="ct-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="08xxxxxxxxxx" />
            </Field>
            <div className="lg:col-span-3">
              <Field label="Pesan" error={errors.message} htmlFor="ct-message">
                <textarea className={inputCls} id="ct-message" rows={4} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder="Tulis pesan Anda..." maxLength={2000} />
              </Field>
            </div>
            <div className="lg:col-span-3 lg:flex lg:justify-end">
              <button type="submit" className={btn('dark', 'lg', 'w-full lg:w-auto lg:min-w-44')} disabled={sending}>
                <FiSend /> {sending ? 'Mengirim…' : 'Kirim Pesan'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Section>
  );
}
