import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiLogOut, FiMenu } from 'react-icons/fi';
import SidebarAdmin from './SidebarAdmin';
import { useAuth } from '../common/AuthContext';
import { useToast } from '../common/ToastContext';
import { ConfirmDialog } from '../common/Modal';
import { orderApi } from '../../services';
import { STORE } from '../../utils/config';
import { iconBtn } from '../../utils/ui';


export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    orderApi
      .list({ status: 'pending' })
      .then((list) => setPending(list.length))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    document.body.classList.toggle('overflow-hidden', open);
    return () => document.body.classList.remove('overflow-hidden');
  }, [open]);

  const handleLogout = async () => {
    await logout();
    toast.info('Anda telah keluar');
    navigate('/admin/login', { replace: true });
  };

  const initial = (user?.name || 'A').charAt(0).toUpperCase();

  const avatar = 'grid size-9 shrink-0 place-items-center rounded-full bg-navy text-[15px] font-bold text-sky';

  return (
    <div className="min-h-screen bg-bg">
      <SidebarAdmin open={open} onClose={() => setOpen(false)} pending={pending} user={user} onLogout={() => setConfirmLogout(true)} />

      <div className="flex min-h-screen min-w-0 flex-col lg:ml-[260px]">
        <header className="sticky top-0 z-[150] flex h-14 items-center justify-between gap-3 border-b border-line bg-white px-4 lg:px-7 print:hidden">
          <button type="button" className={iconBtn('rounded-[10px] lg:hidden')} onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
            <FiMenu />
          </button>
          <div className="flex items-center gap-1.5 lg:invisible">
            <img src="/logo.png" alt={STORE.name} className="h-[30px] w-[76px] object-contain" />
            <span className="rounded-lg bg-navy px-[7px] py-0.5 text-[9px] font-extrabold tracking-[0.4px] text-sky">ADMIN</span>
          </div>
          <span className={avatar} title={user?.name}>
            {initial}
          </span>
        </header>
        <main className="w-full max-w-[1280px] min-w-0 flex-1 px-4 pt-4 pb-2 lg:px-7 lg:pt-6">
          <Outlet />
        </main>
        <p className="pt-5 pb-6 text-center text-[10px] text-subtle print:hidden">© {new Date().getFullYear()} Capullet. All rights reserved.</p>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Keluar dari panel admin?"
        message="Anda perlu login kembali untuk mengelola toko."
        confirmText="Keluar"
        icon={FiLogOut}
        onConfirm={handleLogout}
        onClose={() => setConfirmLogout(false)}
      />
    </div>
  );
}
