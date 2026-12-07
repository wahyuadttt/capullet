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

/** Use case: Lihat Laporan Belanja – dari tabel belanja & detail_belanja (per nama barang & per produk). */
const qtyText = (qty, unit) => (qty ? `${formatNumber(qty)} ${unit || ''}`.trim() : '–');
export default function LaporanBelanja() {
  const [range, setRange] = useState(DATE_PRESETS[1].range());
  const { data, loading, error, reload } = useFetch(() => reportApi.purchases(range), [range.start, range.end]);
  // satu baris per barang yang dibeli
  const lines = (data?.purchases || []).flatMap((p) => p.items.map((it) => ({ ...it, key: `${p.id}-${it.id}`, purchaseId: p.id, date: p.date, note: p.note })));

  const exportCsv = () =>
    downloadCSV(`laporan-belanja_${data.period.start}_${data.period.end}.csv`, lines, [
      { label: 'No Belanja', value: (l) => l.purchaseId },
      { label: 'Tanggal', value: (l) => l.date },
      { label: 'Barang', value: (l) => l.name },
      { label: 'Jumlah', value: (l) => l.qty ?? '' },
      { label: 'Satuan', value: (l) => l.unit },
      { label: 'Untuk Produk', value: (l) => l.productName || 'Umum' },
      { label: 'Subtotal', value: (l) => l.subtotal },
      { label: 'Catatan', value: (l) => l.note },
    ]);

  return (
    <ReportShell
      title="Laporan Belanja"
      subtitle="Pengeluaran per periode"
      crumb="Laporan Belanja"
      printTitle="Laporan belanja"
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
            <StatCard icon={FiShoppingCart} tone="amber" label="Total" value={formatRupiah(data.summary.spending)} />
            <StatCard icon={FiList} tone="sky" label="Transaksi" value={formatNumber(data.summary.transactions)} />
            <StatCard icon={FiBox} tone="blue" label="Jenis barang" value={formatNumber(data.summary.items)} />
            <StatCard icon={FiTrendingUp} tone="navy" label="Rata² per belanja" value={formatRupiah(data.summary.avgPerTransaction)} />
          </StatGrid>

          <div className={cn(cardPad, 'break-inside-avoid')}>
            <CardTitle icon={FiBarChart2} title="Pengeluaran harian" />
            <BarChart data={data.daily} label="Belanja" extra={(d) => `${d.count} transaksi`} />
          </div>

          <div className={cn(cardPad, 'mt-3')}>
            <h3 className="mb-3 text-sm font-extrabold">Per barang</h3>
            <DataTable
              rowKey="name"
              rows={data.byItem}
              columns={[
                { key: 'name', label: 'Barang' },
                { key: 'count', label: 'Dibeli', align: 'right', render: (m) => `${m.count}×` },
                { key: 'qty', label: 'Jumlah', align: 'right', render: (m) => qtyText(m.qty, m.unit) },
                { key: 'avgPrice', label: 'Harga rata²', align: 'right', render: (m) => (m.avgPrice ? `${formatRupiah(m.avgPrice)}${m.unit ? `/${m.unit}` : ''}` : '–') },
                { key: 'total', label: 'Total', align: 'right', render: (m) => <strong>{formatRupiah(m.total)}</strong> },
              ]}
            />
          </div>

          {data.byProduct.length > 0 && (
            <div className={cn(cardPad, 'mt-3')}>
              <h3 className="mb-1 text-sm font-extrabold">Per produk</h3>
              <p className="mb-3 text-[10.5px] text-subtle">
                Barang yang dicatat untuk produk tertentu. Belanja umum: {formatRupiah(data.summary.generalSpending)}.
              </p>
              <DataTable
                rowKey="productId"
                rows={data.byProduct}
                columns={[
                  { key: 'name', label: 'Produk' },
                  { key: 'count', label: 'Barang', align: 'right', render: (p) => `${p.count}×` },
                  { key: 'total', label: 'Total', align: 'right', render: (p) => <strong>{formatRupiah(p.total)}</strong> },
                ]}
              />
            </div>
          )}

          <div className={cn(cardPad, 'mt-3')}>
            <h3 className="mb-3 text-sm font-extrabold">Rincian</h3>
            <DataTable
              rowKey="key"
              rows={lines}
              columns={[
                { key: 'date', label: 'Tanggal', render: (l) => <CellStack title={formatDate(l.date)} sub={l.note || `Belanja #${l.purchaseId}`} /> },
                { key: 'name', label: 'Barang', render: (l) => <CellStack title={l.name} sub={l.productName || 'Umum'} /> },
                { key: 'qty', label: 'Jumlah', align: 'right', render: (l) => qtyText(l.qty, l.unit) },
                { key: 'subtotal', label: 'Subtotal', align: 'right', render: (l) => formatRupiah(l.subtotal) },
              ]}
              footer={
                <tr>
                  <td colSpan={3}>Total</td>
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
