// ANES-pain 平板訪視離線用：先連網路拿最新檔案並存一份；連不上時用上次存的那一份。只處理訪視頁需要的檔案。
var CACHE = 'pain-visit-v1', FILES = ['visit.html', 'd1.js', 'api.js', 'config.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url), name = u.pathname.split('/').pop();
  if (e.request.method !== 'GET' || u.origin !== location.origin || FILES.indexOf(name) < 0) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(name, copy); }); }
    return r;
  }).catch(function () { return caches.match(name); }));
});
