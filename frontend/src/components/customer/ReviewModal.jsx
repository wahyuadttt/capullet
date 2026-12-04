import { useState } from 'react';
import { Modal } from '../common/Modal';
import { Field, StarInput } from '../common/Form';
import { reviewApi, productApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../common/ToastContext';
import { btn, inputCls, selectCls } from '../../utils/ui';

/**
 * Use case: Buat Ulasan – modal "Beri Ulasan" di beranda.
 * Jika `productId` diberikan, pilihan produk disembunyikan (dipakai di halaman detail).
 */
export default function ReviewModal({ open, onClose, onCreated, productId }) {
  const toast = useToast();
  const products = useFetch(() => (open && !productId ? productApi.list({ sort: 'name_asc' }) : Promise.resolve(null)), [open, productId]);
  const [form, setForm] = useState({ name: '', profile: '', productId: '', rating: 0, comment: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const target = productId || form.productId;
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nama wajib diisi';
    if (!form.rating) errs.rating = 'Pilih rating bintang';
    if (form.comment.trim().length < 5) errs.comment = 'Tulis ulasan minimal 5 karakter';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await reviewApi.create(target || null, { name: form.name, profile: form.profile, rating: form.rating, comment: form.comment });
      toast.success('Terima kasih! Ulasan Anda sudah terkirim.');
      setForm({ name: '', profile: '', productId: '', rating: 0, comment: '' });
      onCreated?.();
      onClose();
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Beri Ulasan"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="review-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Mengirim…' : 'Kirim Ulasan'}
          </button>
        </>
      }
    >
      <form id="review-form" onSubmit={submit} noValidate>
        <Field label="Rating" required error={errors.rating}>
          <StarInput value={form.rating} onChange={(v) => set('rating', v)} />
        </Field>
        <Field label="Nama Anda" required error={errors.name} htmlFor="rv-name">
          <input className={inputCls} id="rv-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Masukkan nama Anda" maxLength={100} />
        </Field>
        <Field label="Keterangan" hint="Opsional, mis. Pelanggan setia, Mahasiswa" error={errors.profile} htmlFor="rv-profile">
          <input className={inputCls} id="rv-profile" value={form.profile} onChange={(e) => set('profile', e.target.value)} maxLength={100} />
        </Field>
        {!productId && (
          <Field label="Produk" hint="Kosongkan untuk ulasan umum tentang Capullet" error={errors.productId} htmlFor="rv-product">
            <select className={selectCls} id="rv-product" value={form.productId} onChange={(e) => set('productId', e.target.value)}>
              <option value="">Ulasan umum (semua produk)</option>
              {(products.data || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Ulasan" required error={errors.comment} htmlFor="rv-comment" hint={`${form.comment.length}/500`}>
          <textarea
            className={inputCls}
            id="rv-comment"
            rows={4}
            value={form.comment}
            onChange={(e) => set('comment', e.target.value)}
            placeholder="Bagaimana rasa, kemasan, dan pelayanannya?"
            maxLength={500}
          />
        </Field>
      </form>
    </Modal>
  );
}
