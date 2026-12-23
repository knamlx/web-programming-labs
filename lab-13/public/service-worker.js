const CACHE = "ritm-00f12f1e51862e";
const FILES = ["app.js","fonts.css","fonts/geist-cyrillic-wght-normal-BEAKL7Jp.woff2","fonts/geist-latin-wght-normal-BgDaEnEv.woff2","icons/icon-192.png","icons/icon-512.png","icons/ritm.svg","index.html","manifest.json","style.css","workouts.webp"];
const root = self.registration.scope;
const local = (path) => new URL(path, root).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          FILES.map((path) => new Request(local(path), { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("message", (e) => {
  if (e.data === "activate") self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("ritm-") && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (
    req.method !== "GET" ||
    !req.url.startsWith(root) ||
    req.url.startsWith(local("api/"))
  )
    return;
  const path = new URL(req.url).pathname.slice(new URL(root).pathname.length);
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const r = await fetch(req, { signal: AbortSignal.timeout(3000) });
          if (r.ok) return r;
        } catch {}
        return (await caches.open(CACHE)).match(local("index.html"));
      })(),
    );
    return;
  }
  if (!FILES.includes(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(local(path));
      if (cached) return cached;
      const response = await fetch(req);
      if (response.ok) await cache.put(local(path), response.clone());
      return response;
    })(),
  );
});
