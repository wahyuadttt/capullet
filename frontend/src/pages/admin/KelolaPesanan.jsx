import { useMemo, useState } from 'react';
import { FiPlus, FiEye, FiEdit2, FiTrash2, FiMessageCircle, FiShoppingCart, FiClock, FiTruck, FiUser, FiShoppingBag, FiTrendingUp, FiPieChart, FiCheckCircle } from 'react-icons/fi';
import { orderApi, productApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { PageHeader } from '../../components/admin/PageHeader';
import DetailList from '../../components/common/DetailList';
import StatusBreakdown from '../../components/admin/StatusBreakdown';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import BarChart from '../../components/admin/BarChart';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { StatusBadge } from '../../components/common/Shared';
import { formatRupiah, formatDateTime, toDateKey, dateRangeKeys, addDays } from '../../utils/format';
import { customerWaLink } from '../../utils/formatLinkWhatsApp';
import { ORDER_STATUS, PAYMENT_METHODS, DELIVERY_METHODS } from '../../utils/config';
import { adminTools, btn, cardPad, cn, inputCls, itemBtn, itemCard, listGrid, selectCls } from '../../utils/ui';

const itemsLabel = (o) => o.items.map((it) => `${it.qty}× ${it.name}${it.fried ? ' (goreng)' : ''}`).join(', ');

/**
 * Pesanan Website – pesanan yang dibuat pelanggan lewat checkout WhatsApp (tabel orders).
 * Status "Selesai" otomatis mencatat penjualan (Kelola Penjualan) dan memotong stok.
 */
export default function KelolaPesanan() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const q = useDebounce(search);
  const params = { search: q, status, start: date, end: date };
  const all = useFetch(() => orderApi.list());
  const orders = useFetch(() => orderApi.list(params), [JSON.stringify(params)]);

  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const reloadAll = () => {
    all.reload();
    orders.reload();
  };

  const stats = useMemo(() => {
    const list = all.data || [];
    const count = Object.fromEntries(Object.keys(ORDER_STATUS).map((k) => [k, list.filter((o) => o.status === k).length]));
    const done = list.filter((o) => o.status === 'selesai');
    const keys = dateRangeKeys(toDateKey(addDays(new Date(), -6)), toDateKey());
    const trend = keys.map((k) => ({ date: k, total: done.filter((o) => toDateKey(o.createdAt) === k).reduce((s, o) => s + o.total, 0) }));
    return { total: list.length, count, done: done.length, trend };
  }, [all.data]);

  const changeStatus = async (order, next) => {
    try {
      const updated = await orderApi.updateStatus(order.id, next);
      toast.success(next === 'selesai' ? `${order.code} selesai & tercatat di penjualan` : `Status ${order.code} → ${ORDER_STATUS[next].label}`);
      setDetail(updated);
      reloadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await orderApi.remove(deleting.id);
      toast.success(deleting.saleId ? 'Pesanan dihapus, catatan penjualannya tetap tersimpan' : 'Pesanan dihapus');
      reloadAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Pesanan' }]}
        title="Pesanan Website"
        subtitle="Pesanan dari checkout WhatsApp · status Selesai otomatis masuk ke Penjualan"
      />

      <StatGrid>
        <StatCard icon={FiShoppingCart} tone="sky" value={stats.total} label="Total Pesanan" />
        <StatCard icon={FiClock} tone="amber" value={stats.count.pending || 0} label="Pesanan Pending" />
        <StatCard icon={FiTruck} tone="blue" value={(stats.count.dikonfirmasi || 0) + (stats.count.diproses || 0) + (stats.count.dikirim || 0)} label="Dikonfirmasi – Dikirim" />
        <StatCard icon={FiCheckCircle} tone="navy" value={stats.done} label="Selesai" />
      </StatGrid>

      <div className="mb-4 grid gap-3 lg:grid-cols-2 lg:items-start [&>*]:min-w-0">
        <div className={cardPad}>
          <CardTitle icon={FiTrendingUp} title="Pesanan Selesai" subtitle="7 hari terakhir, menurut tanggal pesan (ribu Rp)" />
          <BarChart data={stats.trend} label="Omzet" height={150} compact />
        </div>
        <div className={cardPad}>
          <CardTitle icon={FiPieChart} title="Status Pesanan" />
          <StatusBreakdown
            items={Object.entries(ORDER_STATUS).map(([k, v]) => ({ key: k, label: v.label, value: stats.count[k] || 0 }))}
            ariaLabel="Distribusi status pesanan"
          />
        </div>
      </div>

      <SectionTitle title="Daftar Pesanan" />
      <div className={adminTools}>
        <SearchBox value={search} onChange={setSearch} placeholder="Cari No. Pesanan / Nama Pelanggan..." />
        <div className="grid grid-cols-2 gap-2 lg:w-[420px] lg:shrink-0">
          <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
            <option value="">Semua Status</option>
            {Object.entries(ORDER_STATUS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <input className={inputCls} type="date" value={date} max={toDateKey()} onChange={(e) => setDate(e.target.value)} aria-label="Pilih tanggal" />
        </div>
      </div>

      {orders.loading && !orders.data ? (
        <Loader />
      ) : orders.error ? (
        <ErrorState error={orders.error} onRetry={orders.reload} />
      ) : orders.data.length === 0 ? (
        <EmptyState icon={FiShoppingBag} title="Tidak ada pesanan" text="Belum ada data yang cocok dengan filter." />
      ) : (
        <div className={listGrid}>
          {orders.data.map((o) => (
            <article key={o.id} className={itemCard}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <strong className="text-[13px] font-extrabold">{o.code}</strong>
                  <small className="block text-[10px] text-subtle">{formatDateTime(o.createdAt)}</small>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="flex flex-col gap-1 text-[11px] [&_svg]:shrink-0 [&_svg]:text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <FiUser aria-hidden /> {o.customerName}
                </div>
                <div className="flex min-w-0 items-center gap-1.5 text-muted">
                  <FiShoppingBag aria-hidden /> <span className="truncate">{itemsLabel(o)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10.5px] text-subtle">
                <span>Total · {DELIVERY_METHODS[o.deliveryMethod]}</span>
                <strong className="text-[13px] font-extrabold text-navy">{formatRupiah(o.total)}</strong>
              </div>
              <div className="flex gap-2">
                <button type="button" className={itemBtn('dark')} onClick={() => setDetail(o)}>
                  <FiEye /> Detail
                </button>
                <button type="button" className={itemBtn('soft')} onClick={() => setEditing(o)}>
                  <FiEdit2 /> Edit
                </button>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(o)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {detail && <OrderDetail order={detail} onClose={() => setDetail(null)} onStatus={changeStatus} />}
      {editing && (
        <OrderForm
          order={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reloadAll();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus pesanan?"
        message={`Pesanan ${deleting?.code} akan dihapus.${deleting?.saleId ? ' Catatan penjualannya tetap tersimpan di Kelola Penjualan.' : ''}`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function OrderDetail({ order, onClose, onStatus }) {
  return (
    <Modal
      open
      title={`Detail ${order.code}`}
      onClose={onClose}
      footer={
        order.phone ? (
          <a href={customerWaLink(order)} target="_blank" rel="noreferrer" className={btn('wa')}>
            <FiMessageCircle /> Hubungi Pelanggan
          </a>
        ) : null
      }
    >
      <Field label="Status Pesanan" htmlFor="od-status">
        <select className={selectCls} id="od-status" value={order.status} onChange={(e) => onStatus(order, e.target.value)}>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>
      </Field>
      <DetailList
        rows={[
          ['Tanggal', formatDateTime(order.createdAt)],
          ['Pelanggan', order.customerName],
          ['No. WhatsApp', order.phone || '–'],
          ['Email', order.email],
          ['Pengiriman', DELIVERY_METHODS[order.deliveryMethod] || order.deliveryMethod],
          ['Alamat', order.address],
          ['Pembayaran', PAYMENT_METHODS[order.paymentMethod] || order.paymentMethod],
          ['Penjualan', order.saleId ? `Tercatat (Penjualan #${order.saleId})` : 'Belum – otomatis saat status Selesai'],
          ['Catatan', order.note],
        ]}
      />
      <div className="rounded-xl bg-bg p-3 text-xs">
        {order.items.map((it) => (
          <div key={`${it.productId}-${it.fried}`} className="flex justify-between gap-3 py-[3px]">
            <span className="text-muted">
              {it.name} × {it.qty}
            </span>
            <span>{formatRupiah(it.subtotal)}</span>
          </div>
        ))}
        {order.shippingCost > 0 && (
          <div className="flex justify-between gap-3 py-[3px]">
            <span className="text-muted">Ongkos kirim</span>
            <span>{formatRupiah(order.shippingCost)}</span>
          </div>
        )}
        <div className="mt-1.5 flex justify-between border-t border-dashed border-line-2 pt-2">
          <span className="text-muted">Total</span>
          <strong className="text-[15px] font-extrabold">{formatRupiah(order.total)}</strong>
        </div>
      </div>
    </Modal>
  );
}

function OrderForm({ order, onClose, onSaved }) {
  const toast = useToast();
  const products = useFetch(() => productApi.list({ includeInactive: 'true', sort: 'name_asc' }));
  const [form, setForm] = useState({
    customerName: order.customerName || '',
    phone: order.phone || '',
    email: order.email || '',
    shippingCost: order.shippingCost || 0,
    deliveryMethod: order.deliveryMethod || 'pickup',
    address: order.address || '',
    paymentMethod: order.paymentMethod || 'cash',
    status: order.status || 'pending',
    note: order.note || '',
    items: order.items?.map((it) => ({ productId: it.productId, qty: it.qty, fried: Boolean(it.fried) })) || [{ productId: '', qty: 1, fried: false }],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i, k, v) => set('items', form.items.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  const productMap = Object.fromEntries((products.data || []).map((p) => [p.id, p]));
  const linePrice = (it) => {
    const p = productMap[it.productId];
    return p ? p.price + (it.fried && p.canFry ? p.fryPrice : 0) : 0;
  };
  const total = form.items.reduce((s, it) => s + linePrice(it) * (Number(it.qty) || 0), 0) + (Number(form.shippingCost) || 0);

  const submit = async (e) => {
    e.preventDefault();
    const items = form.items.filter((it) => it.productId);
    const errs = {};
    if (!form.customerName.trim()) errs.customerName = 'Nama pelanggan wajib diisi';
    if (!form.phone.trim()) errs.phone = 'No. WhatsApp wajib diisi';
    if (!items.length) errs.items = 'Tambahkan minimal 1 produk';
    if (form.deliveryMethod === 'kurir' && !form.address.trim()) errs.address = 'Alamat wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        shippingCost: Number(form.shippingCost) || 0,
        items: items.map((it) => ({ productId: Number(it.productId), qty: Number(it.qty), fried: it.fried })),
      };
      await orderApi.update(order.id, payload);
      toast.success('Pesanan diperbarui');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      size="lg"
      title={`Edit ${order.code}`}
      onClose={onClose}
      footer={
        <>
          <span className="w-full text-xs text-muted sm:mr-auto sm:w-auto">
            Total: <strong className="text-sm text-navy">{formatRupiah(total)}</strong>
          </span>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="sale-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="sale-form" onSubmit={submit} noValidate>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Nama Pelanggan" error={errors.customerName} htmlFor="sf-name">
            <input className={inputCls} id="sf-name" value={form.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder="Nama pelanggan" />
          </Field>
          <Field label="No. WhatsApp" error={errors.phone} htmlFor="sf-phone">
            <input className={inputCls} id="sf-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="08xxxxxxxxxx" />
          </Field>
          <Field label="Email" hint="Opsional" error={errors.email} htmlFor="sf-email">
            <input className={inputCls} id="sf-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label="Ongkos Kirim" hint="Diisi setelah dikonfirmasi" htmlFor="sf-ship">
            <input className={inputCls} id="sf-ship" type="number" min="0" value={form.shippingCost} onChange={(e) => set('shippingCost', e.target.value)} />
          </Field>
          <Field label="Status" htmlFor="sf-status">
            <select className={selectCls} id="sf-status" value={form.status} onChange={(e) => set('status', e.target.value)}>
              {Object.entries(ORDER_STATUS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pembayaran" htmlFor="sf-pay">
            <select className={selectCls} id="sf-pay" value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)}>
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pengiriman" htmlFor="sf-del">
            <select className={selectCls} id="sf-del" value={form.deliveryMethod} onChange={(e) => set('deliveryMethod', e.target.value)}>
              {Object.entries(DELIVERY_METHODS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {form.deliveryMethod === 'kurir' && (
          <Field label="Alamat" error={errors.address} htmlFor="sf-address">
            <textarea className={inputCls} id="sf-address" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} />
          </Field>
        )}
        <Field label="Produk" error={errors.items}>
          <div className="flex flex-col gap-2">
            {form.items.map((it, i) => {
              const p = productMap[it.productId];
              return (
                <div key={i} className="grid grid-cols-[1fr_64px_36px] items-center gap-2">
                  <select className={selectCls} value={it.productId} onChange={(e) => setItem(i, 'productId', e.target.value)} aria-label="Produk">
                    <option value="">— Pilih produk —</option>
                    {(products.data || []).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} ({formatRupiah(x.price)})
                      </option>
                    ))}
                  </select>
                  <input className={cn(inputCls, 'px-2 text-center')} type="number" min="1" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} aria-label="Jumlah" />
                  <button
                    type="button"
                    className="grid size-9 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger disabled:opacity-40"
                    onClick={() => set('items', form.items.filter((_, idx) => idx !== i))}
                    disabled={form.items.length === 1}
                    aria-label="Hapus baris"
                  >
                    <FiTrash2 />
                  </button>
                  {p?.canFry && (
                    <label className="col-span-full -mt-0.5 mb-0.5 flex cursor-pointer items-center gap-2.5 text-xs">
                      <input type="checkbox" className="size-[18px] accent-navy" checked={it.fried} onChange={(e) => setItem(i, 'fried', e.target.checked)} />
                      <span>Digoreng (+{formatRupiah(p.fryPrice)})</span>
                    </label>
                  )}
                </div>
              );
            })}
            <button type="button" className={btn('soft', 'sm', 'self-start')} onClick={() => set('items', [...form.items, { productId: '', qty: 1, fried: false }])}>
              <FiPlus /> Tambah produk
            </button>
          </div>
        </Field>
        <Field label="Catatan" htmlFor="sf-note">
          <input className={inputCls} id="sf-note" value={form.note} onChange={(e) => set('note', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

