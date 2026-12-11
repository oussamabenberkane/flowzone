/*
 * FlowZone service worker: the core only.
 *
 *   - App pages: network first, with an identified owner's copy as the offline fallback.
 *   - Built assets (/_next/static, icons): network first, with a cached offline fallback.
 *   - /api/*: never touched here. Data is read and written by the app, which keeps its own
 *     offline copy (the capture queue and the Today snapshot, in IndexedDB).
 *   - Push and notification behaviour: NOT in this file. Modules listed in
 *     /sw/modules/index.js add their own listeners. See docs/contracts/design-system.md
 *     (extension point "service-worker-push-module").
 *
 * Classic script (no imports or exports), so it works on every browser that supports
 * service workers, including Chrome on iPhone.
 */

const VERSION = "v3";
const STATIC_CACHE = `flowzone-static-${VERSION}`;
const PAGE_CACHE = `flowzone-pages-${VERSION}`;
const OWN_CACHES = [STATIC_CACHE, PAGE_CACHE];
/** How long a page request may take before the saved copy is shown instead. */
const NETWORK_TIMEOUT_MS = 3000;
const clientOwners = new Map();
let pageEpoch = 0;
async function clearPages() {
  pageEpoch += 1;
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith("flowzone-pages-")).map((name) => caches.delete(name)),
  );
}

// Push-handler and other modules. Must run at the top level, during script evaluation.
importScripts("/sw/modules/index.js");

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline · FlowZone</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px;
    background: #0f1a1c; color: #e3ece8; font: 17px/1.55 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 26rem; display: grid; gap: 14px; }
  h1 { font: 500 1.75rem/1.2 Georgia, serif; margin: 0; color: #7fc4c1; }
  a { color: #7fc4c1; font-weight: 700; }
  @media (prefers-color-scheme: dark) {
    body { background: #0f1a1c; color: #e3ece8; }
    h1, a { color: #7fc4c1; }
  }
</style>
</head>
<body>
<main>
  <h1>You're offline for now.</h1>
  <p>Saved captures stay on this device. Reconnect to check your account and open Today.</p>
  <p><a href="/today">Go to Today</a></p>
</main>
</body>
</html>`;

self.addEventListener("install", () => {
  // Take over quickly, so a new build is not stuck behind an old worker.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("flowzone-") && !OWN_CACHES.includes(name))
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

// The app asks for this when someone signs out, so the next person on the device sees nothing.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "FLOWZONE_CLEAR_PAGES") {
    clientOwners.clear();
    event.waitUntil(clearPages());
  }
  if (event.data?.type === "FLOWZONE_OWNER" && event.source?.id) {
    const id = event.source.id;
    const previous = clientOwners.get(id);
    const owner = typeof event.data.owner === "string" ? event.data.owner : null;
    const differentAccount = owner && [...clientOwners.values()].some((value) => value !== owner);
    if (differentAccount) clientOwners.clear();
    if (owner) clientOwners.set(id, owner);
    else clientOwners.delete(id);
    if (differentAccount || (previous && previous !== owner)) event.waitUntil(clearPages());
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request, event.clientId, event));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(networkFirstAsset(request, event));
  }
});

async function networkFirstPage(request, clientId, event) {
  const owner = clientOwners.get(clientId);
  const epoch = pageEpoch;
  const cache = owner ? await caches.open(`${PAGE_CACHE}-${encodeURIComponent(owner)}`) : null;
  const network = fetch(request).then(async (response) => {
    if (owner && (epoch !== pageEpoch || clientOwners.get(clientId) !== owner)) {
      return new Response(OFFLINE_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    if (
      cache &&
      response.ok &&
      !response.redirected &&
      epoch === pageEpoch &&
      clientOwners.get(clientId) === owner
    ) {
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      await Promise.all(
        keys.slice(0, Math.max(0, keys.length - 20)).map((key) => cache.delete(key)),
      );
    }
    return response;
  });
  // A late network success still refreshes the cache after the timeout fallback.
  event.waitUntil(
    network.then(
      () => undefined,
      () => undefined,
    ),
  );
  try {
    return await withTimeout(network, NETWORK_TIMEOUT_MS);
  } catch {
    const saved =
      cache && epoch === pageEpoch && clientOwners.get(clientId) === owner
        ? await cache.match(request)
        : null;
    if (saved) return saved;
    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}

async function networkFirstAsset(request, event) {
  const cache = await caches.open(STATIC_CACHE);
  const network = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  event.waitUntil(
    network.then(
      () => undefined,
      () => undefined,
    ),
  );
  try {
    return await withTimeout(network, NETWORK_TIMEOUT_MS);
  } catch (error) {
    const saved = await cache.match(request);
    if (saved) return saved;
    throw error;
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
