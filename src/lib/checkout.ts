// Checkout rules that only the server applies. The browser sends product ids
// and quantities, never prices: every total is worked out again here from our
// own product list, so a changed price in the browser can't change the bill.
import "server-only";
import { z } from "zod";
import type { User } from "@/lib/auth";
import { readDb, type OrderLine } from "@/lib/db";
import { cartSubtotal, findCoupon, type Coupon } from "@/lib/pricing";
import { getProducts, type Product } from "@/lib/products";

/** The cart as the browser sends it. Each product may appear only once. */
export const ItemsInput = z
  .array(
    z.object({
      id: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100),
    }),
  )
  .min(1)
  .max(50)
  // Sending the same product twice must not get around the stock limit.
  .refine((items) => new Set(items.map((item) => item.id)).size === items.length);

export type PricedLine = OrderLine;

/**
 * The products, with what we have already sold taken off the stock. DummyJSON
 * never hears about our orders, so its stock number alone would let two
 * customers buy the last piece.
 */
export async function getProductsLeft(): Promise<Product[]> {
  const [products, { orders }] = await Promise.all([getProducts(), readDb()]);
  const sold: Record<number, number> = {};
  for (const line of orders.flatMap((order) => order.items)) {
    sold[line.id] = (sold[line.id] ?? 0) + line.quantity;
  }
  return products.map((product) => ({
    ...product,
    stock: Math.max(0, product.stock - (sold[product.id] ?? 0)),
  }));
}

/** Prices the cart with our own product list, and checks the stock that is left. */
export async function priceItems(
  items: z.infer<typeof ItemsInput>,
): Promise<{ lines: PricedLine[]; subtotal: number } | { error: string }> {
  const products = await getProductsLeft();
  const lines: PricedLine[] = [];
  for (const item of items) {
    const product = products.find((p) => p.id === item.id);
    if (!product) return { error: "An item in your cart is no longer sold." };
    if (product.stock === 0) return { error: `Sorry, ${product.title} is sold out.` };
    if (item.quantity > product.stock) {
      return { error: `Only ${product.stock} × ${product.title} left. Please lower the amount.` };
    }
    lines.push({ id: product.id, title: product.title, price: product.price, quantity: item.quantity });
  }
  return { lines, subtotal: cartSubtotal(lines) };
}

/**
 * Finds the coupon and checks that this customer may use it. We only ask
 * who the customer is (a call to DummyJSON) when the coupon needs it.
 */
export async function checkCoupon(
  code: string,
  getUser: () => Promise<User | null>,
): Promise<{ coupon: Coupon & { code: string } } | { status: number; error: string }> {
  const coupon = findCoupon(code);
  if (!coupon) return { status: 404, error: "This code doesn't exist." };

  if (coupon.kind === "flat" && coupon.firstOrderOnly) {
    const user = await getUser();
    if (!user) return { status: 401, error: `Log in to use ${coupon.code}.` };
    const { orders } = await readDb();
    if (orders.some((order) => order.userId === user.id)) {
      return { status: 422, error: `${coupon.code} is only for your first order.` };
    }
  }
  return { coupon };
}
