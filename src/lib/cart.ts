// The cart, kept with Zustand and saved in the phone's localStorage, so it
// survives a refresh or a closed tab, and works without logging in or internet.
import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartLine = {
  id: number;
  title: string;
  /** Whole taka, as shown when added. The server checks prices again at order time. */
  price: number;
  image: string;
  /** The most the customer can have in the cart. */
  stock: number;
  quantity: number;
};

export type CartProduct = Omit<CartLine, "quantity">;

type CartState = {
  lines: CartLine[];
  /** Adds one, or puts the product in the cart with quantity 1. */
  add: (product: CartProduct) => void;
  /** Sets a quantity, kept between 0 and the stock. 0 removes the product. */
  setQuantity: (id: number, quantity: number) => void;
  /** Updates prices and stock from the shop's newest list; drops products no longer sold. */
  sync: (products: CartProduct[]) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (product) =>
        set((state) => {
          const line = state.lines.find((item) => item.id === product.id);
          if (line) return { lines: withQuantity(state.lines, product.id, line.quantity + 1) };
          if (product.stock < 1) return state;
          return { lines: [...state.lines, { ...product, quantity: 1 }] };
        }),
      setQuantity: (id, quantity) =>
        set((state) => ({ lines: withQuantity(state.lines, id, quantity) })),
      sync: (products) =>
        set((state) => ({
          lines: state.lines.flatMap((line) => {
            const product = products.find((item) => item.id === line.id);
            const quantity = Math.min(line.quantity, product?.stock ?? 0);
            return product && quantity > 0 ? [{ ...product, quantity }] : [];
          }),
        })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: "dhaka-grocery-cart", // the localStorage key
      partialize: (state) => ({ lines: state.lines }), // save only the lines
      // The server has no localStorage, so it always renders an empty cart.
      // We load the saved cart after the page appears (see CartLoader), so
      // the first screen matches the server's HTML.
      skipHydration: true,
    },
  ),
);

// These run only in the browser. On the server, Zustand has no localStorage
// and therefore no "persist" helpers, so we must not touch them there.
const whenCartLoads = (onChange: () => void) => useCart.persist.onFinishHydration(onChange);
const isCartLoaded = () => useCart.persist.hasHydrated();

/** False until the saved cart has been read from the phone, so we never flash "empty cart". */
export function useCartLoaded(): boolean {
  return useSyncExternalStore(whenCartLoads, isCartLoaded, () => false);
}

function withQuantity(lines: CartLine[], id: number, quantity: number): CartLine[] {
  return lines
    .map((line) =>
      line.id === id ? { ...line, quantity: Math.min(Math.max(quantity, 0), line.stock) } : line,
    )
    .filter((line) => line.quantity > 0);
}
