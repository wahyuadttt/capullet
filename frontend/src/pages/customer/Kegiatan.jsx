import { useState } from 'react';
import { Link } from 'react-router-dom';
import EventCard from '../../components/customer/EventCard';
import aboutProductImg from '../../assets/about-product.jpg';
import aboutHomeImg from '../../assets/about-home.jpg';
import { assetUrl } from '../../utils/config';
import { FiArrowRight, FiUsers, FiCalendar } from 'react-icons/fi';
import { activityApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { Modal } from '../../components/common/Modal';
import { Loader, ErrorState, EmptyState } from '../../components/common/Feedback';
import { CtaCard, Page, PageHead, Section, SectionHead, ctaBtn } from '../../components/customer/PublicUI';
import { formatDate } from '../../utils/format';
import { chip, cn, hScroll, noScrollbar } from '../../utils/ui';
import DetailList from '../../components/common/DetailList';

const FILTERS = ['Semua', 'Event', 'Bazar Rutin'];
const EXTRA_GALLERY = [aboutProductImg, aboutHomeImg];

export default function ActivitiesPage() {
  const [filter, setFilter] = useState('Semua');
  const [detail, setDetail] = useState(null);
  const { data, loading, error, reload } = useFetch(() => activityApi.list(filter === 'Semua' ? {} : { category: filter }), [filter]);

  return (
    <Page>
      <PageHead title="Kegiatan Kami" subtitle="Pengalaman rasa terbaik Capullet di setiap kegiatan." />

      <div className={cn('mb-3 flex gap-2 overflow-x-auto', noScrollbar)}>
        {FILTERS.map((f) => (
          <button key={f} type="button" className={chip(filter === f)} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <EmptyState icon={FiCalendar} title="Belum ada kegiatan" text="Nantikan kegiatan Capullet berikutnya." />
      ) : (
        <div className="grid grid-cols-2 items-start gap-2.5 sm:grid-cols-3 lg:gap-5">
          {data.map((a) => (
            <EventCard key={a.id} activity={a} onOpen={setDetail} />
          ))}
        </div>
      )}

      <Section>
        <SectionHead title="Sorotan Galeri" subtitle="Momen Capullet bersama pelanggan." />
        <div className={hScroll}>
          {[...(data || []).map((a) => assetUrl(a.image)).filter(Boolean), ...EXTRA_GALLERY].map((src) => (
            <img key={src} src={src} alt="Galeri kegiatan Capullet" loading="lazy" className="h-24 w-[132px] rounded-xl object-cover lg:h-40 lg:w-[220px]" />
          ))}
        </div>
      </Section>

      <Section>
        <CtaCard icon={FiUsers} title="Ingin berkolaborasi?" text="Kami terbuka untuk setiap peluang kerja sama dan cita rasa baru. Ayo mulai sekarang!">
          <Link to="/kontak" className={ctaBtn('primary') + ' flex-none px-[18px]'}>
            Hubungi Kami <FiArrowRight />
          </Link>
        </CtaCard>
      </Section>

      <Modal open={Boolean(detail)} title={detail?.title || ''} onClose={() => setDetail(null)}>
        {detail && (
          <div>
            {detail.image && <img src={assetUrl(detail.image)} alt={detail.title} className="mb-3 aspect-[2/1] w-full rounded-xl object-cover" />}
            <DetailList
              rows={[
                ['Lokasi', detail.location],
                ['Kategori', detail.category],
                ['Tanggal', formatDate(detail.date)],
              ]}
            />
            <p className="text-[13px] leading-relaxed text-muted">{detail.description}</p>
          </div>
        )}
      </Modal>
    </Page>
  );
}
