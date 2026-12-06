import { FiInbox, FiAlertCircle, FiRefreshCw } from 'react-icons/fi';
import { BADGE_TONE, btn, cn } from '../../utils/ui';

export const Spinner = () => <span className="size-8 animate-spin rounded-full border-3 border-sky-soft border-t-link" aria-hidden />;

const State = ({ children }) => <div className="flex flex-col items-center gap-1.5 px-4 py-10 text-center">{children}</div>;
const StateIcon = ({ icon: Icon, danger }) => (
  <span className={cn('mb-1.5 grid size-14 place-items-center rounded-[18px] text-2xl', danger ? 'bg-danger-soft text-danger' : 'bg-sky-soft text-link')}>
    <Icon />
  </span>
);
const StateText = ({ children }) => <p className="mb-2 max-w-80 text-xs text-muted">{children}</p>;

export const Loader = ({ text = 'Memuat…' }) => (
  <State>
    <Spinner />
    <StateText>{text}</StateText>
  </State>
);

export const EmptyState = ({ icon = FiInbox, title = 'Belum ada data', text, action }) => (
  <State>
    <StateIcon icon={icon} />
    <h3 className="text-[15px] font-extrabold">{title}</h3>
    {text && <StateText>{text}</StateText>}
    {action}
  </State>
);

export const ErrorState = ({ error, onRetry }) => (
  <State>
    <StateIcon icon={FiAlertCircle} danger />
    <h3 className="text-[15px] font-extrabold">Data gagal dimuat</h3>
    <StateText>{error?.message || 'Cek koneksi internet, lalu coba lagi.'}</StateText>
    {onRetry && (
      <button type="button" className={btn('outline', 'sm')} onClick={onRetry}>
        <FiRefreshCw /> Coba lagi
      </button>
    )}
  </State>
);

/** tone: success | warning | danger | info | dark | purple | neutral */
export const Badge = ({ tone = 'neutral', children, icon: Icon, dot = true }) => (
  <span className={cn('inline-flex items-center gap-[5px] whitespace-nowrap rounded-full px-[9px] py-[3px] text-[10px] font-bold', BADGE_TONE[tone])}>
    {Icon ? <Icon aria-hidden className="text-[11px]" /> : dot && <span className="size-1.5 rounded-full bg-current" />}
    {children}
  </span>
);


/** Judul kartu dengan ikon kecil (Trend Penjualan, Status Pesanan). */
export const CardTitle = ({ icon: Icon, title, subtitle, action }) => (
  <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
    <div className="flex items-center gap-2.5">
      {Icon && (
        <span className="grid size-[30px] place-items-center rounded-[9px] bg-sky-soft text-[15px] text-link">
          <Icon />
        </span>
      )}
      <div>
        <h3 className="text-sm font-extrabold">{title}</h3>
        {subtitle && <small className="block text-[10.5px] text-subtle">{subtitle}</small>}
      </div>
    </div>
    {action}
  </div>
);
