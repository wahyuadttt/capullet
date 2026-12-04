import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiFilter, FiSearch, FiMessageCircle, FiInstagram } from 'react-icons/fi';
import { productApi, categoryApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import ProductCard from '../../components/customer/ProductCard';
import { SearchBox, SortSelect, FilterPanel, CategoryChips, EMPTY_FILTERS, countActiveFilters, filtersToParams } from '../../components/customer/CategoryFilter';
import { Modal } from '../../components/common/Modal';
import { Loader, ErrorState, EmptyState } from '../../components/common/Feedback';
import { STORE } from '../../utils/config';
import { useContent } from '../../services/contentService';
import { CtaCard, Page, PageHead, Section, ctaBtn } from '../../components/customer/PublicUI';
import { btn, countPill, productGrid, squareBtn } from '../../utils/ui';
import { waLink } from '../../utils/formatLinkWhatsApp';

/** Use case: Lihat Produk (+ extend Search, Filter, Sort) – halaman "Katalog Kami". */
export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const content = useContent();

  // State filter disimpan di URL supaya bisa dibagikan & tombol back tetap bekerja
  const filters = useMemo(
    () => ({
      ...EMPTY_FILTERS,
      search: searchParams.get('q') || '',
      category: searchParams.get('kategori') || '',
      minPrice: searchParams.get('min') || '',
      maxPrice: searchParams.get('max') || '',
      minRating: searchParams.get('rating') || '',
      inStock: searchParams.get('tersedia') === '1',
      sort: searchParams.get('urut') || 'popular',
    }),
    [searchParams],
  );

  const setFilters = (next) => {
    const map = {
      q: next.search,
      kategori: next.category,
      min: next.minPrice,
      max: next.maxPrice,
      rating: next.minRating,
      tersedia: next.inStock ? '1' : '',
      urut: next.sort === 'popular' ? '' : next.sort,
    };
    const params = new URLSearchParams();
    Object.entries(map).forEach(([k, v]) => v && params.set(k, v));
    setSearchParams(params, { replace: true });
  };

  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput);

  // pencarian dari tombol search di navbar mengubah ?q= -> sinkronkan ke input
  useEffect(() => {
    setSearchInput((current) => (current.trim() === filters.search ? current : filters.search));
  }, [filters.search]);

  useEffect(() => {
    if (debouncedSearch.trim() !== filters.search) setFilters({ ...filters, search: debouncedSearch.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const queryKey = JSON.stringify(filtersToParams(filters));
  const categories = useFetch(() => categoryApi.list());
  const products = useFetch(() => productApi.list(filtersToParams(filters)), [queryKey]);
  const totalProducts = (categories.data || []).reduce((s, c) => s + c.productCount, 0);

  const activeCount = countActiveFilters(filters);
  const reset = () => {
    setSearchInput('');
    setFilters({ ...EMPTY_FILTERS, sort: filters.sort });
  };

  return (
    <Page>
      <PageHead title="Katalog Kami" subtitle="Semua camilan favorit dalam satu tempat!" />

      <div className="lg:flex lg:items-center lg:gap-4">
        <div className="flex gap-2 lg:w-[380px] lg:shrink-0">
          <SearchBox value={searchInput} onChange={setSearchInput} />
          <button type="button" className={squareBtn()} onClick={() => setFilterOpen(true)} aria-label="Filter produk">
            <FiFilter />
            {activeCount > 0 && <span className={countPill}>{activeCount}</span>}
          </button>
        </div>
        <div className="min-w-0 pt-3 lg:pt-0">
          <CategoryChips categories={categories.data || []} value={filters.category} onChange={(category) => setFilters({ ...filters, category })} total={totalProducts} />
        </div>
      </div>

      <div className="mt-3 mb-2.5 flex items-center justify-between gap-2.5 text-[11px] text-muted lg:text-[13px] [&_strong]:text-navy">
        <span>
          Menampilkan <strong>{products.data?.length ?? 0} produk</strong>
          {filters.search && (
            <>
              {' '}
              untuk “<strong>{filters.search}</strong>”
            </>
          )}
        </span>
        <SortSelect value={filters.sort} onChange={(sort) => setFilters({ ...filters, sort })} />
      </div>

      {products.loading ? (
        <Loader />
      ) : products.error ? (
        <ErrorState error={products.error} onRetry={products.reload} />
      ) : products.data.length === 0 ? (
        <EmptyState
          icon={FiSearch}
          title="Produk tidak ditemukan"
          text="Coba kata kunci lain atau atur ulang filter."
          action={
            <button type="button" className={btn('outline', 'sm')} onClick={reset}>
              Reset pencarian
            </button>
          }
        />
      ) : (
        <div className={productGrid}>
          {products.data.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <Section>
        <CtaCard title="Siap untuk memesan?" text="Jangan tunda kelezatannya! Hubungi kami via WhatsApp atau Instagram untuk pemesanan.">
          <a href={waLink(`Halo ${STORE.name}, saya mau pesan.`, content.whatsapp)} target="_blank" rel="noreferrer" className={ctaBtn('primary')}>
            <FiMessageCircle /> WhatsApp
          </a>
          <a href={`https://instagram.com/${content.instagram}`} target="_blank" rel="noreferrer" className={ctaBtn('glass')}>
            <FiInstagram /> Instagram
          </a>
        </CtaCard>
      </Section>

      <Modal
        open={filterOpen}
        title="Filter Produk"
        onClose={() => setFilterOpen(false)}
        footer={
          <>
            <button type="button" className={btn('soft')} onClick={reset}>
              Reset
            </button>
            <button type="button" className={btn('dark')} onClick={() => setFilterOpen(false)}>
              Tampilkan {products.data?.length ?? ''} produk
            </button>
          </>
        }
      >
        <FilterPanel value={filters} onChange={setFilters} />
      </Modal>
    </Page>
  );
}
