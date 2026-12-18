// Loads the grocery products from DummyJSON. This runs only on our server:
// "server-only" makes the build fail if a page ever tries to send it to the phone.
import "server-only";
import { cacheLife } from "next/cache";
import { toTaka } from "./pricing";

export type Product = {
  id: number;
  title: string;
  /** Whole taka. */
  price: number;
  /** The most a customer can put in the cart. */
  stock: number;
  /** For example ["fruits"]. The shop's category buttons come from these. */
  tags: string[];
  image: string;
};

// Ask only for the fields the shop shows: about 4 KB instead of 36 KB.
const PRODUCTS_URL =
  "https://dummyjson.com/products/category/groceries?limit=0&select=title,price,stock,tags,thumbnail";

/** All grocery products, with prices in taka. Cached on our server for an hour. */
export async function getProducts(): Promise<Product[]> {
  "use cache";
  // After an hour, the next visitor still gets the saved list instantly,
  // and Next.js fetches a fresh one from DummyJSON in the background.
  cacheLife("hours");

  const response = await fetch(PRODUCTS_URL);
  if (!response.ok) throw new Error(`DummyJSON answered ${response.status}`);
  const data: { products: DummyJsonProduct[] } = await response.json();
  return data.products.map(toProduct);
}

/**
 * The shop's category buttons: the first tag of each product, most common first.
 * DummyJSON puts the broad tag first ("pet supplies") and narrower ones after
 * ("cat food"), so the first tag works as the category.
 */
export function getCategories(products: Product[]): string[] {
  const counts = new Map<string, number>();
  for (const product of products) {
    const category = product.tags[0];
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([category]) => category);
}

type DummyJsonProduct = {
  id: number;
  title: string;
  price: number;
  stock: number;
  tags: string[];
  thumbnail: string;
};

// We don't ask for DummyJSON's minimumOrderQuantity or discountPercentage:
// stock is the only limit, and our coupons are the only discounts.
function toProduct(item: DummyJsonProduct): Product {
  return {
    id: item.id,
    title: item.title,
    price: toTaka(item.price),
    stock: item.stock,
    tags: item.tags,
    image: item.thumbnail,
  };
}
