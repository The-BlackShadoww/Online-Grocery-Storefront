import { ProductCardSkeleton } from "./ProductCard";
import { CHIP, PRODUCT_GRID, SEARCH_INPUT } from "./ui";

/** Gray boxes in exactly the shop's layout, shown if the products aren't ready yet. */
export function ShopSkeleton() {
  return (
    <div>
      <p className="sr-only" role="status">
        Loading groceries…
      </p>
      <div aria-hidden="true">
        <div className="-mx-4 border-b border-gray-200 px-4 py-3">
          <div className={`${SEARCH_INPUT} text-gray-500`}>Search groceries</div>
          <div className="mt-3 flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} className={`${CHIP} w-24 border-transparent bg-gray-100`}>
                &nbsp;
              </span>
            ))}
          </div>
        </div>
        <p className="mt-3 text-sm">&nbsp;</p>
        <ul className={`mt-2 ${PRODUCT_GRID}`}>
          {Array.from({ length: 8 }, (_, index) => (
            <li key={index}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
