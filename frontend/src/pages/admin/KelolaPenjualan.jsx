import { useMemo, useState } from 'react';
import { FiPlus, FiEye, FiEdit2, FiTrash2, FiShoppingBag, FiPackage, FiGlobe, FiTrendingUp, FiCalendar, FiFileText } from 'react-icons/fi';
import { LuBanknote } from 'react-icons/lu';
import { salesApi, productApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState, CardTitle, Badge } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { PageHeader } from '../../components/admin/PageHeader';
import DetailList from '../../components/common/DetailList';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import BarChart from '../../components/admin/BarChart';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { DateRangeFilter, DATE_PRESETS } from '../../components/common/Shared';
import { formatRupiah, formatDate, formatNumber, toDateKey, dateRangeKeys } from '../../utils/format';
import { adminTools, btn, cardPad, cn, inputCls, itemBtn, itemCard, listGrid, selectCls } from '../../utils/ui';

const itemsLabel = (s) => s.items.map((it) => `${it.qty}× ${it.productName}`).join(', ');

/** Use case: Kelola Penjualan – catatan penjualan per produk (tabel penjualan & detail_penjualan). */
export default function KelolaPenjualan() {
  const toast = useToast();
  const [range, setRange] = useState(DATE_PRESETS[1].range());
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const q = useDebounce(search);
  const params = { ...range, search: q, source };
  const sales = useFetch(() => salesApi.list(params), [JSON.stringify(params)]);

  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const stats = useMemo(() => {
    const list = sales.data || [];
    const start = range.start || list.at(-1)?.date || toDateKey();
    const end = range.end || toDateKey();
    const keys = dateRangeKeys(start, end).slice(-31);
    return {
      count: list.length,
      revenue: list.reduce((s, x) => s + x.total, 0),
      items: list.reduce((s, x) => s + x.items.reduce((a, it) => a + it.qty, 0), 0),
      fromWebsite: list.filter((x) => x.orderId).length,
      trend: keys.map((k) => ({ date: k, total: list.filter((x) => x.date === k).reduce((s, x) => s + x.total, 0) })),
    };
  }, [sales.data, range.start, range.end]);

  const handleDelete = async () => {
    try {
      await salesApi.remove(deleting.id);
      toast.success('Penjualan dihapus, stok dikembalikan');
      sales.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Penjualan' }]}
        title="Kelola Penjualan"
        subtitle="Catat penjualan per produk – stok otomatis berkurang"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Catat Penjualan
          </button>
        }
      />

      <div className={cn(cardPad, 'mb-3')}>
        <DateRangeFilter value={range} onChange={setRange} allowEmpty />
      </div>

      <StatGrid>
        <StatCard icon={LuBanknote} tone="navy" value={formatRupiah(stats.revenue)} label="Total Penjualan" />
        <StatCard icon={FiShoppingBag} tone="sky" value={formatNumber(stats.count)} label="Transaksi" />
        <StatCard icon={FiPackage} tone="blue" value={`${formatNumber(stats.items)} item`} label="Produk Terjual" />
        <StatCard icon={FiGlobe} tone="amber" value={formatNumber(stats.fromWebsite)} label="Dari Pesanan Website" />
      </StatGrid>

      {stats.count > 0 && (
        <div className={cn(cardPad, 'mb-4')}>
          <CardTitle icon={FiTrendingUp} title="Trend Penjualan" subtitle="ribu Rp per hari" />
          <BarChart data={stats.trend} label="Penjualan" height={150} compact />
        </div>
      )}

      <SectionTitle title="Daftar Penjualan" />
      <div className={adminTools}>
        <SearchBox value={search} onChange={setSearch} placeholder="Cari produk, catatan, atau no. pesanan..." />
        <select className={cn(selectCls, 'lg:w-[220px] lg:shrink-0')} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter sumber">
          <option value="">Semua sumber</option>
          <option value="manual">Input manual</option>
          <option value="order">Dari pesanan website</option>
        </select>
      </div>

      {sales.loading && !sales.data ? (
        <Loader />
      ) : sales.error ? (
        <ErrorState error={sales.error} onRetry={sales.reload} />
      ) : sales.data.length === 0 ? (
        <EmptyState icon={FiShoppingBag} title="Belum ada penjualan" text="Catat penjualan atau ubah filter periode." />
      ) : (
        <div className={listGrid}>
          {sales.data.map((s) => (
            <article key={s.id} className={itemCard}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <strong className="text-[13px] font-extrabold">Penjualan #{s.id}</strong>
                  <small className="flex items-center gap-1 text-[10px] text-subtle">
                    <FiCalendar aria-hidden /> {formatDate(s.date)}
                  </small>
                </div>
                {s.orderCode ? <Badge tone="info">{s.orderCode}</Badge> : <Badge tone="neutral">Manual</Badge>}
              </div>
              <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
                <FiPackage aria-hidden className="shrink-0" /> <span className="truncate">{itemsLabel(s)}</span>
              </div>
              {s.note && (
                <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-subtle">
                  <FiFileText aria-hidden className="shrink-0" /> <span className="truncate">{s.note}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-[10.5px] text-subtle">
                <span>Total</span>
                <strong className="text-[13px] font-extrabold text-navy">{formatRupiah(s.total)}</strong>
              </div>
              <div className="flex gap-2">
                <button type="button" className={itemBtn('dark')} onClick={() => setDetail(s)}>
                  <FiEye /> Detail
                </button>
                <button type="button" className={itemBtn('soft')} onClick={() => setEditing(s)}>
                  <FiEdit2 /> Edit
                </button>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(s)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {detail && (
        <Modal open title={`Penjualan #${detail.id}`} onClose={() => setDetail(null)}>
          <DetailList
            rows={[
              ['Tanggal', formatDate(detail.date)],
              ['Sumber', detail.orderCode ? `Pesanan website ${detail.orderCode}` : 'Input manual'],
              ['Dicatat oleh', detail.adminName || '–'],
              ['Catatan', detail.note],
            ]}
          />
          <ItemsSummary items={detail.items} total={detail.total} />
        </Modal>
      )}
      {editing && (
        <SaleForm
          sale={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            sales.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus penjualan?"
        message={`Penjualan #${deleting?.id} (${formatRupiah(deleting?.total || 0)}) akan dihapus dan stok produknya dikembalikan.${deleting?.orderCode ? ` Pesanan ${deleting.orderCode} tidak lagi terhubung ke penjualan.` : ''}`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

export function ItemsSummary({ items, total, name = (it) => it.productName }) {
  return (
    <div className="rounded-xl bg-bg p-3 text-xs">
      {items.map((it, i) => (
        <div key={it.id || i} className="flex justify-between gap-3 py-[3px]">
          <span className="text-muted">
            {name(it)} × {it.qty} <span className="text-subtle">@ {formatRupiah(it.price ?? it.unitPrice)}</span>
          </span>
          <span className="shrink-0">{formatRupiah(it.subtotal)}</span>
        </div>
      ))}
      <div className="mt-1.5 flex justify-between border-t border-dashed border-line-2 pt-2">
        <span className="text-muted">Total</span>
        <strong className="text-[15px] font-extrabold">{formatRupiah(total)}</strong>
      </div>
    </div>
  );
}

function SaleForm({ sale, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(sale.id);
  const products = useFetch(() => productApi.list({ includeInactive: 'true', sort: 'name_asc' }));
  const [form, setForm] = useState({
    date: sale.date || toDateKey(),
    note: sale.note || '',
    items: sale.items?.map((it) => ({ productId: String(it.productId), qty: it.qty, price: it.price })) || [{ productId: '', qty: 1, price: '' }],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i, patch) => set('items', form.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const productMap = Object.fromEntries((products.data || []).map((p) => [String(p.id), p]));
  const total = form.items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    const items = form.items.filter((it) => it.productId);
    const errs = {};
    if (!form.date) errs.date = 'Tanggal wajib diisi';
    if (!items.length) errs.items = 'Tambahkan minimal 1 produk';
    else if (items.some((it) => !(Number(it.qty) > 0))) errs.items = 'Jumlah minimal 1';
    else if (items.some((it) => !(Number(it.price) >= 0) || it.price === '')) errs.items = 'Harga satuan wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { date: form.date, note: form.note, items: items.map((it) => ({ productId: Number(it.productId), qty: Number(it.qty), price: Number(it.price) })) };
      if (isEdit) await salesApi.update(sale.id, payload);
      else await salesApi.create(payload);
      toast.success(isEdit ? 'Penjualan diperbarui' : 'Penjualan dicatat, stok diperbarui');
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
      title={isEdit ? `Edit Penjualan #${sale.id}` : 'Catat Penjualan'}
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
        {sale.orderCode && (
          <p className="mb-3 rounded-xl bg-sky-soft px-3 py-2 text-[11px] text-navy">
            Penjualan ini berasal dari pesanan website <strong>{sale.orderCode}</strong>.
          </p>
        )}
        <div className="grid gap-x-3 sm:grid-cols-[180px_1fr]">
          <Field label="Tanggal Transaksi" error={errors.date} htmlFor="sf-date">
            <input className={inputCls} id="sf-date" type="date" value={form.date} max={toDateKey()} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Catatan" hint="Opsional, mis. Bazar Pojok UMKM" error={errors.note} htmlFor="sf-note">
            <input className={inputCls} id="sf-note" value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>
        <Field label="Produk Terjual" error={errors.items}>
          <div className="flex flex-col gap-2.5">
            <div className="hidden grid-cols-[1fr_70px_120px_36px] gap-2 text-[10px] font-semibold text-subtle sm:grid">
              <span>Produk</span>
              <span className="text-center">Jumlah</span>
              <span>Harga satuan</span>
              <span />
            </div>
            {form.items.map((it, i) => {
              const p = productMap[it.productId];
              return (
                <div key={i} className="grid grid-cols-[1fr_64px_36px] items-center gap-2 rounded-xl border border-line-3 p-2 sm:grid-cols-[1fr_70px_120px_36px] sm:border-0 sm:p-0">
                  <select
                    className={selectCls}
                    value={it.productId}
                    onChange={(e) => setItem(i, { productId: e.target.value, price: productMap[e.target.value]?.price ?? '' })}
                    aria-label="Produk"
                  >
                    <option value="">— Pilih produk —</option>
                    {(products.data || []).map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · stok {x.stock}
                      </option>
                    ))}
                  </select>
                  <input className={cn(inputCls, 'px-2 text-center')} type="number" min="1" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} aria-label="Jumlah" />
                  <input
                    className={cn(inputCls, 'col-span-2 sm:col-span-1')}
                    type="number"
                    min="0"
                    value={it.price}
                    onChange={(e) => setItem(i, { price: e.target.value })}
                    placeholder="Harga"
                    aria-label="Harga satuan"
                  />
                  <button
                    type="button"
                    className="col-start-3 row-start-1 grid size-9 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger disabled:opacity-40 sm:col-start-auto sm:row-start-auto"
                    onClick={() => set('items', form.items.filter((_, idx) => idx !== i))}
                    disabled={form.items.length === 1}
                    aria-label="Hapus baris"
                  >
                    <FiTrash2 />
                  </button>
                  {p?.canFry && (
                    <div className="col-span-full -mt-0.5 flex flex-wrap gap-2 text-[11px]">
                      <button type="button" className={btn('soft', 'sm')} onClick={() => setItem(i, { price: p.price })}>
                        Frozen {formatRupiah(p.price)}
                      </button>
                      <button type="button" className={btn('soft', 'sm')} onClick={() => setItem(i, { price: p.price + p.fryPrice })}>
                        Digoreng {formatRupiah(p.price + p.fryPrice)}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <button type="button" className={btn('soft', 'sm', 'self-start')} onClick={() => set('items', [...form.items, { productId: '', qty: 1, price: '' }])}>
              <FiPlus /> Tambah produk
            </button>
          </div>
        </Field>
      </form>
    </Modal>
  );
}
