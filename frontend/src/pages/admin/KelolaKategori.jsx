import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiBox, FiTag, FiImage, FiUpload, FiX } from 'react-icons/fi';
import { categoryApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState, Badge } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import { adminTools, btn, inputCls, itemBtn, itemCard, listGrid } from '../../utils/ui';

/** Use case: Kelola Kategori */
export default function KelolaKategori() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => categoryApi.list());
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = (data || []).filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async () => {
    try {
      await categoryApi.remove(deleting.id);
      toast.success('Kategori dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Kategori' }]}
        title="Manajemen Kategori"
        subtitle="Kategori produk Capullet"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah
          </button>
        }
      />
      <div className={adminTools}>
        <SearchBox value={search} onChange={setSearch} placeholder="Cari Kategori..." />
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState icon={FiTag} title="Kategori tidak ditemukan" text="Tambahkan kategori baru atau ubah kata kunci." />
      ) : (
        <div className={listGrid}>
          {rows.map((c, i) => (
            <article key={c.id} className={itemCard}>
              <div className="flex items-start gap-2.5">
                {c.image ? (
                  <img src={assetUrl(c.image)} alt="" className="size-9 shrink-0 rounded-[10px] object-cover" />
                ) : (
                  <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-sky-soft text-[15px] font-extrabold text-link">{i + 1}</span>
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[13px] font-bold">{c.name}</h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-line-3 px-2 py-0.5 text-[9.5px] font-bold whitespace-nowrap">
                      <FiBox /> {c.productCount} produk
                    </span>
                  </div>
                  <p className="text-[10.5px] text-muted">{c.description || '–'}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px]">
                    <span>
                      <span className="text-subtle">Slug:</span> <strong>{c.slug}</strong>
                    </span>
                    {!c.isActive && <Badge tone="neutral">Nonaktif</Badge>}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="button" className={itemBtn('soft')} onClick={() => setEditing(c)}>
                  <FiEdit2 /> Edit
                </button>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(c)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <CategoryForm
          category={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus kategori?"
        message={
          deleting?.productCount
            ? `Kategori "${deleting?.name}" masih memiliki ${deleting.productCount} produk. Pindahkan produknya atau nonaktifkan kategori ini.`
            : `Kategori "${deleting?.name}" akan dihapus permanen.`
        }
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(category.id);
  const [form, setForm] = useState({ name: category.name || '', description: category.description || '', isActive: category.isActive ?? true, image: category.image || null });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const slug = form.name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  const onImage = async (e) => {
    try {
      const dataUrl = await readImageFile(e.target.files?.[0], 800);
      if (dataUrl) setForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Nama kategori wajib diisi' });
    setSaving(true);
    try {
      if (isEdit) await categoryApi.update(category.id, form);
      else await categoryApi.create(form);
      toast.success(isEdit ? 'Kategori diperbarui' : 'Kategori ditambahkan');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
    return undefined;
  };

  return (
    <Modal
      open
      title={isEdit ? 'Edit Kategori' : 'Tambah Kategori'}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="category-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} noValidate>
        <Field label="Nama Kategori" error={errors.name} htmlFor="cat-name" hint={slug ? `Slug: ${slug}` : undefined}>
          <input className={inputCls} id="cat-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mis. Keripik" maxLength={100} autoFocus />
        </Field>
        <Field label="Deskripsi" htmlFor="cat-desc">
          <textarea className={inputCls} id="cat-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi singkat kategori" maxLength={500} />
        </Field>
        <Field label="Gambar" hint="Tampil di bagian Katalog Kami pada Beranda">
          <div className="flex items-center gap-3">
            {form.image ? (
              <img src={assetUrl(form.image)} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-bg text-xl text-subtle">
                <FiImage />
              </span>
            )}
            <label className={btn('soft', 'sm', 'cursor-pointer')}>
              <FiUpload /> {form.image ? 'Ganti' : 'Pilih gambar'}
              <input type="file" accept="image/*" hidden onChange={onImage} />
            </label>
            {form.image && (
              <button type="button" className={btn('soft', 'sm')} onClick={() => setForm({ ...form, image: null })}>
                <FiX /> Hapus
              </button>
            )}
          </div>
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          Aktif (tampil di katalog pelanggan)
        </label>
      </form>
    </Modal>
  );
}
