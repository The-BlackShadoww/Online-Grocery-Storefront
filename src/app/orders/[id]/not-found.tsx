import Link from "next/link";

/** Shown for a wrong order number, and for another customer's order. */
export default function OrderNotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-center">
      <h1 className="text-2xl font-bold">We couldn&apos;t find this order</h1>
      <p className="mt-2 text-gray-700">Check the order number, or look in My Orders.</p>
      <Link
        href="/orders"
        className="mt-4 inline-block rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
      >
        My Orders
      </Link>
    </main>
  );
}
