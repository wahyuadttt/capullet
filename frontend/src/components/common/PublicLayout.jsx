import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

/** Kerangka halaman publik: Navbar (atas & bawah), konten, Footer. */
export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col pt-14 lg:pt-[72px]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
