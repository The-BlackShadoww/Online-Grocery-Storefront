import { Suspense } from "react";
import { CartBar } from "@/components/CartBar";
import { ProductBrowser } from "@/components/ProductBrowser";
import { ProductCard } from "@/components/ProductCard";
import { ShopSkeleton } from "@/components/ShopSkeleton";
import { FREE_DELIVERY_FROM, MIN_ORDER, formatTaka } from "@/lib/pricing";
import { getCategories, getProducts } from "@/lib/products";

export default function ShopPage() {
  return (
    // Extra space at the bottom, so the cart bar never covers the last row.
    <main className="mx-auto max-w-5xl px-4 pb-40">
      <h1 className="sr-only">Shop groceries</h1>
      <p className="pt-3 text-sm text-gray-600">
        Minimum order {formatTaka(MIN_ORDER)} · Free delivery from {formatTaka(FREE_DELIVERY_FROM)}
      </p>
      {/* The products are usually in the prebuilt page already. If they ever
          have to be fetched first, gray placeholder cards show meanwhile. */}
      <Suspense fallback={<ShopSkeleton />}>
        <Shop />
      </Suspense>
      <CartBar />
    </main>
  );
}

/** Builds every product card on the server, then hands them to the search. */
async function Shop() {
  const products = await getProducts();
  const cards = Object.fromEntries(
    products.map((product, index) => [
      product.id,
      // The first 4 photos are on screen straight away, so they load first.
      <ProductCard key={product.id} product={product} eager={index < 4} />,
    ]),
  );

  return (
    <ProductBrowser
      items={products.map(({ id, title, tags }) => ({ id, title, tags }))}
      categories={getCategories(products)}
      cards={cards}
    />
  );
}
