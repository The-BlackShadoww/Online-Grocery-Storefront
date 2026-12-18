import { FREE_DELIVERY_FROM, formatTaka, type Totals } from "@/lib/pricing";
import type { AppliedCoupon } from "./CouponBox";

/** Every amount, so the total is never a surprise. */
export function TotalsTable({
  totals,
  itemCount,
  coupon,
}: {
  totals: Totals;
  itemCount: number;
  coupon: AppliedCoupon | null;
}) {
  const freeByCoupon =
    coupon && totals.deliveryFee === 0 && totals.productsAfterDiscount < FREE_DELIVERY_FROM;

  return (
    <section>
      <h2 className="text-lg font-semibold">Total</h2>
      <dl className="mt-2 space-y-1">
        <Row label={`${itemCount} ${itemCount === 1 ? "item" : "items"}`} value={formatTaka(totals.subtotal)} />
        {coupon && totals.discount > 0 && (
          <Row label={`Coupon ${coupon.code}`} value={`−${formatTaka(totals.discount)}`} />
        )}
        <Row
          label="Delivery"
          value={
            totals.deliveryFee > 0
              ? formatTaka(totals.deliveryFee)
              : freeByCoupon
                ? `Free with ${coupon.code}`
                : "Free"
          }
        />
        <div className="flex justify-between border-t border-gray-200 pt-2 text-lg font-bold">
          <dt>To pay</dt>
          <dd>{formatTaka(totals.total)}</dd>
        </div>
      </dl>
      {totals.meetsMinimum && totals.addForFreeDelivery > 0 && (
        <p className="mt-2 text-sm text-gray-700">
          Add {formatTaka(totals.addForFreeDelivery)} more for free delivery.
        </p>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-700">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
