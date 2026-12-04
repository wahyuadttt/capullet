import { DOT_COLOR, cn } from '../../utils/ui';

/** Bar proporsi + legenda (dipakai untuk status pesanan & sentimen ulasan). items: [{ key, label, value }] */
export default function StatusBreakdown({ items, ariaLabel, format = (v) => v }) {
  return (
    <>
      <div className="mt-1 mb-3 flex gap-1" role="img" aria-label={ariaLabel}>
        {items.map((it) => (
          <span key={it.key} className={cn('h-2 rounded', DOT_COLOR[it.key], !it.value && 'opacity-25')} style={{ flexGrow: Math.max(it.value, 0.0001) }} />
        ))}
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-2 p-0 text-[11px]">
        {items.map((it) => (
          <li key={it.key} className="flex items-center gap-1.5">
            <span className={cn('size-2 shrink-0 rounded-full', DOT_COLOR[it.key])} /> {it.label} <strong className="ml-auto">{format(it.value)}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}
