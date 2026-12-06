import { useState } from 'react';
import { FiMinus, FiPlus, FiStar } from 'react-icons/fi';
import { cn } from '../../utils/ui';

export function Field({ label, error, hint, children, htmlFor, className = '' }) {
  return (
    <div
      className={cn(
        'mb-3 flex flex-col gap-1.5',
        error && '[&_input]:border-danger [&_select]:border-danger [&_textarea]:border-danger [&>div]:border-danger',
        className,
      )}
    >
      {label && (
        <label className="text-[11.5px] font-semibold" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {error ? <p className="text-[11px] text-danger">{error}</p> : hint && <p className="text-[10.5px] text-subtle">{hint}</p>}
    </div>
  );
}

/** Stepper jumlah: tombol − putih, tombol + biru (sesuai desain keranjang). */
export function QuantityInput({ value, onChange, min = 1, max = 99, size }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, Number.isNaN(v) ? min : v)));
  const lg = size === 'lg';
  const btnCls = cn('grid place-items-center border-0 text-navy disabled:cursor-not-allowed disabled:opacity-35', lg ? 'h-10 w-10 text-base' : 'h-[26px] w-7 text-[13px]');
  return (
    <div className="inline-flex items-center overflow-hidden rounded-[14px] border border-line-2 bg-white">
      <button type="button" className={cn(btnCls, 'bg-transparent')} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Kurangi jumlah">
        <FiMinus />
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        onChange={(e) => set(parseInt(e.target.value, 10))}
        aria-label="Jumlah"
        className={cn('[appearance:textfield] border-0 bg-transparent p-0 text-center font-bold outline-none', lg ? 'h-10 w-11 text-sm' : 'h-[26px] w-[26px] text-xs')}
      />
      <button type="button" className={cn(btnCls, 'rounded-[13px] bg-sky', lg && 'rounded-[14px]')} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Tambah jumlah">
        <FiPlus />
      </button>
    </div>
  );
}

export function StarRating({ value = 0, count, size = 'md' }) {
  return (
    <span className={cn('inline-flex items-center gap-px text-line-2', size === 'sm' ? 'text-[10px]' : 'text-xs')} aria-label={`Rating ${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <FiStar key={n} className={n <= Math.round(value) ? 'fill-star text-star' : ''} aria-hidden />
      ))}
      {count !== undefined && <span className="ml-1 text-[10px] text-subtle">({count})</span>}
    </span>
  );
}

const STAR_LABELS = ['', 'Sangat buruk', 'Buruk', 'Cukup', 'Bagus', 'Sangat bagus'];

export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center gap-0.5" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={cn('grid border-0 bg-transparent p-0.5 text-[26px]', n <= shown ? 'text-star [&_svg]:fill-star' : 'text-line-2')}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          aria-label={`${n} bintang`}
          aria-pressed={value === n}
        >
          <FiStar />
        </button>
      ))}
      <span className="ml-2 text-[11px] text-subtle">{STAR_LABELS[shown] || 'Ketuk bintang untuk menilai'}</span>
    </div>
  );
}
