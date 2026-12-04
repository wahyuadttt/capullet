/** Format angka & mata uang Rupiah (id-ID). */
const rupiahFmt = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const formatRupiah = (value) => rupiahFmt.format(Number(value) || 0);

export const formatNumber = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);

/** Rupiah ringkas untuk sumbu grafik: 1.250.000 -> "1,3 jt" */
export const formatRupiahShort = (value) => {
  const n = Number(value) || 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
  return String(n);
};
