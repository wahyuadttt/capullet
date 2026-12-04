import { useState } from 'react';
import { FiTrash2, FiMessageSquare, FiStar, FiSmile, FiMeh, FiFrown, FiPieChart, FiEye, FiEyeOff, FiCpu } from 'react-icons/fi';
import { reviewApi, productApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, CardTitle, Badge } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { PageHeader } from '../../components/admin/PageHeader';
import { ConfirmDialog } from '../../components/common/Modal';
import { StarRating } from '../../components/common/Form';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import StatusBreakdown from '../../components/admin/StatusBreakdown';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { SentimentBadge } from '../../components/common/Shared';
import { formatDate } from '../../utils/format';
import { btn, cardPad, cn, selectCls } from '../../utils/ui';

const rowBtn = 'grid size-9 place-items-center rounded-full border-0 bg-transparent text-[17px]';

/** Use case: Lihat Ulasan dan Sentimen (tabel testimoni) */
export default function UlasanSentimen() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [sentiment, setSentiment] = useState('');
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState('');
  const [status, setStatus] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const q = useDebounce(search);
  const params = { search: q, sentiment, productId, rating, status };
  const reviews = useFetch(() => reviewApi.list(params), [JSON.stringify(params)]);
  const products = useFetch(() => productApi.list({ includeInactive: 'true', sort: 'name_asc' }));
  const [deleting, setDeleting] = useState(null);

  const summary = reviews.data?.summary;
  const pct = (n) => (summary?.total ? `${Math.round((n / summary.total) * 100)}%` : '0%');

  const toggleActive = async (r) => {
    try {
      await reviewApi.setActive(r.id, !r.isActive);
      toast.success(r.isActive ? 'Ulasan disembunyikan dari website' : 'Ulasan ditampilkan kembali');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const analyze = async () => {
    setAnalyzing(true);
    try {
      const res = await reviewApi.analyze();
      toast.success(res.updated ? `${res.updated} ulasan dianalisis` : 'Semua ulasan sudah dianalisis');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async () => {
    try {
      await reviewApi.remove(deleting.id);
      toast.success('Ulasan dihapus');
      reviews.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Ulasan' }]}
        title="Ulasan & Sentimen"
        subtitle="Pantau kepuasan pelanggan dari ulasan yang masuk"
        actions={
          <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={analyze} disabled={analyzing}>
            <FiCpu /> {analyzing ? 'Menganalisis…' : 'Analisis'}
          </button>
        }
      />

      {summary && (
        <>
          <StatGrid>
            <StatCard icon={FiStar} tone="amber" label="Rata-rata rating" value={summary.avgRating ? `${summary.avgRating} / 5` : '–'} hint={`${summary.total} ulasan`} />
            <StatCard icon={FiSmile} tone="green" label="Positif" value={summary.positif} hint={pct(summary.positif)} />
            <StatCard icon={FiMeh} tone="soft" label="Belum dianalisis" value={summary.belum} hint={pct(summary.belum)} />
            <StatCard icon={FiFrown} tone="red" label="Negatif" value={summary.negatif} hint={pct(summary.negatif)} />
          </StatGrid>
          <div className={cardPad}>
            <CardTitle icon={FiPieChart} title="Proporsi sentimen" />
            <StatusBreakdown
              ariaLabel="Proporsi sentimen ulasan"
              format={pct}
              items={[
                { key: 'positif', label: 'Positif', value: summary.positif },
                { key: 'negatif', label: 'Negatif', value: summary.negatif },
                { key: 'belum', label: 'Belum dianalisis', value: summary.belum },
              ]}
            />
          </div>
        </>
      )}

      <div className="mt-4">
        <SectionTitle title="Daftar Ulasan" />
      </div>
      <div className="mb-3 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="lg:w-[360px] lg:shrink-0">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari nama atau isi ulasan..." />
        </div>
        <div className="grid flex-1 grid-cols-2 gap-2 lg:grid-cols-4">
          <select className={selectCls} value={sentiment} onChange={(e) => setSentiment(e.target.value)} aria-label="Filter sentimen">
            <option value="">Semua sentimen</option>
            <option value="positif">Positif</option>
            <option value="negatif">Negatif</option>
            <option value="belum">Belum dianalisis</option>
          </select>
          <select className={selectCls} value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Filter rating">
            <option value="">Semua rating</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} bintang
              </option>
            ))}
          </select>
          <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter tampil">
            <option value="">Tampil & tersembunyi</option>
            <option value="active">Tampil di website</option>
            <option value="hidden">Disembunyikan</option>
          </select>
          <select className={selectCls} value={productId} onChange={(e) => setProductId(e.target.value)} aria-label="Filter produk">
            <option value="">Semua produk</option>
            {(products.data || []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="lg:rounded-card lg:border lg:border-line lg:bg-white lg:p-1">
        <DataTable
          loading={reviews.loading}
          error={reviews.error}
          onRetry={reviews.reload}
          rows={reviews.data?.reviews}
          empty={<EmptyState icon={FiMessageSquare} title="Tidak ada ulasan" text="Belum ada ulasan yang cocok dengan filter." />}
          columns={[
            { key: 'name', label: 'Pelanggan', render: (r) => <CellStack title={r.name} sub={[r.profile, formatDate(r.createdAt)].filter(Boolean).join(' · ')} /> },
            { key: 'productName', label: 'Produk', render: (r) => r.productName || <span className="text-subtle">Umum</span> },
            { key: 'rating', label: 'Rating', render: (r) => (r.rating ? <StarRating value={r.rating} size="sm" /> : <span className="text-subtle">–</span>) },
            {
              key: 'comment',
              label: 'Ulasan',
              render: (r) => (
                <div className={cn('max-w-[340px] lg:max-w-none', !r.isActive && 'opacity-60')}>
                  <p>{r.comment}</p>
                  <div className="mt-1 flex flex-wrap justify-end gap-1 lg:justify-start">
                    {r.source === 'dummy' && <Badge tone="neutral">Data dummy</Badge>}
                    {!r.isActive && <Badge tone="warning">Disembunyikan</Badge>}
                  </div>
                </div>
              ),
            },
            {
              key: 'sentiment',
              label: 'Sentimen',
              render: (r) => (
                <div className="flex flex-col items-end gap-0.5 lg:items-start">
                  <SentimentBadge sentiment={r.sentiment} />
                  {r.sentimentScore !== null && (
                    <small className="text-[10.5px] text-subtle">
                      skor {r.sentimentScore > 0 ? '+' : ''}
                      {r.sentimentScore}
                    </small>
                  )}
                </div>
              ),
            },
            {
              key: 'actions',
              label: 'Aksi',
              actions: true,
              render: (r) => (
                <div className="inline-flex gap-1">
                  <button
                    type="button"
                    className={cn(rowBtn, 'text-navy hover:bg-sky-soft')}
                    onClick={() => toggleActive(r)}
                    aria-label={r.isActive ? 'Sembunyikan ulasan' : 'Tampilkan ulasan'}
                    title={r.isActive ? 'Sembunyikan dari website' : 'Tampilkan di website'}
                  >
                    {r.isActive ? <FiEyeOff /> : <FiEye />}
                  </button>
                  <button type="button" className={cn(rowBtn, 'text-subtle hover:bg-danger-soft hover:text-danger')} onClick={() => setDeleting(r)} aria-label="Hapus ulasan">
                    <FiTrash2 />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus ulasan?"
        message="Hapus hanya ulasan spam. Untuk ulasan yang tidak ingin ditampilkan, cukup sembunyikan agar tetap ikut analisis."
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
