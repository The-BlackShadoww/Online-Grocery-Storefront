import Image from "next/image";
import { AddToCartButton } from "@/components/AddToCartButton";
import type { CartLine, CartProduct } from "@/lib/cart";
import { GOAL_RULE, MIN_ORDER, formatTaka, type Totals } from "@/lib/pricing";
import type { AppliedCoupon } from "./CouponBox";

/** What the customer is ordering, with − and + to change it without leaving checkout. */
export function OrderItems({
  lines,
  totals,
  coupon,
  products,
}: {
  lines: CartLine[];
  totals: Totals;
  coupon: AppliedCoupon | null;
  products: CartProduct[];
}) {
  return (
    <section>
      <h2 className="text-lg font-semibold">Your items</h2>
      <ul className="mt-1 divide-y divide-gray-200">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-3 py-3">
            <Thumbnail image={line.image} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{line.title}</p>
              <p className="text-sm text-gray-600">
                {formatTaka(line.price)} × {line.quantity} ={" "}
                <span className="font-semibold text-gray-900">
                  {formatTaka(line.price * line.quantity)}
                </span>
              </p>
            </div>
            <div className="w-28 shrink-0">
              <AddToCartButton product={line} />
            </div>
          </li>
        ))}
      </ul>

      {!totals.meetsMinimum && (
        <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="font-medium text-amber-900" role="status">
            {coupon && totals.discount > 0
              ? `With ${coupon.code}, your items come to ${formatTaka(totals.productsAfterDiscount)}. `
              : ""}
            Add {formatTaka(totals.addForMinimum)} more to reach the {formatTaka(MIN_ORDER)} minimum
            order.
          </p>
          <p className="mt-1 text-xs text-amber-900">{GOAL_RULE}</p>
          {/* "relative" keeps hidden screen-reader text inside this swipeable row. */}
          <ul className="relative mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
            {suggestItems(products, lines, totals.addForMinimum).map((product) => (
              <li key={product.id} className="w-32 shrink-0 rounded-lg bg-white p-2">
                <div className="flex justify-center">
                  <Thumbnail image={product.image} />
                </div>
                <p className="mt-1 truncate text-sm font-medium">{product.title}</p>
                <p className="mb-2 text-sm font-semibold">{formatTaka(product.price)}</p>
                <AddToCartButton product={product} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/**
 * Cheap items to add: first the cheapest ones that reach the minimum in one
 * tap, then the cheapest items overall. Nothing that is already at its stock.
 */
function suggestItems(products: CartProduct[], lines: CartLine[], gap: number): CartProduct[] {
  const inCart = (id: number) => lines.find((line) => line.id === id)?.quantity ?? 0;
  const available = products
    .filter((product) => inCart(product.id) < product.stock)
    .sort((a, b) => a.price - b.price);
  const oneTap = available.filter((product) => product.price >= gap).slice(0, 3);
  return [...new Set([...oneTap, ...available])].slice(0, 6);
}

function Thumbnail({ image }: { image: string }) {
  return (
    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
      {/* Empty alt: the product name is written right next to it. */}
      <Image src={image} alt="" fill sizes="56px" className="object-contain p-1" />
    </div>
  );
}
