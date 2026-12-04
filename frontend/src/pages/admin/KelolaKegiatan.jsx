import { useState } from 'react';
import { FiPlus, FiEdit2, FiTrash2, FiCalendar, FiMapPin, FiUpload, FiImage, FiX } from 'react-icons/fi';
import { activityApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { formatDate, toDateKey } from '../../utils/format';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import { adminTools, btn, chip, cn, inputCls, itemBtn, itemCard, listGrid, selectCls, tag } from '../../utils/ui';

const CATEGORIES = ['Event', 'Bazar Rutin'];

/** Kelola Kegiatan – konten halaman publik "Kegiatan Kami" (event & bazar). */
export default function KelolaKegiatan() {
  const toast = useToast();
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, error, reload } = useFetch(() => activityApi.list(filter ? { category: filter } : {}), [filter]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = (data || []).filter((a) => `${a.title} ${a.location} ${a.description}`.toLowerCase().includes(search.toLowerCase()));

  const handleDelete = async () => {
    try {
      await activityApi.remove(deleting.id);
      toast.success('Kegiatan dihapus');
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
        crumbs={[{ label: 'Kegiatan' }]}
        title="Kelola Kegiatan"
        subtitle="Event & bazar yang tampil di halaman Kegiatan Kami"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => setEditing({})}>
            <FiPlus /> Tambah
          </button>
        }
      />
      <div className={adminTools}>
        <div className="lg:w-[380px]">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari kegiatan..." />
        </div>
        <div className="flex gap-2">
          {['', ...CATEGORIES].map((c) => (
            <button key={c || 'all'} type="button" className={chip(filter === c)} onClick={() => setFilter(c)}>
              {c || 'Semua'}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : rows.length === 0 ? (
        <EmptyState icon={FiCalendar} title="Belum ada kegiatan" text="Tambahkan event atau bazar yang diikuti Capullet." />
      ) : (
        <div className={listGrid}>
          {rows.map((a) => (
            <article key={a.id} className={itemCard}>
              <div className="relative h-32 overflow-hidden rounded-[10px] bg-sky-soft">
                {a.image ? <img src={assetUrl(a.image)} alt={a.title} className="size-full object-cover" /> : <span className="grid size-full place-items-center text-3xl text-sky"><FiImage /></span>}
                <span className={cn(tag, 'absolute top-2 left-2')}>{a.badge || a.category}</span>
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-[13px] font-bold">{a.title}</h3>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <FiMapPin /> {a.location || '–'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FiCalendar /> {a.date ? formatDate(a.date) : 'Tanpa tanggal'}
                  </span>
                  <span className="font-semibold text-link">{a.category}</span>
                  {!a.isActive && <span className="font-semibold text-danger">Nonaktif</span>}
                </div>
                <p className="line-clamp-2 text-[11px] text-muted">{a.description}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" className={itemBtn('soft')} onClick={() => setEditing(a)}>
                  <FiEdit2 /> Edit
                </button>
                <button type="button" className={itemBtn('dangerSoft')} onClick={() => setDeleting(a)}>
                  <FiTrash2 /> Hapus
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <ActivityForm
          activity={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus kegiatan?"
        message={`"${deleting?.title}" akan dihapus dari halaman Kegiatan Kami.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function ActivityForm({ activity, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(activity.id);
  const [form, setForm] = useState({
    title: activity.title || '',
    category: activity.category || 'Event',
    badge: activity.badge || '',
    location: activity.location || '',
    date: activity.id ? activity.date || '' : toDateKey(),
    isActive: activity.isActive ?? true,
    description: activity.description || '',
    image: activity.image || null,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onImage = async (e) => {
    try {
      const dataUrl = await readImageFile(e.target.files?.[0], 1200);
      if (dataUrl) set('image', dataUrl);
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Judul kegiatan wajib diisi';
    if (form.description.trim().length < 10) errs.description = 'Deskripsi minimal 10 karakter';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { ...form, badge: form.badge.trim() || form.category };
      if (isEdit) await activityApi.update(activity.id, payload);
      else await activityApi.create(payload);
      toast.success(isEdit ? 'Kegiatan diperbarui' : 'Kegiatan ditambahkan');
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
      title={isEdit ? 'Edit Kegiatan' : 'Tambah Kegiatan'}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="activity-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </>
      }
    >
      <form id="activity-form" onSubmit={submit} noValidate className="grid gap-x-4 sm:grid-cols-[220px_1fr]">
        <div>
          <div className="relative mb-2 aspect-[16/10] overflow-hidden rounded-card border-2 border-dashed border-line-2 bg-bg">
            {form.image ? (
              <>
                <img src={assetUrl(form.image)} alt="Pratinjau" className="size-full object-cover" />
                <button type="button" className="absolute top-2 right-2 grid size-[30px] place-items-center rounded-full border-0 bg-black/55 text-white" onClick={() => set('image', null)} aria-label="Hapus gambar">
                  <FiX />
                </button>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-subtle">
                <FiImage className="text-3xl" />
                Belum ada gambar
              </div>
            )}
          </div>
          <label className={btn('soft', 'sm', 'mb-3 w-full cursor-pointer')}>
            <FiUpload /> {form.image ? 'Ganti gambar' : 'Pilih gambar'}
            <input type="file" accept="image/*" hidden onChange={onImage} />
          </label>
        </div>
        <div>
          <Field label="Judul Kegiatan" error={errors.title} htmlFor="ac-title">
            <input className={inputCls} id="ac-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Mis. Pojok UMKM" />
          </Field>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field label="Kategori" htmlFor="ac-cat">
              <select className={selectCls} id="ac-cat" value={form.category} onChange={(e) => set('category', e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Label kartu" hint="Mis. Event, Akhir Pekan" htmlFor="ac-badge">
              <input className={inputCls} id="ac-badge" value={form.badge} onChange={(e) => set('badge', e.target.value)} placeholder={form.category} />
            </Field>
            <Field label="Lokasi" htmlFor="ac-loc">
              <input className={inputCls} id="ac-loc" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="Mis. GOR Segiri" />
            </Field>
            <Field label="Tanggal" hint="Opsional" error={errors.date} htmlFor="ac-date">
              <input className={inputCls} id="ac-date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
            </Field>
          </div>
          <Field label="Deskripsi" error={errors.description} htmlFor="ac-desc">
            <textarea className={inputCls} id="ac-desc" rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs">
            <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
            Tampilkan di halaman Kegiatan Kami
          </label>
        </div>
      </form>
    </Modal>
  );
}
