import { FiTarget, FiUsers, FiShield, FiCheckCircle, FiPackage, FiStar } from 'react-icons/fi';
import { Page, Section, SectionHead } from '../../components/customer/PublicUI';
import { card, cn, eyebrow, tag } from '../../utils/ui';
import { assetUrl } from '../../utils/config';
import { useContent } from '../../services/contentService';
import productImg from '../../assets/about-product.jpg';
import processImg from '../../assets/proses-produksi.jpg';

const WHY = [
  { icon: FiShield, title: 'Higienis', text: 'Produksi bersih' },
  { icon: FiCheckCircle, title: 'QC Ketat', text: 'Kualitas terjaga' },
  { icon: FiPackage, title: 'Kirim Rapi', text: 'Tiba terbaik' },
];
const prose = 'text-xs leading-[19px] text-muted lg:text-[15px] lg:leading-[25px]';
const paragraphs = (text = '') => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
const cardIcon = (title = '') => (/visi/i.test(title) ? FiTarget : /misi/i.test(title) ? FiUsers : FiStar);

/** Halaman Tentang Kami – isi dari tabel tentang_kami (urutan pertama = kisah utama, sisanya kartu). */
export default function TentangKami() {
  const { about } = useContent();
  const [story, ...cards] = about;
  const [first, ...rest] = paragraphs(story?.content);
  return (
    <Page>
      <div className="relative flex h-[150px] flex-col justify-end overflow-hidden rounded-[18px] p-4 text-white lg:h-[280px] lg:rounded-3xl lg:p-8">
        <img src={productImg} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/65 to-black/10" />
        <h1 className="relative text-xl font-extrabold text-white lg:text-4xl">Tentang Kami</h1>
        <p className="relative text-[11.5px] text-[#e6edf3] lg:text-[15px]">Perjalanan kami dalam menghadirkan rasa yang tak terlupakan</p>
      </div>

      <Section className="lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-8">
        <div>
          <p className={eyebrow}>Kisah Capullet</p>
          {story?.title && <h2 className="mt-0.5 mb-2 text-base font-extrabold lg:text-2xl">{story.title}</h2>}
          {first && <p className={prose}>{first}</p>}
          <div className="my-4 grid grid-cols-2 gap-2.5">
            {[
              [story?.image ? assetUrl(story.image) : productImg, 'Produk', 'Produk Capullet'],
              [processImg, 'Proses Produksi', 'Proses produksi keripik'],
            ].map(([src, label, alt]) => (
              <figure key={label} className="relative m-0 h-[120px] overflow-hidden rounded-card lg:h-[200px]">
                <img src={src} alt={alt} className="size-full object-cover" />
                <span className={cn(tag, 'absolute top-2 left-2')}>{label}</span>
              </figure>
            ))}
          </div>
          {rest.map((p) => (
            <p key={p.slice(0, 24)} className={cn(prose, 'mt-2 first-of-type:mt-0')}>
              {p}
            </p>
          ))}
        </div>

        <div className="pt-4 lg:pt-0">
          {cards.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              {cards.map((c, i) => (
                <VisionCard key={c.id} dark={i === 0} icon={cardIcon(c.title)} title={c.title} text={c.content} image={c.image} wide={cards.length % 2 === 1 && i === cards.length - 1} />
              ))}
            </div>
          )}
          <Section>
            <SectionHead title="Kenapa Capullet?" />
            <div className="grid grid-cols-3 gap-2">
              {WHY.map(({ icon: Icon, title, text }) => (
                <div key={title} className={cn(card, 'flex flex-col items-center gap-0.5 px-1.5 py-3 text-center lg:px-2.5 lg:py-5')}>
                  <Icon aria-hidden className="mb-1 text-lg text-link" />
                  <strong className="text-xs lg:text-[15px]">{title}</strong>
                  <span className="text-[10px] text-muted lg:text-[12.5px]">{text}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </Section>
    </Page>
  );
}

function VisionCard({ dark, icon: Icon, title, text, image, wide }) {
  return (
    <div className={cn('flex flex-col gap-1 rounded-card border p-3.5 lg:p-5', dark ? 'border-navy bg-navy text-white' : 'border-line bg-white', wide && 'col-span-2')}>
      {image && <img src={assetUrl(image)} alt="" className="mb-2 h-24 w-full rounded-xl object-cover" />}
      <span className={cn('mb-2 grid size-[34px] place-items-center rounded-[10px] text-[17px]', dark ? 'bg-sky text-navy' : 'bg-sky-soft text-link')}>
        <Icon />
      </span>
      <h3 className={cn('text-[15px] font-extrabold lg:text-lg', dark && 'text-white')}>{title}</h3>
      <p className={cn('text-[11px] leading-[15.5px] whitespace-pre-line lg:text-[13.5px] lg:leading-5', dark ? 'text-foot' : 'text-muted')}>{text}</p>
    </div>
  );
}
