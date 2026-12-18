// Friend Style offline cache: keeps the app, scorer and face finder on the phone so it opens without internet.
const CACHE = "friend-style-v138";
const FILES = ["./", "index.html", "themes.js?v=3", "prior.js?v=1", "palette.js?v=5", "colors.js?v=13", "story.js?v=7", "insights.js?v=8", "setup.js?v=26", "supabase.js?v=1", "cloud.js?v=5", "friendlist.js?v=24", "outfitmaker.js?v=4", "worker.js?v=15", "pieces.js?v=9", "looks.js?v=19", "editorial.js?v=6", "paint.js?v=13", "lbf.js?v=1", "haar.js?v=1", "haar.json?v=1", "icon-180.png", "icon-192.png",
  "../scorer.js?v=9", "../opencv-noeval.js", "../fonts/instrument-serif-latin-400-normal.woff2", "../fonts/instrument-serif-latin-400-italic.woff2",
  "../fonts/alegreya-sans-latin-400-normal.woff2", "../fonts/alegreya-sans-latin-500-normal.woff2", "../fonts/alegreya-sans-latin-700-normal.woff2"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("friend-style-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (/suggestions\.json$/.test(url.pathname)) { e.respondWith(fetch(e.request)); return; }   // weekly finds list: always live, never cached
  const save = (res) => { if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  if (/opencv-noeval\.js$|face-api\.js$|\.bin$|\.gz$/.test(url.pathname)) { e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(save))); return; }
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fromCache = () => caches.match(e.request, { ignoreSearch: url.origin === location.origin }).then((hit) => { if (!done && hit) { done = true; resolve(hit); } return hit; });
    const t = setTimeout(fromCache, 3000);
    fetch(e.request).then((res) => { clearTimeout(t); save(res); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(t); fromCache().then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
  }));
});
