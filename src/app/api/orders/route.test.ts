import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/lib/auth";
import { getOrder } from "@/lib/orders";
import { GET, POST } from "./route";

// Fake products and login. The database is a real file in a temporary folder.
vi.mock("@/lib/products", () => ({
  getProducts: async () => [
    { id: 1, title: "Rice", price: 719, stock: 10, tags: ["grains"], image: "" },
    { id: 2, title: "Lemon", price: 95, stock: 3, tags: ["fruits"], image: "" },
    { id: 3, title: "Cooking Oil", price: 550, stock: 5, tags: ["cooking essentials"], image: "" },
  ],
}));
vi.mock("@/lib/auth", () => ({ getCurrentUser: vi.fn() }));

const emily = { id: 1, firstName: "Emily", lastName: "Johnson", username: "emilys" };
const michael = { id: 2, firstName: "Michael", lastName: "Williams", username: "michaelw" };

/** A valid order: one bag of rice (৳719 + ৳60 delivery) for 9–10 AM today. */
function order(changes: Record<string, unknown> = {}) {
  return {
    key: crypto.randomUUID(),
    items: [{ id: 1, quantity: 1 }],
    slotId: "2026-12-18T09",
    phone: "+880 1712-345678",
    area: "Gulshan",
    address: "House 12, Road 5, Flat 3B",
    expectedTotal: 779,
    ...changes,
  };
}

function post(body: unknown) {
  return POST(new Request("http://localhost/api/orders", { method: "POST", body: JSON.stringify(body) }));
}

async function savedOrders() {
  try {
    return JSON.parse(await readFile(process.env.DB_FILE!, "utf8")).orders;
  } catch {
    return [];
  }
}

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(os.tmpdir(), "orders-test-"));
  process.env.DB_FILE = path.join(folder, "db.json");
  vi.mocked(getCurrentUser).mockResolvedValue(emily);
  // 7 AM in Dhaka, so 9–10 AM is the earliest slot (exactly 2 hours away).
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-18T07:00:00+06:00"));
});

afterEach(async () => {
  vi.useRealTimers();
  delete process.env.DB_FILE;
  await rm(folder, { recursive: true, force: true });
});

describe("POST /api/orders", () => {
  it("places an order with our prices and saves it", async () => {
    // The browser tries to say rice costs ৳1. The server ignores that.
    const response = await post(order({ items: [{ id: 1, quantity: 1, price: 1 }] }));
    expect(response.status).toBe(201);
    const { order: placed } = await response.json();
    expect(placed).toMatchObject({
      id: 1001,
      total: 779,
      deliveryFee: 60,
      phone: "01712345678",
      slot: "Fri 18 Dec, 9–10 AM",
      payment: "cash on delivery",
    });
    expect(placed.items[0]).toEqual({ id: 1, title: "Rice", price: 719, quantity: 1 });
    expect(await savedOrders()).toHaveLength(1);
  });

  it("creates only one order when the same checkout is sent twice (double tap)", async () => {
    const body = order();
    const [first, second] = await Promise.all([post(body), post(body)]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect((await first.json()).order.id).toBe((await second.json()).order.id);
    expect(await savedOrders()).toHaveLength(1);
  });

  it("offers the next free slot when the chosen one is full, and keeps the order key", async () => {
    // Three other customers already took 9–10 AM.
    const others = [1, 2, 3].map((n) => ({ id: 1000 + n, key: `other-${n}`, userId: 50 + n, slotId: "2026-12-18T09", items: [] }));
    await writeFile(process.env.DB_FILE!, JSON.stringify({ orders: others }));

    const body = order();
    const response = await post(body);
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      code: "SLOT_FULL",
      error: "Sorry, Fri 18 Dec, 9–10 AM just filled up.",
      nextSlot: { id: "2026-12-18T10", time: "10–11 AM" },
    });
    expect(await savedOrders()).toHaveLength(3);

    // One tap on the offered slot: same key, new slot.
    const retry = await post({ ...body, slotId: "2026-12-18T10" });
    expect(retry.status).toBe(201);
  });

  it("sells the last piece to only one of two customers ordering together", async () => {
    // Rice has 10 in stock. One customer already bought 9, so 1 is left.
    const earlier = { id: 1001, key: "earlier", userId: 50, slotId: "2026-12-18T12", items: [{ id: 1, quantity: 9 }] };
    await writeFile(process.env.DB_FILE!, JSON.stringify({ orders: [earlier] }));

    vi.mocked(getCurrentUser).mockResolvedValueOnce(emily).mockResolvedValueOnce(michael);
    const bodies = [order(), order()];
    const responses = await Promise.all(bodies.map(post));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);

    const refused = responses.find((response) => response.status === 409)!;
    expect(await refused.json()).toEqual({
      code: "ITEMS_UNAVAILABLE",
      error: "Sorry, Rice is sold out.",
    });
    expect(await savedOrders()).toHaveLength(2);
  });

  it("gives the buyer of the last piece the same order again on a retry", async () => {
    const body = order({ items: [{ id: 1, quantity: 10 }], expectedTotal: 7190 });
    expect((await post(body)).status).toBe(201);
    expect((await post(body)).status).toBe(200);
    expect(await savedOrders()).toHaveLength(1);
  });

  it("says how many are left when the customer wants more", async () => {
    await post(order({ items: [{ id: 1, quantity: 8 }], expectedTotal: 5752 }));
    const response = await post(order({ items: [{ id: 1, quantity: 3 }], expectedTotal: 2157 }));
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe("Only 2 × Rice left. Please lower the amount.");
  });

  it("refuses a slot that now starts in less than 2 hours", async () => {
    vi.setSystemTime(new Date("2026-12-18T07:30:00+06:00"));
    const response = await post(order());
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      code: "SLOT_UNAVAILABLE",
      nextSlot: { id: "2026-12-18T10" },
    });
  });

  it("blocks an order when a coupon takes it below ৳500, and says how much to add", async () => {
    const response = await post(
      order({ items: [{ id: 3, quantity: 1 }], couponCode: "WELCOME", expectedTotal: 510 }),
    );
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      code: "BELOW_MINIMUM",
      error: "Add ৳50 more to reach the ৳500 minimum.",
      totals: { productsAfterDiscount: 450, addForMinimum: 50 },
    });
  });

  it("doesn't charge a total the customer didn't see", async () => {
    const response = await post(order({ expectedTotal: 700 }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "PRICE_CHANGED", totals: { total: 779 } });
    expect(await savedOrders()).toHaveLength(0);
  });

  it("gives WELCOME only on a customer's first order", async () => {
    const first = await post(order({ couponCode: "welcome", expectedTotal: 679 }));
    expect(first.status).toBe(201);
    expect((await first.json()).order).toMatchObject({ coupon: "WELCOME", discount: 100, total: 679 });

    const second = await post(order({ couponCode: "WELCOME", expectedTotal: 679 }));
    expect(second.status).toBe(422);
    expect(await second.json()).toEqual({
      code: "COUPON_INVALID",
      error: "WELCOME is only for your first order.",
    });
  });

  it("checks the phone number", async () => {
    const response = await post(order({ phone: "12345" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Enter a mobile number like 01712345678." });
  });

  it("needs a login", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    expect((await post(order())).status).toBe(401);
  });
});

describe("getOrder (used by the order page)", () => {
  it("shows an order only to the customer who placed it", async () => {
    await post(order()); // Emily: 1001
    expect((await getOrder(emily.id, 1001))?.total).toBe(779);
    expect(await getOrder(michael.id, 1001)).toBeUndefined();
    expect(await getOrder(emily.id, 9999)).toBeUndefined();
  });
});

describe("GET /api/orders", () => {
  it("lists only my orders, newest first, without internal fields", async () => {
    await post(order()); // Emily: 1001
    vi.mocked(getCurrentUser).mockResolvedValue(michael);
    await post(order()); // Michael: 1002
    vi.mocked(getCurrentUser).mockResolvedValue(emily);
    await post(order({ slotId: "2026-12-18T10" })); // Emily: 1003

    const response = await GET();
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const { orders } = await response.json();
    expect(orders.map((o: { id: number }) => o.id)).toEqual([1003, 1001]);
    expect(orders[0]).not.toHaveProperty("key");
    expect(orders[0]).not.toHaveProperty("userId");
  });

  it("needs a login", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });
});
