"use client";

import { useRef } from "react";
import { useCart, type CartProduct } from "@/lib/cart";

// Every state of this button is the same height, so the card never changes size.
const BOX = "flex h-10 w-full items-center justify-center rounded-lg text-sm font-semibold";

/** "Add" until the product is in the cart, then − quantity + (up to the stock). */
export function AddToCartButton({ product }: { product: CartProduct }) {
  const quantity = useCart(
    (state) => state.lines.find((line) => line.id === product.id)?.quantity ?? 0,
  );
  const add = useCart((state) => state.add);
  const setQuantity = useCart((state) => state.setQuantity);

  // "Add" and "− 1 +" replace each other. Keyboard and screen-reader users would
  // lose their place, so move the focus to the button that took over: the last one.
  const box = useRef<HTMLDivElement>(null);
  function keepFocus() {
    requestAnimationFrame(() =>
      box.current?.querySelector<HTMLButtonElement>("button:last-of-type")?.focus(),
    );
  }

  if (product.stock < 1) {
    return (
      <button type="button" disabled className={`${BOX} bg-gray-100 text-gray-500`}>
        Out of stock
      </button>
    );
  }

  if (quantity === 0) {
    return (
      <div ref={box}>
        <button
          type="button"
          onClick={() => {
            add(product);
            keepFocus();
          }}
          aria-label={`Add ${product.title} to cart`}
          className={`${BOX} border border-green-700 text-green-700 hover:bg-green-50`}
        >
          Add
        </button>
      </div>
    );
  }

  return (
    <div ref={box} className={`${BOX} justify-between bg-green-700 text-white`}>
      <button
        type="button"
        onClick={() => {
          setQuantity(product.id, quantity - 1);
          if (quantity === 1) keepFocus();
        }}
        aria-label={`One less ${product.title}`}
        className="h-10 w-10 rounded-lg text-xl"
      >
        −
      </button>
      <span aria-live="polite">
        {quantity}
        <span className="sr-only"> in cart</span>
      </span>
      <button
        type="button"
        onClick={() => setQuantity(product.id, quantity + 1)}
        disabled={quantity >= product.stock}
        aria-label={`One more ${product.title}`}
        className="h-10 w-10 rounded-lg text-xl disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
