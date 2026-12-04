import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './components/common/PublicLayout';
import AdminLayout from './components/admin/AdminLayout';
import { ProtectedRoute } from './components/common/Shared';

// Halaman pelanggan (aktor: User)
import Home from './pages/customer/Home';
import Katalog from './pages/customer/Katalog';
import DetailProduk from './pages/customer/DetailProduk';
import Keranjang from './pages/customer/Keranjang';
import PesananBerhasil from './pages/customer/PesananBerhasil';
import Kegiatan from './pages/customer/Kegiatan';
import TentangKami from './pages/customer/TentangKami';
import Kontak from './pages/customer/Kontak';
import NotFound from './pages/customer/NotFound';

// Halaman admin (aktor: Admin)
import Login from './pages/admin/Login';
import Dashboard from './pages/admin/Dashboard';
import KelolaProduk from './pages/admin/KelolaProduk';
import FormProduk from './pages/admin/FormProduk';
import KelolaKategori from './pages/admin/KelolaKategori';
import KelolaPesanan from './pages/admin/KelolaPesanan';
import KelolaPenjualan from './pages/admin/KelolaPenjualan';
import KelolaBahanBaku from './pages/admin/KelolaBahanBaku';
import PesanMasuk from './pages/admin/PesanMasuk';
import BelanjaBahanBaku from './pages/admin/BelanjaBahanBaku';
import LaporanPenjualan from './pages/admin/LaporanPenjualan';
import LaporanBelanja from './pages/admin/LaporanBelanja';
import UlasanSentimen from './pages/admin/UlasanSentimen';
import KelolaKegiatan from './pages/admin/KelolaKegiatan';
import KelolaKonten from './pages/admin/KelolaKonten';

/** Routing halaman publik (pelanggan) & panel admin. */
export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="produk" element={<Katalog />} />
        <Route path="produk/:id" element={<DetailProduk />} />
        <Route path="keranjang" element={<Keranjang />} />
        <Route path="checkout" element={<Navigate to="/keranjang" replace />} />
        <Route path="pesanan/:code" element={<PesananBerhasil />} />
        <Route path="kegiatan" element={<Kegiatan />} />
        <Route path="tentang" element={<TentangKami />} />
        <Route path="kontak" element={<Kontak />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="admin/login" element={<Login />} />
      <Route
        path="admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="produk" element={<KelolaProduk />} />
        <Route path="produk/tambah" element={<FormProduk />} />
        <Route path="produk/:id/edit" element={<FormProduk />} />
        <Route path="kategori" element={<KelolaKategori />} />
        <Route path="pesanan" element={<KelolaPesanan />} />
        <Route path="penjualan" element={<KelolaPenjualan />} />
        <Route path="belanja" element={<BelanjaBahanBaku />} />
        <Route path="bahan" element={<KelolaBahanBaku />} />
        <Route path="laporan/penjualan" element={<LaporanPenjualan />} />
        <Route path="laporan/belanja" element={<LaporanBelanja />} />
        <Route path="ulasan" element={<UlasanSentimen />} />
        <Route path="kegiatan" element={<KelolaKegiatan />} />
        <Route path="konten" element={<KelolaKonten />} />
        <Route path="pesan" element={<PesanMasuk />} />
      </Route>
    </Routes>
  );
}
