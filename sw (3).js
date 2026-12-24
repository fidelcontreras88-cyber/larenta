// Larenta service worker: lets the app install on phones and open even with a weak signal.
// Pages always come from the internet first, so updates show up right away; the saved copy is only a backup.
const V = "larenta-v2";
const SHELL = ["app", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png", "intro.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(V).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // sign-in, data, AI and fonts go straight to the internet
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(url.pathname, copy)); } return r; })
        .catch(() => caches.match(url.pathname, { ignoreSearch: true }).then((r) => r || caches.match("app", { ignoreSearch: true }))),
    );
    return;
  }
  if (/\.js$/.test(url.pathname)) {
    // Ask the site whether the file changed instead of trusting the phone's saved copy, so an update shows on the next open.
    e.respondWith(fetch(req, { cache: "no-cache" }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(url.pathname, copy)); } return r; }).catch(() => caches.match(url.pathname).then((hit) => hit || Response.error())));
    return;
  }
  if (/\.(png|jpg|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(V).then((c) => c.put(req, copy)); } return r; })));
  }
});
