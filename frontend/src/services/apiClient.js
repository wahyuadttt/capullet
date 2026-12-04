import { API_URL } from '../utils/config';

/**
 * HTTP client untuk RESTful API Capullet.
 *
 * Format respons yang diharapkan dari backend:
 *   sukses : { "success": true,  "message": "...", "data": <payload> }
 *   gagal  : { "success": false, "message": "Pesan error", "errors": { field: "..." } }
 *
 * Backend: folder /backend (Node.js + Express + MySQL). Saat development, Vite meneruskan
 * /api dan /uploads ke http://localhost:5000 (lihat vite.config.js).
 */

const TOKEN_KEY = 'capullet_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

const buildQuery = (params) => {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value);
  });
  const str = search.toString();
  return str ? `?${str}` : '';
};

const onUnauthorized = (path) => {
  if (path.startsWith('/auth/login')) return;
  tokenStore.clear();
  window.dispatchEvent(new Event('auth:unauthorized'));
};

export async function request(method, path, { params, body } = {}) {
  const url = `${path}${buildQuery(params)}`;
  const token = tokenStore.get();

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  let response;
  try {
    response = await fetch(`${API_URL}${url}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server. Pastikan backend berjalan dan periksa koneksi internet Anda.');
  }

  let json = {};
  try {
    json = await response.json();
  } catch {
    /* respons tanpa body */
  }

  if (!response.ok) {
    if (response.status === 401) onUnauthorized(path);
    throw new ApiError(json.message || `Request gagal (${response.status})`, response.status, json.errors);
  }
  return json.data;
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
};
