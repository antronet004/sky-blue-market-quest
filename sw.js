/* Offline support for Sky Blue: Market Quest.
 * Game files: network first (so updates arrive right away when online),
 * falling back to the saved copy when offline or the network is slow.
 * Fonts: saved copy first (they never change).
 * Add any new game file to FILES so it is saved for offline play. */
var CACHE = 'smq-v3';
var FONT_CACHE = 'smq-fonts-v1';
var FILES = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/state.js', 'js/sky.js', 'js/ui.js', 'js/music.js', 'js/market.js', 'js/options.js', 'js/chart.js',
  'js/quizbank.js', 'js/desk.js', 'js/scenes.js',
  'js/lessons/ch1.js', 'js/lessons/ch2.js', 'js/lessons/ch3.js',
  'js/lessons/ch4.js', 'js/lessons/ch5.js', 'js/lessons/ch6.js', 'js/leaderboard.js', 'js/main.js',
  'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== FONT_CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function networkFirst(req) {
  return caches.open(CACHE).then(function (cache) {
    var net = fetch(req).then(function (res) {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    });
    // If the network takes more than 3s (spotty wifi), use the saved copy.
    var slow = new Promise(function (resolve) {
      setTimeout(function () { cache.match(req, { ignoreSearch: true }).then(function (r) { if (r) resolve(r); }); }, 3000);
    });
    var offline = net.catch(function () {
      return cache.match(req, { ignoreSearch: true }).then(function (r) { return r || cache.match('index.html'); });
    });
    return Promise.race([offline, slow]);
  });
}

function cacheFirst(req) {
  return caches.open(FONT_CACHE).then(function (cache) {
    return cache.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) e.respondWith(networkFirst(req));
  else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(cacheFirst(req));
});
