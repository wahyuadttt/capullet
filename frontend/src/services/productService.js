import { api } from './apiClient';
import { withImage } from './formData';

export const categoryApi = {
  /** Publik: kategori aktif. Admin (dengan token): semua kategori */
  list: () => api.get('/categories'),
  create: (data) => api.post('/categories', withImage(data)),
  update: (id, data) => api.put(`/categories/${id}`, withImage(data)),
  remove: (id) => api.del(`/categories/${id}`),
};

export const productApi = {
  /** params: search, category, minPrice, maxPrice, inStock, sort, status, includeInactive (admin) */
  list: (params) => api.get('/products', params),
  get: (id) => api.get(`/products/${id}`),
  /** data.image: data URL baru / URL lama / null */
  create: (data) => api.post('/products', withImage(data)),
  update: (id, data) => api.put(`/products/${id}`, withImage(data)),
  remove: (id) => api.del(`/products/${id}`),
};

export const reviewApi = {
  /** Publik: ulasan positif terbaru untuk bagian "Kata Mereka" */
  latest: (limit = 8) => api.get('/reviews/latest', { limit }),
  /** Ulasan untuk toko (bukan per produk) */
  create: (data) => api.post('/reviews', data),
  /** Admin – params: search, sentiment (positif|negatif|belum), rating, source, status */
  list: (params) => api.get('/reviews', params),
  setActive: (id, isActive) => api.patch(`/reviews/${id}`, { isActive }),
  analyze: (all = false) => api.post('/reviews/analyze', { all }),
  remove: (id) => api.del(`/reviews/${id}`),
};
