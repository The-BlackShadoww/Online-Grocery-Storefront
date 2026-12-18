"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";
import {
  FREE_DELIVERY_FROM,
  GOAL_RULE,
  MIN_ORDER,
  calculateTotals,
  cartSubtotal,
  formatTaka,
} from "@/lib/pricing";
import { startLoadingSlots } from "@/lib/slot-loader";

/**
 * The bar at the bottom of the shop: the next goal, the products, the delivery
 * fee and Checkout. The big number is products only, because that is what the
 * minimum counts. Delivery is always shown as a separate amount.
 */
export function CartBar() {
  const lines = useCart((state) => state.lines);
  if (lines.length === 0) return null;

  const itemCount = lines.reduce((count, line) => count + line.quantity, 0);
  // The same pricing rules as checkout and the orders API, from one file.
  const totals = calculateTotals(cartSubtotal(lines));
  const products = totals.productsAfterDiscount;

  // One goal at a time: first the minimum order, then free delivery.
  const goal = totals.meetsMinimum ? FREE_DELIVERY_FROM : MIN_ORDER;
  const missing = totals.meetsMinimum ? totals.addForFreeDelivery : totals.addForMinimum;
  const progress = Math.min(100, (products / goal) * 100);

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
      <div className="mx-auto max-w-5xl px-4 py-3">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <p className="font-semibold text-gray-900" aria-live="polite">
            {missing === 0
              ? "You get free delivery"
              : totals.meetsMinimum
                ? `Add ${formatTaka(missing)} more for free delivery`
                : `Add ${formatTaka(missing)} more to reach the minimum`}
          </p>
          {missing > 0 && (
            <p className="shrink-0 text-gray-700">
              {formatTaka(products)} of {formatTaka(goal)}
            </p>
          )}
        </div>
        {/* Fills up as the products get closer to the goal. */}
        <div className="mt-1.5 h-1.5 rounded-full bg-gray-200" aria-hidden="true">
          <div className="h-full rounded-full bg-green-600" style={{ width: `${progress}%` }} />
        </div>
        {missing > 0 && (
          <p className="mt-1.5 text-xs text-gray-600">{GOAL_RULE}</p>
        )}
        <div className="mt-2 flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-bold leading-tight">
              {formatTaka(products)}{" "}
              <span className="text-sm font-normal text-gray-700">
                for {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </p>
            <p className="text-xs text-gray-700">
              + {totals.deliveryFee === 0 ? "free" : formatTaka(totals.deliveryFee)} delivery ={" "}
              {formatTaka(totals.total)} to pay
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
