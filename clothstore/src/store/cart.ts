import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  size: string;
  qty: number;
  stock?: number; // pieces available when it was added (the server checks again at checkout)
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  remove: (productId: string, size: string) => void;
  clear: () => void;
};

const MAX_QTY = 20;

// How many pieces can this line hold? Other sizes of the same product share the same stock.
function limitFor(items: CartItem[], productId: string, size: string, stock?: number) {
  const cap = Math.min(MAX_QTY, stock ?? MAX_QTY);
  const others = items
    .filter((i) => i.productId === productId && i.size !== size)
    .reduce((n, i) => n + i.qty, 0);
  return Math.max(0, cap - others);
}

// Cart lives in the browser (localStorage). Prices and stock are re-checked on the server at checkout.
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const limit = limitFor(s.items, item.productId, item.size, item.stock);
          if (limit <= 0) return s;
          const found = s.items.find((i) => i.productId === item.productId && i.size === item.size);
          if (found) {
            return {
              items: s.items.map((i) =>
                i === found ? { ...i, stock: item.stock ?? i.stock, qty: Math.min(limit, i.qty + qty) } : i
              ),
            };
          }
          return { items: [...s.items, { ...item, qty: Math.min(limit, qty) }] };
        }),
      setQty: (productId, size, qty) =>
        set((s) => {
          const line = s.items.find((i) => i.productId === productId && i.size === size);
          if (!line) return s;
          const limit = limitFor(s.items, productId, size, line.stock);
          return {
            items: s.items.map((i) =>
              i === line ? { ...i, qty: Math.max(1, Math.min(limit, qty)) } : i
            ),
          };
        }),
      remove: (productId, size) =>
        set((s) => ({ items: s.items.filter((i) => !(i.productId === productId && i.size === size)) })),
      clear: () => set({ items: [] }),
    }),
    { name: "cart-v1" }
  )
);