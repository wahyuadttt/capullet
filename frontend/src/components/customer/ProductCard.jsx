import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import AddToCart from './AddToCart';
import { formatRupiah } from '../../utils/format';
import { cn, eyebrow, tag } from '../../utils/ui';

/** Card/Product (Figma): foto, tag Terlaris, kategori, nama, deskripsi, harga, tombol +. */
export default function ProductCard({ product, showDescription = true }) {
  const soldOut = product.stock < 1;
  return (
    <Link to={`/produk/${product.id}`} className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition hover:shadow-soft">
      <div className={cn('relative h-[118px] bg-sky-soft lg:h-[190px]', soldOut && 'opacity-50')}>
        <ProductImage product={product} />
        {(soldOut || product.isBestSeller) && <span className={cn(tag, 'absolute top-2 left-2')}>{soldOut ? 'Habis' : 'Terlaris'}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 px-2.5 pt-2 pb-2.5 lg:gap-1 lg:px-3.5 lg:pt-3 lg:pb-3.5">
        <p className={eyebrow}>{product.categoryName}</p>
        <h3 className="text-[13px] leading-[17px] font-bold lg:text-[15px] lg:leading-5">{product.name}</h3>
        {showDescription && <p className="truncate text-[10.5px] leading-[14px] text-muted lg:text-[12.5px] lg:leading-[18px]">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between pt-1.5">
          <span className="text-[13px] font-extrabold lg:text-base">{formatRupiah(product.price)}</span>
          <AddToCart product={product} />
        </div>
      </div>
    </Link>
  );
}
