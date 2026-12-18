// Every money rule of the shop lives in this one file, so changing a rule
// (like the minimum order) is a one-line edit. All amounts are whole taka.

/** $1 = ৳120. */
export const USD_TO_BDT = 120;
/** Products (after the coupon) must reach this before checkout. */
export const MIN_ORDER = 500;
/** Products (after the coupon) at or above this get free delivery. */
export const FREE_DELIVERY_FROM = 1500;
/** What counts towards both amounts above, in words for the customer. */
export const GOAL_RULE = "Products only, after any coupon. Delivery is not counted.";
/** The delivery fee below FREE_DELIVERY_FROM. */
export const DELIVERY_FEE = 60;

/** Turns a DummyJSON dollar price into whole taka: $1.99 is ৳238.80, so ৳239. */
export function toTaka(usd: number): number {
  return Math.round(usd * USD_TO_BDT);
}

/**
 * Shows an amount as taka, e.g. 150000 becomes "৳1,50,000".
 * "en-IN" groups digits the South Asian way, as people write them in Bangladesh.
 */
export function formatTaka(amount: number): string {
  return "৳" + amount.toLocaleString("en-IN");
}

/** Adds up price × quantity for every line in the cart. */
export function cartSubtotal(lines: { price: number; quantity: number }[]): number {
  return lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

/**
 * Coupons are data, so adding one is a one-line change. There are three kinds:
 * - percent: a share of the products, up to a maximum
 * - flat: a fixed amount, maybe only from a product total or on a first order
 * - freeDelivery: the delivery fee becomes ৳0
 */
export type Coupon =
  | { kind: "percent"; percent: number; maxOff: number }
  | { kind: "flat"; amount: number; minSubtotal?: number; firstOrderOnly?: boolean }
  | { kind: "freeDelivery" };

export const COUPONS: Record<string, Coupon> = {
  SAVE10: { kind: "percent", percent: 10, maxOff: 200 },
  FLAT150: { kind: "flat", amount: 150, minSubtotal: 1000 },
  FREEDEL: { kind: "freeDelivery" },
  // "First order only" needs the customer's past orders, so the API checks it.
  WELCOME: { kind: "flat", amount: 100, firstOrderOnly: true },
};

/** Finds a coupon by its code. Spaces and lower case are fine: " save10" works. */
export function findCoupon(input: string): (Coupon & { code: string }) | undefined {
  const code = input.trim().toUpperCase();
  if (!Object.hasOwn(COUPONS, code)) return undefined;
  return { code, ...COUPONS[code] };
}

/** The sentence a customer sees for a coupon, e.g. "৳100 off your first order". */
export function describeCoupon(coupon: Coupon): string {
  switch (coupon.kind) {
    case "percent":
      return `${coupon.percent}% off products, up to ${formatTaka(coupon.maxOff)}`;
    case "freeDelivery":
      return "Free delivery";
    case "flat": {
      const amountOff = `${formatTaka(coupon.amount)} off`;
      if (coupon.firstOrderOnly) return `${amountOff} your first order`;
      if (coupon.minSubtotal) {
        return `${amountOff} when products reach ${formatTaka(coupon.minSubtotal)}`;
      }
      return amountOff;
    }
  }
}

/** How much a coupon takes off the products. */
function couponDiscount(coupon: Coupon | undefined, subtotal: number): number {
  if (!coupon) return 0;
  switch (coupon.kind) {
    case "percent":
      // Rounded to whole taka: 10% of ৳555 is ৳55.50, so ৳56 off.
      return Math.min(Math.round((subtotal * coupon.percent) / 100), coupon.maxOff);
    case "flat":
      if (subtotal < (coupon.minSubtotal ?? 0)) return 0;
      return Math.min(coupon.amount, subtotal); // never more than the products
    case "freeDelivery":
      return 0; // it removes the delivery fee instead
  }
}

/**
 * How much more the customer must add so that products after the coupon reach
 * `target`. Usually that's just the difference, but a 10% coupon also grows as
 * items are added, so we check and add ৳1 at a time until it's really enough.
 */
function amountToReach(target: number, subtotal: number, coupon: Coupon | undefined): number {
  const afterDiscount = (amount: number) => amount - couponDiscount(coupon, amount);
  let extra = Math.max(0, target - afterDiscount(subtotal));
  while (afterDiscount(subtotal + extra) < target) extra++;
  return extra;
}

export type Totals = {
  /** Products before the coupon. */
  subtotal: number;
  /** What the coupon takes off the products. */
  discount: number;
  /** Products after the coupon. The minimum and free delivery are checked on this. */
  productsAfterDiscount: number;
  deliveryFee: number;
  /** What the customer pays. */
  total: number;
  /** False when products are below ৳500: checkout is blocked. */
  meetsMinimum: boolean;
  /** How much more to add to reach the minimum (0 when reached). */
  addForMinimum: number;
  /** How much more to add for free delivery (0 when delivery is free). */
  addForFreeDelivery: number;
  /** How much more to add before the coupon starts working (0 when it works). */
  addForCoupon: number;
};

/** Works out every number the cart, checkout and orders API show. */
export function calculateTotals(subtotal: number, couponCode: string | null = null): Totals {
  const coupon = couponCode ? findCoupon(couponCode) : undefined;
  const discount = couponDiscount(coupon, subtotal);
  const productsAfterDiscount = subtotal - discount;
  const freeDelivery =
    coupon?.kind === "freeDelivery" || productsAfterDiscount >= FREE_DELIVERY_FROM;
  const deliveryFee = freeDelivery ? 0 : DELIVERY_FEE;

  return {
    subtotal,
    discount,
    productsAfterDiscount,
    deliveryFee,
    total: productsAfterDiscount + deliveryFee,
    meetsMinimum: productsAfterDiscount >= MIN_ORDER,
    addForMinimum: amountToReach(MIN_ORDER, subtotal, coupon),
    addForFreeDelivery: freeDelivery ? 0 : amountToReach(FREE_DELIVERY_FROM, subtotal, coupon),
    addForCoupon:
      coupon?.kind === "flat" && coupon.minSubtotal
        ? Math.max(0, coupon.minSubtotal - subtotal)
        : 0,
  };
}
