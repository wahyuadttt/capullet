import { useState } from 'react';
import { FiPlus, FiCheck } from 'react-icons/fi';
import { LuSnowflake, LuFlame } from 'react-icons/lu';
import { useCart } from './CartContext';
import { useToast } from '../common/ToastContext';
import { Modal } from '../common/Modal';
import { formatRupiah } from '../../utils/format';
import { addBtn, btn, cn, optionCard, radioDot } from '../../utils/ui';

/** Pilihan varian risol: frozen atau digoreng (+ harga tambahan). */
export function FryOptions({ product, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pilih penyajian">
      {[
        { fried: false, label: 'Frozen', note: 'Simpan di freezer', icon: LuSnowflake },
        { fried: true, label: 'Digoreng', note: `+ ${formatRupiah(product.fryPrice)}`, icon: LuFlame },
      ].map((o) => (
        <label key={o.label} className={optionCard(value === o.fried)}>
          <input type="radio" className="sr-only" name={`fry-${product.id}`} checked={value === o.fried} onChange={() => onChange(o.fried)} />
          <span className="flex items-center justify-between text-[17px]">
            <o.icon aria-hidden />
            <span className={radioDot(value === o.fried)} />
          </span>
          <strong className="text-[11.5px] leading-[14px]">{o.label}</strong>
          <small className="text-[9.5px] text-muted">{o.note}</small>
        </label>
      ))}
    </div>
  );
}

/**
 * Tombol tambah ke keranjang. Produk yang bisa digoreng (risol) menampilkan pilihan
 * Frozen / Digoreng terlebih dahulu.
 * variant: 'icon' (tombol + bulat di kartu produk) | 'button' (tombol teks "Beli")
 */
export default function AddToCart({ product, variant = 'icon', label = 'Beli', className = '' }) {
  const { addItem, qtyOf } = useCart();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [fried, setFried] = useState(false);
  const soldOut = product.stock < 1 || qtyOf(product.id) >= product.stock;

  const add = (isFried) => {
    addItem(product, 1, isFried);
    toast.success(`${product.name}${isFried ? ' (digoreng)' : ''} masuk keranjang`);
    setOpen(false);
  };

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.canFry) {
      setFried(false);
      setOpen(true);
    } else add(false);
  };

  return (
    <>
      {variant === 'icon' ? (
        <button type="button" className={cn(addBtn, className)} onClick={handleClick} disabled={soldOut} aria-label={`Tambah ${product.name} ke keranjang`}>
          <FiPlus />
        </button>
      ) : (
        <button type="button" className={cn(btn('dark', 'sm', 'h-7 rounded-[14px] px-3.5 text-[11px] lg:h-[38px] lg:rounded-[19px] lg:px-6 lg:text-[13px]'), className)} onClick={handleClick} disabled={soldOut}>
          {label}
        </button>
      )}
      {/* Hentikan event dari portal modal agar tidak ikut memicu <Link> kartu produk */}
      <span className="contents" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
        <Modal
          open={open}
          size="sm"
          title={product.name}
          onClose={() => setOpen(false)}
          footer={
            <button type="button" className={btn('dark', 'lg')} onClick={() => add(fried)}>
              <FiCheck /> Tambah · {formatRupiah(product.price + (fried ? product.fryPrice : 0))}
            </button>
          }
        >
          <p className="mb-3 text-xs text-muted">Mau dikirim frozen atau sudah digoreng?</p>
          <FryOptions product={product} value={fried} onChange={setFried} />
        </Modal>
      </span>
    </>
  );
}
