import { useState } from 'react';
import { FiShoppingBag, FiLayers, FiTrendingUp, FiPrinter, FiDownload, FiBarChart2 } from 'react-icons/fi';
import { LuBanknote } from 'react-icons/lu';
import { reportApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { StatCard, StatGrid } from '../../components/admin/StatCard';
import { PageHeader } from '../../components/admin/PageHeader';
import { DateRangeFilter, DATE_PRESETS } from '../../components/common/Shared';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import BarChart from '../../components/admin/BarChart';
import { formatRupiah, formatDate, formatNumber, downloadCSV } from '../../utils/format';
import { ORDER_STATUS, STORE } from '../../utils/config';
import { btn, cardPad, cn } from '../../utils/ui';

/** Kerangka halaman laporan: header + filter periode + judul cetak. */
export function ReportShell({ title, subtitle, crumb, range, setRange, onExport, canExport, printTitle, children }) {
  return (
    <div>
      <PageHeader
        crumbs={[{ label: crumb }]}
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <button type="button" className={btn('soft', 'md', 'h-9 rounded-[10px]')} onClick={onExport} disabled={!canExport}>
              <FiDownload /> CSV
            </button>
            <button type="button" className={btn('dark', 'md', 'h-9 rounded-[10px]')} onClick={() => window.print()}>
              <FiPrinter /> Cetak
            </button>
          </>
        }
      />
      <div className={cn(cardPad, 'mb-3 print:hidden')}>
        <DateRangeFilter value={range} onChange={(r) => r.start && r.end && setRange(r)} />
      </div>
      <div className="mb-3 hidden print:block">
        <h2 className="text-lg font-extrabold">
          {STORE.name} – {printTitle}
        </h2>
        <p>
          Periode {formatDate(range.start)} s.d. {formatDate(range.end)}
        </p>
      </div>
      {children}
    </div>
  );
}

/** Use case: Lihat Laporan Penjualan – dari tabel penjualan + estimasi biaya bahan (komposisi × harga rata-rata). */
export default function LaporanPenjualan() {
  const [range, setRange] = useState(DATE_PRESETS[1].range());
  const { data, loading, error, reload } = useFetch(() => reportApi.sales(range), [range.start, range.end]);

  const exportCsv = () =>
    downloadCSV(`laporan-penjualan_${data.period.start}_${data.period.end}.csv`, data.sales, [
      { label: 'No', value: (s) => s.id },
      { label: 'Tanggal', value: (s) => s.date },
      { label: 'Produk', value: (s) => s.items.map((it) => `${it.productName} x${it.qty} @${it.price}`).join('; ') },
      { label: 'Sumber', value: (s) => s.orderCode || 'Manual' },
      { label: 'Catatan', value: (s) => s.note },
      { label: 'Total', value: (s) => s.total },
    ]);

  return (
    <ReportShell
      title="Laporan Penjualan"
      subtitle="Dari catatan penjualan (input manual & pesanan website yang selesai)"
      crumb="Laporan Penjualan"
      printTitle="Laporan Penjualan"
      range={range}
      setRange={setRange}
      onExport={exportCsv}
      canExport={Boolean(data?.sales.length)}
    >
      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <StatGrid>
            <StatCard icon={LuBanknote} tone="navy" label="Total omzet" value={formatRupiah(data.summary.revenue)} />
            <StatCard icon={FiShoppingBag} tone="sky" label="Transaksi" value={formatNumber(data.summary.orders)} hint={`${formatNumber(data.summary.itemsSold)} item terjual`} />
            <StatCard icon={FiLayers} tone="amber" label="Estimasi biaya bahan" value={formatRupiah(data.summary.estimatedCost)} />
            <StatCard icon={FiTrendingUp} tone="blue" label="Estimasi laba kotor" value={formatRupiah(data.summary.estimatedProfit)} />
          </StatGrid>

          <div className={cn(cardPad, 'break-inside-avoid')}>
            <CardTitle
              icon={FiBarChart2}
              title="Omzet harian"
              action={
                <div className="flex flex-wrap gap-3 text-[11px] text-muted">
                  <span className="font-semibold">Pesanan website:</span>
                  {Object.entries(data.summary.statusCount).filter(([k]) => ORDER_STATUS[k]).map(([k, v]) => (
                    <span key={k}>
                      {ORDER_STATUS[k].label}: <strong className="text-navy">{v}</strong>
                    </span>
                  ))}
                </div>
              }
            />
            <BarChart data={data.daily} label="Omzet" extra={(d) => `${d.orders} transaksi`} />
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-2 lg:items-start [&>*]:min-w-0">
            <div className={cardPad}>
              <h3 className="mb-1 text-sm font-extrabold">Per produk</h3>
              <p className="mb-3 text-[10.5px] text-subtle">Estimasi biaya = jumlah terjual × biaya bahan per porsi (komposisi × harga rata-rata belanja).</p>
              <DataTable
                rowKey="productId"
                rows={data.topProducts}
                columns={[
                  { key: 'rank', label: '#', render: (p) => data.topProducts.indexOf(p) + 1 },
                  { key: 'name', label: 'Produk' },
                  { key: 'qty', label: 'Terjual', align: 'right' },
                  { key: 'revenue', label: 'Omzet', align: 'right', render: (p) => formatRupiah(p.revenue) },
                  { key: 'estimatedCost', label: 'Est. biaya', align: 'right', render: (p) => formatRupiah(p.estimatedCost) },
                  { key: 'estimatedProfit', label: 'Est. laba', align: 'right', render: (p) => <strong>{formatRupiah(p.estimatedProfit)}</strong> },
                ]}
              />
            </div>
            <div className={cardPad}>
              <h3 className="mb-3 text-sm font-extrabold">Rincian transaksi</h3>
              <DataTable
                rows={data.sales}
                columns={[
                  { key: 'id', label: 'Transaksi', render: (s) => <CellStack title={`#${s.id} · ${formatDate(s.date)}`} sub={s.orderCode || s.note || 'Manual'} /> },
                  { key: 'items', label: 'Produk', render: (s) => s.items.map((it) => `${it.productName} ×${it.qty}`).join(', ') },
                  { key: 'total', label: 'Total', align: 'right', render: (s) => formatRupiah(s.total) },
                ]}
                footer={
                  <tr>
                    <td colSpan={2}>Total</td>
                    <td className="text-right">{formatRupiah(data.summary.revenue)}</td>
                  </tr>
                }
              />
            </div>
          </div>
        </>
      )}
    </ReportShell>
  );
}
