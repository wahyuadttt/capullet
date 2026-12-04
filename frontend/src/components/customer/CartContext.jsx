import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/**
 * Keranjang belanja (tanpa login), disimpan di localStorage.
 * Satu produk risol bisa muncul 2 baris: frozen & digoreng (harga + fryPrice).
 * Item: { key, productId, name, categoryName, price, fried, image, stock, qty }
 */
const CartContext = createContext(null);
const CART_KEY = 'capullet_cart_v2';

const itemKey = (productId, fried) => `${productId}-${fried ? 1 : 0}`;
const unitPrice = (product, fried) => product.price + (fried && product.canFry ? product.fryPrice || 0 : 0);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, qty = 1, fried = false) => {
    const key = itemKey(product.id, fried);
    setItems((prev) => {
      const existing = prev.find((it) => it.key === key);
      if (existing) {
        return prev.map((it) => (it.key === key ? { ...it, stock: product.stock, qty: Math.min(product.stock, it.qty + qty) } : it));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          categoryName: product.categoryName,
          price: unitPrice(product, fried),
          fried: Boolean(fried && product.canFry),
          image: product.image,
          stock: product.stock,
          qty: Math.min(product.stock, qty),
        },
      ];
    });
  }, []);

  const updateQty = useCallback((key, qty) => {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, qty: Math.max(1, Math.min(it.stock, qty)) } : it)));
  }, []);

  const removeItem = useCallback((key) => setItems((prev) => prev.filter((it) => it.key !== key)), []);
  const clearCart = useCallback(() => setItems([]), []);

  /** Sinkronkan harga/stok terbaru dari server (dipanggil di halaman keranjang). */
  const syncWithProducts = useCallback((products) => {
    setItems((prev) =>
      prev.map((it) => {
        const p = products.find((x) => x.id === it.productId);
        if (!p) return { ...it, unavailable: true };
        return {
          ...it,
          name: p.name,
          categoryName: p.categoryName,
          price: unitPrice(p, it.fried),
          image: p.image,
          stock: p.stock,
          unavailable: p.stock < 1,
          qty: p.stock < 1 ? it.qty : Math.min(it.qty, p.stock),
        };
      }),
    );
  }, []);

  const value = useMemo(() => {
    const available = items.filter((it) => !it.unavailable);
    return {
      items,
      addItem,
      updateQty,
      removeItem,
      clearCart,
      syncWithProducts,
      totalQty: items.reduce((s, it) => s + it.qty, 0),
      totalPrice: available.reduce((s, it) => s + it.qty * it.price, 0),
      hasUnavailable: items.some((it) => it.unavailable),
      qtyOf: (productId) => items.filter((it) => it.productId === productId).reduce((s, it) => s + it.qty, 0),
    };
  }, [items, addItem, updateQty, removeItem, clearCart, syncWithProducts]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
