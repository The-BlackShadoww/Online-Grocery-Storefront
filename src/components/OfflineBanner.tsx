"use client";

import { useSyncExternalStore } from "react";

/** Says what still works while the phone has no connection. */
export function OfflineBanner() {
  // The server can't know the phone's connection, so it assumes "online".
  const online = useSyncExternalStore(watchConnection, () => navigator.onLine, () => true);
  if (online) return null;

  return (
    <p role="status" className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-900">
      You&apos;re offline. You can still browse and fill your cart. Ordering needs internet.
    </p>
  );
}

function watchConnection(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
