/* Shavian Transliteratar — offline cache (app shell + optional large data). */
var CACHE = "shavian-e0d1e7050e90";
var SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-maskable.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./web/theme.js",
  "./web/motion.js",
  "./web/i18n.js",
  "./web/lang-detect.js",
  "./web/tables.js",
  "./web/lts.js",
  "./web/numbers.js",
  "./web/phonetics.js",
  "./web/g2p.js",
  "./web/engine.js",
  "./web/app.js",
  "./web/styles.css",
  "./data/noto-sans-shavian.woff2"
];

// Install caches only the small app shell: a failure of one big lexicon file
// can no longer break installation. data.js / reverse.js are cached as they
// are fetched (see the fetch handler below).
self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf("shavian-") === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") { return; }
  if (req.url.indexOf(self.registration.scope) !== 0) { return; }

  // stale-while-revalidate: serve the cache instantly, refresh it in the
  // background so newly deployed versions arrive on the next load
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.status === 200 && (res.type === "basic" || res.type === "default")) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return null; });

      if (hit) {
        e.waitUntil(network);
        return hit;
      }
      return network.then(function (res) {
        if (res) { return res; }
        if (req.mode === "navigate") {
          return caches.match("./index.html").then(function (h) {
            return h || Response.error();
          });
        }
        return Response.error();
      });
    })
  );
});
