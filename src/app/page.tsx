import { formatTaka } from "@/lib/pricing";
import { getProducts } from "@/lib/products";

// A plain list for now, to check the data. Step 5 turns it into the shop grid.
export default async function Home() {
  const products = await getProducts();

  return (
    <main className="mx-auto max-w-5xl p-4">
      <h1 className="text-2xl font-bold text-green-700">Dhaka Grocery</h1>
      <p className="mt-2 text-gray-600">
        Fresh groceries delivered across Dhaka. {products.length} products.
      </p>
      <ul className="mt-4 divide-y divide-gray-200">
        {products.map((product) => (
          <li key={product.id} className="flex items-center justify-between gap-4 py-2">
            <div>
              <p className="font-medium">{product.title}</p>
              <p className="text-sm text-gray-500">
                {product.tags.join(", ")} · {product.stock} in stock
              </p>
            </div>
            <p className="font-semibold">{formatTaka(product.price)}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
