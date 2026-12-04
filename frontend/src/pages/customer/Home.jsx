import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiChevronRight, FiCheck, FiAward, FiHeart } from 'react-icons/fi';
import { productApi, categoryApi, activityApi, reviewApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import ProductCard from '../../components/customer/ProductCard';
import ProductImage from '../../components/customer/ProductImage';
import AddToCart from '../../components/customer/AddToCart';
import ReviewModal from '../../components/customer/ReviewModal';
import EventCard from '../../components/customer/EventCard';
import { Loader, ErrorState } from '../../components/common/Feedback';
import { formatRupiah } from '../../utils/format';
import { STORE, assetUrl } from '../../utils/config';
import heroImg from '../../assets/hero-image.jpg';
import aboutImg from '../../assets/about-home.jpg';
import { Container, CtaCard, Faq, Section, SectionHead, ctaBtn } from '../../components/customer/PublicUI';
import { btn, card, cn, eyebrow, hScroll, linkChev, tag } from '../../utils/ui';

const BADGES = [
  { icon: FiCheck, label: '100% Halal' },
  { icon: FiAward, label: 'Premium' },
  { icon: FiHeart, label: 'Homemade' },
];

export default function HomePage() {
  const bestSellers = useFetch(() => productApi.list({ sort: 'popular' }));
  const newest = useFetch(() => productApi.list({ sort: 'newest' }));
  const categories = useFetch(() => categoryApi.list());
  const activities = useFetch(() => activityApi.list());
  const testimonials = useFetch(() => reviewApi.latest(8));
  const [reviewOpen, setReviewOpen] = useState(false);
  const newProduct = newest.data?.[0];

  return (
    <Container>
      <div className="lg:mt-6 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-stretch lg:gap-5">
        {/* Hero */}
        <section className="relative mt-3 flex h-[228px] flex-col justify-end gap-1.5 overflow-hidden rounded-[18px] p-[18px] text-white lg:mt-0 lg:h-full lg:min-h-[380px] lg:gap-2.5 lg:rounded-3xl lg:p-10">
          <img className="absolute inset-0 size-full object-cover" src={heroImg} alt="" />
          <div className="absolute inset-0 bg-linear-to-r from-black/72 to-black/5" />
          <p className="relative text-[9.5px] font-bold tracking-[1.4px] text-sky lg:text-xs">CAPULLET PANGAN LUMINTU</p>
          <h1 className="relative text-[28px] leading-[30px] font-extrabold tracking-[-0.5px] text-white lg:text-[54px] lg:leading-[56px]">
            A TASTE TO
            <br />
            REMEMBER.
          </h1>
          <Link to="/produk" className={btn('primary', 'md', 'relative mt-1.5 h-9 self-start rounded-[18px] text-xs lg:h-11 lg:rounded-[22px] lg:px-[22px] lg:text-sm')}>
            Jelajahi Rasa <FiArrowRight />
          </Link>
        </section>

        <div className="lg:flex lg:flex-col lg:gap-4">
          {/* Value badges */}
          <div className="flex gap-2 pt-3 lg:pt-0">
            {BADGES.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="flex h-[34px] flex-1 items-center justify-center gap-[5px] rounded-[10px] border border-line bg-white text-[10.5px] font-bold whitespace-nowrap lg:h-11 lg:text-[12.5px]"
              >
                <Icon aria-hidden className="text-[13px] text-link" /> {label}
              </span>
            ))}
          </div>

          {/* Sekilas tentang kami */}
          <div className="pt-4 lg:flex lg:flex-1 lg:pt-0">
            <div className={cn(card, 'flex gap-3 p-2.5 lg:flex-1 lg:p-3.5')}>
              <img src={aboutImg} alt="Produk minuman Capullet" className="h-28 w-[100px] shrink-0 rounded-[10px] object-cover lg:h-auto lg:min-h-[140px] lg:w-[130px]" />
              <div className="flex min-w-0 flex-col gap-1">
                <p className={eyebrow}>Sekilas Tentang Kami</p>
                <h3 className="text-sm leading-[17.5px] font-extrabold lg:text-lg lg:leading-[22px]">Cita Rasa Otentik, Dibuat dengan Hati.</h3>
                <p className="text-[10.5px] leading-[14.5px] text-muted lg:text-[13px] lg:leading-[19px]">
                  Berawal dari kecintaan pada rasa, Capullet menghadirkan olahan keripik dan frozen food yang renyah, lezat, dan selalu segar.
                </p>
                <Link to="/tentang" className="inline-flex items-center gap-[3px] pt-0.5 text-[11px] font-bold text-link lg:text-[13px]">
                  Kenali Kami <FiArrowRight />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu baru */}
      {newProduct && (
        <Section>
          <SectionHead title="Menu Baru Kami! ^_~" />
          <div className="flex items-center gap-3 rounded-2xl bg-linear-to-r from-sky to-sky-2 py-2.5 pr-3 pl-2.5 lg:gap-6 lg:py-3.5 lg:pr-6 lg:pl-3.5">
            <Link to={`/produk/${newProduct.id}`} className="size-28 shrink-0 overflow-hidden rounded-xl lg:size-40">
              <ProductImage product={newProduct} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className={cn(tag, 'self-start px-2 font-extrabold')}>BARU</span>
              <h3 className="text-[15px] leading-[18px] font-extrabold lg:text-2xl lg:leading-7">{newProduct.name}</h3>
              <p className="text-[10.5px] leading-[14px] lg:max-w-[520px] lg:text-sm lg:leading-5">{newProduct.description}</p>
              <div className="flex items-center justify-between pt-1 lg:justify-start lg:gap-6">
                <strong className="text-[15px] font-extrabold lg:text-[22px]">{formatRupiah(newProduct.price)}</strong>
                <AddToCart product={newProduct} variant="button" label="Beli" />
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* Produk terlaris */}
      <Section>
        <SectionHead title="Produk Terlaris" subtitle="Camilan favorit yang selalu habis duluan!" to="/produk" linkLabel="Lihat semua" />
        {bestSellers.loading ? (
          <Loader />
        ) : bestSellers.error ? (
          <ErrorState error={bestSellers.error} onRetry={bestSellers.reload} />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 lg:gap-5">
            {bestSellers.data.slice(0, 4).map((p, i) => (
              <div key={p.id} className={i >= 2 ? 'hidden lg:block' : ''}>
                <ProductCard product={p} showDescription={false} />
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Katalog kami (kategori) */}
      <Section>
        <SectionHead title="Katalog Kami" subtitle="Semua camilan favorit dalam satu tempat!" to="/produk" linkLabel="Semua menu" />
        <div className="grid grid-cols-3 gap-2.5 lg:gap-5">
          {(categories.data || []).map((c) => (
            <Link
              key={c.id}
              to={`/produk?kategori=${c.id}`}
              className={cn(card, 'flex flex-col items-center gap-0.5 px-1.5 pt-1.5 pb-2 hover:border-sky lg:px-2.5 lg:pt-2.5 lg:pb-3.5')}
            >
              {c.image ? (
                <img src={assetUrl(c.image)} alt={c.name} className="mb-1 h-[72px] w-full rounded-[9px] object-cover lg:h-[150px] lg:rounded-xl" />
              ) : (
                <span className="mb-1 grid h-[72px] w-full place-items-center rounded-[9px] bg-sky-soft text-2xl font-extrabold text-sky lg:h-[150px] lg:text-4xl">{c.name.charAt(0)}</span>
              )}
              <strong className="text-xs lg:text-base">{c.name}</strong>
              <span className="text-[10px] text-muted lg:text-[12.5px]">{c.productCount} menu</span>
            </Link>
          ))}
        </div>
      </Section>

      {/* Kegiatan */}
      <Section>
        <SectionHead title="Kegiatan Kami" subtitle="Temukan kami di berbagai event seru Samarinda." to="/kegiatan" linkLabel="Lihat semua" />
        <div className={hScroll}>
          {(activities.data || []).map((a) => (
            <EventCard key={a.id} activity={a} compact />
          ))}
        </div>
      </Section>

      {/* Testimoni */}
      <Section>
        <SectionHead
          title="Kata Mereka"
          subtitle="Kebahagiaan pelanggan adalah prioritas kami."
          action={
            <button type="button" className={linkChev} onClick={() => setReviewOpen(true)}>
              Beri Ulasan <FiChevronRight />
            </button>
          }
        />
        <div className={hScroll}>
          {(testimonials.data || []).map((r) => (
            <article key={r.id} className={cn(card, 'flex min-h-[150px] w-60 flex-col gap-2 p-3 lg:min-h-[180px] lg:w-[300px] lg:p-4')}>
              <p className="text-xs tracking-[1px] text-star" aria-label={`${r.rating} bintang`}>
                {'★'.repeat(r.rating)}
              </p>
              <p className="flex-1 text-[11.5px] leading-[16.5px] text-body lg:text-[13.5px] lg:leading-5">“{r.comment}”</p>
              <div className="flex items-center gap-2 text-[11.5px] font-bold">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sky-soft text-xs text-link">{r.name.charAt(0).toUpperCase()}</span>
                <div>
                  {r.name}
                  <small className="block text-[10px] font-medium text-subtle">{r.productName || r.profile || 'Pelanggan Capullet'}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        {/* FAQ */}
        <Section>
          <SectionHead title="FAQ" subtitle="Pertanyaan yang sering diajukan." />
          <Faq />
        </Section>

        <Section className="hidden lg:block">
          <CtaCard title="Siap untuk memesan?" text={`Pilih camilan favoritmu di katalog lalu kirim pesanan langsung ke WhatsApp ${STORE.name}.`} stack>
            <Link to="/produk" className={ctaBtn('primary')}>
              Lihat Katalog
            </Link>
            <Link to="/kontak" className={ctaBtn('glass')}>
              Hubungi Kami
            </Link>
          </CtaCard>
        </Section>
      </div>

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} onCreated={testimonials.reload} />
    </Container>
  );
}
