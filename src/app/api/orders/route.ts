import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ItemsInput } from "@/lib/checkout";
import { DHAKA_AREAS, isValidPhone, normalizePhone } from "@/lib/contact";
import { listOrders, placeOrder, toPublicOrder } from "@/lib/orders";

// zod checks every field. Prices are not part of the input: the server knows them.
const OrderInput = z.object({
  key: z.string().regex(/^[\w-]{8,100}$/),
  items: ItemsInput,
  couponCode: z.string().trim().max(30).optional(),
  slotId: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}$/),
  phone: z.string().transform(normalizePhone).refine(isValidPhone),
  area: z.enum(DHAKA_AREAS),
  address: z.string().trim().min(5).max(200),
  expectedTotal: z.number().int().min(0),
});

// What to tell the customer when a field is wrong.
const FIELD_MESSAGES: Record<string, string> = {
  phone: "Enter a mobile number like 01712345678.",
  area: "Choose your area in Dhaka.",
  address: "Enter your house, road and flat.",
  slotId: "Choose a delivery time.",
};

/** GET /api/orders: the logged-in customer's orders, newest first. Never cached. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Please log in to see your orders." }, { status: 401 });

  const orders = await listOrders(user.id);
  return Response.json(
    { orders: orders.map(toPublicOrder) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** POST /api/orders: places an order. Every total is worked out again here. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Please log in to place your order." }, { status: 401 });
  }

  const input = OrderInput.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    const field = String(input.error.issues[0]?.path[0] ?? "");
    const message = FIELD_MESSAGES[field] ?? "We couldn't read your order. Please refresh the page.";
    return Response.json({ error: message }, { status: 400 });
  }

  const result = await placeOrder(user, input.data);
  if (!result.ok) return Response.json(result.problem, { status: result.status });

  // 201 means a new order. 200 means this key was already ordered (a retry).
  return Response.json({ order: toPublicOrder(result.order) }, { status: result.created ? 201 : 200 });
}
