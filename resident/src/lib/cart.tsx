/**
 * Sample cart store for the resident app.
 *
 * Cart lines are kept in React state so every screen shares the same basket.
 * On web the basket is also mirrored into localStorage so a reload does not
 * lose it; native platforms simply stay in memory until Module R3 wires the
 * cart to the API.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { SAMPLE_PRODUCTS, type SampleProduct } from '@/lib/sample-catalog';

export type CartItem = {
  product: SampleProduct;
  quantity: number;
};

type StorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

type CartContextValue = {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  quantityFor: (productId: string) => number;
  addItem: (product: SampleProduct, quantity?: number) => void;
  increment: (productId: string) => void;
  decrement: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const STORAGE_KEY = 'smartbulk.cart.v1';
const MAX_QUANTITY = 99;

function getStorage(): StorageLike | null {
  try {
    const storage = (
      globalThis as {
        localStorage?: StorageLike;
      }
    ).localStorage;
    return storage ?? null;
  } catch {
    return null;
  }
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(value)));
}

function readStoredCart(): CartItem[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((row) => {
      if (!row || typeof row !== 'object') return [];
      const { id, quantity } = row as { id?: unknown; quantity?: unknown };
      if (typeof id !== 'string') return [];
      const product = SAMPLE_PRODUCTS.find((entry) => entry.id === id);
      if (!product) return [];
      return [{ product, quantity: clampQuantity(Number(quantity)) }];
    });
  } catch {
    return [];
  }
}

function writeStoredCart(items: CartItem[]) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify(items.map((item) => ({ id: item.product.id, quantity: item.quantity })))
    );
  } catch {
    // Storage can be blocked (private mode); the in-memory cart still works.
  }
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setItems(readStoredCart());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeStoredCart(items);
  }, [items, ready]);

  const addItem = useCallback((product: SampleProduct, quantity = 1) => {
    setItems((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: clampQuantity(item.quantity + quantity) }
            : item
        );
      }
      return [...current, { product, quantity: clampQuantity(quantity) }];
    });
  }, []);

  const increment = useCallback((productId: string) => {
    setItems((current) =>
      current.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: clampQuantity(item.quantity + 1) }
          : item
      )
    );
  }, []);

  const decrement = useCallback((productId: string) => {
    setItems((current) =>
      current.flatMap((item) => {
        if (item.product.id !== productId) return [item];
        if (item.quantity <= 1) return [];
        return [{ ...item, quantity: item.quantity - 1 }];
      })
    );
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((current) => {
      if (quantity <= 0) return current.filter((item) => item.product.id !== productId);
      return current.map((item) =>
        item.product.id === productId ? { ...item, quantity: clampQuantity(quantity) } : item
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const quantityFor = useCallback(
    (productId: string) => items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [items]
  );

  const totals = useMemo(() => {
    return items.reduce(
      (sum, item) => ({
        totalItems: sum.totalItems + item.quantity,
        subtotal: sum.subtotal + item.product.price * item.quantity,
        mrpTotal: sum.mrpTotal + item.product.mrp * item.quantity,
      }),
      { totalItems: 0, subtotal: 0, mrpTotal: 0 }
    );
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: totals.totalItems,
      subtotal: totals.subtotal,
      mrpTotal: totals.mrpTotal,
      savings: Math.max(0, totals.mrpTotal - totals.subtotal),
      quantityFor,
      addItem,
      increment,
      decrement,
      setQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      totals,
      quantityFor,
      addItem,
      increment,
      decrement,
      setQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
