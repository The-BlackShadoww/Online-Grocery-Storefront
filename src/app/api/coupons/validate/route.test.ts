import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/lib/auth";
import { readDb, type OrderRecord } from "@/lib/db";
import { POST } from "./route";

// Fake products, user and database, so the tests don't need the internet or a file.
vi.mock("@/lib/products", () => ({
  getProducts: async () => [
    { id: 1, title: "Rice", price: 719, stock: 10, tags: ["grains"], image: "" },
    { id: 2, title: "Lemon", price: 95, stock: 3, tags: ["fruits"], image: "" },
    { id: 3, title: "Cooking Oil", price: 550, stock: 5, tags: ["cooking essentials"], image: "" },
  ],
}));
vi.mock("@/lib/auth", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db", () => ({ readDb: vi.fn() }));

const emily = { id: 1, firstName: "Emily", lastName: "Johnson", username: "emilys" };

function validate(body: unknown) {
  return POST(
    new Request("http://localhost/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
}

describe("POST /api/coupons/validate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrentUser).mockResolvedValue(emily);
    vi.mocked(readDb).mockResolvedValue({ orders: [] });
  });

  it("works out the discount from our prices, not the browser's", async () => {
    // The browser tries to say rice costs ৳1. The server ignores that.
    const response = await validate({ code: " save10 ", items: [{ id: 1, quantity: 2, price: 1 }] });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      coupon: { code: "SAVE10", description: "10% off products, up to ৳200" },
      totals: { subtotal: 1438, discount: 144, deliveryFee: 60, total: 1354 },
    });
    // SAVE10 is for everyone, so we didn't need to ask DummyJSON who this is.
    expect(getCurrentUser).not.toHaveBeenCalled();
  });

  it("says when a code doesn't exist", async () => {
    const response = await validate({ code: "FREE1000", items: [{ id: 1, quantity: 1 }] });
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "This code doesn't exist." });
  });

  it("keeps a coupon that takes the cart below ৳500, and says how much to add", async () => {
    // ৳550 − ৳100 = ৳450: the coupon stays, and checkout waits for ৳50 more.
    const response = await validate({ code: "WELCOME", items: [{ id: 3, quantity: 1 }] });
    expect(response.status).toBe(200);
    expect((await response.json()).totals).toMatchObject({
      productsAfterDiscount: 450,
      meetsMinimum: false,
      addForMinimum: 50,
    });
  });

  it("only gives WELCOME on a customer's first order", async () => {
    const earlierOrder = { userId: 1, slotId: "2026-12-18T10" } as OrderRecord;
    vi.mocked(readDb).mockResolvedValue({ orders: [earlierOrder] });
    const response = await validate({ code: "WELCOME", items: [{ id: 1, quantity: 1 }] });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "WELCOME is only for your first order." });
  });

  it("asks the customer to log in for WELCOME", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    const response = await validate({ code: "WELCOME", items: [{ id: 1, quantity: 1 }] });
    expect(response.status).toBe(401);
  });

  it("does not price more than the stock", async () => {
    const response = await validate({ code: "SAVE10", items: [{ id: 2, quantity: 4 }] });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      error: "Only 3 × Lemon left. Please lower the amount.",
    });
  });

  it("refuses the same product twice, which could get around the stock", async () => {
    const response = await validate({
      code: "SAVE10",
      items: [
        { id: 2, quantity: 3 },
        { id: 2, quantity: 3 },
      ],
    });
    expect(response.status).toBe(400);
  });

  it("asks for a code when it's missing", async () => {
    const response = await validate({ code: " ", items: [{ id: 1, quantity: 1 }] });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Enter a coupon code." });
  });
});
