// Placing and reading orders. Only the server runs this.
import "server-only";
import type { User } from "@/lib/auth";
import { checkCoupon, priceItems } from "@/lib/checkout";
import { readDb, withDbLock, writeDb, type OrderRecord } from "@/lib/db";
import { MIN_ORDER, calculateTotals, formatTaka, type Totals } from "@/lib/pricing";
import {
  checkSlot,
  countBookings,
  describeSlot,
  listSlots,
  nextFreeSlot,
  type Slot,
} from "@/lib/slots";

export type OrderInput = {
  /** A random key the checkout page makes once. A retry sends the same key. */
  key: string;
  items: { id: number; quantity: number }[];
  couponCode?: string;
  slotId: string;
  phone: string;
  area: string;
  address: string;
  /** The total the customer saw. We never charge a different amount without asking. */
  expectedTotal: number;
};

type Problem = {
  error: string;
  /** Tells the checkout page which part to fix. */
  code:
    | "ITEMS_UNAVAILABLE"
    | "COUPON_INVALID"
    | "BELOW_MINIMUM"
    | "PRICE_CHANGED"
    | "SLOT_FULL"
    | "SLOT_UNAVAILABLE";
  totals?: Totals;
  nextSlot?: Slot | null;
};

export type PlaceOrderResult =
  | { ok: true; order: OrderRecord; created: boolean }
  | { ok: false; status: number; problem: Problem };

/** Checks everything again on the server, then saves the order. */
export async function placeOrder(user: User, input: OrderInput): Promise<PlaceOrderResult> {
  // Everything that reads and then writes the database runs one order at a time.
  return withDbLock(async () => {
    const db = await readDb();

    // A double tap or a retry sends the same key: return the order we already made.
    // This check comes first, so a retry isn't refused because our own order took the slot or the last piece.
    const existing = db.orders.find((order) => order.key === input.key && order.userId === user.id);
    if (existing) return { ok: true, order: existing, created: false };

    // Price the cart with our own prices, and check the stock. This is inside the
    // queue, so only the first of two orders can get the last piece.
    const priced = await priceItems(input.items);
    if ("error" in priced) {
      return { ok: false, status: 409, problem: { code: "ITEMS_UNAVAILABLE", error: priced.error } };
    }

    let couponCode: string | null = null;
    if (input.couponCode) {
      const checked = await checkCoupon(input.couponCode, async () => user);
      if ("error" in checked) {
        return {
          ok: false,
          status: checked.status,
          problem: { code: "COUPON_INVALID", error: checked.error },
        };
      }
      couponCode = checked.coupon.code;
    }

    const totals = calculateTotals(priced.subtotal, couponCode);
    if (!totals.meetsMinimum) {
      return {
        ok: false,
        status: 422,
        problem: {
          code: "BELOW_MINIMUM",
          error: `Add ${formatTaka(totals.addForMinimum)} more to reach the ${formatTaka(MIN_ORDER)} minimum.`,
          totals,
        },
      };
    }
    if (totals.total !== input.expectedTotal) {
      return {
        ok: false,
        status: 409,
        problem: {
          code: "PRICE_CHANGED",
          error: `Your total is now ${formatTaka(totals.total)}. Please check it and place the order again.`,
          totals,
        },
      };
    }

    // The slot is checked last, at the moment of saving, with the newest bookings.
    const now = new Date();
    const bookings = countBookings(db.orders);
    const slotState = checkSlot(input.slotId, now, bookings);
    if (slotState !== "ok") {
      return {
        ok: false,
        status: 409,
        problem: {
          code: slotState === "full" ? "SLOT_FULL" : "SLOT_UNAVAILABLE",
          error:
            slotState === "full"
              ? `Sorry, ${describeSlot(input.slotId)} just filled up.`
              : "That delivery time is no longer available.",
          nextSlot: nextFreeSlot(listSlots(now, bookings), input.slotId) ?? null,
        },
      };
    }

    const order: OrderRecord = {
      id: 1001 + db.orders.length,
      key: input.key,
      userId: user.id,
      createdAt: now.toISOString(),
      status: "placed",
      items: priced.lines,
      // Keep the code only if it really made the order cheaper.
      coupon: totals.total < calculateTotals(priced.subtotal).total ? couponCode : null,
      subtotal: totals.subtotal,
      discount: totals.discount,
      deliveryFee: totals.deliveryFee,
      total: totals.total,
      slotId: input.slotId,
      phone: input.phone,
      area: input.area,
      address: input.address,
      payment: "cash on delivery",
    };
    db.orders.push(order);
    await writeDb(db);
    return { ok: true, order, created: true };
  });
}

/** A customer's orders, newest first. */
export async function listOrders(userId: number): Promise<OrderRecord[]> {
  const { orders } = await readDb();
  return orders.filter((order) => order.userId === userId).sort((a, b) => b.id - a.id);
}

/**
 * One order, only if this customer placed it. Order numbers are easy to
 * guess, so another customer's number must look like it doesn't exist.
 */
export async function getOrder(userId: number, id: number): Promise<OrderRecord | undefined> {
  const { orders } = await readDb();
  return orders.find((order) => order.id === id && order.userId === userId);
}

/** What the browser gets: no internal fields, plus the slot in words. */
export function toPublicOrder(order: OrderRecord) {
  return {
    id: order.id,
    createdAt: order.createdAt,
    status: order.status,
    items: order.items,
    coupon: order.coupon,
    subtotal: order.subtotal,
    discount: order.discount,
    deliveryFee: order.deliveryFee,
    total: order.total,
    slotId: order.slotId,
    slot: describeSlot(order.slotId),
    phone: order.phone,
    area: order.area,
    address: order.address,
    payment: order.payment,
  };
}
