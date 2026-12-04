/**
 * Kumpulan class Tailwind yang dipakai berulang (tombol, input, kartu, chip, badge).
 * Disimpan di satu tempat supaya tampilan konsisten dengan desain Figma "asah".
 */
export const cn = (...classes) => classes.flat().filter(Boolean).join(' ');

/* ---------- tombol ---------- */
const BTN_BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-xl border border-transparent font-bold leading-none whitespace-nowrap no-underline transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0 [&_svg]:text-[15px]';
const BTN_SIZE = {
  sm: 'h-8 px-3 text-[11.5px]',
  md: 'h-10 px-4 text-[12.5px]',
  lg: 'h-11 px-4 text-[13px]',
};
const BTN_VARIANT = {
  primary: 'bg-sky text-navy hover:bg-sky-hover',
  dark: 'bg-navy text-white hover:bg-navy-2',
  soft: 'bg-sky-soft text-link hover:bg-sky-soft-hover',
  dangerSoft: 'bg-danger-soft text-danger hover:bg-[#fbdada]',
  danger: 'bg-danger text-white hover:bg-[#cc3b3b]',
  outline: 'border-line-2 bg-white text-navy hover:border-navy',
  ghost: 'bg-transparent text-muted hover:bg-sky-soft hover:text-navy',
  wa: 'bg-wa text-white hover:bg-wa-dark',
  glass: 'bg-white/12 text-white hover:bg-white/20',
};
/** btn('dark' | 'primary' | 'soft' | 'dangerSoft' | 'danger' | 'outline' | 'ghost' | 'wa' | 'glass', 'sm' | 'md' | 'lg', extra) */
export const btn = (variant = 'dark', size = 'md', extra = '') => cn(BTN_BASE, BTN_SIZE[size], BTN_VARIANT[variant], extra);

/** Tombol ikon bulat 36px (search, keranjang, tutup). */
export const iconBtn = (extra = '') =>
  cn(
    'relative inline-grid size-9 shrink-0 place-items-center rounded-full border-0 bg-sky-soft text-[17px] text-navy transition hover:bg-sky-soft-hover disabled:cursor-not-allowed disabled:opacity-40',
    extra,
  );

/** Tombol ikon kotak 44px (filter, refresh captcha). */
export const squareBtn = (extra = '') =>
  cn('relative grid size-11 shrink-0 place-items-center rounded-xl border border-line-2 bg-white text-base text-navy transition hover:border-navy', extra);

/** Tombol + bulat biru di kartu produk. */
export const addBtn =
  'grid size-7 shrink-0 place-items-center rounded-full bg-sky text-[15px] text-navy transition hover:bg-sky-hover disabled:cursor-not-allowed disabled:bg-line-2 disabled:text-subtle lg:size-9 lg:text-lg';

/** Grid produk: 2 kolom (mobile) → 3 (tablet) → 4 (desktop). */
export const productGrid = 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4 lg:gap-5';
/** Angka kecil di pojok tombol filter. */
export const countPill =
  'absolute -top-1.5 -right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-[9px] bg-navy px-[5px] text-[9.5px] font-bold text-white';

/* ---------- form ---------- */
export const inputCls =
  'w-full min-h-11 rounded-xl border border-line-2 bg-white px-3 py-2.5 text-sm text-navy outline-none transition placeholder:text-placeholder focus:border-link focus:ring-3 focus:ring-sky-soft';
export const selectCls = cn(inputCls, 'pr-9');
/** Pembungkus input dengan ikon di kiri (desain Figma: ikon user/phone/pin). */
export const inputIconWrap =
  'flex min-h-11 items-center gap-2 rounded-xl border border-line-2 bg-white px-3 transition focus-within:border-link focus-within:ring-3 focus-within:ring-sky-soft [&>svg]:shrink-0 [&>svg]:text-base [&>svg]:text-subtle';
export const inputBare = 'min-h-[42px] w-full border-0 bg-transparent p-0 text-sm text-navy outline-none placeholder:text-placeholder';

/* ---------- permukaan ---------- */
export const card = 'rounded-card border border-line bg-white';
export const cardPad = cn(card, 'p-3.5');
export const eyebrow = 'text-[9px] font-bold tracking-[0.6px] text-link uppercase lg:text-[10.5px]';
export const linkChev = 'inline-flex items-center gap-0.5 whitespace-nowrap border-0 bg-transparent p-0 text-[11px] font-semibold text-link lg:text-[13px] [&_svg]:text-xs';
export const tag = 'inline-flex items-center gap-1 whitespace-nowrap rounded-[10px] bg-navy px-[7px] py-[3px] text-[9px] font-bold text-white';
export const noScrollbar = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
export const hScroll = cn('-mr-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pr-4 lg:mr-0 lg:pr-0 [&>*]:shrink-0 [&>*]:snap-start', noScrollbar);

export const chip = (active) =>
  cn(
    'inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3.5 text-xs font-semibold transition',
    active ? 'border-navy bg-navy text-white' : 'border-line-2 bg-white text-muted hover:border-navy',
  );

/** Kartu opsi radio (Ambil Sendiri / Pesan Kurir, QRIS / Transfer / Cash, Ya / Tidak). */
export const optionCard = (active, row = false) =>
  cn(
    'relative flex cursor-pointer rounded-xl bg-white transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-link',
    row ? 'flex-row items-center gap-2.5 px-3 py-[11px]' : 'flex-col gap-1.5 p-2.5',
    active ? 'border-[1.5px] border-navy bg-sky-soft' : 'border border-line-2',
    active && (row ? 'px-[11.5px] py-[10.5px]' : 'p-[9.5px]'),
  );
export const radioDot = (active) =>
  cn(
    'relative size-3.5 shrink-0 rounded-full border-[1.5px]',
    active ? 'border-navy after:absolute after:inset-[2.5px] after:rounded-full after:bg-navy' : 'border-subtle',
  );

/* ---------- tone ---------- */
export const BADGE_TONE = {
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-sky-soft text-link',
  dark: 'bg-[#e9edf0] text-navy',
  purple: 'bg-purple-soft text-purple',
  neutral: 'bg-line-3 text-muted',
};
export const ICON_TONE = {
  sky: 'bg-sky text-navy',
  amber: 'bg-amber text-white',
  blue: 'bg-link text-white',
  navy: 'bg-navy text-sky',
  green: 'bg-success text-white',
  red: 'bg-danger text-white',
  soft: 'bg-sky-soft text-link',
};
export const DOT_COLOR = {
  pending: 'bg-amber',
  dikonfirmasi: 'bg-sky',
  diproses: 'bg-navy',
  dikirim: 'bg-purple',
  selesai: 'bg-success',
  dibatalkan: 'bg-danger',
  positif: 'bg-success',
  belum: 'bg-neutral-dot',
  negatif: 'bg-danger',
};

/* ---------- tipografi halaman ---------- */
export const pageTitle = 'text-xl font-extrabold tracking-[-0.3px] lg:text-[30px]';
export const pageSub = 'text-xs text-muted lg:text-sm';
export const sectionTitle = 'text-base font-extrabold lg:text-2xl';
export const sectionSub = 'text-[11px] text-muted lg:text-[13.5px]';

/* ---------- admin ---------- */
/** Grid kartu daftar admin: 1 kolom (mobile) → 2 (tablet) → 3 (desktop lebar). */
export const listGrid = 'grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0';
export const itemCard = 'flex min-w-0 flex-col gap-2.5 rounded-card border border-line bg-white p-2.5';
/** Tombol aksi di kartu daftar (Detail / Edit / Hapus). */
export const itemBtn = (variant) => btn(variant, 'sm', 'min-w-0 flex-1 rounded-[10px] px-2');
/** Pembungkus toolbar pencarian/filter di halaman admin. */
export const adminTools = 'mb-3 flex flex-col gap-2 lg:flex-row lg:items-center';
