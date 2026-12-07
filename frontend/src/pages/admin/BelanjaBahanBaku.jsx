import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiTruck } from 'react-icons/fi';
import { purchaseApi, productApi } from '../../services';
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
import { UNITS } from '../../utils/config';
import { btn, cn, inputCls, selectCls } from '../../utils/ui';

const rowBtn = 'grid size-9 place-items-center rounded-full border-0 bg-transparent text-[17px]';
const itemsLabel = (p) => p.items.map((it) => (it.qty ? `${it.name} ${formatNumber(it.qty)} ${it.unit}`.trim() : it.name)).join(', ');
const EMPTY_ITEM = { name: '', qty: '', unit: '', subtotal: '', productId: '' };

/** Use case: Kelola Belanja – satu catatan belanja berisi beberapa barang (tabel belanja & detail_belanja). */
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
      toast.success('Belanja dihapus');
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
        crumbs={[{ label: 'Belanja bahan' }]}
        title="Belanja bahan"
        subtitle="Catat setiap pembelian bahan"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Catat belanja
          </button>
        }
      />
      <div className="mb-3 flex flex-col gap-2">
        <div className="lg:max-w-[440px]">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari barang…" />
        </div>
        <DateRangeFilter value={range} onChange={setRange} allowEmpty />
      </div>

      <div className="lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={purchases.loading}
          error={purchases.error}
          onRetry={purchases.reload}
          rows={list}
          empty={<EmptyState icon={FiTruck} title="Belum ada belanja" text="Catat belanja bahan pertamamu." />}
          columns={[
            { key: 'date', label: 'Tanggal', render: (p) => <CellStack title={formatDate(p.date)} sub={`Belanja #${p.id}`} /> },
            { key: 'items', label: 'Barang', render: (p) => <CellStack title={itemsLabel(p)} sub={p.note} /> },
            { key: 'count', label: 'Item', align: 'right', render: (p) => `${p.items.length} barang` },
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
        title="Hapus belanja ini?"
        message={`Belanja tanggal ${deleting ? formatDate(deleting.date) : ''} (${formatRupiah(deleting?.total || 0)}) akan dihapus dan tidak bisa dikembalikan.`}
        confirmText="Hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function PurchaseForm({ purchase, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(purchase.id);
  const suggestions = useFetch(() => purchaseApi.items());
  const products = useFetch(() => productApi.list({ includeInactive: 'true', sort: 'name_asc' }));
  const [form, setForm] = useState({
    date: purchase.date || toDateKey(),
    note: purchase.note || '',
    items: purchase.items?.map((it) => ({
      name: it.name,
      qty: it.qty ?? '',
      unit: it.unit || '',
      subtotal: it.subtotal,
      productId: it.productId ? String(it.productId) : '',
    })) || [{ ...EMPTY_ITEM }],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i, patch) => set('items', form.items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const known = Object.fromEntries((suggestions.data || []).map((x) => [x.name.toLowerCase(), x]));
  const total = form.items.reduce((s, it) => s + (Math.round(Number(it.subtotal)) || 0), 0);

  // nama barang yang pernah dibeli → isi satuan otomatis bila masih kosong
  const onName = (i, name) => {
    const hit = known[name.trim().toLowerCase()];
    setItem(i, hit && !form.items[i].unit ? { name, unit: hit.unit } : { name });
  };

  const submit = async (e) => {
    e.preventDefault();
    const items = form.items.filter((it) => it.name.trim() || it.subtotal !== '');
    const errs = {};
    if (!form.date) errs.date = 'Pilih tanggal belanja';
    if (!items.length) errs.items = 'Tambah minimal 1 barang';
    else if (items.some((it) => !it.name.trim())) errs.items = 'Isi nama barang';
    else if (items.some((it) => it.subtotal === '' || !(Number(it.subtotal) >= 0))) errs.items = 'Isi harga';
    else if (items.some((it) => it.qty !== '' && !(Number(it.qty) > 0))) errs.items = 'Jumlah harus lebih dari 0, atau kosongkan';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = {
        date: form.date,
        note: form.note,
        items: items.map((it) => ({
          name: it.name.trim(),
          qty: it.qty === '' ? null : Number(it.qty),
          unit: it.qty === '' ? '' : it.unit.trim(),
          subtotal: Number(it.subtotal),
          productId: Number(it.productId) || null,
        })),
      };
      if (isEdit) await purchaseApi.update(purchase.id, payload);
      else await purchaseApi.create(payload);
      toast.success(isEdit ? 'Belanja diperbarui' : 'Belanja dicatat');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const small = 'text-[10px] font-semibold text-subtle';

  return (
    <Modal
      open
      size="lg"
      title={isEdit ? `Ubah belanja #${purchase.id}` : 'Catat belanja'}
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
          <Field label="Tanggal" error={errors.date} htmlFor="pf-date">
            <input className={inputCls} id="pf-date" type="date" value={form.date} max={toDateKey()} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="Catatan" hint="Opsional, mis. nama toko" error={errors.note} htmlFor="pf-note">
            <input className={inputCls} id="pf-note" value={form.note} onChange={(e) => set('note', e.target.value)} maxLength={500} />
          </Field>
        </div>
        <Field label="Barang dibeli" hint="Jumlah dan produk boleh dikosongkan." error={errors.items}>
          <div className="flex flex-col gap-2.5">
            <div className="hidden grid-cols-[1fr_80px_88px_112px_128px_36px] gap-2 sm:grid">
              <span className={small}>Nama barang</span>
              <span className={small}>Jumlah</span>
              <span className={small}>Satuan</span>
              <span className={small}>Harga</span>
              <span className={small}>Untuk produk</span>
              <span />
            </div>
            {form.items.map((it, i) => (
              <div
                key={i}
                className="grid grid-cols-2 items-center gap-2 rounded-xl border border-line-3 p-2 sm:grid-cols-[1fr_80px_88px_112px_128px_36px] sm:border-0 sm:p-0"
              >
                <div className="col-span-2 flex items-center gap-2 sm:contents">
                  <input
                    className={cn(inputCls, 'min-w-0 flex-1')}
                    list="purchase-item-names"
                    value={it.name}
                    onChange={(e) => onName(i, e.target.value)}
                    placeholder="Mis. Kulit ayam"
                    maxLength={150}
                    aria-label="Nama barang"
                  />
                  <button
                    type="button"
                    className="grid size-9 shrink-0 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger disabled:opacity-40 sm:order-last"
                    onClick={() => set('items', form.items.filter((_, idx) => idx !== i))}
                    disabled={form.items.length === 1}
                    aria-label="Hapus barang ini"
                  >
                    <FiTrash2 />
                  </button>
                </div>
                <input className={inputCls} type="number" min="0" step="0.01" inputMode="decimal" value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} placeholder="Jumlah" aria-label="Jumlah" />
                <input
                  className={inputCls}
                  list="purchase-units"
                  value={it.unit}
                  onChange={(e) => setItem(i, { unit: e.target.value })}
                  placeholder="Satuan"
                  maxLength={20}
                  disabled={it.qty === ''}
                  aria-label="Satuan"
                />
                <input className={inputCls} type="number" min="0" inputMode="numeric" value={it.subtotal} onChange={(e) => setItem(i, { subtotal: e.target.value })} placeholder="Harga" aria-label="Harga" />
                <select className={selectCls} value={it.productId} onChange={(e) => setItem(i, { productId: e.target.value })} aria-label="Untuk produk">
                  <option value="">Belanja umum</option>
                  {(products.data || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <button type="button" className={btn('soft', 'sm', 'self-start')} onClick={() => set('items', [...form.items, { ...EMPTY_ITEM }])}>
              <FiPlus /> Tambah barang
            </button>
          </div>
        </Field>
        <datalist id="purchase-item-names">
          {(suggestions.data || []).map((x) => (
            <option key={x.name} value={x.name} />
          ))}
        </datalist>
        <datalist id="purchase-units">
          {UNITS.map((u) => (
            <option key={u} value={u} />
          ))}
        </datalist>
      </form>
    </Modal>
  );
}
