import { useId, useState } from "react";
import { formatTaka, type Totals } from "@/lib/pricing";

export type AppliedCoupon = { code: string; description: string };

/** Closed by default, so it doesn't slow down people without a coupon. */
export function CouponBox({
  items,
  applied,
  totals,
  error,
  onApply,
  onRemove,
  onError,
}: {
  items: { id: number; quantity: number }[];
  applied: AppliedCoupon | null;
  totals: Totals;
  /** Shown here even when the order itself was refused because of the coupon. */
  error: string | null;
  onApply: (coupon: AppliedCoupon) => void;
  onRemove: () => void;
  onError: (message: string | null) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);

  async function apply() {
    if (!code.trim() || checking) return;
    setChecking(true);
    onError(null);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, items }),
      });
      const data = await response.json();
      if (!response.ok) {
        onError(data.error ?? "We couldn't check this code. Please try again.");
        return;
      }
      onApply(data.coupon);
      setCode("");
      setOpen(false);
    } catch {
      onError("No internet connection. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  if (applied) {
    return (
      <section className="rounded-lg border border-green-700 bg-green-50 p-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm">
            <span className="font-semibold">{applied.code}</span>: {applied.description}
          </p>
          <button type="button" onClick={onRemove} className="text-sm font-semibold text-gray-700 underline">
            Remove
          </button>
        </div>
        {totals.addForCoupon > 0 && (
          <p className="mt-1 text-sm font-medium text-amber-900">
            Add {formatTaka(totals.addForCoupon)} more to use {applied.code}.
          </p>
        )}
      </section>
    );
  }

  return (
    <section>
      {open ? (
        <div>
          <label htmlFor={`${id}-code`} className="text-sm font-medium">
            Coupon code
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id={`${id}-code`}
              autoFocus
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              onKeyDown={(event) => {
                // Enter checks the code instead of placing the order.
                if (event.key === "Enter") {
                  event.preventDefault();
                  void apply();
                }
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${id}-error` : undefined}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base uppercase"
            />
            <button
              type="button"
              onClick={() => void apply()}
              disabled={checking || !code.trim()}
              className="shrink-0 rounded-lg border border-green-700 px-4 font-semibold text-green-700 disabled:opacity-50"
            >
              {checking ? "Checking…" : "Apply"}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="font-semibold text-green-700 underline">
          Have a coupon?
        </button>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
