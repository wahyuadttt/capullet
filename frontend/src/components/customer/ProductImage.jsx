import { useState } from 'react';
import { cn } from '../../utils/ui';
import { assetUrl } from '../../utils/config';

/** Gambar produk, dengan placeholder berwarna bila produk belum punya foto. */
const PALETTE = ['bg-sky-soft', 'bg-success-soft', 'bg-warning-soft', 'bg-purple-soft', 'bg-danger-soft', 'bg-sky-2'];

export default function ProductImage({ product, className = '' }) {
  const [broken, setBroken] = useState(false);
  if (product?.image && !broken) {
    return <img className={cn('size-full object-cover', className)} src={assetUrl(product.image)} alt={product.name} loading="lazy" onError={() => setBroken(true)} />;
  }
  const name = product?.name || '?';
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div
      className={cn('grid size-full place-items-center text-[22px] font-extrabold text-navy/45', PALETTE[(product?.productId ?? product?.id ?? 0) % PALETTE.length], className)}
      role="img"
      aria-label={name}
    >
      <span>{initials}</span>
    </div>
  );
}
