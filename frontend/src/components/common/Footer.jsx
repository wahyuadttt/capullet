import { Link } from 'react-router-dom';
import { FiMapPin, FiMessageCircle, FiInstagram, FiMail } from 'react-icons/fi';
import { useContent } from '../../services/contentService';
import { STORE } from '../../utils/config';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { NAV } from './Navbar';

/** Footer gelap (Figma: Footer) – logo, deskripsi, alamat, sosial media & jam operasional (dari Kelola Konten). */
export default function Footer() {
  const content = useContent();
  const social = 'grid size-8 place-items-center rounded-full bg-white/10 text-[15px] text-sky hover:bg-white/18';
  return (
    <footer className="mt-9 bg-navy pt-5 pb-[84px] text-foot lg:mt-14 lg:pt-12 lg:pb-6">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 lg:grid lg:grid-cols-[1.4fr_1fr_1fr] lg:gap-8 lg:px-8">
        <div className="flex flex-col gap-3 lg:gap-3.5">
          <Link to="/" className="self-start rounded-lg bg-white px-2 py-1" aria-label="Beranda">
            <img src="/logo.png" alt={STORE.name} className="h-[22px] w-14 object-contain lg:h-8 lg:w-20" />
          </Link>
          <p className="text-[11px] leading-4 lg:text-[13px] lg:leading-5">{content.footer_description}</p>
          <div className="flex items-start gap-2 text-[11px] leading-4 lg:text-[13px] lg:leading-5">
            <FiMapPin aria-hidden className="mt-px shrink-0 text-sm text-sky" />
            <span>{content.address}</span>
          </div>
          <div className="flex gap-2">
            <a href={waLink(`Halo ${STORE.name}, saya mau bertanya.`, content.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp" className={social}>
              <FiMessageCircle />
            </a>
            <a href={`https://instagram.com/${content.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className={social}>
              <FiInstagram />
            </a>
            <a href={`mailto:${content.email}`} aria-label="Email" className={social}>
              <FiMail />
            </a>
          </div>
        </div>
        <div className="hidden flex-col gap-2.5 text-[13px] lg:flex">
          <h4 className="mb-1 text-sm font-bold text-white">Jelajahi</h4>
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="text-foot hover:text-white">
              {n.label}
            </Link>
          ))}
        </div>
        <div className="hidden flex-col gap-2.5 text-[13px] lg:flex">
          <h4 className="mb-1 text-sm font-bold text-white">Jam Operasional</h4>
          {content.hours.map((h) => (
            <span key={h.day}>
              {h.day}: {h.time}
            </span>
          ))}
          <Link to="/keranjang" className="text-foot hover:text-white">
            Keranjang Saya
          </Link>
        </div>
        <p className="border-t border-white/12 pt-2.5 text-[10px] text-subtle lg:col-span-full lg:text-xs">© {new Date().getFullYear()} Capullet. All rights reserved.</p>
      </div>
    </footer>
  );
}
