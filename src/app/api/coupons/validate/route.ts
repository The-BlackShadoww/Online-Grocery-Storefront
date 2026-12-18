import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { ItemsInput, checkCoupon, priceItems } from "@/lib/checkout";
import { calculateTotals, describeCoupon } from "@/lib/pricing";

// zod checks the input. Prices are not part of it: the server knows them.
const ValidateInput = z.object({
  code: z.string().trim().min(1).max(30),
  items: ItemsInput,
});

/**
 * POST /api/coupons/validate: checks a coupon code for this cart and sends back
 * the new totals. A coupon that takes the cart below the ৳500 minimum is still
 * accepted: the totals say how much more to add, and checkout waits for that.
 */
export async function POST(request: Request) {
  const input = ValidateInput.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    const codeMissing = input.error.issues.some((issue) => issue.path[0] === "code");
    return Response.json(
      { error: codeMissing ? "Enter a coupon code." : "We couldn't read your cart. Please refresh." },
      { status: 400 },
    );
  }

  const checked = await checkCoupon(input.data.code, getCurrentUser);
  if ("error" in checked) {
    return Response.json({ error: checked.error }, { status: checked.status });
  }

  const priced = await priceItems(input.data.items);
  if ("error" in priced) {
    return Response.json({ error: priced.error }, { status: 422 });
  }

  const { coupon } = checked;
  return Response.json({
    coupon: { code: coupon.code, description: describeCoupon(coupon) },
    totals: calculateTotals(priced.subtotal, coupon.code),
  });
}
