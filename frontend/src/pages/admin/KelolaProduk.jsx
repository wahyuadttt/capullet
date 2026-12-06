import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiEdit2, FiTrash2, FiFilter, FiStar, FiPackage } from 'react-icons/fi';
import { productApi, categoryApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import ProductImage from '../../components/customer/ProductImage';
import { SearchBox, SortSelect, FilterPanel, CategoryChips, EMPTY_FILTERS, countActiveFilters, filtersToParams } from '../../components/customer/CategoryFilter';
import { formatRupiah } from '../../utils/format';
import { adminTools, btn, cn, countPill, eyebrow, itemBtn, itemCard, listGrid, squareBtn } from '../../utils/ui';

/** Use case: Manajemen Produk + Lihat Produk (Filter, Search, Sort) oleh Admin */
export default function ProductsAdminPage() {
  const toast = useToast();
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, sort: 'newest' });
  const [filterOpen, setFilterOpen] = useState(false);
  const search = useDebounce(filters.search);
  const params = { ...filtersToParams({ ...filters, search }), includeInactive: 'true' };

  const categories = useFetch(() => categoryApi.list());
  const products = useFetch(() => productApi.list(params), [JSON.stringify(params)]);
  const [deleting, setDeleting] = useState(null);
  const activeCount = countActiveFilters(filters);
  const total = (categories.data || []).reduce((s, c) => s + c.productCount, 0);

  const handleDelete = async () => {
    try {
      await productApi.remove(deleting.id);
      toast.success('Produk dihapus');
      products.reload();
      categories.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Produk' }]}
        title="Produk"
        subtitle={`${total} produk`}
        actions={
          <Link to="/admin/produk/tambah" className={btn('dark', 'md', 'h-9 rounded-[10px]')}>
            <FiPlus /> Tambah produk
          </Link>
        }
      />

      <div className={adminTools}>
        <div className="flex flex-1 gap-2 lg:max-w-[440px]">
          <SearchBox value={filters.search} onChange={(v) => setFilters({ ...filters, search: v })} placeholder="Cari produk…" />
          <button type="button" className={squareBtn()} onClick={() => setFilterOpen(true)} aria-label="Saring">
            <FiFilter />
            {activeCount > 0 && <span className={countPill}>{activeCount}</span>}
          </button>
        </div>
      </div>
      <CategoryChips categories={categories.data || []} value={filters.category} onChange={(category) => setFilters({ ...filters, category })} />
      <div className="my-2.5 flex items-center justify-between gap-2.5 text-[11px] text-muted lg:text-[13px] [&_strong]:text-navy">
        <span>
          Menampilkan <strong>{products.data?.length ?? 0} produk</strong>
        </span>
        <SortSelect value={filters.sort} onChange={(sort) => setFilters({ ...filters, sort })} extraOptions={[{ value: 'stock_asc', label: 'Stok paling sedikit' }]} />
      </div>

      {products.loading && !products.data ? (
        <Loader />
      ) : products.error ? (
        <ErrorState error={products.error} onRetry={products.reload} />
      ) : products.data.length === 0 ? (
        <EmptyState icon={FiPackage} title="Produk tidak ditemukan" text="Coba kata lain atau tambah produk." />
      ) : (
        <div className={listGrid}>
          {products.data.map((p) => (
            <article key={p.id} className={itemCard}>
              <div className="flex items-start gap-2.5">
                <div className="size-14 shrink-0 overflow-hidden rounded-[10px] bg-sky-soft">
                  <ProductImage product={p} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={eyebrow}>{p.categoryName}</span>
                    {p.isBestSeller && (
                      <span className="inline-flex items-center gap-[3px] rounded-[10px] bg-[#fff3cc] px-[7px] py-[3px] text-[9px] font-bold text-[#a46b00]">
                        <FiStar className="fill-current" /> Terlaris
                      </span>
                    )}
                  </div>
                  <h3 className="text-[13px] font-bold">{p.name}</h3>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold">{formatRupiah(p.price)}</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-[5px] text-[10px] font-medium',
                        !p.isActive || p.stock === 0 ? 'text-subtle' : p.stock <= 5 ? 'text-warning' : 'text-success',
                      )}
                    >
                      <span className="size-1.5 rounded-full bg-current" />
                      {!p.isActive ? 'Disembunyikan' : p.stock === 0 ? 'Stok habis' : 'Tersedia'} · Stok {p.stock}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Link to={`/admin/produk/${p.id}/edit`} className={itemBtn('soft')}>
                  <FiEdit2 /> Ubah
                </Link>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(p)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={filterOpen}
        title="Saring produk"
        onClose={() => setFilterOpen(false)}
        footer={
          <>
            <button type="button" className={btn('soft')} onClick={() => setFilters({ ...EMPTY_FILTERS, search: filters.search, sort: filters.sort, category: filters.category })}>
              Atur ulang
            </button>
            <button type="button" className={btn('dark')} onClick={() => setFilterOpen(false)}>
              Terapkan
            </button>
          </>
        }
      >
        <FilterPanel value={filters} onChange={setFilters} showStatus />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus produk ini?"
        message={`"${deleting?.name}" dan ulasannya akan hilang. Riwayat penjualan tetap aman.`}
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
