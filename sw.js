/* SITARA — service worker: aset statis saja. API Google Apps Script TIDAK pernah di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'sitara-2.0.20';
var ASET = ['./', './index.html', './kasir.html', './pos.html', './verifikasi.html', './manifest.json', './manifest-kasir.json', './manifest-pos.json', './css/style.css?v=2.0.20',
  './js/config.js?v=2.0.20', './js/ikon.js?v=2.0.20', './js/lisensi.js?v=2.0.20', './js/core.js?v=2.0.20', './js/struk.js?v=2.0.20', './js/app.js?v=2.0.20', './js/kasir.js?v=2.0.20', './js/pos.js?v=2.0.20',
  './js/hal/dashboard.js?v=2.0.20', './js/hal/bersama.js?v=2.0.20', './js/hal/loket.js?v=2.0.20', './js/pindai.js?v=2.0.20', './js/hal/santri.js?v=2.0.20', './js/hal/tagihan.js?v=2.0.20', './js/hal/keuangan.js?v=2.0.20', './js/hal/kuitansi.js?v=2.0.20', './js/hal/tarik.js?v=2.0.20', './js/hal/opname.js?v=2.0.20', './js/hal/pencairan.js?v=2.0.20', './js/hal/rekening.js?v=2.0.20', './js/hal/kasusaha.js?v=2.0.20', './js/hal/kopontren.js?v=2.0.20', './js/hal/daftarwali.js?v=2.0.20', './js/hal/guru.js?v=2.0.20', './js/lap-ekspor.js?v=2.0.20', './js/hal/laporan.js?v=2.0.20', './js/hal/online.js?v=2.0.20', './js/hal/kesantrian.js?v=2.0.20', './js/hal/integrasi.js?v=2.0.20', './js/hal/admin.js?v=2.0.20', './js/hal/akunwali.js?v=2.0.20', './js/wali.js?v=2.0.20', './js/wali-dompet.js?v=2.0.20', './wali.html', './manifest-wali.json',
  './img/icon-192.png', './img/icon-512.png', './img/logo-ikon.png', './img/logo-putih.png', './img/favicon.png', './font/inter.woff2'];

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
