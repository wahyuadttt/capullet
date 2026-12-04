import { Link } from 'react-router-dom';
import { LuBanknote } from 'react-icons/lu';
import { FiShoppingCart, FiClock, FiPackage, FiChevronRight, FiUser, FiTag, FiTruck, FiBarChart2, FiFileText, FiMessageSquare, FiGlobe, FiCalendar, FiEdit, FiShoppingBag, FiLayers, FiMail } from 'react-icons/fi';
import { reportApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { StatCard, StatGrid, SectionTitle } from '../../components/admin/StatCard';
import { card, cn, linkChev } from '../../utils/ui';
import { StatusBadge } from '../../components/common/Shared';
import BarChart from '../../components/admin/BarChart';
import { formatRupiah, formatDate } from '../../utils/format';

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch(() => reportApi.dashboard());

  if (loading) return <Loader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const totalReviews = data.sentiment.positif + data.sentiment.negatif + data.sentiment.belum;

  const menu = [
    { to: '/admin/produk', icon: FiPackage, title: 'Produk', sub: `${data.totalProducts} produk` },
    { to: '/admin/kategori', icon: FiTag, title: 'Kategori', sub: `${data.totalCategories} kategori` },
    { to: '/admin/pesanan', icon: FiShoppingCart, title: 'Pesanan Website', sub: `${data.totalOrders} pesanan` },
    { to: '/admin/penjualan', icon: FiShoppingBag, title: 'Penjualan', sub: `${data.totalSales} transaksi` },
    { to: '/admin/belanja', icon: FiTruck, title: 'Belanja Bahan', sub: `${data.totalPurchases} catatan` },
    { to: '/admin/bahan', icon: FiLayers, title: 'Bahan Baku', sub: `${data.totalMaterials} bahan` },
    { to: '/admin/laporan/penjualan', icon: FiBarChart2, title: 'Laporan Penjualan', sub: 'Omzet & terlaris' },
    { to: '/admin/laporan/belanja', icon: FiFileText, title: 'Laporan Belanja', sub: 'Pengeluaran bahan' },
    { to: '/admin/ulasan', icon: FiMessageSquare, title: 'Ulasan & Sentimen', sub: `${totalReviews} ulasan` },
    { to: '/admin/kegiatan', icon: FiCalendar, title: 'Kegiatan', sub: `${data.totalActivities ?? 0} kegiatan` },
    { to: '/admin/konten', icon: FiEdit, title: 'Konten', sub: 'Toko, tentang, FAQ' },
    { to: '/admin/pesan', icon: FiMail, title: 'Pesan Masuk', sub: data.newMessages ? `${data.newMessages} pesan baru` : 'Formulir kontak' },
  ];

  const tile = 'flex min-w-0 items-center gap-2.5 rounded-card border p-3';
  const tileIcon = 'grid size-8 shrink-0 place-items-center rounded-[9px] text-base';

  return (
    <>
      <section className="relative mb-4 flex items-center justify-between gap-3 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(90deg,rgb(234_247_255/0.96)_55%,rgb(234_247_255/0.75))] px-4 py-3.5">
        <div>
          <small className="text-[10.5px] font-semibold text-link">{today}</small>
          <h2 className="text-lg font-extrabold">Selamat Datang, Admin!</h2>
          <p className="text-[11.5px] text-muted">Silahkan melakukan manajemen.</p>
        </div>
        <span className="grid size-[42px] shrink-0 place-items-center rounded-xl bg-navy text-xl text-sky">
          <FiUser />
        </span>
      </section>

      <SectionTitle
        title="Ringkasan"
        action={
          <Link to="/admin/penjualan" className={linkChev}>
            Penjualan <FiChevronRight />
          </Link>
        }
      />
      <StatGrid>
        <StatCard icon={LuBanknote} tone="navy" value={formatRupiah(data.monthRevenue)} label="Penjualan bulan ini" />
        <StatCard icon={FiTruck} tone="sky" value={formatRupiah(data.monthSpending)} label="Belanja bulan ini" />
        <StatCard icon={FiClock} tone="amber" value={data.pendingOrders} label="Pesanan Pending" />
        <StatCard icon={FiPackage} tone="blue" value={`${data.activeProducts}/${data.totalProducts}`} label="Produk aktif" />
      </StatGrid>

      <div className="lg:grid lg:grid-cols-[1.4fr_1fr] lg:items-start lg:gap-4">
        <div>
          <SectionTitle title="Menu Manajemen" />
          <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {menu.map((m) => (
              <Link key={m.to} to={m.to} className={cn(tile, 'border-line bg-white text-navy hover:border-sky')}>
                <span className={cn(tileIcon, 'bg-sky-soft text-link')}>
                  <m.icon />
                </span>
                <span className="min-w-0">
                  <strong className="block text-[12.5px]">{m.title}</strong>
                  <small className="block text-[10px] text-muted">{m.sub}</small>
                </span>
              </Link>
            ))}
            <a href="/" target="_blank" rel="noreferrer" className={cn(tile, 'border-navy bg-navy text-white')}>
              <span className={cn(tileIcon, 'bg-sky text-navy')}>
                <FiGlobe />
              </span>
              <span className="min-w-0">
                <strong className="block text-[12.5px]">Lihat Website</strong>
                <small className="block text-[10px] text-foot">Halaman publik</small>
              </span>
            </a>
          </div>

          <div className={cn(card, 'mb-4 p-3.5')}>
            <CardTitle
              title="Omzet 7 hari terakhir"
              subtitle="ribu Rp, dari catatan penjualan"
              action={
                <Link to="/admin/laporan/penjualan" className={linkChev}>
                  Laporan <FiChevronRight />
                </Link>
              }
            />
            <BarChart data={data.last7} label="Omzet" height={170} compact />
          </div>
        </div>

        <div>
          <SectionTitle
            title="Pesanan Website Terbaru"
            action={
              <Link to="/admin/pesanan" className={linkChev}>
                Lihat semua <FiChevronRight />
              </Link>
            }
          />
          <div className="flex flex-col gap-2">
            {data.recentOrders.length === 0 && <p className={cn(card, 'p-3 text-xs text-muted')}>Belum ada pesanan dari website.</p>}
            {data.recentOrders.map((o) => (
              <Link key={o.id} to="/admin/pesanan" className={cn(card, 'flex items-center gap-2.5 p-3 text-navy')}>
                <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-sky-soft text-[15px] text-link">
                  <FiShoppingCart />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block text-[12.5px]">{o.code}</strong>
                  <small className="text-[10.5px] text-muted">
                    {o.customerName} · {formatDate(o.createdAt)}
                  </small>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <strong className="text-[12.5px]">{formatRupiah(o.total)}</strong>
                  <StatusBadge status={o.status} />
                </div>
              </Link>
            ))}
          </div>

          {data.lowStock.length > 0 && (
            <div className={cn(card, 'mt-4 p-3.5')}>
              <CardTitle
                title="Stok menipis"
                action={
                  <Link to="/admin/produk" className={linkChev}>
                    Kelola <FiChevronRight />
                  </Link>
                }
              />
              {data.lowStock.map((p) => (
                <div key={p.id} className="flex justify-between border-t border-line-3 py-2.5 text-xs">
                  <span>{p.name}</span>
                  <strong className={p.stock === 0 ? 'text-danger' : 'text-warning'}>{p.stock === 0 ? 'Habis' : `Sisa ${p.stock}`}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
