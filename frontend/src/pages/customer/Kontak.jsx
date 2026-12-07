import { FiMessageCircle, FiInstagram, FiMail, FiNavigation, FiMapPin, FiClock } from 'react-icons/fi';
import { STORE } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { Page, PageHead, Section, SectionHead } from '../../components/customer/PublicUI';
import { Badge, CardTitle } from '../../components/common/Feedback';
import { btn, card, cn } from '../../utils/ui';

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
    { title: 'WhatsApp', value: content.phone_display, action: 'Chat', href: waLink(`Halo ${STORE.name}, saya mau tanya.`, content.whatsapp), icon: FiMessageCircle, tone: 'wa' },
    { title: 'Instagram', value: `@${content.instagram}`, action: 'Ikuti', href: `https://instagram.com/${content.instagram}`, icon: FiInstagram, tone: 'ig' },
    { title: 'Email', value: content.email, action: 'Kirim', href: `mailto:${content.email}`, icon: FiMail, tone: 'mail' },
  ];

  return (
    <Page>
      <PageHead title="Kontak" subtitle="Tanya atau pesan, kami siap bantu." />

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
              <CardTitle icon={FiClock} title="Jam buka" action={<Badge tone={open ? 'success' : 'danger'} dot={false}>{open ? 'Buka' : 'Tutup'}</Badge>} />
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
          <SectionHead title="Lokasi" />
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
                <FiNavigation /> Buka di Maps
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
    </Page>
  );
}
