import { useState } from 'react';
import { Modal } from '../common/Modal';
import { Field, StarInput } from '../common/Form';
import { reviewApi } from '../../services';
import { useToast } from '../common/ToastContext';
import { btn, inputCls } from '../../utils/ui';

const EMPTY = { name: '', profile: '', rating: 0, comment: '' };

/** Use case: Buat Ulasan – modal "Tulis ulasan" di beranda. Ulasan berlaku untuk toko (tabel testimoni). */
export default function ReviewModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Isi nama kamu';
    if (!form.rating) errs.rating = 'Ketuk bintang untuk memberi nilai';
    if (form.comment.trim().length < 5) errs.comment = 'Ulasan minimal 5 huruf';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await reviewApi.create({ name: form.name, profile: form.profile, rating: form.rating, comment: form.comment });
      toast.success('Ulasan terkirim. Terima kasih!');
      setForm(EMPTY);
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
      title="Tulis ulasan"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={btn('soft')} onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="review-form" className={btn('dark')} disabled={saving}>
            {saving ? 'Mengirim…' : 'Kirim ulasan'}
          </button>
        </>
      }
    >
      <form id="review-form" onSubmit={submit} noValidate>
        <Field label="Rating" required error={errors.rating}>
          <StarInput value={form.rating} onChange={(v) => set('rating', v)} />
        </Field>
        <Field label="Nama" required error={errors.name} htmlFor="rv-name">
          <input className={inputCls} id="rv-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama kamu" maxLength={100} />
        </Field>
        <Field label="Status (opsional)" hint="Mis. Pelanggan setia" error={errors.profile} htmlFor="rv-profile">
          <input className={inputCls} id="rv-profile" value={form.profile} onChange={(e) => set('profile', e.target.value)} maxLength={100} />
        </Field>
        <Field label="Ulasan" required error={errors.comment} htmlFor="rv-comment" hint={`${form.comment.length}/500`}>
          <textarea
            className={inputCls}
            id="rv-comment"
            rows={4}
            value={form.comment}
            onChange={(e) => set('comment', e.target.value)}
            placeholder="Gimana rasa dan kemasannya?"
            maxLength={500}
          />
        </Field>
      </form>
    </Modal>
  );
}
