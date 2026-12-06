/**
 * MOCK REST API – meniru backend Capullet selama database MySQL belum tersedia.
 * Data disimpan di localStorage browser. Setiap handler mengikuti kontrak di docs/API.md.
 *
 * Untuk beralih ke backend asli: set VITE_USE_MOCK=false pada .env.
 */
import { createSeed, makeOrderCode } from './mockData';
import { analyzeSentiment } from './sentiment';
import { toDateKey, dateRangeKeys, addDays, isValidPhone, normalizePhone } from '../../utils/format';

const DB_KEY = 'capullet_mock_db_v4';
const LATENCY = 250;

// ---------- penyimpanan ----------
let memoryDb = null;
const loadDb = () => {
  if (memoryDb) return memoryDb;
  try {
    const raw = localStorage.getItem(DB_KEY);
    memoryDb = raw ? JSON.parse(raw) : null;
  } catch {
    memoryDb = null;
  }
  if (!memoryDb) {
    memoryDb = createSeed();
    saveDb();
  }
  return memoryDb;
};
const saveDb = () => {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(memoryDb));
  } catch {
    /* kuota penuh – data tetap ada di memori selama sesi */
  }
};
export const resetMockDb = () => {
  memoryDb = createSeed();
  saveDb();
};

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
const productFlags = (b) => ({
  isActive: b.isActive !== false,
  isBestSeller: Boolean(b.isBestSeller),
  canFry: Boolean(b.canFry),
  fryPrice: b.canFry ? Math.max(0, Number(b.fryPrice) || 0) : 0,
});
const nextId = (rows) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
const now = () => new Date().toISOString();

// ---------- helper respons ----------
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
const ok = (data, message = 'OK', status = 200) => ({ status, body: { success: true, message, data } });
const fail = (status, message, errors) => {
  throw new HttpError(status, message, errors);
};
const requireAdmin = (ctx) => {
  if (!ctx.admin) fail(401, 'Sesi habis. Masuk lagi, ya.');
};
const toNumber = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
const inRange = (iso, start, end) => {
  const key = iso.length === 10 ? iso : toDateKey(iso);
  return (!start || key >= start) && (!end || key <= end);
};

// ---------- enrich ----------
const productStats = (db) => {
  const stats = {};
  db.reviews.forEach((r) => {
    stats[r.productId] ??= { sum: 0, count: 0, sold: 0 };
    stats[r.productId].sum += r.rating;
    stats[r.productId].count += 1;
  });
  db.orders
    .filter((o) => o.status === 'selesai')
    .forEach((o) =>
      o.items.forEach((it) => {
        stats[it.productId] ??= { sum: 0, count: 0, sold: 0 };
        stats[it.productId].sold += it.qty;
      }),
    );
  return stats;
};
const enrichProduct = (db, product, stats = productStats(db)) => {
  const s = stats[product.id] || { sum: 0, count: 0, sold: 0 };
  const category = db.categories.find((c) => c.id === product.categoryId);
  return {
    ...product,
    categoryName: category?.name || 'Tanpa Kategori',
    rating: s.count ? Number((s.sum / s.count).toFixed(1)) : 0,
    reviewCount: s.count,
    sold: s.sold,
  };
};

// ---------- validasi ----------
const validateProduct = (db, body) => {
  const errors = {};
  if (!body.name?.trim()) errors.name = 'Nama produk wajib diisi';
  if (!db.categories.some((c) => c.id === Number(body.categoryId))) errors.categoryId = 'Pilih kategori';
  if (!(toNumber(body.price) > 0)) errors.price = 'Harga harus lebih dari 0';
  if (!(toNumber(body.stock) >= 0)) errors.stock = 'Stok tidak boleh negatif';
  if (body.canFry && !(toNumber(body.fryPrice) >= 0)) errors.fryPrice = 'Harga tambahan goreng tidak valid';
  if (Object.keys(errors).length) fail(422, 'Ada isian yang belum benar', errors);
};

const buildOrderItems = (db, items, previous = []) => {
  if (!Array.isArray(items) || !items.length) fail(422, 'Tambah minimal 1 produk');
  const merged = {};
  items.forEach((it) => {
    const key = `${Number(it.productId)}-${it.fried ? 1 : 0}`;
    merged[key] = (merged[key] || 0) + Math.max(0, Math.floor(Number(it.qty) || 0));
  });
  const perProduct = {};
  const result = Object.entries(merged).map(([key, qty]) => {
    const [id, friedFlag] = key.split('-');
    const product = db.products.find((p) => p.id === Number(id));
    if (!product) fail(422, 'Produk tidak ditemukan. Mungkin sudah dihapus.');
    if (qty < 1) fail(422, `Jumlah ${product.name} minimal 1`);
    const fried = friedFlag === '1' && product.canFry;
    const price = product.price + (fried ? product.fryPrice : 0);
    perProduct[product.id] = (perProduct[product.id] || 0) + qty;
    return { productId: product.id, name: product.name, price, fried, qty, subtotal: price * qty };
  });
  Object.entries(perProduct).forEach(([id, qty]) => {
    const product = db.products.find((p) => p.id === Number(id));
    const reserved = previous.filter((x) => x.productId === product.id).reduce((s, x) => s + x.qty, 0);
    if (qty > product.stock + reserved) fail(422, `Stok ${product.name} tinggal ${product.stock + reserved}`);
  });
  return result;
};
const adjustStock = (db, items, direction) => {
  items.forEach((it) => {
    const product = db.products.find((p) => p.id === it.productId);
    if (product) product.stock = Math.max(0, product.stock + direction * it.qty);
  });
};
const validateCustomer = (body, { requireContact }) => {
  const errors = {};
  if (!body.customerName?.trim()) errors.customerName = 'Nama wajib diisi';
  if (requireContact || body.phone) {
    if (!isValidPhone(body.phone)) errors.phone = 'Nomor WhatsApp tidak valid';
  }
  if (body.deliveryMethod === 'kurir' && !body.address?.trim()) errors.address = 'Alamat wajib diisi untuk pengantaran';
  if (Object.keys(errors).length) fail(422, 'Lengkapi isian yang ditandai', errors);
};

// ---------- route handlers ----------
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const regex = new RegExp(
    `^${pattern.replace(/:([a-zA-Z]+)/g, (_, k) => {
      keys.push(k);
      return '([^/]+)';
    })}$`,
  );
  routes.push({ method, regex, keys, handler });
};

// AUTH
route('POST', '/auth/login', (db, { body }) => {
  const login = String(body?.username || '').trim().toLowerCase();
  const admin = db.admins.find((a) => a.username.toLowerCase() === login || a.email.toLowerCase() === login);
  if (!admin || admin.password !== body?.password) fail(401, 'Nama pengguna atau kata sandi belum cocok');
  const { password: _pw, ...user } = admin;
  return ok({ token: `mock-token-${admin.id}`, user }, 'Login berhasil');
});
route('GET', '/auth/me', (db, ctx) => {
  requireAdmin(ctx);
  const { password: _pw, ...user } = ctx.admin;
  return ok(user);
});
route('POST', '/auth/logout', () => ok(null, 'Logout berhasil'));

// KATEGORI
route('GET', '/categories', (db) =>
  ok(
    db.categories.map((c) => ({ ...c, productCount: db.products.filter((p) => p.categoryId === c.id).length })),
  ),
);
route('POST', '/categories', (db, ctx) => {
  requireAdmin(ctx);
  const name = ctx.body?.name?.trim();
  if (!name) fail(422, 'Isi nama kategori', { name: 'Isi nama kategori' });
  if (db.categories.some((c) => c.name.toLowerCase() === name.toLowerCase()))
    fail(422, 'Nama kategori ini sudah dipakai', { name: 'Nama kategori ini sudah dipakai' });
  const category = {
    id: nextId(db.categories),
    name,
    slug: slugify(name),
    description: ctx.body.description?.trim() || '',
    image: ctx.body.image || null,
    createdAt: now(),
  };
  db.categories.push(category);
  return ok(category, 'Kategori ditambahkan', 201);
});
route('PUT', '/categories/:id', (db, ctx) => {
  requireAdmin(ctx);
  const category = db.categories.find((c) => c.id === Number(ctx.params.id));
  if (!category) fail(404, 'Kategori tidak ditemukan. Mungkin sudah dihapus.');
  const name = ctx.body?.name?.trim();
  if (!name) fail(422, 'Isi nama kategori', { name: 'Isi nama kategori' });
  if (db.categories.some((c) => c.id !== category.id && c.name.toLowerCase() === name.toLowerCase()))
    fail(422, 'Nama kategori ini sudah dipakai', { name: 'Nama kategori ini sudah dipakai' });
  Object.assign(category, { name, slug: slugify(name), description: ctx.body.description?.trim() || '', image: ctx.body.image ?? category.image });
  return ok(category, 'Kategori diperbarui');
});
route('DELETE', '/categories/:id', (db, ctx) => {
  requireAdmin(ctx);
  const id = Number(ctx.params.id);
  const used = db.products.filter((p) => p.categoryId === id).length;
  if (used) fail(409, `Kategori masih berisi ${used} produk. Pindahkan dulu produknya.`);
  db.categories = db.categories.filter((c) => c.id !== id);
  return ok(null, 'Kategori dihapus');
});

// PRODUK (lihat produk + filter, search, sort)
route('GET', '/products', (db, { query, admin }) => {
  const stats = productStats(db);
  let list = db.products.map((p) => enrichProduct(db, p, stats));
  if (!(admin && query.includeInactive === 'true')) list = list.filter((p) => p.isActive);

  const search = (query.search || '').trim().toLowerCase();
  if (search) list = list.filter((p) => `${p.name} ${p.description} ${p.categoryName}`.toLowerCase().includes(search));
  if (query.category) list = list.filter((p) => p.categoryId === Number(query.category));
  if (query.minPrice) list = list.filter((p) => p.price >= Number(query.minPrice));
  if (query.maxPrice) list = list.filter((p) => p.price <= Number(query.maxPrice));
  if (query.inStock === 'true') list = list.filter((p) => p.stock > 0);
  if (query.minRating) list = list.filter((p) => p.rating >= Number(query.minRating));
  if (query.status === 'active') list = list.filter((p) => p.isActive);
  if (query.status === 'inactive') list = list.filter((p) => !p.isActive);

  const sorters = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    name_asc: (a, b) => a.name.localeCompare(b.name, 'id'),
    name_desc: (a, b) => b.name.localeCompare(a.name, 'id'),
    popular: (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller) || b.sold - a.sold,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    stock_asc: (a, b) => a.stock - b.stock,
  };
  list.sort(sorters[query.sort] || sorters.newest);
  return ok(list);
});
route('GET', '/products/:id', (db, { params, admin }) => {
  const product = db.products.find((p) => p.id === Number(params.id));
  if (!product || (!product.isActive && !admin)) fail(404, 'Produk tidak ditemukan. Mungkin sudah dihapus.');
  return ok(enrichProduct(db, product));
});
route('POST', '/products', (db, ctx) => {
  requireAdmin(ctx);
  validateProduct(db, ctx.body);
  const b = ctx.body;
  const product = {
    id: nextId(db.products),
    categoryId: Number(b.categoryId),
    name: b.name.trim(),
    price: Number(b.price),
    stock: Number(b.stock),
    description: b.description?.trim() || '',
    image: b.image || null,
    ...productFlags(b),
    createdAt: now(),
  };
  db.products.push(product);
  return ok(enrichProduct(db, product), 'Produk ditambahkan', 201);
});
route('PUT', '/products/:id', (db, ctx) => {
  requireAdmin(ctx);
  const product = db.products.find((p) => p.id === Number(ctx.params.id));
  if (!product) fail(404, 'Produk tidak ditemukan. Mungkin sudah dihapus.');
  validateProduct(db, ctx.body);
  const b = ctx.body;
  Object.assign(product, {
    categoryId: Number(b.categoryId),
    name: b.name.trim(),
    price: Number(b.price),
    stock: Number(b.stock),
    description: b.description?.trim() || '',
    image: b.image || null,
    ...productFlags(b),
  });
  return ok(enrichProduct(db, product), 'Produk diperbarui');
});
route('DELETE', '/products/:id', (db, ctx) => {
  requireAdmin(ctx);
  const id = Number(ctx.params.id);
  if (!db.products.some((p) => p.id === id)) fail(404, 'Produk tidak ditemukan. Mungkin sudah dihapus.');
  db.products = db.products.filter((p) => p.id !== id);
  db.reviews = db.reviews.filter((r) => r.productId !== id);
  return ok(null, 'Produk dihapus');
});

// ULASAN & SENTIMEN
route('GET', '/products/:id/reviews', (db, { params }) =>
  ok(
    db.reviews
      .filter((r) => r.productId === Number(params.id))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  ),
);
route('POST', '/products/:id/reviews', (db, { params, body }) => {
  const product = db.products.find((p) => p.id === Number(params.id) && p.isActive);
  if (!product) fail(404, 'Produk tidak ditemukan. Mungkin sudah dihapus.');
  const errors = {};
  if (!body?.name?.trim()) errors.name = 'Nama wajib diisi';
  const rating = Number(body?.rating);
  if (!(rating >= 1 && rating <= 5)) errors.rating = 'Pilih rating 1–5 bintang';
  if (!body?.comment?.trim() || body.comment.trim().length < 5) errors.comment = 'Ulasan minimal 5 karakter';
  if (Object.keys(errors).length) fail(422, 'Lengkapi isian yang ditandai', errors);
  const s = analyzeSentiment(body.comment);
  const review = {
    id: nextId(db.reviews),
    productId: product.id,
    name: body.name.trim(),
    rating,
    comment: body.comment.trim(),
    sentiment: s.label,
    sentimentScore: s.score,
    createdAt: now(),
  };
  db.reviews.push(review);
  return ok(review, 'Terima kasih atas ulasan Anda!', 201);
});
route('GET', '/reviews', (db, ctx) => {
  requireAdmin(ctx);
  const { query } = ctx;
  let list = db.reviews.map((r) => ({
    ...r,
    productName: db.products.find((p) => p.id === r.productId)?.name || '(produk dihapus)',
  }));
  if (query.productId) list = list.filter((r) => r.productId === Number(query.productId));
  if (query.rating) list = list.filter((r) => r.rating === Number(query.rating));
  const search = (query.search || '').trim().toLowerCase();
  if (search) list = list.filter((r) => `${r.name} ${r.comment} ${r.productName}`.toLowerCase().includes(search));

  const summary = { total: list.length, positif: 0, netral: 0, negatif: 0, avgRating: 0 };
  list.forEach((r) => {
    summary[r.sentiment] += 1;
    summary.avgRating += r.rating;
  });
  summary.avgRating = list.length ? Number((summary.avgRating / list.length).toFixed(1)) : 0;

  if (query.sentiment) list = list.filter((r) => r.sentiment === query.sentiment);
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok({ reviews: list, summary });
});
route('DELETE', '/reviews/:id', (db, ctx) => {
  requireAdmin(ctx);
  db.reviews = db.reviews.filter((r) => r.id !== Number(ctx.params.id));
  return ok(null, 'Ulasan dihapus');
});

// PESANAN / PENJUALAN
route('POST', '/orders', (db, ctx) => {
  const b = ctx.body || {};
  const byAdmin = Boolean(ctx.admin) && b.source === 'offline';
  validateCustomer(b, { requireContact: !byAdmin });
  const items = buildOrderItems(db, b.items);
  const id = nextId(db.orders);
  const createdAt = byAdmin && b.date ? new Date(`${b.date}T${new Date().toTimeString().slice(0, 8)}`).toISOString() : now();
  const status = byAdmin && b.status ? b.status : 'pending';
  const order = {
    id,
    code: makeOrderCode(createdAt, id),
    customerName: b.customerName.trim(),
    phone: b.phone ? normalizePhone(b.phone) : '',
    address: b.address?.trim() || '',
    deliveryMethod: b.deliveryMethod || 'pickup',
    paymentMethod: b.paymentMethod || 'transfer',
    note: b.note?.trim() || '',
    items,
    total: items.reduce((s, it) => s + it.subtotal, 0),
    status,
    source: byAdmin ? 'offline' : 'website',
    createdAt,
    updatedAt: createdAt,
  };
  if (status !== 'dibatalkan') adjustStock(db, items, -1);
  db.orders.push(order);
  return ok(order, 'Pesanan berhasil dibuat', 201);
});
route('GET', '/orders', (db, ctx) => {
  requireAdmin(ctx);
  const { query } = ctx;
  let list = [...db.orders];
  if (query.status) list = list.filter((o) => o.status === query.status);
  if (query.source) list = list.filter((o) => o.source === query.source);
  if (query.start || query.end) list = list.filter((o) => inRange(o.createdAt, query.start, query.end));
  const search = (query.search || '').trim().toLowerCase();
  if (search)
    list = list.filter((o) =>
      `${o.code} ${o.customerName} ${o.phone} ${o.items.map((i) => i.name).join(' ')}`.toLowerCase().includes(search),
    );
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(list);
});
route('PUT', '/orders/:id', (db, ctx) => {
  requireAdmin(ctx);
  const order = db.orders.find((o) => o.id === Number(ctx.params.id));
  if (!order) fail(404, 'Pesanan tidak ditemukan. Mungkin sudah dihapus.');
  const b = ctx.body || {};
  validateCustomer(b, { requireContact: false });
  const wasActive = order.status !== 'dibatalkan';
  const items = buildOrderItems(db, b.items, wasActive ? order.items : []);
  if (wasActive) adjustStock(db, order.items, +1);
  const status = b.status || order.status;
  if (status !== 'dibatalkan') adjustStock(db, items, -1);
  Object.assign(order, {
    customerName: b.customerName.trim(),
    phone: b.phone ? normalizePhone(b.phone) : '',
    address: b.address?.trim() || '',
    deliveryMethod: b.deliveryMethod || order.deliveryMethod,
    paymentMethod: b.paymentMethod || order.paymentMethod,
    note: b.note?.trim() || '',
    items,
    total: items.reduce((s, it) => s + it.subtotal, 0),
    status,
    updatedAt: now(),
  });
  if (b.date) order.createdAt = new Date(`${b.date}T${new Date(order.createdAt).toTimeString().slice(0, 8)}`).toISOString();
  return ok(order, 'Penjualan diperbarui');
});
route('PATCH', '/orders/:id/status', (db, ctx) => {
  requireAdmin(ctx);
  const order = db.orders.find((o) => o.id === Number(ctx.params.id));
  if (!order) fail(404, 'Pesanan tidak ditemukan. Mungkin sudah dihapus.');
  const status = ctx.body?.status;
  if (!['pending', 'diproses', 'dikirim', 'selesai', 'dibatalkan'].includes(status)) fail(422, 'Status ini tidak bisa dipilih');
  if (order.status !== 'dibatalkan' && status === 'dibatalkan') adjustStock(db, order.items, +1);
  if (order.status === 'dibatalkan' && status !== 'dibatalkan') {
    buildOrderItems(db, order.items); // cek stok cukup
    adjustStock(db, order.items, -1);
  }
  order.status = status;
  order.updatedAt = now();
  return ok(order, 'Status pesanan diperbarui');
});
route('DELETE', '/orders/:id', (db, ctx) => {
  requireAdmin(ctx);
  const order = db.orders.find((o) => o.id === Number(ctx.params.id));
  if (!order) fail(404, 'Pesanan tidak ditemukan. Mungkin sudah dihapus.');
  if (order.status !== 'dibatalkan' && order.status !== 'selesai') adjustStock(db, order.items, +1);
  db.orders = db.orders.filter((o) => o.id !== order.id);
  return ok(null, 'Penjualan dihapus');
});

// BELANJA BAHAN BAKU
const validatePurchase = (body) => {
  const errors = {};
  if (!body?.date) errors.date = 'Tanggal wajib diisi';
  if (!body?.materialName?.trim()) errors.materialName = 'Nama bahan wajib diisi';
  if (!(toNumber(body?.qty) > 0)) errors.qty = 'Jumlah harus lebih dari 0';
  if (!body?.unit) errors.unit = 'Pilih satuan';
  if (!(toNumber(body?.unitPrice) >= 0)) errors.unitPrice = 'Harga satuan tidak valid';
  if (Object.keys(errors).length) fail(422, 'Ada isian yang belum benar', errors);
};
const purchaseFields = (b) => ({
  date: b.date,
  materialName: b.materialName.trim(),
  qty: Number(b.qty),
  unit: b.unit,
  unitPrice: Number(b.unitPrice),
  total: Math.round(Number(b.qty) * Number(b.unitPrice)),
  supplier: b.supplier?.trim() || '',
  note: b.note?.trim() || '',
});
route('GET', '/purchases', (db, ctx) => {
  requireAdmin(ctx);
  const { query } = ctx;
  let list = [...db.purchases];
  if (query.start || query.end) list = list.filter((p) => inRange(p.date, query.start, query.end));
  const search = (query.search || '').trim().toLowerCase();
  if (search) list = list.filter((p) => `${p.materialName} ${p.supplier} ${p.note}`.toLowerCase().includes(search));
  list.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return ok(list);
});
route('POST', '/purchases', (db, ctx) => {
  requireAdmin(ctx);
  validatePurchase(ctx.body);
  const purchase = { id: nextId(db.purchases), ...purchaseFields(ctx.body), createdAt: now() };
  db.purchases.push(purchase);
  return ok(purchase, 'Belanja bahan baku dicatat', 201);
});
route('PUT', '/purchases/:id', (db, ctx) => {
  requireAdmin(ctx);
  const purchase = db.purchases.find((p) => p.id === Number(ctx.params.id));
  if (!purchase) fail(404, 'Belanja tidak ditemukan. Mungkin sudah dihapus.');
  validatePurchase(ctx.body);
  Object.assign(purchase, purchaseFields(ctx.body));
  return ok(purchase, 'Data belanja diperbarui');
});
route('DELETE', '/purchases/:id', (db, ctx) => {
  requireAdmin(ctx);
  db.purchases = db.purchases.filter((p) => p.id !== Number(ctx.params.id));
  return ok(null, 'Data belanja dihapus');
});

// LAPORAN
const defaultRange = (query) => {
  const end = query.end || toDateKey();
  const start = query.start || toDateKey(addDays(new Date(`${end}T00:00:00`), -29));
  return start <= end ? { start, end } : { start: end, end: start };
};
route('GET', '/reports/sales', (db, ctx) => {
  requireAdmin(ctx);
  const { start, end } = defaultRange(ctx.query);
  const inPeriod = db.orders.filter((o) => inRange(o.createdAt, start, end));
  const done = inPeriod.filter((o) => o.status === 'selesai');

  const daily = Object.fromEntries(dateRangeKeys(start, end).map((k) => [k, { date: k, total: 0, orders: 0 }]));
  const byProduct = {};
  done.forEach((o) => {
    const key = toDateKey(o.createdAt);
    if (daily[key]) {
      daily[key].total += o.total;
      daily[key].orders += 1;
    }
    o.items.forEach((it) => {
      byProduct[it.productId] ??= { productId: it.productId, name: it.name, qty: 0, revenue: 0 };
      byProduct[it.productId].qty += it.qty;
      byProduct[it.productId].revenue += it.subtotal;
    });
  });
  const revenue = done.reduce((s, o) => s + o.total, 0);
  const statusCount = { pending: 0, diproses: 0, dikirim: 0, selesai: 0, dibatalkan: 0 };
  inPeriod.forEach((o) => {
    statusCount[o.status] += 1;
  });

  return ok({
    period: { start, end },
    summary: {
      revenue,
      orders: done.length,
      itemsSold: done.reduce((s, o) => s + o.items.reduce((a, it) => a + it.qty, 0), 0),
      avgOrder: done.length ? Math.round(revenue / done.length) : 0,
      statusCount,
    },
    daily: Object.values(daily),
    topProducts: Object.values(byProduct).sort((a, b) => b.revenue - a.revenue),
    orders: done.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  });
});
route('GET', '/reports/purchases', (db, ctx) => {
  requireAdmin(ctx);
  const { start, end } = defaultRange(ctx.query);
  const list = db.purchases.filter((p) => inRange(p.date, start, end));
  const daily = Object.fromEntries(dateRangeKeys(start, end).map((k) => [k, { date: k, total: 0, count: 0 }]));
  const byMaterial = {};
  const bySupplier = {};
  list.forEach((p) => {
    if (daily[p.date]) {
      daily[p.date].total += p.total;
      daily[p.date].count += 1;
    }
    byMaterial[p.materialName] ??= { name: p.materialName, unit: p.unit, qty: 0, total: 0 };
    byMaterial[p.materialName].qty += p.qty;
    byMaterial[p.materialName].total += p.total;
    const sup = p.supplier || 'Lainnya';
    bySupplier[sup] ??= { name: sup, total: 0, count: 0 };
    bySupplier[sup].total += p.total;
    bySupplier[sup].count += 1;
  });
  const spending = list.reduce((s, p) => s + p.total, 0);
  return ok({
    period: { start, end },
    summary: {
      spending,
      transactions: list.length,
      materials: Object.keys(byMaterial).length,
      avgPerTransaction: list.length ? Math.round(spending / list.length) : 0,
    },
    daily: Object.values(daily),
    byMaterial: Object.values(byMaterial).sort((a, b) => b.total - a.total),
    bySupplier: Object.values(bySupplier).sort((a, b) => b.total - a.total),
    purchases: list.sort((a, b) => b.date.localeCompare(a.date)),
  });
});
route('GET', '/dashboard', (db, ctx) => {
  requireAdmin(ctx);
  const today = toDateKey();
  const monthStart = `${today.slice(0, 8)}01`;
  const done = db.orders.filter((o) => o.status === 'selesai');
  const sumOrders = (list) => list.reduce((s, o) => s + o.total, 0);
  const monthRevenue = sumOrders(done.filter((o) => inRange(o.createdAt, monthStart, today)));
  const monthSpending = db.purchases.filter((p) => inRange(p.date, monthStart, today)).reduce((s, p) => s + p.total, 0);
  const sentiment = { positif: 0, netral: 0, negatif: 0 };
  db.reviews.forEach((r) => {
    sentiment[r.sentiment] += 1;
  });
  const last7 = dateRangeKeys(toDateKey(addDays(new Date(), -6)), today).map((k) => ({
    date: k,
    total: sumOrders(done.filter((o) => toDateKey(o.createdAt) === k)),
  }));
  return ok({
    todayRevenue: sumOrders(done.filter((o) => toDateKey(o.createdAt) === today)),
    monthRevenue,
    monthSpending,
    monthProfit: monthRevenue - monthSpending,
    pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
    processingOrders: db.orders.filter((o) => o.status === 'diproses').length,
    totalProducts: db.products.length,
    activeProducts: db.products.filter((p) => p.isActive).length,
    totalOrders: db.orders.length,
    totalRevenue: sumOrders(done),
    totalCategories: db.categories.length,
    totalPurchases: db.purchases.length,
    totalReviews: db.reviews.length,
    totalActivities: db.activities.length,
    lowStock: db.products.filter((p) => p.stock <= 5).map((p) => ({ id: p.id, name: p.name, stock: p.stock })),
    recentOrders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    sentiment,
    last7,
  });
});

// KEGIATAN (publik)
route('GET', '/activities', (db, { query }) => {
  let list = [...db.activities];
  if (query.category) list = list.filter((a) => a.category === query.category);
  list.sort((a, b) => b.date.localeCompare(a.date));
  return ok(list);
});
const validateActivity = (b) => {
  const errors = {};
  if (!b.title?.trim()) errors.title = 'Judul kegiatan wajib diisi';
  if (!b.date) errors.date = 'Tanggal wajib diisi';
  if (!b.description || b.description.trim().length < 10) errors.description = 'Deskripsi minimal 10 karakter';
  if (Object.keys(errors).length) fail(422, 'Ada isian yang belum benar', errors);
};
const activityFields = (b) => ({
  title: b.title.trim(),
  category: b.category || 'Event',
  badge: b.badge?.trim() || b.category || 'Event',
  location: b.location?.trim() || '',
  description: b.description.trim(),
  image: b.image || null,
  date: b.date,
});
route('POST', '/activities', (db, ctx) => {
  requireAdmin(ctx);
  validateActivity(ctx.body);
  const activity = { id: nextId(db.activities), ...activityFields(ctx.body) };
  db.activities.push(activity);
  return ok(activity, 'Kegiatan ditambahkan', 201);
});
route('PUT', '/activities/:id', (db, ctx) => {
  requireAdmin(ctx);
  const activity = db.activities.find((a) => a.id === Number(ctx.params.id));
  if (!activity) fail(404, 'Kegiatan tidak ditemukan. Mungkin sudah dihapus.');
  validateActivity(ctx.body);
  Object.assign(activity, activityFields(ctx.body));
  return ok(activity, 'Kegiatan diperbarui');
});
route('DELETE', '/activities/:id', (db, ctx) => {
  requireAdmin(ctx);
  const idx = db.activities.findIndex((a) => a.id === Number(ctx.params.id));
  if (idx < 0) fail(404, 'Kegiatan tidak ditemukan. Mungkin sudah dihapus.');
  db.activities.splice(idx, 1);
  return ok(null, 'Kegiatan dihapus');
});

// KONTEN SITUS
route('GET', '/content', (db) => ok(db.content || {}));
route('PUT', '/content', (db, ctx) => {
  requireAdmin(ctx);
  db.content = { ...(db.content || {}) };
  Object.entries(ctx.body || {}).forEach(([k, v]) => {
    db.content[k] = typeof v === 'string' ? v : JSON.stringify(v);
  });
  return ok(db.content, 'Konten diperbarui');
});

// Ulasan terbaru untuk bagian "Kata Mereka" di beranda
route('GET', '/reviews/latest', (db, { query }) => {
  const limit = Number(query.limit) || 8;
  const list = db.reviews
    .filter((r) => r.rating >= 4 && r.sentiment === 'positif')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((r) => ({ ...r, productName: db.products.find((p) => p.id === r.productId)?.name || '' }));
  return ok(list);
});

// ---------- dispatcher ----------
export async function mockRequest(method, url, body, token) {
  await new Promise((r) => setTimeout(r, LATENCY));
  const db = loadDb();
  const [path, queryString = ''] = url.split('?');
  const query = Object.fromEntries(new URLSearchParams(queryString));
  const adminId = token?.startsWith('mock-token-') ? Number(token.replace('mock-token-', '')) : null;
  const admin = db.admins.find((a) => a.id === adminId) || null;

  for (const r of routes) {
    if (r.method !== method) continue;
    const match = path.match(r.regex);
    if (!match) continue;
    const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(match[i + 1])]));
    try {
      const body2 = body ? JSON.parse(JSON.stringify(body)) : body;
      const result = r.handler(db, { params, query, body: body2, admin });
      if (method !== 'GET') saveDb();
      return JSON.parse(JSON.stringify(result));
    } catch (err) {
      if (err instanceof HttpError) {
        memoryDb = null; // batalkan perubahan setengah jalan dengan memuat ulang dari storage
        return { status: err.status, body: { success: false, message: err.message, errors: err.errors } };
      }
      console.error('[mock api]', err);
      memoryDb = null;
      return { status: 500, body: { success: false, message: 'Ada gangguan. Coba lagi sebentar lagi.' } };
    }
  }
  return { status: 404, body: { success: false, message: `Endpoint ${method} ${path} tidak ditemukan` } };
}
