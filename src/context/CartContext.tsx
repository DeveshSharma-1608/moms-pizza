import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartOption = { id: string; name: string; kind: string; extra_price: number };

export type CartItem = {
  key: string;
  productId: string;
  name: string;
  slug: string;
  image: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  options: CartOption[];
  instructions: string;
};

type CartContextValue = {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "key">) => void;
  removeItem: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  itemsTotal: number;
  count: number;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "mmp-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      /* ignore corrupt cart */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const value = useMemo<CartContextValue>(() => {
    const itemsTotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    return {
      items,
      itemsTotal,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      addItem: (item) => {
        const key = `${item.productId}|${item.options
          .map((o) => o.id)
          .sort()
          .join(",")}|${item.instructions.trim()}`;
        setItems((prev) => {
          const existing = prev.find((p) => p.key === key);
          if (existing) {
            return prev.map((p) =>
              p.key === key ? { ...p, quantity: p.quantity + item.quantity } : p,
            );
          }
          return [...prev, { ...item, key }];
        });
      },
      removeItem: (key) => setItems((prev) => prev.filter((p) => p.key !== key)),
      setQuantity: (key, quantity) =>
        setItems((prev) =>
          quantity <= 0
            ? prev.filter((p) => p.key !== key)
            : prev.map((p) => (p.key === key ? { ...p, quantity } : p)),
        ),
      clear: () => setItems([]),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
