import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FiSearch, FiShoppingCart, FiHome, FiGrid, FiCalendar, FiInfo, FiPhone, FiX } from 'react-icons/fi';
import { useCart } from '../customer/CartContext';
import { STORE } from '../../utils/config';
import { cn, iconBtn, inputCls } from '../../utils/ui';

export const NAV = [
  { to: '/', label: 'Beranda', icon: FiHome, end: true },
  { to: '/produk', label: 'Katalog', icon: FiGrid },
  { to: '/kegiatan', label: 'Kegiatan', icon: FiCalendar },
  { to: '/tentang', label: 'Tentang', icon: FiInfo },
  { to: '/kontak', label: 'Kontak', icon: FiPhone },
];

/** Mobile/TopNav + Mobile/BottomNav (Figma). Di desktop menjadi navbar penuh. */
export default function Navbar() {
  const { totalQty } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    setSearchOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(`/produk${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
    setSearchOpen(false);
    setQuery('');
  };

  return (
    <>
      {/* Mobile/TopNav – menjadi navbar penuh di desktop */}
      <header className="fixed inset-x-0 top-0 z-[200] h-14 border-b border-line bg-white lg:h-[72px]">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-4 lg:px-8">
          <Link to="/" className="block h-[30px] w-[76px] shrink-0 lg:h-[38px] lg:w-24" aria-label={`${STORE.name} – beranda`}>
            <img src="/logo.png" alt={`${STORE.name} – ${STORE.tagline}`} className="size-full object-contain" />
          </Link>
          <nav className="mx-auto hidden gap-1 lg:flex" aria-label="Navigasi utama">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cn('rounded-[18px] px-4 py-2 text-[13.5px] font-semibold transition', isActive ? 'bg-sky text-navy' : 'text-muted hover:bg-bg hover:text-navy')
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex gap-2">
            <button type="button" className={iconBtn('lg:size-[42px] lg:text-lg')} onClick={() => setSearchOpen(true)} aria-label="Cari produk">
              <FiSearch />
            </button>
            <Link to="/keranjang" className={iconBtn('lg:size-[42px] lg:text-lg')} aria-label={`Keranjang, ${totalQty} item`}>
              <FiShoppingCart />
              {totalQty > 0 && (
                <span className="absolute -top-0.5 left-[22px] box-content grid h-4 min-w-4 place-items-center rounded-[9px] border-2 border-white bg-navy px-1 text-[9px] font-bold text-white lg:left-[26px]">
                  {totalQty > 99 ? '99+' : totalQty}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {searchOpen && (
        <form
          className="fixed inset-x-0 top-0 z-[250] flex h-14 animate-fade items-center gap-2 border-b border-line bg-white px-4 lg:top-3.5 lg:left-1/2 lg:h-12 lg:w-[560px] lg:-translate-x-1/2 lg:rounded-card lg:border lg:shadow-soft"
          onSubmit={submitSearch}
          role="search"
        >
          <div className="relative flex-1">
            <FiSearch aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-base text-subtle" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari camilan favoritmu..."
              aria-label="Cari produk"
              onKeyDown={(e) => e.key === 'Escape' && setSearchOpen(false)}
              className={cn(inputCls, 'min-h-10 pl-9 text-[13px]')}
            />
          </div>
          <button type="button" className={iconBtn('bg-transparent')} onClick={() => setSearchOpen(false)} aria-label="Tutup pencarian">
            <FiX />
          </button>
        </form>
      )}


      {/* Mobile/BottomNav – disembunyikan di desktop */}
      <nav
        className="fixed inset-x-0 bottom-0 z-[200] flex h-[68px] items-center justify-between border-t border-line bg-white px-2 pb-[max(6px,env(safe-area-inset-bottom))] lg:hidden print:hidden"
        aria-label="Navigasi bawah"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => cn('group flex w-[72px] flex-col items-center gap-[3px] text-[10px]', isActive ? 'font-bold text-navy' : 'font-medium text-subtle')}
          >
            {({ isActive }) => (
              <>
                <span className={cn('grid h-7 w-[52px] place-items-center rounded-[14px] text-[19px] transition', isActive ? 'bg-sky text-navy' : 'text-subtle')}>
                  <Icon aria-hidden />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
