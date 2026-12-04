import { useEffect, useState } from 'react';
import { api } from './apiClient';
import { withImage } from './formData';
import { DEFAULT_CONTENT } from '../utils/config';

export const contentApi = {
  /** Publik: pengaturan toko + faq[] + about[] (section Tentang Kami) */
  get: () => api.get('/content'),
  /** Admin: perbarui pengaturan toko (whatsapp, alamat, jam buka, ...) */
  update: (data) => api.put('/content', data),
};

export const faqApi = {
  /** Admin: semua FAQ termasuk yang nonaktif */
  list: () => api.get('/content/faq'),
  create: (data) => api.post('/content/faq', data),
  update: (id, data) => api.put(`/content/faq/${id}`, data),
  remove: (id) => api.del(`/content/faq/${id}`),
};

export const aboutApi = {
  /** Admin: section Tentang Kami (tabel tentang_kami) */
  list: () => api.get('/content/about'),
  create: (data) => api.post('/content/about', withImage(data)),
  update: (id, data) => api.put(`/content/about/${id}`, withImage(data)),
  remove: (id) => api.del(`/content/about/${id}`),
};

/** Normalisasi konten dari server: hours = JSON string, faq & about = array dari tabel. */
export function parseContent(raw = {}) {
  const merged = { ...DEFAULT_CONTENT, ...raw };
  let hours = DEFAULT_CONTENT.hours;
  try {
    const x = Array.isArray(merged.hours) ? merged.hours : JSON.parse(merged.hours);
    if (Array.isArray(x)) hours = x;
  } catch {
    /* pakai default */
  }
  const faq = Array.isArray(raw.faq) ? raw.faq.map((f) => ({ q: f.question ?? f.q, a: f.answer ?? f.a })) : DEFAULT_CONTENT.faq;
  const about = Array.isArray(raw.about) && raw.about.length ? raw.about : DEFAULT_CONTENT.about;
  return { ...merged, hours, faq, about };
}

// cache sederhana agar konten hanya diambil sekali per kunjungan
let cache = null;
let pending = null;
const listeners = new Set();
export function invalidateContent(next) {
  cache = next ? parseContent(next) : null;
  pending = null;
  listeners.forEach((fn) => fn(cache));
}

/** Hook konten situs (alamat, kontak, jam buka, tentang kami, FAQ). Selalu mengembalikan nilai (default bila gagal). */
export function useContent() {
  const [content, setContent] = useState(cache || parseContent());
  useEffect(() => {
    listeners.add(setContent);
    if (!cache) {
      pending ||= contentApi
        .get()
        .then((data) => (cache = parseContent(data)))
        .catch(() => (cache = parseContent()));
      pending.then((c) => setContent(c));
    }
    return () => listeners.delete(setContent);
  }, []);
  return content || parseContent();
}
