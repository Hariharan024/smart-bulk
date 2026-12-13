/**
 * Cart store for the resident app.
 *
 * Signed in  -> the server cart is the source of truth (`/api/cart`).
 * Signed out -> a guest cart is kept in localStorage and merged on sign-in.
 *
 * The public API of `useCart` is unchanged, so existing screens keep working.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { apiRequest } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { ApiCart, ProductView } from '@/lib/types';
import { toProductView } from '@/lib/types';

export type CartItem = {
  /** Server cart item id when signed in. */
  id?: string;
  product: ProductView;
  quantity: number;
};

type StorageLike = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

type CartContextValue = {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  loading: boolean;
  notice: string | null;
  dismissNotice: () => void;
  quantityFor: (productId: string) => number;
  addItem: (product: ProductView, quantity?: number) => Promise<void>;
  increment: (productId: string) => Promise<void>;
  decrement: (productId: string) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refresh: () => Promise<void>;
};

const GUEST_KEY = 'smartbulk.cart.guest.v1';
const LEGACY_KEY = 'smartbulk.cart.v1';
const MAX_QUANTITY = 99;

function getStorage(): StorageLike | null {
  try {
    return (globalThis as { localStorage?: StorageLike }).localStorage ?? null;
  } catch {
    return null;
  }
}

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_QUANTITY, Math.max(1, Math.floor(value)));
}

function readGuestCart(): CartItem[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(GUEST_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((row) => {
      if (!row || typeof row !== 'object') return [];
      const { product, quantity } = row as { product?: ProductView; quantity?: unknown };
      if (!product || typeof product.id !== 'string' || typeof product.name !== 'string') return [];
      return [{ product, quantity: clampQuantity(Number(quantity)) }];
    });
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItem[]) {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(
      GUEST_KEY,
      JSON.stringify(items.map((item) => ({ product: item.product, quantity: item.quantity })))
    );
  } catch {
    // Storage can be blocked; the in-memory cart still works.
  }
}

function mapServerCart(cart: ApiCart): CartItem[] {
  return cart.items.map((row) => ({
    id: row.id,
    product: toProductView(row.product),
    quantity: row.quantity,
  }));
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Load the guest cart once and drop the old shared key.
  useEffect(() => {
    const storage = getStorage();
    storage?.removeItem(LEGACY_KEY);
    setItems(readGuestCart());
    setReady(true);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) {
      setItems(readGuestCart());
      return;
    }
    const data = await apiRequest<{ cart: ApiCart }>('/cart', { token });
    setItems(mapServerCart(data.cart));
  }, [token]);

  // On sign-in: push guest lines to the server, then load the server cart.
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    if (!token) {
      setItems(readGuestCart());
      return;
    }

    (async () => {
      setLoading(true);
      try {
        const guest = readGuestCart();
        for (const line of guest) {
          try {
            await apiRequest('/cart', {
              method: 'POST',
              token,
              body: { productId: line.product.id, quantity: line.quantity },
            });
          } catch {
            // Skip lines that no longer exist in the catalogue.
          }
        }
        if (guest.length > 0) writeGuestCart([]);

        const data = await apiRequest<{ cart: ApiCart }>('/cart', { token });
        if (!cancelled) setItems(mapServerCart(data.cart));
      } catch (error) {
        if (!cancelled) setNotice(`Could not load your cart. ${messageOf(error)}`);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  // Persist the guest cart only when signed out.
  useEffect(() => {
    if (ready && !token) writeGuestCart(items);
  }, [items, ready, token]);

  const mutate = useCallback(
    async (optimistic: (current: CartItem[]) => CartItem[], request?: () => Promise<void>) => {
      const previous = items;
      setItems(optimistic(previous));
      if (!token || !request) return;
      try {
        await request();
      } catch (error) {
        setNotice(messageOf(error));
        try {
          await refresh();
        } catch {
          setItems(previous);
        }
      }
    },
    [items, token, refresh]
  );

  const addItem = useCallback(
    async (product: ProductView, quantity = 1) => {
      const qty = clampQuantity(quantity);
      await mutate(
        (current) => {
          const existing = current.find((item) => item.product.id === product.id);
          if (existing) {
            return current.map((item) =>
              item.product.id === product.id
                ? { ...item, quantity: clampQuantity(item.quantity + qty) }
                : item
            );
          }
          return [...current, { product, quantity: qty }];
        },
        token
          ? async () => {
              const data = await apiRequest<{ cart: ApiCart }>('/cart', {
                method: 'POST',
                token,
                body: { productId: product.id, quantity: qty },
              });
              setItems(mapServerCart(data.cart));
            }
          : undefined
      );
    },
    [mutate, token]
  );

  const increment = useCallback(
    async (productId: string) => {
      await mutate(
        (current) =>
          current.map((item) =>
            item.product.id === productId
              ? { ...item, quantity: clampQuantity(item.quantity + 1) }
              : item
          ),
        token
          ? async () => {
              const data = await apiRequest<{ cart: ApiCart }>('/cart', {
                method: 'POST',
                token,
                body: { productId, quantity: 1 },
              });
              setItems(mapServerCart(data.cart));
            }
          : undefined
      );
    },
    [mutate, token]
  );

  const decrement = useCallback(
    async (productId: string) => {
      const target = items.find((item) => item.product.id === productId);
      if (!target) return;
      const nextQuantity = target.quantity - 1;
      await mutate(
        (current) =>
          current.flatMap((item) => {
            if (item.product.id !== productId) return [item];
            if (nextQuantity <= 0) return [];
            return [{ ...item, quantity: nextQuantity }];
          }),
        token && target.id
          ? async () => {
              const data = await apiRequest<{ cart: ApiCart }>(
                `/cart/${target.id}`,
                nextQuantity <= 0
                  ? { method: 'DELETE', token }
                  : { method: 'PATCH', token, body: { quantity: nextQuantity } }
              );
              setItems(mapServerCart(data.cart));
            }
          : undefined
      );
    },
    [items, mutate, token]
  );

  const setQuantity = useCallback(
    async (productId: string, quantity: number) => {
      const target = items.find((item) => item.product.id === productId);
      if (!target) return;
      const nextQuantity = Math.floor(quantity);
      await mutate(
        (current) =>
          current.flatMap((item) => {
            if (item.product.id !== productId) return [item];
            if (nextQuantity <= 0) return [];
            return [{ ...item, quantity: clampQuantity(nextQuantity) }];
          }),
        token && target.id
          ? async () => {
              const data = await apiRequest<{ cart: ApiCart }>(
                `/cart/${target.id}`,
                nextQuantity <= 0
                  ? { method: 'DELETE', token }
                  : { method: 'PATCH', token, body: { quantity: clampQuantity(nextQuantity) } }
              );
              setItems(mapServerCart(data.cart));
            }
          : undefined
      );
    },
    [items, mutate, token]
  );

  const removeItem = useCallback(
    async (productId: string) => {
      const target = items.find((item) => item.product.id === productId);
      await mutate(
        (current) => current.filter((item) => item.product.id !== productId),
        token && target?.id
          ? async () => {
              const data = await apiRequest<{ cart: ApiCart }>(`/cart/${target.id}`, {
                method: 'DELETE',
                token,
              });
              setItems(mapServerCart(data.cart));
            }
          : undefined
      );
    },
    [items, mutate, token]
  );

  const clearCart = useCallback(async () => {
    await mutate(
      () => [],
      token
        ? async () => {
            const data = await apiRequest<{ cart: ApiCart }>('/cart', {
              method: 'DELETE',
              token,
            });
            setItems(mapServerCart(data.cart));
          }
        : undefined
    );
  }, [mutate, token]);

  const quantityFor = useCallback(
    (productId: string) => items.find((item) => item.product.id === productId)?.quantity ?? 0,
    [items]
  );

  const totals = useMemo(
    () =>
      items.reduce(
        (sum, item) => ({
          totalItems: sum.totalItems + item.quantity,
          subtotal: sum.subtotal + item.product.price * item.quantity,
          mrpTotal: sum.mrpTotal + item.product.mrp * item.quantity,
        }),
        { totalItems: 0, subtotal: 0, mrpTotal: 0 }
      ),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: totals.totalItems,
      subtotal: totals.subtotal,
      mrpTotal: totals.mrpTotal,
      savings: Math.max(0, totals.mrpTotal - totals.subtotal),
      loading,
      notice,
      dismissNotice: () => setNotice(null),
      quantityFor,
      addItem,
      increment,
      decrement,
      setQuantity,
      removeItem,
      clearCart,
      refresh,
    }),
    [
      items,
      totals,
      loading,
      notice,
      quantityFor,
      addItem,
      increment,
      decrement,
      setQuantity,
      removeItem,
      clearCart,
      refresh,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
