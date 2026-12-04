import { Link, useLocation, useParams } from 'react-router-dom';
import { FiCheck, FiMessageCircle } from 'react-icons/fi';
import { formatRupiah, formatDateTime } from '../../utils/format';
import { DELIVERY_METHODS, PAYMENT_METHODS, STORE } from '../../utils/config';
import { waLink } from '../../utils/formatLinkWhatsApp';
import { Page } from '../../components/customer/PublicUI';
import { useContent } from '../../services/contentService';
import { btn, card, cn } from '../../utils/ui';

const Row = ({ label, children, total }) => (
  <div className={cn('flex justify-between gap-3 py-[3px] text-xs', total && 'mt-1.5 border-t border-dashed border-line-2 pt-2')}>
    <span className="text-muted">{label}</span>
    {total ? <strong className="text-[15px] font-extrabold">{children}</strong> : <span className="text-right">{children}</span>}
  </div>
);

export default function OrderSuccessPage() {
  const { code } = useParams();
  const { state } = useLocation();
  const order = state?.order;
  const content = useContent();
  const waUrl = state?.waUrl || waLink(`Halo ${STORE.name}, saya ingin konfirmasi pesanan ${code}.`, content.whatsapp);

  return (
    <Page className="max-w-[560px]">
      <div className={cn(card, 'flex flex-col items-center gap-2.5 px-4 py-6 text-center')}>
        <span className="grid size-16 place-items-center rounded-full bg-success-soft text-[30px] text-success">
          <FiCheck />
        </span>
        <h1 className="text-lg font-extrabold">Pesanan berhasil dibuat!</h1>
        <p className="text-xs text-muted">
          Nomor pesanan <strong className="text-navy">{code}</strong>.{' '}
          {state?.opened
            ? 'WhatsApp sudah dibuka di tab baru — tekan kirim agar admin menerima pesanan Anda.'
            : 'Tekan tombol di bawah untuk mengirim pesanan ke WhatsApp admin.'}
        </p>
        <a href={waUrl} target="_blank" rel="noreferrer" className={btn('wa', 'lg', 'w-full')}>
          <FiMessageCircle /> {state?.opened ? 'Buka WhatsApp lagi' : 'Kirim Pesanan ke WhatsApp'}
        </a>

        {order && (
          <div className="w-full rounded-xl bg-bg p-3 text-left">
            <Row label="Tanggal">{formatDateTime(order.createdAt)}</Row>
            <Row label="Nama">{order.customerName}</Row>
            <Row label="Pengiriman">{DELIVERY_METHODS[order.deliveryMethod]}</Row>
            <Row label="Pembayaran">{PAYMENT_METHODS[order.paymentMethod]}</Row>
            <div className="mt-1.5 border-t border-dashed border-line-2 pt-1.5">
              {order.items.map((it) => (
                <Row key={`${it.productId}-${it.fried}`} label={`${it.name}${it.fried ? ' (digoreng)' : ''} × ${it.qty}`}>
                  {formatRupiah(it.subtotal)}
                </Row>
              ))}
            </div>
            <Row label="Total" total>
              {formatRupiah(order.total)}
            </Row>
          </div>
        )}
        <Link to="/produk" className={btn('ghost')}>
          Kembali belanja
        </Link>
      </div>
    </Page>
  );
}
