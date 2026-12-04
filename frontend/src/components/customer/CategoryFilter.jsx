import { FiSearch, FiX } from 'react-icons/fi';
import { SORT_OPTIONS } from '../../utils/config';
import { chip, cn, inputCls, noScrollbar } from '../../utils/ui';

/**
 * Kontrol "Lihat Produk" – <<extend>> Search, Filter, Sort.
 * Dipakai di Katalog (pelanggan) dan Manajemen Produk (admin).
 */
export function SearchBox({ value, onChange, placeholder = 'Cari camilan favoritmu...', autoFocus, inputRef }) {
  return (
    <div className="relative min-w-0 flex-1">
      <FiSearch aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-base text-subtle" />
      <input
        className={cn(inputCls, 'pr-9 pl-9 text-[13px]')}
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
      />
      {value && (
        <button type="button" className="absolute top-1/2 right-1.5 grid -translate-y-1/2 border-0 bg-transparent p-1.5 text-subtle" onClick={() => onChange('')} aria-label="Hapus pencarian">
          <FiX />
        </button>
      )}
    </div>
  );
}

/** Dropdown urutan bergaya teks ("Terpopuler ⌄") sesuai desain. */
export function SortSelect({ value, onChange, extraOptions = [] }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Urutkan</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 cursor-pointer border-0 bg-transparent bg-size-[12px] bg-position-[right_0_center] py-0 pr-[18px] pl-0 text-[11px] font-medium text-muted outline-none [field-sizing:content] lg:text-[13px]"
      >
        {[...SORT_OPTIONS, ...extraOptions].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Chip kategori: Semua (jumlah) + tiap kategori. */
export function CategoryChips({ categories = [], value, onChange, total }) {
  return (
    <div className={cn('flex gap-2 overflow-x-auto pb-0.5', noScrollbar)} role="tablist" aria-label="Kategori">
      <button type="button" role="tab" aria-selected={!value} className={chip(!value)} onClick={() => onChange('')}>
        Semua {total !== undefined && <span className={!value ? 'text-sky' : 'text-subtle'}>{total}</span>}
      </button>
      {categories.map((c) => (
        <button
          type="button"
          role="tab"
          key={c.id}
          aria-selected={String(value) === String(c.id)}
          className={chip(String(value) === String(c.id))}
          onClick={() => onChange(String(c.id))}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}

/** Panel filter lanjutan (dibuka dari tombol filter). */
export function FilterPanel({ value, onChange, showStatus = false }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  return (
    <div>
      <div className="mb-4">
        <h4 className="mb-2 text-xs font-bold">Rentang Harga</h4>
        <div className="flex items-center gap-2">
          <input className={inputCls} type="number" min="0" inputMode="numeric" placeholder="Min" value={value.minPrice} onChange={(e) => set('minPrice', e.target.value)} aria-label="Harga minimum" />
          <span className="text-subtle">–</span>
          <input className={inputCls} type="number" min="0" inputMode="numeric" placeholder="Maks" value={value.maxPrice} onChange={(e) => set('maxPrice', e.target.value)} aria-label="Harga maksimum" />
        </div>
      </div>
      <div className="mb-4">
        <h4 className="mb-2 text-xs font-bold">Rating</h4>
        <div className="flex flex-wrap gap-2">
          {[
            ['', 'Semua'],
            ['4', '4★ ke atas'],
            ['3', '3★ ke atas'],
          ].map(([v, l]) => (
            <button type="button" key={l} className={chip(value.minRating === v)} onClick={() => set('minRating', v)}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {showStatus && (
        <div className="mb-4">
          <h4 className="mb-2 text-xs font-bold">Status Produk</h4>
          <div className="flex flex-wrap gap-2">
            {[
              ['', 'Semua'],
              ['active', 'Tersedia'],
              ['inactive', 'Tidak tersedia'],
            ].map(([v, l]) => (
              <button type="button" key={l} className={chip(value.status === v)} onClick={() => set('status', v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      )}
      <label className="mt-1 mb-2.5 flex cursor-pointer items-center gap-2.5 text-xs">
        <input type="checkbox" className="size-[18px] accent-navy" checked={value.inStock} onChange={(e) => set('inStock', e.target.checked)} />
        <span>Hanya produk yang stoknya ada</span>
      </label>
    </div>
  );
}

export const EMPTY_FILTERS = { search: '', category: '', minPrice: '', maxPrice: '', minRating: '', inStock: false, sort: 'popular', status: '' };

export const countActiveFilters = (f) => [f.minPrice, f.maxPrice, f.minRating, f.inStock, f.status].filter(Boolean).length;

/** Ubah state filter menjadi query parameter API */
export const filtersToParams = (f) => ({
  search: f.search,
  category: f.category,
  minPrice: f.minPrice,
  maxPrice: f.maxPrice,
  minRating: f.minRating,
  inStock: f.inStock ? 'true' : '',
  sort: f.sort,
  status: f.status,
});
