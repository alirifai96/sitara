/* SITARA — pindai.js: pemindai QR kamera bersama (BarcodeDetector bawaan, cadangan jsQR dari CDN, dimuat sekali). */
var Pindai = {
  _det: null, stream: null, _mulai: false,
  muatSkrip: function (src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); }); },
  detektor: function () {
    if (this._det) return this._det;
    var self = this, pakaiJsQr = function () {
      return self.muatSkrip('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js').then(function () {
        return function (v, k, c) {
          if (!v.videoWidth) return Promise.resolve('');
          var w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
          k.width = w; k.height = h; c.drawImage(v, 0, 0, w, h);
          var r = window.jsQR(c.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); return Promise.resolve(r && r.data);
        };
      });
    };
    this._det = ('BarcodeDetector' in window && BarcodeDetector.getSupportedFormats ? BarcodeDetector.getSupportedFormats() : Promise.resolve([])).then(function (f) {
      if (f.indexOf('qr_code') > -1) { var bd = new BarcodeDetector({ formats: ['qr_code'] }); return function (v) { return bd.detect(v).then(function (r) { return r[0] && r[0].rawValue; }); }; }
      return pakaiJsQr();
    }, pakaiJsQr);
    this._det.catch(function () { self._det = null; });
    return this._det;
  },
  /** Nyalakan kamera belakang di elemen <video>, panggil saatKode(teks) sekali saat QR terbaca. */
  mulai: function (vid, saatKode) {
    var self = this;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Kamera tidak tersedia di perangkat ini.'));
    if (this.stream || this._mulai) return Promise.resolve();
    this._mulai = true;
    var det = this.detektor();
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }).then(function (s) {
      self._mulai = false;
      if (!vid.isConnected) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      self.stream = s; vid.srcObject = s; vid.setAttribute('playsinline', ''); vid.muted = true; vid.play().catch(function () { });
      var kanvas = document.createElement('canvas'), c2 = kanvas.getContext('2d', { willReadFrequently: true });
      det.then(function (deteksi) {
        var loop = function () {
          if (!self.stream || !vid.isConnected) return self.henti();
          deteksi(vid, kanvas, c2).then(function (teks) {
            if (teks) { if (navigator.vibrate) navigator.vibrate(60); self.henti(); saatKode(String(teks)); }
            else setTimeout(loop, 180);
          }, function () { setTimeout(loop, 300); });
        };
        if (vid.readyState >= 2) loop(); else vid.addEventListener('loadeddata', loop, { once: true });
      }, function () { UI.toast('Pemindai QR gagal dimuat (periksa internet). Ketik NISN.', 'gagal'); });
    }, function (e) {
      self._mulai = false;
      throw new Error(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser.' : 'Kamera tidak bisa dibuka.');
    });
  },
  henti: function () { if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; } }
};
document.addEventListener('visibilitychange', function () { if (document.hidden) Pindai.henti(); });
window.addEventListener('hashchange', function () { Pindai.henti(); });
