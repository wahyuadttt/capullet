import { useState } from 'react';
import { FiMail, FiTrash2, FiPhone, FiMessageCircle, FiInbox } from 'react-icons/fi';
import { contactApi } from '../../services';
import { useFetch, useDebounce } from '../../utils/useFetch';
import { useToast } from '../../components/common/ToastContext';
import { EmptyState, Loader, ErrorState, Badge } from '../../components/common/Feedback';
import { PageHeader } from '../../components/admin/PageHeader';
import { ConfirmDialog } from '../../components/common/Modal';
import { SearchBox } from '../../components/customer/CategoryFilter';
import { formatDateTime } from '../../utils/format';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { adminTools, btn, chip, cn, itemCard, listGrid, noScrollbar, selectCls } from '../../utils/ui';

export const MESSAGE_STATUS = {
  baru: { label: 'Baru', tone: 'warning' },
  dibaca: { label: 'Dibaca', tone: 'neutral' },
  diproses: { label: 'Diproses', tone: 'dark' },
  selesai: { label: 'Selesai', tone: 'success' },
};

/** Pesan dari formulir halaman Kontak (tabel kontak). */
export default function PesanMasuk() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const { data, loading, error, reload } = useFetch(() => contactApi.list({ status, search: q }), [status, q]);
  const [deleting, setDeleting] = useState(null);

  const changeStatus = async (m, next) => {
    try {
      await contactApi.updateStatus(m.id, next);
      toast.success(`Pesan dari ${m.name} → ${MESSAGE_STATUS[next].label}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      await contactApi.remove(deleting.id);
      toast.success('Pesan dihapus');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const summary = data?.summary || {};

  return (
    <>
      <PageHeader crumbs={[{ label: 'Pesan Masuk' }]} title="Pesan Masuk" subtitle="Pertanyaan & pesan dari formulir halaman Kontak" />
      <div className={adminTools}>
        <div className="lg:w-[380px]">
          <SearchBox value={search} onChange={setSearch} placeholder="Cari nama, email, atau isi pesan..." />
        </div>
        <div className={cn('flex gap-2 overflow-x-auto', noScrollbar)}>
          <button type="button" className={chip(status === '')} onClick={() => setStatus('')}>
            Semua
          </button>
          {Object.entries(MESSAGE_STATUS).map(([k, v]) => (
            <button key={k} type="button" className={chip(status === k)} onClick={() => setStatus(k)}>
              {v.label} {summary[k] ? `(${summary[k]})` : ''}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : data.messages.length === 0 ? (
        <EmptyState icon={FiInbox} title="Belum ada pesan" text="Pesan dari formulir Kontak akan muncul di sini." />
      ) : (
        <div className={listGrid}>
          {data.messages.map((m) => (
            <article key={m.id} className={cn(itemCard, m.status === 'baru' && 'border-amber')}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <strong className="block truncate text-[13px] font-extrabold">{m.name}</strong>
                  <small className="block text-[10px] text-subtle">{formatDateTime(m.createdAt)}</small>
                </div>
                <Badge tone={MESSAGE_STATUS[m.status]?.tone}>{MESSAGE_STATUS[m.status]?.label || m.status}</Badge>
              </div>
              <div className="flex flex-col gap-1 text-[11px] text-muted [&_svg]:shrink-0">
                <a href={`mailto:${m.email}`} className="flex min-w-0 items-center gap-1.5 text-link">
                  <FiMail aria-hidden /> <span className="truncate">{m.email}</span>
                </a>
                {m.phone && (
                  <span className="flex items-center gap-1.5">
                    <FiPhone aria-hidden /> {m.phone}
                  </span>
                )}
              </div>
              <p className="text-xs whitespace-pre-line text-navy">{m.message}</p>
              <div className="flex flex-wrap gap-2">
                <select className={cn(selectCls, 'h-9 min-w-0 flex-1 text-xs')} value={m.status} onChange={(e) => changeStatus(m, e.target.value)} aria-label="Ubah status pesan">
                  {Object.entries(MESSAGE_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
                {m.phone && (
                  <a href={waLink(`Halo ${m.name}, terima kasih sudah menghubungi Capullet.`, m.phone)} target="_blank" rel="noreferrer" className={btn('wa', 'sm', 'h-9')}>
                    <FiMessageCircle /> Balas
                  </a>
                )}
                <button
                  type="button"
                  className="grid size-9 place-items-center rounded-full border-0 bg-transparent text-subtle hover:bg-danger-soft hover:text-danger"
                  onClick={() => setDeleting(m)}
                  aria-label="Hapus pesan"
                >
                  <FiTrash2 />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Hapus pesan?"
        message={`Pesan dari ${deleting?.name} akan dihapus permanen.`}
        confirmText="Ya, hapus"
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
