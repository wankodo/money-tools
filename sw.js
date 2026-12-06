// 帳簿ツール用 service worker（PWA：ホーム画面追加・オフライン起動）
// scope は /money-tools/ になるため、帳簿ツールの2ページと関連ファイルだけを扱い、
// 他のページ・ファイルへのリクエストは素通しする。
// HTML は network-first（常に最新を取りに行き、オフライン時だけキャッシュを使う）ので、
// 古い版がキャッシュされ続けることはない。更新が来たらページ側で再読み込みを案内する。
var CACHE_NAME = "bookkeeping-pwa-v1";
var TARGETS = [
  "bookkeeping.html",
  "bookkeeping-corp.html",
  "manifest.webmanifest",
  "manifest-corp.webmanifest",
  "favicon-bookkeeping.svg",
  "favicon.png"
];

function isTarget(url) {
  try {
    var u = new URL(url);
    if (u.origin !== self.location.origin) return false;
    var base = u.pathname.split("/").pop();
    return TARGETS.indexOf(base) >= 0;
  } catch (e) {
    return false;
  }
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(TARGETS.map(function (t) { return new URL(t, self.registration.scope).toString(); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE_NAME ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  if (!isTarget(event.request.url)) return; // 帳簿ツール以外は素通し
  event.respondWith(
    fetch(event.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); });
      return res;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true });
    })
  );
});
