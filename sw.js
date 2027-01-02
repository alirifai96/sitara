/* SITARA — service worker: aset statis saja. API Google Apps Script TIDAK pernah di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'sitara-2.0.80';
var ASET = ["./", "./manifest.json", "./css/style.css?v=2.0.80", "./js/config.js?v=2.0.80", "./daftar-wali.html", "./js/pondok.js?v=2.0.80", "./js/lisensi.js?v=2.0.80", "./index.html", "./js/index.min.js?v=2.0.80", "./kasir.html", "./manifest-kasir.json", "./js/kasir.min.js?v=2.0.80", "./mahasiswa.html", "./manifest-mahasiswa.json", "./js/mahasiswa.min.js?v=2.0.80", "./pos.html", "./manifest-pos.json", "./js/pos.min.js?v=2.0.80", "./verifikasi.html", "./js/pindai.js?v=2.0.80", "./wali.html", "./manifest-wali.json", "./js/wali.min.js?v=2.0.80", "./img/icon-192.png", "./img/icon-512.png", "./img/logo-ikon.png", "./img/logo-putih.png", "./img/favicon.png", "./font/inter.woff2"];

self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;                                                   // POST ke GAS: langsung jaringan
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || /accounts\.google\.com$/.test(url.hostname)) return;   // API & login: tidak disentuh
  if (url.origin !== location.origin) {                                               // font & pustaka CDN: cache-dulu
    e.respondWith(caches.match(req).then(function (h) { return h || fetch(req).then(function (r) { if (r.ok || r.type === 'opaque') { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); } return r; }); }));
    return;
  }
  if (/\/js\/config\.js$/.test(url.pathname)) {                                     // alamat server: selalu ambil terbaru
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); return r; }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
    return;
  }
  if (req.mode === 'navigate') {                                                      // halaman: jaringan-dulu, cadangan offline
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); return r; }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || caches.match(url.pathname.indexOf('kasir') > -1 ? './kasir.html' : url.pathname.indexOf('pos.html') > -1 ? './pos.html' : url.pathname.indexOf('wali') > -1 ? './wali.html' : url.pathname.indexOf('verifikasi') > -1 ? './verifikasi.html' : './index.html'); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (h) {                                // aset: cache-dulu + segarkan di latar
    var jaringan = fetch(req).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); } return r; }).catch(function () { return h; });
    return h || jaringan;
  }));
});
/* v2.0.62: ketuk notifikasi pembayaran (mode soundbox) → buka/aktifkan layar kasir */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) if (/kasir\.html/.test(ws[i].url) && 'focus' in ws[i]) return ws[i].focus();
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
