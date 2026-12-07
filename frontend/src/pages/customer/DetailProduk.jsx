import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiChevronRight, FiShoppingCart } from 'react-icons/fi';
import { productApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useCart } from '../../components/customer/CartContext';
import { useToast } from '../../components/common/ToastContext';
import ProductImage from '../../components/customer/ProductImage';
import ProductCard from '../../components/customer/ProductCard';
import { FryOptions } from '../../components/customer/AddToCart';
import { Page, Section, SectionHead } from '../../components/customer/PublicUI';
import { QuantityInput } from '../../components/common/Form';
import { Loader, ErrorState } from '../../components/common/Feedback';
import { formatRupiah } from '../../utils/format';
import { btn, cn, eyebrow, productGrid, tag } from '../../utils/ui';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, qtyOf } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [fried, setFried] = useState(false);

  const product = useFetch(() => productApi.get(id), [id]);
  const related = useFetch(
    () => (product.data ? productApi.list({ category: product.data.categoryId, sort: 'popular' }) : Promise.resolve([])),
    [product.data?.categoryId],
  );

  if (product.loading) return <Loader />;
  if (product.error)
    return (
      <Page>
        <ErrorState error={product.error} onRetry={product.reload} />
      </Page>
    );

  const p = product.data;
  const inCart = qtyOf(p.id);
  const maxQty = Math.max(0, p.stock - inCart);
  const soldOut = p.stock < 1;
  const price = p.price + (fried && p.canFry ? p.fryPrice : 0);
  const relatedList = (related.data || []).filter((x) => x.id !== p.id);

  const handleAdd = (goToCart) => {
    if (maxQty < 1) {
      toast.error(`Stok tinggal ${p.stock}, semuanya sudah di keranjang`);
      return;
    }
    addItem(p, Math.min(qty, maxQty), fried);
    setQty(1);
    if (goToCart) navigate('/keranjang');
    else toast.success(`${qty} ${p.name} masuk keranjang`);
  };

  return (
    <Page>
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[11px] text-subtle" aria-label="Breadcrumb">
        <Link to="/produk" className="text-subtle hover:text-link">
          Katalog
        </Link>
        <FiChevronRight />
        <Link to={`/produk?kategori=${p.categoryId}`} className="text-subtle hover:text-link">
          {p.categoryName}
        </Link>
        <FiChevronRight />
        <span className="font-semibold text-link">{p.name}</span>
      </nav>

      <div className="grid gap-3.5 lg:grid-cols-2 lg:gap-10 [&>*]:min-w-0">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-sky-soft lg:aspect-square">
          <ProductImage product={p} />
          {p.isBestSeller && <span className={cn(tag, 'absolute top-3 left-3')}>Terlaris</span>}
        </div>
        <div>
          <p className={eyebrow}>{p.categoryName}</p>
          <h1 className="mt-0.5 text-xl font-extrabold lg:text-[30px]">{p.name}</h1>
          {p.sold > 0 && <p className="mt-1 text-[11px] text-muted">{p.sold} terjual</p>}
          <p className="mt-2.5 mb-1.5 text-[22px] font-extrabold lg:text-[28px]">{formatRupiah(price)}</p>
          <p className="text-[12.5px] leading-[1.55] text-muted lg:text-[15px]">{p.description}</p>
          <p
            className={cn(
              'mt-2.5 mb-3.5 inline-flex items-center gap-1.5 text-[11px] font-semibold',
              soldOut ? 'text-danger' : p.stock <= 5 ? 'text-warning' : 'text-success',
            )}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {soldOut ? 'Stok habis' : `Sisa ${p.stock}`}
          </p>

          {p.canFry && !soldOut && (
            <div className="mb-3">
              <p className="mb-1.5 text-[11.5px] font-semibold">Penyajian</p>
              <FryOptions product={p} value={fried} onChange={setFried} />
            </div>
          )}

          {!soldOut && (
            <div className="grid grid-cols-[auto_1fr] items-center gap-2 lg:flex">
              <QuantityInput size="lg" value={Math.min(qty, Math.max(1, maxQty))} onChange={setQty} max={Math.max(1, maxQty)} />
              <button type="button" className={btn('soft', 'md', 'h-[42px] lg:flex-1')} onClick={() => handleAdd(false)} disabled={maxQty < 1} aria-label="Tambah ke keranjang">
                <FiShoppingCart /> <span className="max-[420px]:hidden">Keranjang</span>
              </button>
              <button type="button" className={btn('dark', 'md', 'col-span-full h-[42px] lg:flex-1')} onClick={() => handleAdd(true)} disabled={maxQty < 1}>
                Beli sekarang
              </button>
            </div>
          )}
          {inCart > 0 && (
            <p className="mt-2.5 text-[11px] text-muted">
              {inCart} item sudah di{' '}
              <Link to="/keranjang" className="text-link">
                keranjang
              </Link>
              .
            </p>
          )}
        </div>
      </div>

      {relatedList.length > 0 && (
        <Section>
          <SectionHead title="Mungkin kamu suka" to={`/produk?kategori=${p.categoryId}`} linkLabel="Lihat semua" />
          <div className={productGrid}>
            {relatedList.slice(0, 4).map((x) => (
              <ProductCard key={x.id} product={x} />
            ))}
          </div>
        </Section>
      )}

    </Page>
  );
}
