"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart";

/** Loads the saved cart from the phone once the page is on screen. */
export function CartLoader() {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return null;
}
