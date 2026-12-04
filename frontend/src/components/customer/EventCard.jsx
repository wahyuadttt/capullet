import { Link } from 'react-router-dom';
import { FiMapPin, FiArrowRight, FiCalendar } from 'react-icons/fi';
import { assetUrl } from '../../utils/config';
import { card as cardCls, cn, tag } from '../../utils/ui';

/** Kartu event. `compact` = versi beranda (tanpa lokasi & tautan, lebar tetap untuk scroll horizontal). */
export default function EventCard({ activity, compact = false, onOpen }) {
  const body = (
    <>
      <div className={cn('relative bg-sky-soft', compact ? 'h-[120px] lg:h-[180px]' : 'h-28 lg:h-[200px]')}>
        {activity.image ? (
          <img src={assetUrl(activity.image)} alt={activity.title} loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="grid size-full place-items-center bg-sky-soft text-4xl text-sky">
            <FiCalendar />
          </span>
        )}
        {!compact && <span className={cn(tag, 'absolute top-2 left-2')}>{activity.badge}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-2.5 pt-2.5 pb-3 lg:px-3.5 lg:pt-3.5 lg:pb-4">
        <h3 className="text-[13px] leading-[17px] font-bold lg:text-base lg:leading-[21px]">{activity.title}</h3>
        {!compact && (
          <span className="flex items-center gap-1 text-[11px] font-semibold text-link lg:text-[13px]">
            <FiMapPin aria-hidden /> {activity.location}
          </span>
        )}
        <p className={cn('text-[10.5px] leading-[14px] text-muted lg:text-[13px] lg:leading-[19px]', compact ? 'line-clamp-3' : 'line-clamp-5')}>{activity.description}</p>
        {!compact && (
          <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[11px] font-bold lg:text-[13px]">
            Baca Selengkapnya <FiArrowRight />
          </span>
        )}
      </div>
    </>
  );
  const cls = cn(cardCls, 'flex flex-col overflow-hidden p-0 text-left text-navy', compact && 'w-[250px] lg:w-[360px]');
  if (compact) {
    return (
      <Link to="/kegiatan" className={cls}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={() => onOpen(activity)}>
      {body}
    </button>
  );
}

