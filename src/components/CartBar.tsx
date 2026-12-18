"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import {
  FREE_DELIVERY_FROM,
  MIN_ORDER,
  calculateTotals,
  cartSubtotal,
  formatTaka,
  type Totals,
} from "@/lib/pricing";
import { startLoadingSlots } from "@/lib/slot-loader";

/** The bar at the bottom of the shop: the total, what's missing, and Checkout. */
export function CartBar() {
  const lines = useCart((state) => state.lines);
  if (lines.length === 0) return null;

  const itemCount = lines.reduce((count, line) => count + line.quantity, 0);
  // The same pricing rules as checkout and the orders API, from one file.
  const totals = calculateTotals(cartSubtotal(lines));
  const progress = Math.min(100, (totals.productsAfterDiscount / FREE_DELIVERY_FROM) * 100);

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
      <div className="mx-auto max-w-5xl px-4 py-3">
        <p className="text-sm font-medium text-gray-800" aria-live="polite">
          {nextGoal(totals)}
        </p>
        {/* Fills up as the cart gets closer to free delivery. */}
        <div className="mt-2 h-1.5 rounded-full bg-gray-200" aria-hidden="true">
          <div className="h-full rounded-full bg-green-600" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-bold leading-tight">{formatTaka(totals.total)}</p>
            <p className="text-xs text-gray-600">
              {itemCount} {itemCount === 1 ? "item" : "items"} ·{" "}
              {totals.deliveryFee === 0
                ? "free delivery"
                : `incl. ${formatTaka(totals.deliveryFee)} delivery`}
            </p>
          </div>
          {totals.meetsMinimum ? (
            <Link
              href="/checkout"
              // Delivery times start loading at the tap, not after the page opens.
              onClick={startLoadingSlots}
              className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
            >
              Checkout
            </Link>
          ) : (
            // No point opening checkout on a slow connection when the order can't go through yet.
            <button
              type="button"
              disabled
              className="rounded-lg bg-gray-200 px-6 py-3 font-semibold text-gray-500"
            >
              Checkout
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function nextGoal(totals: Totals): string {
  if (!totals.meetsMinimum) {
    return `Add ${formatTaka(totals.addForMinimum)} more to reach the ${formatTaka(MIN_ORDER)} minimum order`;
  }
  if (totals.addForFreeDelivery > 0) {
    return `Add ${formatTaka(totals.addForFreeDelivery)} more for free delivery`;
  }
  return "You get free delivery";
}
