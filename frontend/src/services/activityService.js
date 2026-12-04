import { api } from './apiClient';
import { withImage } from './formData';

export const activityApi = {
  /** Publik: kegiatan aktif. Admin: semua. params: category, status */
  list: (params) => api.get('/activities', params),
  create: (data) => api.post('/activities', withImage(data)),
  update: (id, data) => api.put(`/activities/${id}`, withImage(data)),
  remove: (id) => api.del(`/activities/${id}`),
};

export const contactApi = {
  /** Publik: kirim pesan dari halaman Kontak */
  send: (data) => api.post('/contacts', data),
  /** Admin – params: status, search */
  list: (params) => api.get('/contacts', params),
  updateStatus: (id, status) => api.patch(`/contacts/${id}`, { status }),
  remove: (id) => api.del(`/contacts/${id}`),
};
