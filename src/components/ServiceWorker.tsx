"use client";

import { useEffect } from "react";

/** Turns on public/sw.js, which keeps the shop on the phone for slow or no internet. */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // While developing, remove it, so every code change shows straight away.
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((item) => void item.unregister()));
      void caches.keys().then((names) => names.forEach((name) => void caches.delete(name)));
      return;
    }

    // Wait until the page has loaded, so saving files never slows the first visit.
    const register = () =>
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
