import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiChevronRight, FiShoppingCart, FiEdit3, FiMessageSquare } from 'react-icons/fi';
import { productApi, reviewApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useCart } from '../../components/customer/CartContext';
import { useToast } from '../../components/common/ToastContext';
import ProductImage from '../../components/customer/ProductImage';
import ProductCard from '../../components/customer/ProductCard';
import ReviewModal from '../../components/customer/ReviewModal';
import { FryOptions } from '../../components/customer/AddToCart';
import { Page, Section, SectionHead } from '../../components/customer/PublicUI';
import { QuantityInput, StarRating } from '../../components/common/Form';
import { Loader, ErrorState, EmptyState } from '../../components/common/Feedback';
import { formatRupiah, formatDate } from '../../utils/format';
import { btn, card, cn, eyebrow, linkChev, productGrid, tag } from '../../utils/ui';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem, qtyOf } = useCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [fried, setFried] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const product = useFetch(() => productApi.get(id), [id]);
  const reviews = useFetch(() => reviewApi.listByProduct(id), [id]);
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
  const reviewCount = reviews.data ? reviews.data.length : p.reviewCount;
  const rated = (reviews.data || []).filter((r) => r.rating);
  const rating = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : p.rating;
  const relatedList = (related.data || []).filter((x) => x.id !== p.id);

  const handleAdd = (goToCart) => {
    if (maxQty < 1) {
      toast.error('Jumlah di keranjang sudah mencapai stok tersedia');
      return;
    }
    addItem(p, Math.min(qty, maxQty), fried);
    setQty(1);
    if (goToCart) navigate('/keranjang');
    else toast.success(`${qty} × ${p.name} masuk keranjang`);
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
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
            <StarRating value={rating} />
            <a href="#ulasan" className="text-muted underline">
              {rating ? `${rating.toFixed(1)} (${reviewCount} ulasan)` : 'Belum ada ulasan'}
            </a>
            {p.sold > 0 && <span>• {p.sold} terjual</span>}
          </div>
          <p className="mt-2.5 mb-1.5 text-[22px] font-extrabold lg:text-[28px]">{formatRupiah(price)}</p>
          <p className="text-[12.5px] leading-[1.55] text-muted lg:text-[15px]">{p.description}</p>
          <p
            className={cn(
              'mt-2.5 mb-3.5 inline-flex items-center gap-1.5 text-[11px] font-semibold',
              soldOut ? 'text-danger' : p.stock <= 5 ? 'text-warning' : 'text-success',
            )}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {soldOut ? 'Stok habis' : `Tersedia · Stok ${p.stock}`}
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
                Beli Sekarang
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

      <Section id="ulasan">
        <SectionHead
          title="Ulasan Pelanggan"
          subtitle={`${reviewCount} ulasan untuk produk ini`}
          action={
            <button type="button" className={linkChev} onClick={() => setReviewOpen(true)}>
              <FiEdit3 /> Tulis Ulasan
            </button>
          }
        />
        <div className="lg:grid lg:grid-cols-[360px_1fr] lg:items-start lg:gap-6">
          <div className={cn(card, 'mb-2.5 p-3.5')}>
            <ReviewSummary reviews={reviews.data || []} />
          </div>
          <div className="flex flex-col gap-2">
            {reviews.loading ? (
              <Loader />
            ) : reviews.error ? (
              <ErrorState error={reviews.error} onRetry={reviews.reload} />
            ) : reviews.data.length === 0 ? (
              <EmptyState
                icon={FiMessageSquare}
                title="Belum ada ulasan"
                text="Jadilah yang pertama memberi ulasan untuk produk ini."
                action={
                  <button type="button" className={btn('dark', 'sm')} onClick={() => setReviewOpen(true)}>
                    Tulis Ulasan
                  </button>
                }
              />
            ) : (
              reviews.data.map((r) => (
                <article key={r.id} className={cn(card, 'p-3')}>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-sky-soft text-xs font-bold text-link">{r.name.charAt(0).toUpperCase()}</span>
                    <div className="flex flex-1 flex-col text-xs">
                      <strong>{r.name}</strong>
                      <small className="text-[10px] text-subtle">{formatDate(r.createdAt)}</small>
                    </div>
                    {r.rating && <StarRating value={r.rating} size="sm" />}
                  </div>
                  <p className="text-[11.5px] leading-[16.5px] text-body">{r.comment}</p>
                </article>
              ))
            )}
          </div>
        </div>
      </Section>

      {relatedList.length > 0 && (
        <Section>
          <SectionHead title="Produk Serupa" to={`/produk?kategori=${p.categoryId}`} linkLabel="Lihat semua" />
          <div className={productGrid}>
            {relatedList.slice(0, 4).map((x) => (
              <ProductCard key={x.id} product={x} />
            ))}
          </div>
        </Section>
      )}

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} onCreated={reviews.reload} productId={p.id} />
    </Page>
  );
}

function ReviewSummary({ reviews }) {
  const total = reviews.length;
  const rated = reviews.filter((r) => r.rating);
  const avg = rated.length ? rated.reduce((s, r) => s + r.rating, 0) / rated.length : 0;
  return (
    <div className="flex items-center gap-4 max-[480px]:flex-col max-[480px]:items-stretch">
      <div className="flex flex-col items-center gap-0.5">
        <strong className="text-[30px] leading-none font-extrabold">{avg ? avg.toFixed(1) : '–'}</strong>
        <StarRating value={avg} size="sm" />
        <span className="text-[10px] text-subtle">{total} ulasan</span>
      </div>
      <div className="flex-1">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = reviews.filter((r) => r.rating === star).length;
          return (
            <div key={star} className="grid grid-cols-[22px_1fr_18px] items-center gap-1.5 text-[10px] text-subtle">
              <span>{star}★</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-line-3">
                <div className="h-full rounded-full bg-star" style={{ width: total ? `${(count / total) * 100}%` : 0 }} />
              </div>
              <span>{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
