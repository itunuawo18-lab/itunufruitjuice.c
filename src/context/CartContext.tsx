import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, Product } from '../types';

const CART_STORAGE_KEY = 'itunus_fruit_juice_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: Product, qty?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  syncProductPrices: (products: Product[]) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.productId === 'string' && typeof item.quantity === 'number' && item.quantity > 0)
      .map((item) => ({
        productId: String(item.productId),
        name: String(item.name ?? 'Juice'),
        unitPrice: Math.max(0, Math.round(Number(item.unitPrice ?? 0))),
        sizeLabel: String(item.sizeLabel ?? '500ml Bottle'),
        imageUrl: String(item.imageUrl ?? ''),
        illustrationKey: item.illustrationKey ?? 'custom',
        quantity: Math.min(100, Math.max(1, Math.round(item.quantity))),
      }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadStoredCart);
  const [isCartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues
    }
  }, [items]);

  const addToCart = useCallback((product: Product, qty = 1) => {
    if (!product.available) return;
    setItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        return prev.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                name: product.name,
                unitPrice: product.price,
                sizeLabel: product.sizeLabel,
                imageUrl: product.imageUrl,
                illustrationKey: product.illustrationKey,
                quantity: Math.min(100, item.quantity + qty),
              }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.price,
          sizeLabel: product.sizeLabel,
          imageUrl: product.imageUrl,
          illustrationKey: product.illustrationKey,
          quantity: Math.min(100, Math.max(1, qty)),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(100, Math.round(quantity)) }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncProductPrices = useCallback((products: Product[]) => {
    if (products.length === 0) return;
    setItems((prev) => {
      let changed = false;
      const next = prev.map((item) => {
        const match = products.find((p) => p.id === item.productId);
        if (!match) return item;
        if (
          match.price !== item.unitPrice ||
          match.name !== item.name ||
          match.imageUrl !== item.imageUrl ||
          match.sizeLabel !== item.sizeLabel
        ) {
          changed = true;
          return {
            ...item,
            unitPrice: match.price,
            name: match.name,
            imageUrl: match.imageUrl,
            sizeLabel: match.sizeLabel,
            illustrationKey: match.illustrationKey,
          };
        }
        return item;
      });
      return changed ? next : prev;
    });
  }, []);

  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      subtotal,
      isCartOpen,
      setCartOpen,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      syncProductPrices,
    }),
    [items, totalItems, subtotal, isCartOpen, addToCart, updateQuantity, removeItem, clearCart, syncProductPrices]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
