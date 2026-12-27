const CACHE_NAME = "waizema-pwa-v1";
const APP_SHELL = ["/", "/offline.html", "/waizema-app-icon.svg", "/waizema-parchment.svg", "/logo-waizema.jpg"];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("waizema-pwa-") && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache student/admin pages, login flows, database/API calls, or private records.
  if (/^\/(student|admin)(\.html)?\/?$/i.test(url.pathname) || /\/api\//i.test(url.pathname)) return;

  if (request.mode === "navigate") {
    if (url.pathname === "/" || url.pathname === "/index.html") {
      event.respondWith((async () => {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put("/", fresh.clone());
          }
          return fresh;
        } catch {
          return (await caches.match("/")) || (await caches.match("/offline.html"));
        }
      })());
    } else {
      event.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
    }
    return;
  }

  if (["/waizema-app-icon.svg", "/waizema-parchment.svg", "/logo-waizema.jpg"].includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) cache.put(request, response.clone());
      return response;
    })());
  }
});
