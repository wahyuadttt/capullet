import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiEdit2, FiTrash2, FiTruck, FiLayers } from 'react-icons/fi';
import { purchaseApi, materialApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { DateRangeFilter } from '../../components/common/Shared';
import { formatRupiah, formatDate, formatNumber, toDateKey } from '../../utils/format';
import { btn, cn, inputCls, selectCls } from '../../utils/ui';

const rowBtn = 'grid size-9 place-items-center rounded-full border-0 bg-transparent text-[17px]';
const itemsLabel = (p) => p.items.map((it) => `${it.materialName} ${formatNumber(it.qty)} ${it.unit}`).join(', ');

/** Use case: Kelola Belanja Bahan Baku – satu catatan belanja berisi beberapa bahan (belanja & detail_belanja). */
export default function BelanjaBahanBaku() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [range, setRange] = useState({ start: '', end: '' });
  const q = useDebounce(search);
  const params = { search: q, ...range };
  const purchases = useFetch(() => purchaseApi.list(params), [JSON.stringify(params)]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const list = purchases.data || [];
  const total = list.reduce((s, p) => s + p.total, 0);

  const handleDelete = async () => {
    try {
      await purchaseApi.remove(deleting.id);
      toast.success('Data belanja dihapus');
      purchases.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Belanja Bahan Baku' }]}
        title="Belanja Bahan Baku"
        subtitle="Catat pembelian bahan baku per transaksi"
        actions={
          <>
            <Link to="/admin/bahan" className={btn('soft', 'md', 'h-9 rounded-[10px]')}>
              <FiLayers /> Bahan Baku
            </Link>
            <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
              <FiPlus /> Tambah
            </button>
          </>
        }
      />
      <div className="mb-3 flex flex-col gap-2">
        <div className="lg:max-w-[440px]">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari bahan atau catatan..." />
        </div>
        <DateRangeFilter value={range} onChange={setRange} allowEmpty />
      </div>

      <div className="lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={purchases.loading}
          error={purchases.error}
          onRetry={purchases.reload}
          rows={list}
          empty={<EmptyState icon={FiTruck} title="Belum ada data belanja" text="Catat pembelian bahan baku pertama Anda." />}
          columns={[
            { key: 'date', label: 'Tanggal', render: (p) => <CellStack title={formatDate(p.date)} sub={`Belanja #${p.id}`} /> },
            { key: 'items', label: 'Bahan', render: (p) => <CellStack title={itemsLabel(p)} sub={p.note} /> },
            { key: 'count', label: 'Item', align: 'right', render: (p) => `${p.items.length} bahan` },
            { key: 'total', label: 'Total', align: 'right', render: (p) => <strong>{formatRupiah(p.total)}</strong> },
            {
              key: 'actions',
              label: 'Aksi',
              actions: true,
              render: (p) => (
                <div className="inline-flex gap-1">
                  <button type="button" className={cn(rowBtn, 'text-navy hover:bg-sky-soft')} onClick={() => setEditing(p)} aria-label="Ubah">
                    <FiEdit2 />
                  </button>
                  <button type="button" className={cn(rowBtn, 'text-subtle hover:bg-danger-soft hover:text-danger')} onClick={() => setDeleting(p)} aria-label="Hapus">
                    <FiTrash2 />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>
      {list.length > 0 && (
        <p className="mt-2 text-[11px] text-muted">
          {list.length} transaksi • Total belanja: <strong className="text-navy">{formatRupiah(total)}</strong>
        </p>
      )}

      {editing && (
        <PurchaseForm
          purchase={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            purchases.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus data belanja?"
        message={`Belanja tanggal ${deleting ? formatDate(deleting.date) : ''} (${formatRupiah(deleting?.total || 0)}) akan dihapus.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function PurchaseForm({ purchase, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(purchase.id);
  const materials = useFetch(() => materialApi.list());
  const [form, setForm] = useState({
    date: purchase.date || toDateKey(),
    note: purchase.note || '',
    items: purchase.items?.map((it) => ({ materialId: String(it.materialId), qty: it.qty, unitPrice: it.unitPrice })) || [{ materialId: '', qty: '', unitPrice: '' }],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i, patch) => set('items', form.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const all = materials.data || [];
  const used = new Set(form.items.map((it) => it.materialId));
  // bahan nonaktif tetap ditampilkan bila sudah dipakai di catatan ini
  const options = all.filter((m) => m.isActive || used.has(String(m.id)));
  const materialMap = Object.fromEntries(all.map((m) => [String(m.id), m]));
  const total = form.items.reduce((s, it) => s + Math.round((Number(it.qty) || 0) * (Number(it.unitPrice) || 0)), 0);

  const submit = async (e) => {
    e.preventDefault();
    const items = form.items.filter((it) => it.materialId);
    const errs = {};
    if (!form.date) errs.date = 'Tanggal wajib diisi';
    if (!items.length) errs.items = 'Tambahkan minimal 1 bahan';
    else if (items.some((it) => !(Number(it.qty) > 0))) errs.items = 'Jumlah bahan harus lebih dari 0';
    else if (items.some((it) => it.unitPrice === '' || !(Number(it.unitPrice) >= 0))) errs.items = 'Harga satuan wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { date: form.date, note: form.note, items: items.map((it) => ({ materialId: Number(it.materialId), qty: Number(it.qty), unitPrice: Number(it.unitPrice) })) };
      if (isEdit) await purchaseApi.update(purchase.id, payload);
      else await purchaseApi.create(payload);
      toast.success(isEdit ? 'Data belanja diperbarui' : 'Belanja bahan baku dicatat');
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
      title={isEdit ? `Edit Belanja #${purchase.id}` : 'Catat Belanja Bahan Baku'}
      onClose={onClose}
      footer={
        <>
          <span className="w-full text-xs text-muted sm:mr-auto sm:w-auto">
            Total: <strong className="text-sm text-navy">{formatRupiah(total)}</strong>
          </span>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="purchase-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="purchase-form" onSubmit={submit} noValidate>
        <div className="grid gap-x-3 sm:grid-cols-[180px_1fr]">
          <Field label="Tanggal Belanja" error={errors.date} htmlFor="pf-date">
            <input className={inputCls} id="pf-date" type="date" value={form.date} max={toDateKey()} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Catatan" hint="Opsional, mis. nama toko / pemasok" error={errors.note} htmlFor="pf-note">
            <input className={inputCls} id="pf-note" value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>
        <Field label="Bahan yang dibeli" error={errors.items}>
          <div className="flex flex-col gap-2.5">
            <div className="hidden grid-cols-[1fr_96px_130px_36px] gap-2 text-[10px] font-semibold text-subtle sm:grid">
              <span>Bahan baku</span>
              <span>Jumlah</span>
              <span>Harga per satuan</span>
              <span />
            </div>
            {form.items.map((it, i) => {
              const m = materialMap[it.materialId];
              const sub = Math.round((Number(it.qty) || 0) * (Number(it.unitPrice) || 0));
              return (
                <div key={i} className="grid grid-cols-[1fr_96px_36px] items-center gap-2 rounded-xl border border-line-3 p-2 sm:grid-cols-[1fr_96px_130px_36px] sm:border-0 sm:p-0">
                  <select
                    className={selectCls}
                    value={it.materialId}
                    onChange={(e) => setItem(i, { materialId: e.target.value, unitPrice: it.unitPrice === '' ? materialMap[e.target.value]?.avgPrice ?? '' : it.unitPrice })}
                    aria-label="Bahan baku"
                  >
                    <option value="">— Pilih bahan —</option>
                    {options.map((x) => (
                      <option key={x.id} value={x.id} disabled={used.has(String(x.id)) && String(x.id) !== it.materialId}>
                        {x.name} ({x.unit})
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <input className={cn(inputCls, 'pr-11')} type="number" min="0" step="0.01" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} placeholder="0" aria-label="Jumlah" />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] text-subtle">{m?.unit || ''}</span>
                  </div>
                  <input
                    className={cn(inputCls, 'col-span-2 sm:col-span-1')}
                    type="number"
                    min="0"
                    value={it.unitPrice}
                    onChange={(e) => setItem(i, { unitPrice: e.target.value })}
                    placeholder="Harga per satuan"
                    aria-label="Harga per satuan"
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
                  {sub > 0 && <span className="col-span-full -mt-1 text-right text-[10.5px] text-muted sm:pr-11">Subtotal {formatRupiah(sub)}</span>}
                </div>
              );
            })}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={btn('soft', 'sm')} onClick={() => set('items', [...form.items, { materialId: '', qty: '', unitPrice: '' }])}>
                <FiPlus /> Tambah bahan
              </button>
              <span className="text-[10.5px] text-subtle">
                Bahan belum ada? Tambahkan di <Link to="/admin/bahan" className="font-semibold text-link">Bahan Baku</Link>.
              </span>
            </div>
          </div>
        </Field>
      </form>
    </Modal>
  );
}
