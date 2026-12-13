// Caleb Style offline cache: keeps the app and scorer on the phone so it opens without internet.
const CACHE = "caleb-style-v17";
const FILES = ["./", "index.html", "worker.js", "scorer.js", "profile.json", "opencv-noeval.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "fonts/instrument-serif-latin-400-normal.woff2", "fonts/instrument-serif-latin-400-italic.woff2", "fonts/alegreya-sans-latin-400-normal.woff2", "fonts/alegreya-sans-latin-500-normal.woff2", "fonts/alegreya-sans-latin-700-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// The big scorer file comes from the cache. Everything else tries the internet first so updates show up, then falls back to the cache when offline.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const save = (res) => { if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  if (url.pathname.endsWith("opencv-noeval.js")) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save)));
    return;
  }
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fromCache = () => caches.match(e.request, { ignoreSearch: url.origin === location.origin }).then((hit) => { if (!done && hit) { done = true; resolve(hit); } return hit; });
    const t = setTimeout(fromCache, 3000);
    fetch(e.request).then((res) => { clearTimeout(t); save(res); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(t); fromCache().then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
  }));
});
