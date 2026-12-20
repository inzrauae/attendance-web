/* AttendanceSystem.lk service worker: network-first, cache only as offline fallback */
var CACHE = "as-v7";
/* pictures redrawn under the same file names: ask the server whether the saved copy is still current */
var REDRAWN = /\/assets\/img\/(blog-|attendance-system-|fingerprint-machine-|hero-|app-icon-|favicon-)/;
var CORE = ["/", "/assets/css/style.css", "/assets/js/main.js", "/assets/img/logo.svg", "/assets/img/app-icon-192.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((REDRAWN.test(req.url) ? fetch(req, { cache: "no-cache" }) : fetch(req)).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (r) { return r || (req.mode === "navigate" ? caches.match("/") : undefined); });
  }));
});
