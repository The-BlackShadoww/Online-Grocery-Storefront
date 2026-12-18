import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import type { OrderRecord } from "@/lib/db";
import { getOrder } from "@/lib/orders";
import { formatTaka } from "@/lib/pricing";
import { describeSlot, describeTime } from "@/lib/slots";

export const metadata: Metadata = { title: "Your order" };

/** One order. Right after checkout (?placed=1) it's also the confirmation page. */
export default function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <Suspense fallback={<OrderPlaceholder />}>
        <Order params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Order({
  params,
  searchParams,
}: Pick<PageProps<"/orders/[id]">, "params" | "searchParams">) {
  const [{ id }, { placed }, user] = await Promise.all([params, searchParams, getCurrentUser()]);

  if (!user) {
    return (
      <section className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold">Your order</h1>
        <p className="my-4 text-gray-700">Log in to see your order.</p>
        <LoginForm />
      </section>
    );
  }

  const order = await getOrder(user.id, Number(id));
  if (!order) notFound();

  return (
    <>
      {placed === "1" ? (
        <section className="rounded-xl border border-green-700 bg-green-50 p-4">
          <h1 className="text-xl font-bold text-green-800">Thank you, {user.firstName}!</h1>
          <p className="mt-1">
            Order #{order.id} is placed. Please have {formatTaka(order.total)} in cash ready when it
            arrives.
          </p>
        </section>
      ) : (
        <h1 className="text-2xl font-bold">Order #{order.id}</h1>
      )}
      <Receipt order={order} />
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
        >
          Keep shopping
        </Link>
        <Link
          href="/orders"
          className="rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50"
        >
          My Orders
        </Link>
      </div>
    </>
  );
}

function Receipt({ order }: { order: OrderRecord }) {
  return (
    <div className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200">
      <dl className="space-y-3 p-4">
        <Detail label="Delivery time">
          <strong>{describeSlot(order.slotId)}</strong>
        </Detail>
        <Detail label="Deliver to">
          {order.address}, {order.area}, Dhaka
        </Detail>
        <Detail label="Mobile number">{order.phone}</Detail>
        <Detail label="Ordered">{describeTime(new Date(order.createdAt))}</Detail>
      </dl>

      <ul className="space-y-1 p-4">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4">
            <span>
              {item.title} × {item.quantity}
            </span>
            <span>{formatTaka(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <dl className="space-y-1 p-4">
        {order.coupon && order.discount > 0 && (
          <Amount label={`Coupon ${order.coupon}`} amount={`−${formatTaka(order.discount)}`} />
        )}
        <Amount
          label={order.coupon && order.discount === 0 ? `Delivery (${order.coupon})` : "Delivery"}
          amount={order.deliveryFee === 0 ? "Free" : formatTaka(order.deliveryFee)}
        />
        <div className="flex justify-between text-lg font-bold">
          <dt>To pay in cash</dt>
          <dd>{formatTaka(order.total)}</dd>
        </div>
      </dl>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-gray-600">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Amount({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-700">{label}</dt>
      <dd>{amount}</dd>
    </div>
  );
}

function OrderPlaceholder() {
  return (
    <div role="status" aria-label="Loading your order" className="space-y-4">
      <div className="h-20 rounded-xl bg-gray-100" />
      <div className="h-80 rounded-xl bg-gray-100" />
    </div>
  );
}
