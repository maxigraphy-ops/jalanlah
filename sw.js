// JalanLah service worker: lets the page open fast and work offline.
// Page: network first (so updates arrive straight away), saved copy if the network is slow or offline.
// Fonts, icons, manifest: saved on the phone. Live data and camera images: never cached here.
const VERSION = "jl-2026-12-31-v58";
const PAGE = "jl-page", STATIC = "jl-static-" + VERSION;
const STATIC_FILES = ["./manifest.webmanifest", "./jl-lampu-192.png", "./jl-lampu-512.png", "./jl-lampu-180.png"];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(STATIC);
    await c.addAll(STATIC_FILES).catch(() => {});
    // save the page now, so the second visit works offline
    try { const r = await fetch("./", { cache: "no-store" }); if (r.ok) await (await caches.open(PAGE)).put("./", r); } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("jl-static-") && k !== STATIC) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Try the network; if it takes longer than `ms`, answer from the saved copy and keep updating it in the background.
async function pageRequest(req, event) {
  const cache = await caches.open(PAGE);
  const net = fetch(req, { cache: "no-store", redirect: "manual" }).then(r => {
    if (r.ok) cache.put("./", r.clone());
    return r;
  });
  event.waitUntil(net.catch(() => {}));
  const saved = await cache.match("./");
  if (!saved) return net;
  const timeout = new Promise(res => setTimeout(() => res(null), 3500));
  try {
    const r = await Promise.race([net, timeout]);
    // A redirect (e.g. the site moved address) must be followed, never replaced by the saved copy
    if (r && (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400))) return r;
    return r && r.ok ? r : saved;
  } catch (err) { return saved; }
}

async function staticRequest(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === "opaque") cache.put(req, r.clone());
  return r;
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" && url.origin === location.origin && /^\/(index\.html)?$/.test(url.pathname)) { e.respondWith(pageRequest(req, e)); return; }
  if (url.origin === location.origin && /\.(png|webmanifest|svg|js)$/.test(url.pathname)) { e.respondWith(staticRequest(req)); return; }
  if (url.host === "fonts.googleapis.com" || url.host === "fonts.gstatic.com") { e.respondWith(staticRequest(req)); return; }
  // everything else (Supabase, LTA cameras) goes straight to the network
});

// Route alerts: show the message, and open the page on that route when it is tapped
self.addEventListener("push", e => {
  let m = {}; try { m = e.data.json(); } catch (err) {}
  e.waitUntil(self.registration.showNotification(String(m.title || "JalanLah"), {
    body: String(m.body || ""), tag: m.tag || "jl", renotify: true, icon: "./jl-lampu-192.png", badge: "./jl-badge-96.png", data: { url: m.url || "/" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = new URL(e.notification.data && e.notification.data.url || "/", location.origin), to = u.origin === location.origin ? u : new URL("/", location.origin);
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const c = all.find(x => /^\/(index\.html)?$/.test(new URL(x.url).pathname));
    if (c) { c.postMessage({ al: to.searchParams.get("al") || "" }); return c.focus(); }
    return self.clients.openWindow(to.href);
  })());
});
