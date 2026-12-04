import { NavLink } from 'react-router-dom';
import { FiGrid, FiTag, FiPackage, FiShoppingCart, FiShoppingBag, FiTruck, FiLayers, FiBarChart2, FiFileText, FiMessageSquare, FiLogOut, FiX, FiGlobe, FiCalendar, FiEdit, FiMail } from 'react-icons/fi';
import { STORE } from '../../utils/config';
import { btn, cn, iconBtn } from '../../utils/ui';

export const ADMIN_MENU = [
  { to: '/admin', label: 'Dashboard', icon: FiGrid, end: true },
  { to: '/admin/produk', label: 'Produk', icon: FiPackage },
  { to: '/admin/kategori', label: 'Kategori', icon: FiTag },
  { to: '/admin/pesanan', label: 'Pesanan Website', icon: FiShoppingCart, badge: 'pending' },
  { to: '/admin/penjualan', label: 'Penjualan', icon: FiShoppingBag },
  { to: '/admin/belanja', label: 'Belanja Bahan Baku', icon: FiTruck },
  { to: '/admin/bahan', label: 'Bahan Baku', icon: FiLayers },
  { to: '/admin/laporan/penjualan', label: 'Laporan Penjualan', icon: FiBarChart2 },
  { to: '/admin/laporan/belanja', label: 'Laporan Belanja', icon: FiFileText },
  { to: '/admin/ulasan', label: 'Ulasan & Sentimen', icon: FiMessageSquare },
  { to: '/admin/kegiatan', label: 'Kelola Kegiatan', icon: FiCalendar },
  { to: '/admin/konten', label: 'Kelola Konten', icon: FiEdit },
  { to: '/admin/pesan', label: 'Pesan Masuk', icon: FiMail },
];

/** Admin Drawer Menu (Figma) – drawer di mobile, sidebar tetap di desktop. */
export default function SidebarAdmin({ open, onClose, pending = 0, user, onLogout }) {
  const initial = (user?.name || 'A').charAt(0).toUpperCase();
  const avatar = 'grid size-9 shrink-0 place-items-center rounded-full bg-navy text-[15px] font-bold text-sky';
  return (
    <>
      {/* Admin Drawer Menu – sidebar tetap di desktop */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-[400] flex w-[285px] max-w-[86vw] flex-col gap-3 rounded-r-[18px] bg-white px-4 pt-3.5 pb-4 shadow-pop transition-transform duration-250',
          'lg:w-[260px] lg:max-w-none lg:translate-x-0 lg:rounded-none lg:border-r lg:border-line lg:shadow-none print:hidden',
          open ? 'translate-x-0' : '-translate-x-[102%]',
        )}
        aria-label="Menu admin"
      >
        <div className="flex items-center justify-between">
          <img src="/logo.png" alt={STORE.name} className="h-8 w-20 object-contain" />
          <button type="button" className={iconBtn('rounded-[10px] bg-bg lg:hidden')} onClick={() => onClose()} aria-label="Tutup menu">
            <FiX />
          </button>
        </div>
        <div className="flex items-center gap-2.5 rounded-card bg-sky-soft p-3">
          <span className={avatar}>{initial}</span>
          <div className="min-w-0">
            <strong className="block text-[13px]">{user?.name}</strong>
            <small className="block truncate text-[10.5px] text-muted">{user?.email}</small>
          </div>
        </div>
        <p className="-mb-1 text-[9.5px] font-bold tracking-[0.8px] text-subtle">MENU ADMIN</p>
        <nav className="-mx-1 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-1">
          {ADMIN_MENU.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn('flex h-[42px] items-center gap-3 rounded-xl px-3 text-[12.5px] text-navy transition', isActive ? 'bg-sky font-bold' : 'font-medium hover:bg-bg')
              }
            >
              <Icon aria-hidden className="shrink-0 text-[17px]" />
              <span>{label}</span>
              {badge === 'pending' && pending > 0 && <span className="ml-auto rounded-full bg-amber px-[7px] py-px text-[10px] font-bold text-white">{pending}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-col gap-2">
          <a href="/" target="_blank" rel="noreferrer" className={btn('outline', 'md', 'h-[42px] justify-start')}>
            <FiGlobe /> Lihat Website
          </a>
          <button type="button" className={btn('dangerSoft', 'md', 'h-[42px]')} onClick={() => onLogout()}>
            <FiLogOut /> Keluar
          </button>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-[350] animate-fade bg-[#1e2931]/45 lg:hidden" onClick={() => onClose()} aria-hidden />}

    </>
  );
}
