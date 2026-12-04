import { ICON_TONE, cn } from '../../utils/ui';

/** tone: sky | amber | blue | navy | green | red | soft */
export const StatCard = ({ label, value, hint, icon: Icon, tone = 'sky' }) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-card border border-line bg-white p-3 break-inside-avoid">
    {Icon && (
      <span className={cn('mb-2 grid size-[34px] place-items-center rounded-[10px] text-[17px]', ICON_TONE[tone])}>
        <Icon />
      </span>
    )}
    <p className="text-lg font-extrabold break-words lg:text-[22px]">{value}</p>
    <p className="text-[11px] text-muted lg:text-xs">{label}</p>
    {hint && <p className="text-[10px] text-subtle">{hint}</p>}
  </div>
);

export const StatGrid = ({ children }) => <div className="mb-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">{children}</div>;

/** Judul seksi kecil di halaman admin ("Ringkasan", "Pesanan Terbaru"). */
export const SectionTitle = ({ title, action }) => (
  <div className="mt-1 mb-2.5 flex items-center justify-between gap-2.5">
    <h2 className="text-[15px] font-extrabold">{title}</h2>
    {action}
  </div>
);

