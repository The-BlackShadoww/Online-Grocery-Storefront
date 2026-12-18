import { describe, expect, it } from "vitest";
import {
  COUPONS,
  calculateTotals,
  cartSubtotal,
  describeCoupon,
  findCoupon,
  formatTaka,
  toTaka,
} from "./pricing";

describe("minimum order (৳500) and free delivery (from ৳1,500), no coupon", () => {
  // Each row is a product total and what we expect for it.
  it.each([
    { products: 499, meetsMinimum: false, addForMinimum: 1, deliveryFee: 60, addForFreeDelivery: 1001, total: 559 },
    { products: 500, meetsMinimum: true, addForMinimum: 0, deliveryFee: 60, addForFreeDelivery: 1000, total: 560 },
    { products: 1499, meetsMinimum: true, addForMinimum: 0, deliveryFee: 60, addForFreeDelivery: 1, total: 1559 },
    { products: 1500, meetsMinimum: true, addForMinimum: 0, deliveryFee: 0, addForFreeDelivery: 0, total: 1500 },
  ])("৳$products of products", ({ products, ...expected }) => {
    expect(calculateTotals(products)).toMatchObject(expected);
  });
});

describe("coupons", () => {
  it("SAVE10 takes 10% off the products", () => {
    expect(calculateTotals(1000, "SAVE10")).toMatchObject({
      discount: 100,
      productsAfterDiscount: 900,
      deliveryFee: 60,
      total: 960,
    });
  });

  it("SAVE10 takes off at most ৳200", () => {
    expect(calculateTotals(3000, "SAVE10").discount).toBe(200);
  });

  it("rounds to whole taka: 10% of ৳555 is ৳55.50, so ৳56 off", () => {
    expect(calculateTotals(555, "SAVE10").discount).toBe(56);
  });

  it("FLAT150 starts working at ৳1,000 of products", () => {
    expect(calculateTotals(999, "FLAT150")).toMatchObject({ discount: 0, addForCoupon: 1 });
    expect(calculateTotals(1000, "FLAT150")).toMatchObject({
      discount: 150,
      productsAfterDiscount: 850,
      addForCoupon: 0,
    });
  });

  it("FREEDEL makes delivery free below ৳1,500", () => {
    expect(calculateTotals(600, "FREEDEL")).toMatchObject({
      deliveryFee: 0,
      addForFreeDelivery: 0,
      total: 600,
    });
  });

  it("FREEDEL does not lift the ৳500 minimum", () => {
    expect(calculateTotals(499, "FREEDEL").meetsMinimum).toBe(false);
  });

  it("WELCOME takes ৳100 off", () => {
    expect(calculateTotals(800, "WELCOME")).toMatchObject({ discount: 100, total: 760 });
  });

  it("codes ignore spaces and letter case", () => {
    expect(calculateTotals(1000, "  save10 ").discount).toBe(100);
  });

  it("an unknown code is not found and gives no discount", () => {
    expect(findCoupon("FREE1000")).toBeUndefined();
    expect(calculateTotals(1000, "FREE1000").discount).toBe(0);
  });

  it("describes each coupon for customers", () => {
    expect(describeCoupon(COUPONS.SAVE10)).toBe("10% off products, up to ৳200");
    expect(describeCoupon(COUPONS.FLAT150)).toBe("৳150 off when products reach ৳1,000");
    expect(describeCoupon(COUPONS.FREEDEL)).toBe("Free delivery");
    expect(describeCoupon(COUPONS.WELCOME)).toBe("৳100 off your first order");
  });
});

describe("the minimum and free delivery use products after the coupon", () => {
  it("blocks checkout when a coupon takes products below ৳500, and says how much to add", () => {
    // ৳550 − ৳100 = ৳450, so add ৳50 more.
    expect(calculateTotals(550, "WELCOME")).toMatchObject({
      productsAfterDiscount: 450,
      meetsMinimum: false,
      addForMinimum: 50,
    });
  });

  it("counts the 10% coupon growing as items are added", () => {
    // ৳520 − ৳52 = ৳468. Adding ৳32 is not enough, because the 10% grows too.
    expect(calculateTotals(520, "SAVE10").addForMinimum).toBe(36);
    expect(calculateTotals(520 + 35, "SAVE10").meetsMinimum).toBe(false);
    expect(calculateTotals(520 + 36, "SAVE10").meetsMinimum).toBe(true);
  });

  it("charges delivery when a coupon takes products below ৳1,500", () => {
    // ৳1,600 − ৳150 = ৳1,450, so delivery is ৳60, and ৳50 more makes it free.
    expect(calculateTotals(1600, "FLAT150")).toMatchObject({
      productsAfterDiscount: 1450,
      deliveryFee: 60,
      addForFreeDelivery: 50,
    });
  });
});

describe("money helpers", () => {
  it("converts dollars to whole taka at ৳120 per dollar", () => {
    expect(toTaka(1.99)).toBe(239); // ৳238.80
    expect(toTaka(0.79)).toBe(95); // ৳94.80
    expect(toTaka(12.99)).toBe(1559); // ৳1,558.80
  });

  it("formats taka with South Asian digit groups", () => {
    expect(formatTaka(1500)).toBe("৳1,500");
    expect(formatTaka(150000)).toBe("৳1,50,000");
  });

  it("adds up the cart", () => {
    expect(
      cartSubtotal([
        { price: 239, quantity: 2 },
        { price: 95, quantity: 1 },
      ]),
    ).toBe(573);
  });
});
