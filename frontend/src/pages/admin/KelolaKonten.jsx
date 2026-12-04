import { useEffect, useState } from 'react';
import { FiSave, FiPhone, FiClock, FiInfo, FiHelpCircle, FiPlus, FiTrash2, FiEdit2, FiImage, FiUpload, FiX, FiEyeOff } from 'react-icons/fi';
import { contentApi, faqApi, aboutApi } from '../../services';
import { invalidateContent, parseContent } from '../../services/contentService';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { Loader, ErrorState, CardTitle, EmptyState } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Modal, ConfirmDialog } from '../../components/common/Modal';
import { Field } from '../../components/common/Form';
import { isValidPhone, normalizePhone, truncate } from '../../utils/format';
import { readImageFile } from '../../utils/image';
import { assetUrl } from '../../utils/config';
import { btn, cardPad, chip, cn, inputCls } from '../../utils/ui';

const CONTACT_FIELDS = [
  ['whatsapp', 'Nomor WhatsApp admin (untuk checkout)', '6282251004290'],
  ['phone_display', 'Nomor yang ditampilkan', '+62 822-5100-4290'],
  ['instagram', 'Username Instagram (tanpa @)', 'capull3t.smd'],
  ['email', 'Email', 'info@capullet.com'],
  ['maps_name', 'Nama di Google Maps', ''],
  ['maps_url', 'Link Google Maps', 'https://maps.google.com/...'],
];
const TABS = [
  ['toko', 'Info Toko'],
  ['tentang', 'Tentang Kami'],
  ['faq', 'FAQ'],
];

/** Kelola Konten – pengaturan toko (pengaturan_toko), section Tentang Kami (tentang_kami) dan FAQ (faq). */
export default function KelolaKonten() {
  const [tab, setTab] = useState('toko');
  return (
    <>
      <PageHeader crumbs={[{ label: 'Konten' }]} title="Kelola Konten" subtitle="Info yang tampil di Beranda, Tentang Kami, Kontak & footer" />
      <div className="mb-3 flex gap-2" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={chip(tab === k)} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'toko' && <StoreSettings />}
      {tab === 'tentang' && <AboutSections />}
      {tab === 'faq' && <FaqManager />}
    </>
  );
}

/* ---------------- Info toko ---------------- */
function StoreSettings() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => contentApi.get());
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm(parseContent(data));
  }, [data]);

  if (loading && !form) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!form) return null;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const setHour = (i, field, value) => set('hours', form.hours.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isValidPhone(form.whatsapp)) errs.whatsapp = 'Nomor WhatsApp tidak valid';
    if (!form.address?.trim()) errs.address = 'Alamat wajib diisi';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Periksa kembali isian');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...Object.fromEntries([...CONTACT_FIELDS.map(([k]) => k), 'address', 'footer_description'].map((k) => [k, form[k] || ''])),
        whatsapp: normalizePhone(form.whatsapp),
        hours: JSON.stringify(form.hours.filter((h) => h.day.trim())),
      };
      await contentApi.update(payload);
      invalidateContent();
      toast.success('Info toko diperbarui');
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="grid gap-3 pb-20 lg:grid-cols-2 lg:items-start" onSubmit={submit} noValidate>
      <section className={cardPad}>
        <CardTitle icon={FiPhone} title="Kontak & Lokasi" />
        <div className="grid gap-x-3 sm:grid-cols-2">
          {CONTACT_FIELDS.map(([key, label, ph]) => (
            <Field key={key} label={label} error={errors[key]} htmlFor={`ct-${key}`}>
              <input className={inputCls} id={`ct-${key}`} value={form[key] || ''} onChange={(e) => set(key, e.target.value)} placeholder={ph} />
            </Field>
          ))}
        </div>
        <Field label="Alamat" error={errors.address} htmlFor="ct-address">
          <textarea className={inputCls} id="ct-address" rows={2} value={form.address || ''} onChange={(e) => set('address', e.target.value)} />
        </Field>
        <Field label="Deskripsi singkat (footer)" htmlFor="ct-footer">
          <textarea className={inputCls} id="ct-footer" rows={2} value={form.footer_description || ''} onChange={(e) => set('footer_description', e.target.value)} />
        </Field>
      </section>

      <section className={cardPad}>
        <CardTitle
          icon={FiClock}
          title="Jam Operasional"
          action={
            <button type="button" className={btn('soft', 'sm')} onClick={() => set('hours', [...form.hours, { day: '', time: '', open: true }])}>
              <FiPlus /> Baris
            </button>
          }
        />
        <div className="flex flex-col gap-2">
          {form.hours.map((h, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-2">
              <input className={inputCls} value={h.day} onChange={(e) => setHour(i, 'day', e.target.value)} placeholder="Hari" aria-label="Hari" />
              <input className={inputCls} value={h.time} onChange={(e) => setHour(i, 'time', e.target.value)} placeholder="08.00 – 17.00" aria-label="Jam" />
              <label className="flex items-center gap-1.5 text-[11px]">
                <input type="checkbox" className="size-4 accent-navy" checked={h.open} onChange={(e) => setHour(i, 'open', e.target.checked)} /> Buka
              </label>
              <RemoveBtn onClick={() => set('hours', form.hours.filter((_, idx) => idx !== i))} />
            </div>
          ))}
        </div>
      </section>

      <SaveBar saving={saving} label="Simpan Info Toko" />
    </form>
  );
}

/* ---------------- Tentang Kami ---------------- */
function AboutSections() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => aboutApi.list());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await aboutApi.remove(deleting.id);
      invalidateContent();
      toast.success('Section dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <section className={cardPad}>
      <CardTitle
        icon={FiInfo}
        title="Section Tentang Kami"
        subtitle="Urutan pertama tampil sebagai kisah utama, berikutnya sebagai kartu (mis. Visi, Misi)"
        action={
          <button type="button" className={btn('dark', 'sm')} onClick={() => setEditing({})}>
            <FiPlus /> Section
          </button>
        }
      />
      {data.length === 0 ? (
        <EmptyState icon={FiInfo} title="Belum ada section" text="Halaman Tentang Kami memakai teks bawaan sampai section ditambahkan." />
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((sec) => (
            <article key={sec.id} className={cn('flex items-start gap-3 rounded-xl border border-line-3 p-3', !sec.isActive && 'opacity-60')}>
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-xs font-extrabold text-link">{sec.order}</span>
              {sec.image && <img src={assetUrl(sec.image)} alt="" className="size-12 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold">
                  {sec.title || '(tanpa judul)'} {!sec.isActive && <FiEyeOff className="text-subtle" aria-label="Nonaktif" />}
                </h3>
                <p className="text-[11px] text-muted">{truncate(sec.content, 160)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn onClick={() => setEditing(sec)} label="Ubah">
                  <FiEdit2 />
                </IconBtn>
                <IconBtn danger onClick={() => setDeleting(sec)} label="Hapus">
                  <FiTrash2 />
                </IconBtn>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <SectionForm
          section={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            invalidateContent();
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus section?"
        message={`Section "${deleting?.title || ''}" akan dihapus dari halaman Tentang Kami.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function SectionForm({ section, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(section.id);
  const [form, setForm] = useState({ title: section.title || '', content: section.content || '', order: section.order || '', isActive: section.isActive ?? true, image: section.image || null });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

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
    if (form.content.trim().length < 5) return setErrors({ content: 'Isi minimal 5 karakter' });
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (isEdit) await aboutApi.update(section.id, payload);
      else await aboutApi.create(payload);
      toast.success(isEdit ? 'Section diperbarui' : 'Section ditambahkan');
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
    <Modal open size="lg" title={isEdit ? 'Edit Section' : 'Tambah Section'} onClose={onClose} footer={<FormFooter form="section-form" saving={saving} onClose={onClose} />}>
      <form id="section-form" onSubmit={submit} noValidate>
        <div className="grid gap-x-3 sm:grid-cols-[1fr_110px]">
          <Field label="Judul" error={errors.title} htmlFor="sec-title">
            <input className={inputCls} id="sec-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Mis. Visi" />
          </Field>
          <Field label="Urutan" hint="Kosong = paling akhir" htmlFor="sec-order">
            <input className={inputCls} id="sec-order" type="number" min="0" value={form.order} onChange={(e) => set('order', e.target.value)} />
          </Field>
        </div>
        <Field label="Isi" error={errors.content} hint="Pisahkan paragraf dengan baris kosong" htmlFor="sec-content">
          <textarea className={inputCls} id="sec-content" rows={6} value={form.content} onChange={(e) => set('content', e.target.value)} />
        </Field>
        <ImagePicker value={form.image} onPick={onImage} onClear={() => set('image', null)} />
        <label className="mt-2 flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Tampilkan di halaman Tentang Kami
        </label>
      </form>
    </Modal>
  );
}

/* ---------------- FAQ ---------------- */
function FaqManager() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => faqApi.list());
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const handleDelete = async () => {
    try {
      await faqApi.remove(deleting.id);
      invalidateContent();
      toast.success('FAQ dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  if (loading && !data) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  return (
    <section className={cardPad}>
      <CardTitle
        icon={FiHelpCircle}
        title="Pertanyaan yang Sering Diajukan"
        subtitle="Tampil di Beranda & halaman Kontak"
        action={
          <button type="button" className={btn('dark', 'sm')} onClick={() => setEditing({})}>
            <FiPlus /> Pertanyaan
          </button>
        }
      />
      {data.length === 0 ? (
        <EmptyState icon={FiHelpCircle} title="Belum ada FAQ" />
      ) : (
        <div className="flex flex-col gap-2">
          {data.map((f) => (
            <article key={f.id} className={cn('flex items-start gap-3 rounded-xl border border-line-3 p-3', !f.isActive && 'opacity-60')}>
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-xs font-extrabold text-link">{f.order}</span>
              <div className="min-w-0 flex-1">
                <h3 className="flex items-center gap-1.5 text-[13px] font-bold">
                  {f.question} {!f.isActive && <FiEyeOff className="shrink-0 text-subtle" aria-label="Nonaktif" />}
                </h3>
                <p className="text-[11px] text-muted">{truncate(f.answer, 180)}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <IconBtn onClick={() => setEditing(f)} label="Ubah">
                  <FiEdit2 />
                </IconBtn>
                <IconBtn danger onClick={() => setDeleting(f)} label="Hapus">
                  <FiTrash2 />
                </IconBtn>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <FaqForm
          faq={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            invalidateContent();
            reload();
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus FAQ?"
        message={`"${deleting?.question}" akan dihapus.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function FaqForm({ faq, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(faq.id);
  const [form, setForm] = useState({ question: faq.question || '', answer: faq.answer || '', order: faq.order || '', isActive: faq.isActive ?? true });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.question.trim().length < 5) errs.question = 'Pertanyaan minimal 5 karakter';
    if (form.answer.trim().length < 5) errs.answer = 'Jawaban minimal 5 karakter';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (isEdit) await faqApi.update(faq.id, payload);
      else await faqApi.create(payload);
      toast.success(isEdit ? 'FAQ diperbarui' : 'FAQ ditambahkan');
      onSaved();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title={isEdit ? 'Edit FAQ' : 'Tambah FAQ'} onClose={onClose} footer={<FormFooter form="faq-form" saving={saving} onClose={onClose} />}>
      <form id="faq-form" onSubmit={submit} noValidate>
        <Field label="Pertanyaan" error={errors.question} htmlFor="faq-q">
          <input className={inputCls} id="faq-q" value={form.question} onChange={(e) => set('question', e.target.value)} />
        </Field>
        <Field label="Jawaban" error={errors.answer} htmlFor="faq-a">
          <textarea className={inputCls} id="faq-a" rows={4} value={form.answer} onChange={(e) => set('answer', e.target.value)} />
        </Field>
        <Field label="Urutan" hint="Kosong = paling akhir" htmlFor="faq-order">
          <input className={inputCls} id="faq-order" type="number" min="0" value={form.order} onChange={(e) => set('order', e.target.value)} />
        </Field>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs">
          <input type="checkbox" className="size-[18px] accent-navy" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} />
          Tampilkan di website
        </label>
      </form>
    </Modal>
  );
}

/* ---------------- komponen kecil ---------------- */
const RemoveBtn = ({ onClick }) => (
  <button type="button" className="grid size-9 shrink-0 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger" onClick={onClick} aria-label="Hapus baris">
    <FiTrash2 />
  </button>
);

const IconBtn = ({ onClick, label, danger, children }) => (
  <button
    type="button"
    className={cn('grid size-9 place-items-center rounded-full border-0 bg-transparent text-[16px]', danger ? 'text-subtle hover:bg-danger-soft hover:text-danger' : 'text-navy hover:bg-sky-soft')}
    onClick={onClick}
    aria-label={label}
  >
    {children}
  </button>
);

const FormFooter = ({ form, saving, onClose }) => (
  <>
    <button type="button" className={btn('soft')} onClick={onClose}>
      Batal
    </button>
    <button type="submit" form={form} className={btn('dark')} disabled={saving}>
      {saving ? 'Menyimpan…' : 'Simpan'}
    </button>
  </>
);

const SaveBar = ({ saving, label }) => (
  <div className="fixed inset-x-0 bottom-0 z-[120] flex justify-end gap-2.5 border-t border-line bg-bg/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm lg:left-[260px] lg:pr-7">
    <button type="submit" className={btn('dark', 'lg', 'w-full lg:w-auto lg:min-w-48')} disabled={saving}>
      <FiSave /> {saving ? 'Menyimpan…' : label}
    </button>
  </div>
);

function ImagePicker({ value, onPick, onClear }) {
  return (
    <Field label="Gambar" hint="Opsional">
      <div className="flex items-center gap-3">
        {value ? (
          <img src={assetUrl(value)} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-bg text-xl text-subtle">
            <FiImage />
          </span>
        )}
        <label className={btn('soft', 'sm', 'cursor-pointer')}>
          <FiUpload /> {value ? 'Ganti' : 'Pilih gambar'}
          <input type="file" accept="image/*" hidden onChange={onPick} />
        </label>
        {value && (
          <button type="button" className={btn('soft', 'sm')} onClick={onClear}>
            <FiX /> Hapus
          </button>
        )}
      </div>
    </Field>
  );
}
