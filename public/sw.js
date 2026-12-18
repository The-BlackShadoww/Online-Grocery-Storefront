// The service worker: a small script the browser runs between our pages and the
// internet. It keeps the shop working on slow or no internet.
//
// - The shop page: try the internet for up to 3 seconds, then show the copy
//   saved on the phone. The page holds no personal data, so saving it is safe.
// - Styles and scripts: use the saved copy first. Their address changes whenever
//   their content changes, so a saved copy is never wrong.
// - Product photos: use the saved copy first too. They are the biggest downloads
//   and rarely change. Change VERSION below if photos are ever replaced.
// - Checkout and orders: always from the internet. Without internet, show a
//   short message instead of the browser's error page.
// - /api (slots, coupons, orders, login): never touched here, so always live.

const VERSION = "v1"; // change this to throw away everything saved before
const PAGES = `pages-${VERSION}`;
const FILES = `files-${VERSION}`;
const SHOP = "/";
const MAX_WAIT = 3000; // milliseconds to wait for the shop page
const MAX_FILES = 200; // photos, scripts and styles; the oldest are removed first

self.addEventListener("install", (event) => {
  event.waitUntil(saveShop().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(removeOldVersions().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(url.pathname === SHOP ? shopPage(event) : livePage(request));
  } else if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/_next/image" ||
    url.pathname === "/icon.svg"
  ) {
    event.respondWith(savedFirst(event));
  }
});

/** Saves the shop page, plus its scripts and styles, which loaded before this script existed. */
async function saveShop() {
  const response = await fetch(SHOP);
  if (!response.ok) return;
  const html = await response.clone().text();
  await (await caches.open(PAGES)).put(SHOP, response);

  const files = new Set(html.match(/\/_next\/static\/[^"'\\\s]+\.(?:js|css)/g) ?? []);
  const cache = await caches.open(FILES);
  await Promise.allSettled([...files].map((file) => cache.add(file)));
}

async function removeOldVersions() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name !== PAGES && name !== FILES).map((name) => caches.delete(name)),
  );
}

async function shopPage(event) {
  const cache = await caches.open(PAGES);
  const saved = await cache.match(SHOP);
  const fresh = fetch(event.request).then(async (response) => {
    if (response.ok) await cache.put(SHOP, response.clone());
    return response;
  });
  // Keep saving the new copy even if we have already shown the old one.
  event.waitUntil(fresh.catch(() => undefined));
  if (!saved) return fresh;

  const tooSlow = new Promise((resolve) => setTimeout(resolve, MAX_WAIT));
  const answer = await Promise.race([fresh.catch(() => undefined), tooSlow]);
  return answer ?? saved;
}

async function livePage(request) {
  try {
    return await fetch(request);
  } catch {
    return new Response(OFFLINE_PAGE, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
}

async function savedFirst(event) {
  const cache = await caches.open(FILES);
  const saved = await cache.match(event.request);
  if (saved) return saved;

  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(save(cache, event.request, response.clone()));
  return response;
}

async function save(cache, request, response) {
  await cache.put(request, response);
  const keys = await cache.keys(); // oldest first
  const extra = keys.slice(0, Math.max(0, keys.length - MAX_FILES));
  await Promise.all(extra.map((key) => cache.delete(key)));
}

const OFFLINE_PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>You're offline · Dhaka Grocery</title>
  </head>
  <body style="font-family: system-ui, sans-serif; color: #111827; text-align: center; padding: 48px 16px">
    <h1 style="font-size: 24px">You're offline</h1>
    <p>This page needs the internet. Your cart is saved on this phone.</p>
    <p><a href="/" style="color: #15803d; font-weight: 600">Back to the shop</a></p>
  </body>
</html>`;
