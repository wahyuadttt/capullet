import { Navigate, useLocation } from 'react-router-dom';
import { FiSmile, FiMeh, FiFrown } from 'react-icons/fi';
import { useAuth } from './AuthContext';
import { Badge, Loader } from './Feedback';
import { ORDER_STATUS, SENTIMENT_META } from '../../utils/config';
import { toDateKey, addDays, startOfMonthKey } from '../../utils/format';
import { chip, cn, inputCls, noScrollbar } from '../../utils/ui';

/** Lindungi halaman admin: wajib login (use case Login). */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, checking } = useAuth();
  const location = useLocation();
  if (checking) return <Loader text="Memeriksa sesi…" />;
  if (!isAuthenticated) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return children;
}

export const StatusBadge = ({ status }) => {
  const meta = ORDER_STATUS[status] || { label: status, tone: 'neutral' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
};

const SENTIMENT_ICONS = { positif: FiSmile, belum: FiMeh, negatif: FiFrown };
export const SentimentBadge = ({ sentiment }) => {
  const meta = SENTIMENT_META[sentiment || 'belum'] || SENTIMENT_META.belum;
  return (
    <Badge tone={meta.tone} icon={SENTIMENT_ICONS[sentiment || 'belum']}>
      {meta.label}
    </Badge>
  );
};

export const DATE_PRESETS = [
  { key: '7', label: '7 hari', range: () => ({ start: toDateKey(addDays(new Date(), -6)), end: toDateKey() }) },
  { key: '30', label: '30 hari', range: () => ({ start: toDateKey(addDays(new Date(), -29)), end: toDateKey() }) },
  { key: 'month', label: 'Bulan ini', range: () => ({ start: startOfMonthKey(), end: toDateKey() }) },
];

/** Filter rentang tanggal dengan preset cepat. value: { start, end } */
export function DateRangeFilter({ value, onChange, allowEmpty = false }) {
  const activePreset = DATE_PRESETS.find((p) => {
    const r = p.range();
    return r.start === value.start && r.end === value.end;
  });
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className={cn('flex gap-2 overflow-x-auto', noScrollbar)}>
        {allowEmpty && (
          <button type="button" className={chip(!value.start && !value.end)} onClick={() => onChange({ start: '', end: '' })}>
            Semua
          </button>
        )}
        {DATE_PRESETS.map((p) => (
          <button type="button" key={p.key} className={chip(activePreset?.key === p.key)} onClick={() => onChange(p.range())}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-subtle sm:flex-nowrap">
        <input className={cn(inputCls, 'min-w-0 flex-[1_1_130px] text-xs')} type="date" value={value.start} max={value.end || undefined} onChange={(e) => onChange({ ...value, start: e.target.value })} aria-label="Tanggal mulai" />
        <span className="hidden min-[421px]:inline">s.d.</span>
        <input className={cn(inputCls, 'min-w-0 flex-[1_1_130px] text-xs')} type="date" value={value.end} min={value.start || undefined} onChange={(e) => onChange({ ...value, end: e.target.value })} aria-label="Tanggal akhir" />
      </div>
    </div>
  );
}
