import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiLayers } from 'react-icons/fi';
import { materialApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Badge } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { formatRupiah, formatNumber } from '../../utils/format';
import { UNITS } from '../../utils/config';
import { adminTools, btn, chip, cn, inputCls } from '../../utils/ui';

const rowBtn = 'grid size-9 place-items-center rounded-full border-0 bg-transparent text-[17px]';

/** Master bahan baku (tabel bahan_baku) – dipakai di Belanja Bahan Baku & komposisi produk. */
export default function KelolaBahanBaku() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const q = useDebounce(search);
  const materials = useFetch(() => materialApi.list({ search: q, status }), [q, status]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await materialApi.remove(deleting.id);
      toast.success('Bahan baku dihapus');
      materials.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Belanja Bahan Baku', to: '/admin/belanja' }, { label: 'Bahan Baku' }]}
        title="Bahan Baku"
        subtitle="Daftar bahan beserta harga rata-rata dari catatan belanja"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah
          </button>
        }
      />
      <div className={adminTools}>
        <div className="lg:w-[380px]">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari bahan..." />
        </div>
        <div className="flex gap-2">
          {[
            ['', 'Semua'],
            ['active', 'Aktif'],
            ['inactive', 'Nonaktif'],
          ].map(([k, label]) => (
            <button key={k || 'all'} type="button" className={chip(status === k)} onClick={() => setStatus(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={materials.loading}
          error={materials.error}
          onRetry={materials.reload}
          rows={materials.data || []}
          empty={<EmptyState icon={FiLayers} title="Belum ada bahan baku" text="Tambahkan bahan agar bisa dicatat saat belanja." />}
          columns={[
            {
              key: 'name',
              label: 'Bahan',
              render: (m) => <CellStack title={m.name} sub={m.usedByProducts ? `Dipakai ${m.usedByProducts} produk` : 'Belum dipakai produk'} />,
            },
            { key: 'unit', label: 'Satuan', render: (m) => m.unit },
            { key: 'avgPrice', label: 'Harga rata-rata', align: 'right', render: (m) => (m.avgPrice === null ? <span className="text-subtle">–</span> : `${formatRupiah(m.avgPrice)}/${m.unit}`) },
            { key: 'totalQty', label: 'Total dibeli', align: 'right', render: (m) => `${formatNumber(m.totalQty)} ${m.unit}` },
            { key: 'totalSpending', label: 'Total belanja', align: 'right', render: (m) => <strong>{formatRupiah(m.totalSpending)}</strong> },
            { key: 'isActive', label: 'Status', render: (m) => <Badge tone={m.isActive ? 'success' : 'neutral'}>{m.isActive ? 'Aktif' : 'Nonaktif'}</Badge> },
            {
              key: 'actions',
              label: 'Aksi',
              actions: true,
              render: (m) => (
                <div className="inline-flex gap-1">
                  <button type="button" className={cn(rowBtn, 'text-navy hover:bg-sky-soft')} onClick={() => setEditing(m)} aria-label="Ubah">
                    <FiEdit2 />
                  </button>
                  <button type="button" className={cn(rowBtn, 'text-subtle hover:bg-danger-soft hover:text-danger')} onClick={() => setDeleting(m)} aria-label="Hapus">
                    <FiTrash2 />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>

      {editing && (
        <MaterialForm
          material={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            materials.reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus bahan baku?"
        message={`"${deleting?.name}" akan dihapus. Bahan yang sudah tercatat di belanja atau komposisi produk tidak bisa dihapus – nonaktifkan saja.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function MaterialForm({ material, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(material.id);
  const [form, setForm] = useState({ name: material.name || '', unit: material.unit || '', isActive: material.isActive ?? true });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nama bahan wajib diisi';
    if (!form.unit.trim()) errs.unit = 'Satuan wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      if (isEdit) await materialApi.update(material.id, form);
      else await materialApi.create(form);
      toast.success(isEdit ? 'Bahan baku diperbarui' : 'Bahan baku ditambahkan');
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
      title={isEdit ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="material-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="material-form" onSubmit={submit} noValidate>
        <Field label="Nama Bahan" error={errors.name} htmlFor="mf-name">
          <input className={inputCls} id="mf-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Mis. Usus ayam" />
        </Field>
        <Field label="Satuan" error={errors.unit} hint="Satuan jumlah saat belanja & takaran komposisi" htmlFor="mf-unit">
          <input className={inputCls} id="mf-unit" list="unit-options" value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="kg, liter, butir, ..." />
          <datalist id="unit-options">
            {UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Aktif (muncul di pilihan bahan saat belanja)
        </label>
      </form>
    </Modal>
  );
}
