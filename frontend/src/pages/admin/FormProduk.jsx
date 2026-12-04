import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FiUpload, FiImage, FiX, FiCornerUpLeft, FiSave, FiLayers, FiPlus, FiTrash2 } from 'react-icons/fi';
import { productApi, categoryApi, materialApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { Field } from '../../components/common/Form';
import { readImageFile } from '../../utils/image';
import { formatRupiah } from '../../utils/format';
import { assetUrl } from '../../utils/config';
import { btn, cardPad, cn, inputCls, optionCard, radioDot, selectCls } from '../../utils/ui';

function YesNo({ name, value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup">
      {[
        [true, 'Ya'],
        [false, 'Tidak'],
      ].map(([v, l]) => (
        <label key={l} className={optionCard(value === v, true)}>
          <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} />
          <span className={radioDot(value === v)} />
          <strong className="text-[12.5px]">{l}</strong>
        </label>
      ))}
    </div>
  );
}

const EMPTY = {
  name: '',
  mainIngredients: '',
  description: '',
  descriptionByAi: false,
  price: '',
  stock: '',
  categoryId: '',
  image: null,
  isBestSeller: false,
  isActive: true,
  canFry: false,
  fryPrice: '',
  composition: [],
};

/** Use case: Manajemen Produk – halaman Tambah / Edit Produk (A10 & A11 di Figma) + komposisi bahan. */
export default function FormProduk() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const categories = useFetch(() => categoryApi.list());
  const materials = useFetch(() => materialApi.list());
  const product = useFetch(() => (isEdit ? productApi.get(id) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState(EMPTY);
  const [fileName, setFileName] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product.data) {
      const p = product.data;
      setForm({
        name: p.name,
        mainIngredients: p.mainIngredients || '',
        description: p.description,
        descriptionByAi: p.descriptionByAi,
        price: p.price,
        stock: p.stock,
        categoryId: p.categoryId,
        image: p.image,
        isBestSeller: p.isBestSeller,
        isActive: p.isActive,
        canFry: p.canFry,
        fryPrice: p.fryPrice || '',
        composition: (p.composition || []).map((c) => ({ materialId: String(c.materialId), amount: c.amount })),
      });
      setFileName(p.image ? p.image.split('/').pop().slice(0, 40) : '');
    }
  }, [product.data]);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    try {
      const dataUrl = await readImageFile(file);
      if (dataUrl) {
        set('image', dataUrl);
        setFileName(file.name);
      }
    } catch (err) {
      toast.error(err.message);
    }
    e.target.value = '';
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nama produk wajib diisi';
    if (!form.categoryId) errs.categoryId = 'Pilih kategori';
    if (!(Number(form.price) > 0)) errs.price = 'Harga harus lebih dari 0';
    if (form.stock === '' || Number(form.stock) < 0) errs.stock = 'Stok tidak boleh kosong/negatif';
    if (form.canFry && !(Number(form.fryPrice) >= 0 && form.fryPrice !== '')) errs.fryPrice = 'Isi harga tambahan goreng';
    const comp = form.composition.filter((c) => c.materialId);
    if (comp.some((c) => !(Number(c.amount) > 0))) errs.composition = 'Takaran per porsi harus lebih dari 0';
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast.error('Periksa kembali data produk');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        categoryId: Number(form.categoryId),
        fryPrice: Number(form.fryPrice) || 0,
        composition: form.composition.filter((c) => c.materialId).map((c) => ({ materialId: Number(c.materialId), amount: Number(c.amount) })),
      };
      if (isEdit) await productApi.update(id, payload);
      else await productApi.create(payload);
      toast.success(isEdit ? 'Produk berhasil diperbarui' : 'Produk berhasil ditambahkan');
      navigate('/admin/produk');
    } catch (err) {
      setErrors(err.errors || {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (isEdit && product.loading) return <Loader />;
  if (isEdit && product.error) return <ErrorState error={product.error} onRetry={product.reload} />;

  return (
    <>
      <PageHeader
        back="/admin/produk"
        crumbs={[{ label: 'Produk', to: '/admin/produk' }, { label: isEdit ? 'Edit' : 'Tambah' }]}
        title={isEdit ? 'Edit Produk' : 'Tambah Produk'}
        subtitle={isEdit ? 'Perbarui data produk' : 'Lengkapi data produk baru'}
      />

      <form className="flex flex-col gap-3 pb-20 lg:grid lg:grid-cols-[340px_1fr] lg:items-start lg:gap-4" onSubmit={submit} noValidate>
        <div className={cardPad}>
          <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-card border-2 border-dashed border-line-2 bg-bg">
            {form.image ? (
              <>
                <img src={assetUrl(form.image)} alt="Pratinjau produk" className="size-full object-cover" />
                <button
                  type="button"
                  className="absolute top-2 right-2 grid size-[30px] place-items-center rounded-full border-0 bg-black/55 text-white"
                  onClick={() => {
                    set('image', null);
                    setFileName('');
                  }}
                  aria-label="Hapus gambar"
                >
                  <FiX />
                </button>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-subtle">
                <FiImage className="text-3xl" />
                <span>Belum ada gambar</span>
              </div>
            )}
          </div>
          <Field label="Gambar Produk">
            <label className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border border-line-2 p-[5px] text-xs text-subtle">
              <span className={btn('soft', 'md', 'h-[34px] rounded-[9px]')}>
                <FiUpload /> Pilih File
              </span>
              <span className="truncate">{fileName || 'Tidak ada file yang dipilih'}</span>
              <input type="file" accept="image/*" hidden onChange={onImage} />
            </label>
          </Field>
        </div>

        <div className={cn(cardPad, 'lg:row-span-2')}>
          <Field label="Nama Produk" error={errors.name} htmlFor="pf-name">
            <input className={inputCls} id="pf-name" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Masukkan nama produk" maxLength={200} />
          </Field>
          <Field label="Bahan Utama" error={errors.mainIngredients} hint="Teks singkat untuk Generator Deskripsi (Gen AI), mis. “Usus ayam, bumbu mustofa”" htmlFor="pf-main">
            <input className={inputCls} id="pf-main" value={form.mainIngredients} onChange={(e) => set('mainIngredients', e.target.value)} placeholder="Bahan utama produk" maxLength={255} />
          </Field>
          <Field label="Deskripsi Produk" htmlFor="pf-desc">
            <textarea
              className={inputCls}
              id="pf-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value, descriptionByAi: false }))}
              placeholder="Deskripsi singkat"
              maxLength={1000}
            />
          </Field>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field label="Harga" error={errors.price} htmlFor="pf-price">
              <input className={inputCls} id="pf-price" type="number" min="0" step="500" inputMode="numeric" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="Rp 23.000" />
            </Field>
            <Field label="Stok" error={errors.stock} htmlFor="pf-stock">
              <input className={inputCls} id="pf-stock" type="number" min="0" inputMode="numeric" value={form.stock} onChange={(e) => set('stock', e.target.value)} placeholder="100" />
            </Field>
          </div>
          <Field label="Kategori" error={errors.categoryId} htmlFor="pf-cat">
            <select className={selectCls} id="pf-cat" value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)}>
              <option value="">Pilih Kategori</option>
              {(categories.data || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Best Seller">
            <YesNo name="bestseller" value={form.isBestSeller} onChange={(v) => set('isBestSeller', v)} />
          </Field>
          <Field label="Produk Tersedia" hint="Pilih “Tidak” untuk menyembunyikan produk dari katalog.">
            <YesNo name="active" value={form.isActive} onChange={(v) => set('isActive', v)} />
          </Field>
          <Field label="Bisa digoreng (Khusus Risol)">
            <YesNo name="canfry" value={form.canFry} onChange={(v) => set('canFry', v)} />
          </Field>
          {form.canFry && (
            <Field label="Harga Tambahan Goreng" error={errors.fryPrice} htmlFor="pf-fry">
              <input className={inputCls} id="pf-fry" type="number" min="0" step="500" inputMode="numeric" value={form.fryPrice} onChange={(e) => set('fryPrice', e.target.value)} placeholder="Contoh: 3000" />
            </Field>
          )}
        </div>

        <CompositionEditor
          rows={form.composition}
          onChange={(v) => set('composition', v)}
          materials={materials.data || []}
          price={Number(form.price) || 0}
          error={errors.composition}
        />

        <div className="fixed inset-x-0 bottom-0 z-[120] flex gap-2.5 border-t border-line bg-bg/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-sm lg:left-[260px] lg:justify-end lg:pr-7">
          <button type="button" className={btn('soft', 'lg', 'flex-1 lg:min-w-40 lg:flex-none')} onClick={() => navigate('/admin/produk')}>
            <FiCornerUpLeft /> Kembali
          </button>
          <button type="submit" className={btn('dark', 'lg', 'flex-[1.6] lg:min-w-40 lg:flex-none')} disabled={saving}>
            <FiSave /> {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </>
  );
}

/** Komposisi bahan (tabel komposisi_produk): takaran bahan untuk 1 porsi produk terjual. */
function CompositionEditor({ rows, onChange, materials, price, error }) {
  const map = Object.fromEntries(materials.map((m) => [String(m.id), m]));
  const used = new Set(rows.map((r) => r.materialId));
  const setRow = (i, patch) => onChange(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const cost = rows.reduce((s, r) => s + (Number(r.amount) || 0) * (map[r.materialId]?.avgPrice || 0), 0);
  const missingPrice = rows.some((r) => r.materialId && map[r.materialId] && map[r.materialId].avgPrice === null);

  return (
    <div className={cn(cardPad, 'lg:col-start-1 lg:row-start-2')}>
      <CardTitle icon={FiLayers} title="Komposisi Bahan" subtitle="Takaran bahan untuk 1 porsi – dipakai menghitung estimasi biaya & laba" />
      <div className="flex flex-col gap-2">
        {rows.map((r, i) => {
          const m = map[r.materialId];
          return (
            <div key={i} className="grid grid-cols-[1fr_92px_36px] items-center gap-2">
              <select className={selectCls} value={r.materialId} onChange={(e) => setRow(i, { materialId: e.target.value })} aria-label="Bahan baku">
                <option value="">— Pilih bahan —</option>
                {materials
                  .filter((x) => x.isActive || String(x.id) === r.materialId)
                  .map((x) => (
                    <option key={x.id} value={x.id} disabled={used.has(String(x.id)) && String(x.id) !== r.materialId}>
                      {x.name}
                    </option>
                  ))}
              </select>
              <div className="relative">
                <input
                  className={cn(inputCls, 'pr-9')}
                  type="number"
                  min="0"
                  step="0.0001"
                  value={r.amount}
                  onChange={(e) => setRow(i, { amount: e.target.value })}
                  placeholder="0"
                  aria-label="Takaran per porsi"
                />
                <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[10px] text-subtle">{m?.unit || ''}</span>
              </div>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger"
                onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
                aria-label="Hapus bahan"
              >
                <FiTrash2 />
              </button>
            </div>
          );
        })}
        {error && <p className="text-[11px] text-danger">{error}</p>}
        <button type="button" className={btn('soft', 'sm', 'self-start')} onClick={() => onChange([...rows, { materialId: '', amount: '' }])}>
          <FiPlus /> Tambah bahan
        </button>
      </div>
      {rows.some((r) => r.materialId) && (
        <div className="mt-3 rounded-xl bg-bg p-3 text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-muted">Estimasi biaya bahan / porsi</span>
            <strong>{formatRupiah(Math.round(cost))}</strong>
          </div>
          {price > 0 && (
            <div className="mt-1 flex justify-between gap-3">
              <span className="text-muted">Estimasi laba kotor / porsi</span>
              <strong className={price - cost >= 0 ? 'text-success' : 'text-danger'}>{formatRupiah(Math.round(price - cost))}</strong>
            </div>
          )}
          {missingPrice && <p className="mt-1.5 text-[10.5px] text-subtle">Bahan yang belum pernah dibeli belum punya harga, jadi belum ikut dihitung.</p>}
        </div>
      )}
    </div>
  );
}
