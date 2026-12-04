/** Helper format tanggal, nomor telepon, CSV. Format Rupiah ada di formatRupiah.js. */
export { formatRupiah, formatNumber, formatRupiahShort } from './formatRupiah';

export const formatDate = (iso, opts = {}) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...opts });
};

export const formatDateTime = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/** Tanggal lokal "YYYY-MM-DD" (untuk input type=date & filter laporan). */
export const toDateKey = (dateLike = new Date()) => {
  const d = new Date(dateLike);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const addDays = (dateLike, days) => {
  const d = new Date(dateLike);
  d.setDate(d.getDate() + days);
  return d;
};

export const startOfMonthKey = (dateLike = new Date()) => {
  const d = new Date(dateLike);
  return toDateKey(new Date(d.getFullYear(), d.getMonth(), 1));
};

/** Daftar tanggal "YYYY-MM-DD" dari start s.d. end (inklusif). */
export const dateRangeKeys = (start, end) => {
  const keys = [];
  let d = new Date(`${start}T00:00:00`);
  const last = new Date(`${end}T00:00:00`);
  while (d <= last && keys.length < 400) {
    keys.push(toDateKey(d));
    d = addDays(d, 1);
  }
  return keys;
};

export const truncate = (text = '', max = 80) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** Normalisasi nomor HP Indonesia ke format 62xxxxxxxx */
export const normalizePhone = (phone = '') => {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
};

export const isValidPhone = (phone = '') => /^628\d{7,12}$/.test(normalizePhone(phone));

/** Unduh array objek sebagai file CSV. */
export const downloadCSV = (filename, rows, columns) => {
  const escape = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => escape(c.value(r))).join(',')).join('\n');
  const blob = new Blob([`﻿${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
