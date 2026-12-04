import { EmptyState, ErrorState, Loader } from '../common/Feedback';
import { cn } from '../../utils/ui';

/**
 * Tabel responsif: di mobile tiap baris tampil sebagai kartu (label kolom dari data-label),
 * mulai 992px kembali menjadi tabel biasa.
 * columns: [{ key, label, render?, align?: 'right', actions?: bool }]
 */
export default function DataTable({ columns, rows, loading, error, onRetry, rowKey = 'id', empty, footer }) {
  if (loading && !rows?.length) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (!rows?.length) return empty || <EmptyState />;

  return (
    <div className={cn('transition-opacity', loading && 'pointer-events-none opacity-50')}>
      <table className="block w-full border-collapse text-xs lg:table lg:text-[13px]">
        <thead className="hidden lg:table-header-group">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={cn(
                  'border-b border-line bg-bg px-3 py-2.5 text-left text-[11px] font-bold tracking-[0.04em] whitespace-nowrap text-subtle uppercase',
                  (c.align === 'right' || c.actions) && 'text-right',
                )}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block lg:table-row-group">
          {rows.map((row) => (
            <tr key={row[rowKey]} className="mb-2.5 block rounded-card border border-line bg-white px-3 py-1 lg:mb-0 lg:table-row lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:hover:bg-[#fbfdff]">
              {columns.map((c) => (
                <td
                  key={c.key}
                  data-label={c.label}
                  className={cn(
                    'flex items-center justify-between gap-4 border-b border-dashed border-line-3 py-2 text-right last:border-b-0',
                    'before:shrink-0 before:text-left before:text-[10.5px] before:font-semibold before:text-subtle before:content-[attr(data-label)]',
                    'lg:table-cell lg:border-solid lg:px-3 lg:py-[11px] lg:align-middle lg:before:content-none lg:last:border-b',
                    c.align === 'right' || c.actions ? 'lg:text-right lg:whitespace-nowrap' : 'lg:text-left',
                    c.actions && 'lg:w-px',
                  )}
                >
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && <tfoot className="block lg:table-footer-group [&_tr]:flex [&_tr]:justify-between [&_tr]:rounded-xl [&_tr]:bg-sky-soft [&_tr]:px-3 [&_tr]:py-2.5 [&_tr]:font-bold lg:[&_tr]:table-row lg:[&_td]:px-3 lg:[&_td]:py-[11px]">{footer}</tfoot>}
      </table>
    </div>
  );
}

/** Teks dua baris di sel tabel (judul + keterangan kecil). */
export const CellStack = ({ title, sub }) => (
  <div className="flex flex-col items-end gap-px lg:items-start">
    <strong>{title}</strong>
    {sub && <small className="text-[10.5px] text-subtle">{sub}</small>}
  </div>
);
