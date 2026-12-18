import Image from "next/image";
import { formatTaka } from "@/lib/pricing";
import type { Product } from "@/lib/products";
import { AddToCartButton } from "./AddToCartButton";

// The card and its placeholder share these, so both are exactly the same size.
const CARD = "flex h-full flex-col rounded-xl border border-gray-200 bg-white p-2";
// A fixed square with a gray background: while the photo loads on a slow
// connection, the square is already there, so the page doesn't jump.
const IMAGE_BOX = "relative aspect-square overflow-hidden rounded-lg bg-gray-100";
// How wide the photo is on each screen size (two columns on a phone). The
// browser uses this to download the smallest photo that still looks sharp.
const IMAGE_SIZES =
  "(min-width: 1024px) 190px, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw";

/** One product. Built on the server: the phone receives finished HTML. */
export function ProductCard({ product, position }: { product: Product; position: number }) {
  return (
    <article className={CARD}>
      <div className={IMAGE_BOX}>
        <Image
          src={product.image}
          // Empty on purpose: the name is right below, so screen readers
          // don't need to read it twice.
          alt=""
          fill
          sizes={IMAGE_SIZES}
          // The first 4 photos are on screen straight away, so they load first.
          // The others load only when the customer scrolls near them.
          loading={position < 4 ? "eager" : "lazy"}
          // The very first photo is the biggest thing on a phone's first screen.
          fetchPriority={position === 0 ? "high" : undefined}
          className="object-contain p-2"
        />
      </div>
      <h2 className="mt-2 line-clamp-2 min-h-10 text-sm font-medium">{product.title}</h2>
      <p className="mt-1 font-semibold">{formatTaka(product.price)}</p>
      <p className="h-4 text-xs text-amber-700">{stockNote(product.stock)}</p>
      <div className="mt-2">
        {/* The only part of the card that runs in the browser. */}
        <AddToCartButton
          product={{
            id: product.id,
            title: product.title,
            price: product.price,
            image: product.image,
            stock: product.stock,
          }}
        />
      </div>
    </article>
  );
}

/** A gray card with the same size as ProductCard, shown while products load. */
export function ProductCardSkeleton() {
  return (
    <div className={CARD}>
      <div className={IMAGE_BOX} />
      <div className="mt-2 h-10 py-0.5">
        <div className="h-4 w-3/4 rounded bg-gray-100" />
      </div>
      <div className="mt-1 h-6 py-1">
        <div className="h-4 w-1/3 rounded bg-gray-100" />
      </div>
      <div className="h-4" />
      <div className="mt-2 h-10 rounded-lg bg-gray-100" />
    </div>
  );
}

function stockNote(stock: number): string {
  if (stock === 0) return "Out of stock";
  if (stock <= 10) return `Only ${stock} left`;
  return "";
}
