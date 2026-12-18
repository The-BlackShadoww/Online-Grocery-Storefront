/** Gray boxes while checkout loads: the login check and the saved cart. */
export function CheckoutSkeleton() {
  return (
    <div role="status" aria-label="Loading checkout" className="mt-4 space-y-8">
      <div className="space-y-3">
        <div className="h-6 w-28 rounded bg-gray-100" />
        <div className="h-14 rounded-lg bg-gray-100" />
        <div className="h-14 rounded-lg bg-gray-100" />
      </div>
      <div className="space-y-3">
        <div className="h-6 w-28 rounded bg-gray-100" />
        <div className="h-11 rounded-lg bg-gray-100" />
        <div className="h-11 rounded-lg bg-gray-100" />
        <div className="h-11 rounded-lg bg-gray-100" />
      </div>
      <div className="space-y-3">
        <div className="h-6 w-36 rounded bg-gray-100" />
        <div className="h-14 rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}
