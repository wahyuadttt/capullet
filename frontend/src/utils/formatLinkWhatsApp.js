/** Susun link wa.me (checkout pesanan & kontak) untuk WhatsApp admin Capullet. */
import { WA_NUMBER, STORE, PAYMENT_METHODS, DELIVERY_METHODS } from './config';
import { formatRupiah } from './formatRupiah';
import { normalizePhone } from './format';

/** Susun pesan pesanan yang dikirim pelanggan ke WhatsApp admin Capullet. */
export function buildOrderMessage(order) {
  const lines = [
    `Halo ${STORE.name}, saya ingin memesan:`,
    '',
    `*No. Pesanan:* ${order.code}`,
    '',
    ...order.items.map((it, i) => `${i + 1}. ${it.name}${it.fried ? ' (Digoreng)' : ''} x${it.qty} = ${formatRupiah(it.subtotal)}`),
    '',
    `*Total:* ${formatRupiah(order.total)}`,
    '',
    `*Nama:* ${order.customerName}`,
    `*No. HP:* ${order.phone}`,
    `*Pengiriman:* ${DELIVERY_METHODS[order.deliveryMethod] || order.deliveryMethod}`,
  ];
  if (order.deliveryMethod === 'kurir' && order.address) lines.push(`*Alamat:* ${order.address}`);
  lines.push(`*Pembayaran:* ${PAYMENT_METHODS[order.paymentMethod] || order.paymentMethod}`);
  if (order.note) lines.push(`*Catatan:* ${order.note}`);
  if (order.deliveryMethod === 'kurir') lines.push('_Ongkos kirim kurir menyusul._');
  lines.push('', 'Mohon konfirmasi ketersediaan dan total pembayarannya. Terima kasih!');
  return lines.join('\n');
}

export const waLink = (text, number) =>
  `https://wa.me/${normalizePhone(number || WA_NUMBER)}?text=${encodeURIComponent(text)}`;

/** Link checkout ke WhatsApp admin; `number` diambil dari Kelola Konten (fallback .env). */
export const orderWaLink = (order, number) => waLink(buildOrderMessage(order), number || WA_NUMBER);

/** Link chat admin -> pelanggan (dipakai di panel admin). */
export const customerWaLink = (order) =>
  waLink(`Halo ${order.customerName}, terkait pesanan ${STORE.name} nomor ${order.code}...`, order.phone);
