import { useState } from 'react';
import { FiShoppingCart, FiList, FiBox, FiTrendingUp, FiBarChart2 } from 'react-icons/fi';
import { reportApi } from '../../services';
import { useFetch } from '../../utils/useFetch';
import { Loader, ErrorState, CardTitle } from '../../components/common/Feedback';
import { StatCard, StatGrid } from '../../components/admin/StatCard';
import { DATE_PRESETS } from '../../components/common/Shared';
import DataTable, { CellStack } from '../../components/admin/DataTable';
import BarChart from '../../components/admin/BarChart';
import { ReportShell } from './LaporanPenjualan';
import { formatRupiah, formatDate, formatNumber, downloadCSV } from '../../utils/format';
import { cardPad, cn } from '../../utils/ui';

/** Use case: Lihat Laporan Belanja – dari tabel belanja & detail_belanja per bahan baku. */
export default function LaporanBelanja() {
  const [range, setRange] = useState(DATE_PRESETS[1].range());
  const { data, loading, error, reload } = useFetch(() => reportApi.purchases(range), [range.start, range.end]);
  // satu baris per bahan yang dibeli
  const lines = (data?.purchases || []).flatMap((p) => p.items.map((it) => ({ ...it, key: `${p.id}-${it.id}`, purchaseId: p.id, date: p.date, note: p.note })));

  const exportCsv = () =>
    downloadCSV(`laporan-belanja_${data.period.start}_${data.period.end}.csv`, lines, [
      { label: 'No Belanja', value: (l) => l.purchaseId },
      { label: 'Tanggal', value: (l) => l.date },
      { label: 'Bahan', value: (l) => l.materialName },
      { label: 'Jumlah', value: (l) => l.qty },
      { label: 'Satuan', value: (l) => l.unit },
      { label: 'Harga Satuan', value: (l) => l.unitPrice },
      { label: 'Subtotal', value: (l) => l.subtotal },
      { label: 'Catatan', value: (l) => l.note },
    ]);

  return (
    <ReportShell
      title="Laporan Belanja"
      subtitle="Pengeluaran bahan baku per periode"
      crumb="Laporan Belanja"
      printTitle="Laporan Belanja Bahan Baku"
      range={range}
      setRange={setRange}
      onExport={exportCsv}
      canExport={Boolean(lines.length)}
    >
      {loading && !data ? (
        <Loader />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <StatGrid>
            <StatCard icon={FiShoppingCart} tone="amber" label="Total belanja" value={formatRupiah(data.summary.spending)} />
            <StatCard icon={FiList} tone="sky" label="Catatan belanja" value={formatNumber(data.summary.transactions)} />
            <StatCard icon={FiBox} tone="blue" label="Jenis bahan" value={formatNumber(data.summary.materials)} />
            <StatCard icon={FiTrendingUp} tone="navy" label="Rata-rata per transaksi" value={formatRupiah(data.summary.avgPerTransaction)} />
          </StatGrid>

          <div className={cn(cardPad, 'break-inside-avoid')}>
            <CardTitle icon={FiBarChart2} title="Pengeluaran harian" />
            <BarChart data={data.daily} label="Belanja" extra={(d) => `${d.count} transaksi`} />
          </div>

          <div className={cn(cardPad, 'mt-3')}>
            <h3 className="mb-3 text-sm font-extrabold">Per bahan baku</h3>
            <DataTable
              rowKey="materialId"
              rows={data.byMaterial}
              columns={[
                { key: 'name', label: 'Bahan' },
                { key: 'count', label: 'Pembelian', align: 'right', render: (m) => `${m.count}×` },
                { key: 'qty', label: 'Jumlah', align: 'right', render: (m) => `${formatNumber(m.qty)} ${m.unit}` },
                { key: 'avgPrice', label: 'Harga rata-rata', align: 'right', render: (m) => `${formatRupiah(m.avgPrice)}/${m.unit}` },
                { key: 'total', label: 'Total', align: 'right', render: (m) => <strong>{formatRupiah(m.total)}</strong> },
              ]}
            />
          </div>

          <div className={cn(cardPad, 'mt-3')}>
            <h3 className="mb-3 text-sm font-extrabold">Rincian belanja</h3>
            <DataTable
              rowKey="key"
              rows={lines}
              columns={[
                { key: 'date', label: 'Tanggal', render: (l) => <CellStack title={formatDate(l.date)} sub={l.note || `Belanja #${l.purchaseId}`} /> },
                { key: 'materialName', label: 'Bahan' },
                { key: 'qty', label: 'Jumlah', align: 'right', render: (l) => `${formatNumber(l.qty)} ${l.unit}` },
                { key: 'unitPrice', label: 'Harga Satuan', align: 'right', render: (l) => formatRupiah(l.unitPrice) },
                { key: 'subtotal', label: 'Subtotal', align: 'right', render: (l) => formatRupiah(l.subtotal) },
              ]}
              footer={
                <tr>
                  <td colSpan={4}>Total</td>
                  <td className="text-right">{formatRupiah(data.summary.spending)}</td>
                </tr>
              }
            />
          </div>
        </>
      )}
    </ReportShell>
  );
}
