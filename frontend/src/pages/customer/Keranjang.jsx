import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiShoppingCart, FiUser, FiPhone, FiMapPin, FiShoppingBag, FiTruck, FiCreditCard, FiAlertTriangle, FiMessageCircle, FiMail } from 'react-icons/fi';
import { LuQrCode, LuBanknote } from 'react-icons/lu';
import { useCart } from '../../components/customer/CartContext';
import { useToast } from '../../components/common/ToastContext';
import { productApi, orderApi } from '../../services';
import ProductImage from '../../components/customer/ProductImage';
import { QuantityInput, Field } from '../../components/common/Form';
import { EmptyState } from '../../components/common/Feedback';
import { formatRupiah, isValidPhone } from '../../utils/format';
import { orderWaLink } from '../../utils/formatLinkWhatsApp';
import { useContent } from '../../services/contentService';
import { Page, PageHead } from '../../components/customer/PublicUI';
import { btn, card, cn, eyebrow, inputBare, inputCls, inputIconWrap, linkChev, optionCard, radioDot } from '../../utils/ui';

const FORM_KEY = 'capullet_checkout_form';
const DELIVERY = [
  { value: 'pickup', label: 'Ambil Sendiri', note: 'Gratis', icon: FiShoppingBag },
  { value: 'kurir', label: 'Pesan Kurir', note: 'Ongkir menyusul', icon: FiTruck },
];
const PAYMENT = [
  { value: 'qris', label: 'QRIS', icon: LuQrCode },
  { value: 'transfer', label: 'Transfer Bank', icon: FiCreditCard },
  { value: 'cash', label: 'Cash', note: 'Saat ambil', icon: LuBanknote },
];

/**
 * Use case: Kelola Keranjang + Buat Pesanan + Checkout ke WhatsApp
 * (satu halaman sesuai desain Figma "06 · Keranjang").
 */
export default function CartPage() {
  const { items, updateQty, removeItem, clearCart, totalPrice, totalQty, syncWithProducts, hasUnavailable } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const placed = useRef(false);
  const content = useContent();
  const [form, setForm] = useState(() => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(FORM_KEY) || '{}');
    } catch {
      /* abaikan */
    }
    return {
      customerName: saved.customerName || '',
      phone: saved.phone || '',
      email: saved.email || '',
      deliveryMethod: saved.deliveryMethod || 'pickup',
      address: saved.address || '',
      paymentMethod: 'qris',
      note: '',
    };
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Perbarui harga & stok terbaru dari server
  useEffect(() => {
    productApi
      .list()
      .then(syncWithProducts)
      .catch(() => {});
  }, [syncWithProducts]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  if (!items.length && !placed.current) {
    return (
      <Page>
        <PageHead title="Keranjang" subtitle="Ringkasan pesanan & detail pemesanan" />
        <EmptyState
          icon={FiShoppingCart}
          title="Keranjang masih kosong"
          text="Yuk, pilih camilan favoritmu terlebih dahulu."
          action={
            <Link to="/produk" className={btn('dark')}>
              Lihat Katalog
            </Link>
          }
        />
      </Page>
    );
  }

  const validate = () => {
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'Nama wajib diisi';
    if (!isValidPhone(form.phone)) errs.phone = 'Masukkan nomor WhatsApp yang valid, mis. 081234567890';
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Email tidak valid';
    if (form.deliveryMethod === 'kurir' && form.address.trim().length < 10) errs.address = 'Tulis alamat lengkap (min. 10 karakter)';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (hasUnavailable) {
      toast.error('Hapus produk yang tidak tersedia terlebih dahulu');
      return;
    }
    if (!validate()) {
      toast.error('Lengkapi data pemesan terlebih dahulu');
      return;
    }
    setSubmitting(true);
    // Buka tab lebih dulu (sinkron dengan klik) supaya tidak diblokir pop-up blocker
    const waWindow = window.open('', '_blank');
    try {
      const order = await orderApi.create({
        ...form,
        items: items.map((it) => ({ productId: it.productId, qty: it.qty, fried: it.fried })),
      });
      const url = orderWaLink(order, content.whatsapp);
      if (waWindow) waWindow.location.href = url;
      localStorage.setItem(
        FORM_KEY,
        JSON.stringify({ customerName: form.customerName, phone: form.phone, email: form.email, deliveryMethod: form.deliveryMethod, address: form.address }),
      );
      placed.current = true;
      clearCart();
      navigate(`/pesanan/${order.code}`, { replace: true, state: { order, waUrl: url, opened: Boolean(waWindow) } });
    } catch (err) {
      waWindow?.close();
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (placed.current) return null;

  return (
    <Page>
      <PageHead title="Keranjang" subtitle="Ringkasan pesanan & detail pemesanan" />

      <form className="lg:grid lg:grid-cols-[1fr_420px] lg:items-start lg:gap-6" onSubmit={submit} noValidate>
        <div>
          {hasUnavailable && (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-warning-soft px-3 py-2.5 text-xs text-warning">
              <FiAlertTriangle /> Beberapa produk sudah tidak tersedia. Hapus produk tersebut untuk melanjutkan.
            </div>
          )}

          {/* Ringkasan pesanan */}
          <div className={cn(card, 'overflow-hidden')}>
            {items.map((it, i) => (
              <div key={it.key} className={cn('flex gap-2.5 p-2.5', i > 0 && 'border-t border-line-3', it.unavailable && 'opacity-60')}>
                <Link to={`/produk/${it.productId}`} className="size-16 shrink-0 overflow-hidden rounded-[10px] bg-sky-soft lg:size-[84px]">
                  <ProductImage product={it} />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className={eyebrow}>{it.categoryName}</p>
                      <p className="text-[12.5px] font-bold lg:text-[15px]">{it.name}</p>
                      {it.fried && <p className="text-[10px] text-muted">Digoreng</p>}
                      {it.unavailable && <p className="text-[10px] text-danger">Stok habis / tidak tersedia</p>}
                    </div>
                    <button type="button" className="grid border-0 bg-transparent p-0 text-[15px] text-subtle hover:text-danger" onClick={() => removeItem(it.key)} aria-label={`Hapus ${it.name}`}>
                      <FiTrash2 />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold lg:text-[15px]">{formatRupiah(it.price)}</span>
                    {!it.unavailable && <QuantityInput value={it.qty} max={it.stock} onChange={(q) => updateQty(it.key, q)} />}
                  </div>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-line-3 bg-bg px-3 py-2.5">
              <div>
                <span className="block text-[10.5px] text-muted">Estimasi Total ({totalQty} item)</span>
                <small className="block text-[9.5px] text-subtle">Belum termasuk ongkos kirim kurir</small>
              </div>
              <strong className="text-[17px] font-extrabold">{formatRupiah(totalPrice)}</strong>
            </div>
          </div>
          <Link to="/produk" className={cn(linkChev, 'mt-2.5')}>
            + Tambah produk lain
          </Link>
        </div>

        <div className="lg:sticky lg:top-[92px]">
          {/* Isi data pemesan */}
          <section className="pt-4 lg:pt-0">
            <h2 className="mb-3 text-base font-extrabold">Isi Data Pemesan</h2>
            <Field label="Nama Anda" error={errors.customerName} htmlFor="co-name">
              <div className={inputIconWrap}>
                <FiUser aria-hidden />
                <input className={inputBare} id="co-name" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Masukkan nama Anda" autoComplete="name" />
              </div>
            </Field>
            <Field label="No. Telepon/WhatsApp" error={errors.phone} htmlFor="co-phone">
              <div className={inputIconWrap}>
                <FiPhone aria-hidden />
                <input
                  className={inputBare}
                  id="co-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  placeholder="Contoh: 081234567890"
                  autoComplete="tel"
                />
              </div>
            </Field>
            <Field label="Email (opsional)" error={errors.email} htmlFor="co-email">
              <div className={inputIconWrap}>
                <FiMail aria-hidden />
                <input className={inputBare} id="co-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nama@email.com" autoComplete="email" />
              </div>
            </Field>
            <Field label="Opsi Pengiriman">
              <OptionGroup name="delivery" options={DELIVERY} value={form.deliveryMethod} onChange={(v) => set('deliveryMethod', v)} />
            </Field>
            {form.deliveryMethod === 'kurir' && (
              <Field label="Alamat Lengkap" error={errors.address} htmlFor="co-address">
                <div className={cn(inputIconWrap, 'items-start pt-3')}>
                  <FiMapPin aria-hidden />
                  <textarea
                    className={cn(inputBare, 'min-h-[52px] resize-y')}
                    id="co-address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => set('address', e.target.value)}
                    placeholder="Masukkan alamat lengkap untuk pengiriman"
                  />
                </div>
              </Field>
            )}
            <Field label="Metode Pembayaran">
              <OptionGroup name="payment" options={PAYMENT} value={form.paymentMethod} onChange={(v) => set('paymentMethod', v)} />
            </Field>
            <Field label="Catatan (opsional)" htmlFor="co-note">
              <textarea className={inputCls} id="co-note" rows={2} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Mis. level pedas, jam pengambilan" maxLength={300} />
            </Field>
          </section>

          {/* Checkout bar */}
          <div className={cn(card, 'flex items-center gap-3 rounded-2xl p-3')}>
            <div>
              <span className="block text-[10.5px] text-muted">Total</span>
              <strong className="text-base font-extrabold whitespace-nowrap">{formatRupiah(totalPrice)}</strong>
            </div>
            <button type="submit" className={btn('wa', 'lg', 'flex-1 text-[12.5px]')} disabled={submitting || hasUnavailable}>
              <FiMessageCircle /> {submitting ? 'Memproses…' : 'Kirim Pesanan ke WhatsApp'}
            </button>
          </div>
        </div>
      </form>
    </Page>
  );
}

/** Grup kartu radio (opsi pengiriman / metode pembayaran). */
function OptionGroup({ name, options, value, onChange }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2" role="radiogroup">
      {options.map((o) => (
        <label key={o.value} className={optionCard(value === o.value)}>
          <input type="radio" className="sr-only" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className="flex items-center justify-between text-[17px]">
            <o.icon aria-hidden />
            <span className={radioDot(value === o.value)} />
          </span>
          <strong className="text-[11.5px] leading-[14px]">{o.label}</strong>
          {o.note && <small className="text-[9.5px] text-muted">{o.note}</small>}
        </label>
      ))}
    </div>
  );
}
