const CACHE = "surfskate-shell-v3";
const SHELL = ["/", "/impressum/", "/datenschutz/", "/manifest.webmanifest", "/icon-192.png"];
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    const root = await cache.match("/");
    const html = await root.text();
    const assets = [...new Set(html.match(/\/_next\/static\/[^\s"'<>]+\.(?:js|css)/g) || [])];
    await cache.addAll(assets);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => { for (const key of await caches.keys()) if ((key.startsWith("surfskate-shell-") || key.startsWith("rollspot-shell-")) && key !== CACHE) await caches.delete(key); await self.clients.claim(); })());
});
self.addEventListener("fetch", event => {
  const r = event.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== self.location.origin) return;
  const asset = url.pathname.startsWith("/_next/static/");
  const document = r.mode === "navigate";
  if (!asset && !document && !SHELL.includes(url.pathname)) return;
  if (url.searchParams.has("code") || url.searchParams.has("access_token")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(r);
      if (response.ok && !url.search) {
        await cache.put(r, response.clone());
        const keys = await cache.keys();
        if (keys.length > 150) { const old = keys.find(k => !SHELL.includes(new URL(k.url).pathname)); if (old) await cache.delete(old); }
      }
      return response;
    } catch {
      const cached = await cache.match(r) || (document ? await cache.match(url.pathname) || await cache.match("/") : null);
      return cached || Response.error();
    }
  })());
});
