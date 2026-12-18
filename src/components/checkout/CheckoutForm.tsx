"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCart, useCartLoaded, type CartProduct } from "@/lib/cart";
import { normalizePhone } from "@/lib/contact";
import { calculateTotals, cartSubtotal, formatTaka } from "@/lib/pricing";
import {
  clearOrderKey,
  getOrderKey,
  loadContact,
  saveContact,
  type Contact,
} from "@/lib/saved";
import type { Slot } from "@/lib/slots";
import { CheckoutSkeleton } from "./CheckoutSkeleton";
import { ContactFields, checkContact, type ContactErrors } from "./ContactFields";
import { CouponBox, type AppliedCoupon } from "./CouponBox";
import { OrderItems } from "./OrderItems";
import { SlotPicker } from "./SlotPicker";
import { TotalsTable } from "./TotalsTable";
import { useDeliverySlots } from "./useDeliverySlots";

type Problem = { message: string; nextSlot?: Slot | null };
type PlacedOrder = { id: number; slot: string; total: number };

/** The whole checkout on one page: items, delivery, time, coupon, total, Place order. */
export function CheckoutForm({
  customerName,
  products,
}: {
  customerName: string;
  products: CartProduct[];
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);

  const cartLoaded = useCartLoaded();
  const lines = useCart((state) => state.lines);

  // Phone, area and address from last time, saved again on every change.
  const [contact, setContact] = useState<Contact>(loadContact);
  const [contactErrors, setContactErrors] = useState<ContactErrors>({});
  useEffect(() => saveContact(contact), [contact]);

  // Use the shop's newest prices and stock, so the total matches the server's.
  useEffect(() => {
    if (cartLoaded) useCart.getState().sync(products);
  }, [cartLoaded, products]);

  const { slots, failed: slotsFailed, slotId, setSlotId, reload: reloadSlots } = useDeliverySlots();

  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [placing, setPlacing] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const items = lines.map(({ id, quantity }) => ({ id, quantity }));
  const itemCount = lines.reduce((count, line) => count + line.quantity, 0);
  const totals = calculateTotals(cartSubtotal(lines), coupon?.code ?? null);

  async function placeOrder(chosenSlotId: string | null) {
    const errors = checkContact(contact);
    setContactErrors(errors);
    const firstWrong = Object.keys(errors)[0];
    if (firstWrong) {
      form.current?.querySelector<HTMLElement>(`[data-field="${firstWrong}"]`)?.focus();
      return;
    }
    if (!chosenSlotId || placing) return;

    const delivery = { ...contact, phone: normalizePhone(contact.phone) };
    setContact(delivery); // remembered tidied for next time
    setPlacing(true);
    setProblem(null);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // The same key on every try, so one checkout can never become two orders.
          key: getOrderKey(),
          items,
          couponCode: coupon?.code,
          slotId: chosenSlotId,
          ...delivery,
          expectedTotal: totals.total,
        }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.order) {
        finish(data.order);
      } else {
        explain(response.status, data);
      }
    } catch {
      setProblem({
        message:
          "We couldn't reach the shop. Check your internet and try again. It's safe: trying again won't place the order twice.",
      });
    } finally {
      setPlacing(false);
    }
  }

  function finish(order: PlacedOrder) {
    setPlaced(order);
    setCoupon(null);
    clearOrderKey();
    useCart.getState().clear();
    window.scrollTo(0, 0);
  }

  /** Turns an answer from the orders API into what the customer should do next. */
  function explain(
    status: number,
    data: { error?: string; code?: string; nextSlot?: Slot | null } | null,
  ) {
    const message = data?.error ?? "Something went wrong. Please try again.";
    if (data?.code === "SLOT_FULL" || data?.code === "SLOT_UNAVAILABLE") {
      setProblem({ message, nextSlot: data.nextSlot });
      setSlotId(data.nextSlot?.id ?? null);
      reloadSlots(); // show which slots are full now
    } else if (data?.code === "COUPON_INVALID") {
      setCoupon(null);
      setCouponError(message);
      setProblem({ message: `${message} We removed it, so please check the new total.` });
    } else {
      setProblem({ message });
      // Prices or stock changed, or the login ended: get the newest page from the server.
      if (data?.code === "PRICE_CHANGED" || data?.code === "ITEMS_UNAVAILABLE" || status === 401) {
        router.refresh();
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void placeOrder(slotId);
  }

  if (!cartLoaded) return <CheckoutSkeleton />;
  if (placed && lines.length === 0) return <OrderPlaced order={placed} />;
  if (lines.length === 0) return <EmptyCart />;

  const buttonLabel = placing
    ? "Placing your order…"
    : !totals.meetsMinimum
      ? `Add ${formatTaka(totals.addForMinimum)} more`
      : slotId
        ? "Place order"
        : slots === null && !slotsFailed
          ? "Loading times…"
          : "Choose a time";

  return (
    <form ref={form} noValidate onSubmit={handleSubmit} className="mt-4 space-y-8">
      <p className="text-sm text-gray-600">Ordering as {customerName}</p>
      <OrderItems lines={lines} totals={totals} coupon={coupon} products={products} />
      <ContactFields
        contact={contact}
        errors={contactErrors}
        onChange={(change) => {
          setContact((current) => ({ ...current, ...change }));
          setContactErrors({});
        }}
      />
      <SlotPicker
        slots={slots}
        failed={slotsFailed}
        selectedId={slotId}
        onSelect={(id) => {
          setSlotId(id);
          setProblem(null);
        }}
        onRetry={reloadSlots}
      />
      <CouponBox
        items={items}
        applied={coupon}
        totals={totals}
        error={couponError}
        onApply={setCoupon}
        onRemove={() => setCoupon(null)}
        onError={setCouponError}
      />
      <TotalsTable totals={totals} itemCount={itemCount} coupon={coupon} />

      {/* Always on screen, so Place order is one tap away. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <div className="mx-auto max-w-2xl px-4 py-3">
          {problem && (
            <div role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-900">
              <p className="font-medium">{problem.message}</p>
              {problem.nextSlot && (
                <>
                  <p className="mt-1">Everything you typed is still here.</p>
                  <button
                    type="button"
                    disabled={placing}
                    onClick={() => void placeOrder(problem.nextSlot?.id ?? null)}
                    className="mt-2 w-full rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white disabled:opacity-60"
                  >
                    Place order for {problem.nextSlot.day.toLowerCase()}, {problem.nextSlot.time}
                  </button>
                </>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-lg font-bold leading-tight">{formatTaka(totals.total)}</p>
              <p className="text-xs text-gray-600">Cash on delivery</p>
            </div>
            <button
              type="submit"
              disabled={placing || !totals.meetsMinimum || !slotId}
              className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:bg-gray-200 disabled:text-gray-600"
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function OrderPlaced({ order }: { order: PlacedOrder }) {
  return (
    <section className="mt-6 rounded-xl border border-green-700 bg-green-50 p-6 text-center">
      <h2 className="text-xl font-bold text-green-800">Order placed!</h2>
      <p className="mt-2">
        Order #{order.id} · {order.slot}
      </p>
      <p>Pay {formatTaka(order.total)} in cash when it arrives.</p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
      >
        Back to the shop
      </Link>
    </section>
  );
}

function EmptyCart() {
  return (
    <section className="mt-6 text-center">
      <p className="text-gray-700">Your cart is empty.</p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
      >
        Go to the shop
      </Link>
    </section>
  );
}
