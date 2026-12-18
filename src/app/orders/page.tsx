import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { LogoutButton } from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth";
import type { OrderRecord } from "@/lib/db";
import { listOrders } from "@/lib/orders";
import { formatTaka } from "@/lib/pricing";
import { describeSlot, describeTime } from "@/lib/slots";

export const metadata: Metadata = { title: "My Orders" };

export default function OrdersPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-bold">My Orders</h1>
      {/* The heading shows at once; the orders are read fresh on every visit. */}
      <Suspense fallback={<OrdersPlaceholder />}>
        <MyOrders />
      </Suspense>
    </main>
  );
}

async function MyOrders() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <section className="mx-auto mt-4 max-w-md">
        <p className="mb-4 text-gray-700">Log in to see your orders.</p>
        <LoginForm />
      </section>
    );
  }

  const orders = await listOrders(user.id);
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-4">
        <p className="text-gray-700">
          {user.firstName} {user.lastName}
        </p>
        <LogoutButton />
      </div>
      {orders.length === 0 ? (
        <section className="mt-10 text-center">
          <p className="text-gray-700">You haven&apos;t ordered yet.</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
          >
            Go to the shop
          </Link>
        </section>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function OrderCard({ order }: { order: OrderRecord }) {
  return (
    <Link
      href={`/orders/${order.id}`}
      className="block rounded-xl border border-gray-200 p-4 hover:border-green-700"
    >
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">Order #{order.id}</span>
        <span className="font-semibold">{formatTaka(order.total)}</span>
      </div>
      <p className="mt-1">
        Delivery: <strong>{describeSlot(order.slotId)}</strong>
      </p>
      <p className="mt-1 line-clamp-2 text-sm text-gray-600">
        {order.items.map((item) => `${item.title} × ${item.quantity}`).join(", ")}
      </p>
      <p className="mt-1 text-sm text-gray-600">
        Ordered {describeTime(new Date(order.createdAt))}
      </p>
    </Link>
  );
}

function OrdersPlaceholder() {
  return (
    <div role="status" aria-label="Loading your orders" className="mt-6 space-y-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-32 rounded-xl bg-gray-100" />
      ))}
    </div>
  );
}
