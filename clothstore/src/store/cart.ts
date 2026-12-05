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
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  remove: (productId: string, size: string) => void;
  clear: () => void;
};

// Cart lives in the browser (localStorage). Prices are re-checked on the server at checkout.
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item, qty = 1) =>
        set((s) => {
          const found = s.items.find((i) => i.productId === item.productId && i.size === item.size);
          if (found) {
            return {
              items: s.items.map((i) => (i === found ? { ...i, qty: Math.min(20, i.qty + qty) } : i)),
            };
          }
          return { items: [...s.items, { ...item, qty }] };
        }),
      setQty: (productId, size, qty) =>
        set((s) => ({
          items: s.items.map((i) =>
            i.productId === productId && i.size === size ? { ...i, qty: Math.max(1, Math.min(20, qty)) } : i
          ),
        })),
      remove: (productId, size) =>
        set((s) => ({ items: s.items.filter((i) => !(i.productId === productId && i.size === size)) })),
      clear: () => set({ items: [] }),
    }),
    { name: "cart-v1" }
  )
);