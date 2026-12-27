const CACHE_NAME = "waizema-pwa-v3";
const APP_SHELL = [
  "/",
  "/index.html",
  "/media.html",
  "/begena-lab.html",
  "/orthodox-calendar.html",
  "/prayer-psalms-family.html",
  "/offline.html",
  "/waizema-app-icon.svg",
  "/waizema-icon-192.jpg",
  "/waizema-parchment.svg",
  "/logo-waizema.jpg",
  "/HeaderBg.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache each resource independently: one missing optional image must not
    // cancel installation of the entire offline shell.
    await Promise.all(APP_SHELL.map(async (path) => {
      try {
        const response = await fetch(path, { cache: "reload" });
        if (response.ok) await cache.put(path, response.clone());
      } catch (error) {
        console.warn("WAIZEMA shell resource was not cached:", path, error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith("waizema-pwa-") && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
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
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request);
          if (fresh.ok) {
            await cache.put("/", fresh.clone());
            await cache.put("/index.html", fresh.clone());
          }
          return fresh;
        } catch (error) {
          return (await cache.match("/")) ||
            (await cache.match("/index.html")) ||
            (await cache.match("/offline.html")) ||
            new Response("ዋይዜማ፦ ከኢንተርኔት ውጭ ነው።", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" }
            });
        }
      })());
      return;
    }

    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(request);
        if (fresh.ok) await cache.put(url.pathname, fresh.clone());
        return fresh;
      } catch (error) {
        return (await cache.match(url.pathname)) ||
          (await cache.match("/offline.html")) ||
          new Response("ከኢንተርኔት ግንኙነት ውጭ ነው።", { status: 503 });
      }
    })());
    return;
  }

  if ([
    "/waizema-app-icon.svg",
    "/waizema-icon-192.jpg",
    "/waizema-parchment.svg",
    "/logo-waizema.jpg",
    "/HeaderBg.jpg"
  ].includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return new Response("", { status: 504 });
      }
    })());
  }
});
