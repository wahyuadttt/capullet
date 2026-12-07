import { api } from './apiClient';

export const orderApi = {
  /** Publik: pelanggan membuat pesanan (sebelum diarahkan ke WhatsApp) */
  create: (data) => api.post('/orders', data),
  /** Admin – params: search, status, start, end */
  list: (params) => api.get('/orders', params),
  update: (id, data) => api.put(`/orders/${id}`, data),
  /** Status "selesai" otomatis mencatat penjualan & memotong stok */
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
  remove: (id) => api.del(`/orders/${id}`),
};

export const salesApi = {
  /** Kelola Penjualan – params: search, start, end, source (manual|order) */
  list: (params) => api.get('/sales', params),
  /** data: { date, note, items: [{ productId, qty, price? }] } */
  create: (data) => api.post('/sales', data),
  update: (id, data) => api.put(`/sales/${id}`, data),
  remove: (id) => api.del(`/sales/${id}`),
};

export const purchaseApi = {
  /** params: search, start, end, productId */
  list: (params) => api.get('/purchases', params),
  /** Saran nama barang yang pernah dibeli: [{ name, unit, count }] */
  items: () => api.get('/purchases/items'),
  /** data: { date, note, items: [{ name, qty?, unit?, productId?, subtotal }] } */
  create: (data) => api.post('/purchases', data),
  update: (id, data) => api.put(`/purchases/${id}`, data),
  remove: (id) => api.del(`/purchases/${id}`),
};

export const reportApi = {
  dashboard: () => api.get('/dashboard'),
  /** params: start, end (YYYY-MM-DD) */
  sales: (params) => api.get('/reports/sales', params),
  purchases: (params) => api.get('/reports/purchases', params),
  products: () => api.get('/reports/products'),
};
