import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CheckoutSkeleton } from "@/components/checkout/CheckoutSkeleton";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import { getProductsLeft } from "@/lib/checkout";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    // Extra space at the bottom, so the Place order bar never covers the form.
    <main className="mx-auto max-w-2xl px-4 pb-56 pt-4">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <Suspense fallback={<CheckoutSkeleton />}>
        <Checkout />
      </Suspense>
    </main>
  );
}

/** Login is asked for here, not earlier. The cart stays on the phone meanwhile. */
async function Checkout() {
  const [user, products] = await Promise.all([getCurrentUser(), getProductsLeft()]);

  if (!user) {
    return (
      <section className="mx-auto mt-4 max-w-md">
        <p className="mb-4 text-gray-700">
          Log in to place your order. Your cart is saved on this phone.
        </p>
        <LoginForm />
      </section>
    );
  }

  return (
    <CheckoutForm
      customerName={`${user.firstName} ${user.lastName}`}
      // Only the fields checkout needs. They also refresh old prices and stock in the cart.
      products={products.map(({ id, title, price, image, stock }) => ({
        id,
        title,
        price,
        image,
        stock,
      }))}
    />
  );
}
