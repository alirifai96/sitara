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

/**
 * v2.0.25: bayar tagihan kasir dari HP sendiri (wali & guru). Kamera membaca QR "SITARA-K1…" di layar kasir,
 * server mengembalikan rincian, pembayar mengetik PIN dompet di HP-nya, layar kasir berubah otomatis.
 * o = { cek: aksi rincian, bayar: aksi bayar, dompet: 'Dompet Wali' | 'Dompet Guru', qrSendiri: RegExp QR milik pembayar, saatTutup }
 */
/**
 * v2.0.29: pemindai terus-menerus (absensi): kamera tetap menyala, saatKode(teks) dipanggil untuk setiap QR baru.
 * QR yang sama diabaikan selama 2,5 detik. Mengembalikan fungsi untuk berhenti.
 */
Pindai.terus = function (vid, saatKode) {
  var self = this, jalan = true, terakhir = '', kapan = 0, stream = null;
  var henti = function () { jalan = false; if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { henti: henti, siap: Promise.reject(new Error('Kamera tidak tersedia di perangkat ini.')) };
  var det = this.detektor();
  var siap = navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }).then(function (s) {
    if (!jalan || !vid.isConnected) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
    stream = s; vid.srcObject = s; vid.setAttribute('playsinline', ''); vid.muted = true; vid.play().catch(function () { });
    var kanvas = document.createElement('canvas'), c2 = kanvas.getContext('2d', { willReadFrequently: true });
    return det.then(function (deteksi) {
      var loop = function () {
        if (!jalan || !vid.isConnected) return henti();
        deteksi(vid, kanvas, c2).then(function (teks) {
          teks = String(teks || '').trim();
          if (teks && (teks !== terakhir || Date.now() - kapan > 2500)) { terakhir = teks; kapan = Date.now(); try { saatKode(teks); } catch (e) { } }
          setTimeout(loop, 160);
        }, function () { setTimeout(loop, 300); });
      };
      if (vid.readyState >= 2) loop(); else vid.addEventListener('loadeddata', loop, { once: true });
    });
  }, function (e) { throw new Error(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser.' : 'Kamera tidak bisa dibuka.'); });
  return { henti: henti, siap: siap };
};
/** Bunyi singkat untuk umpan balik pindai: ok = dua nada naik, gagal = nada rendah. */
Pindai.bunyi = function (ok) {
  try {
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    var c = Pindai._audio || (Pindai._audio = new A()), t = c.currentTime, nada = ok ? [988, 1319] : [220, 196];
    nada.forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.type = ok ? 'sine' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.12); g.gain.exponentialRampToValueAtTime(ok ? 0.3 : 0.12, t + i * 0.12 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.11); o.connect(g); g.connect(c.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.12); });
  } catch (e) { }
  if (navigator.vibrate) navigator.vibrate(ok ? 50 : [80, 50, 80]);
};
Pindai.bayarKasir = function (o) {
  var tutup = false, kode = '', self = this;
  var pinIn = function () { return '<div class="f"><label>PIN ' + esc(o.dompet) + '</label><input class="in besar pin-wd" name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="Ketik di HP Anda"></div>'; };
  var m = UI.modal({ judul: 'Pindai QR kasir', sub: 'Arahkan kamera ke QR kasir (layar atau yang ditempel)', kaki: false,
    isi: '<div class="wp" id="wpIsi"><div class="wp-kamera"><video id="wpVid" playsinline muted></video><span class="wp-bingkai" aria-hidden="true"></span></div><p class="wp-ket" id="wpKet">' + ikon('kamera', 'k') + ' Menyalakan kamera…</p></div>',
    saatTutup: function () { tutup = true; clearInterval(jamHidup); self.henti(); if (o.saatTutup) o.saatTutup(); } });
  var el = m.el, isi = function (h) { var x = $('#wpIsi', el); if (x) x.innerHTML = h; };
  var sub = function (t) { var x = el.querySelector('.modal-kepala small'); if (x) x.textContent = t; };
  var gagal = function (pesan, ulang) {
    isi('<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(pesan) + '</div></div>' + (ulang ? '<button class="btn dua penuh mt" id="wpUlang">' + ikon('kamera', 'k') + ' Pindai lagi</button>' : ''));
    var u = $('#wpUlang', el); if (u) u.addEventListener('click', function () { m.tutup(); Pindai.bayarKasir(o); });
  };
  var tampil = function (d) {
    sub('Periksa rincian, lalu ketik PIN');
    isi('<div class="wp-tagih"><small>' + esc(d.usaha) + (d.kasir ? ' · kasir ' + esc(d.kasir) : '') + '</small><b class="angka">' + rp(d.nominal) + '</b><span>' + esc(d.kategori) + '</span></div>' +
      '<div class="wp-saldo"><span>Saldo ' + esc(o.dompet) + '</span><b>' + rp(d.saldo) + '</b></div>' +
      (!d.punyaPin ? '<div class="alert tunggu">' + ikon('peringatan') + '<div>Buat PIN dompet dulu di menu Dompet, lalu pindai ulang.</div></div>' :
        d.cukup ? pinIn() + '<div class="wp-pesan" id="wpPesan"></div><button class="btn penuh" id="wpBayar">' + ikon('gembok', 'k') + ' Bayar ' + rp(d.nominal) + '</button>'
          : '<div class="alert gagal">' + ikon('peringatan') + '<div>Saldo tidak cukup. Isi saldo dulu, lalu minta kasir membuat QR baru.</div></div>') +
      '<button class="btn hantu penuh" id="wpBatal">Batal</button>');
    var pin = $('[name=pin]', el);
    if (pin) { pin.addEventListener('input', function () { pin.value = pin.value.replace(/\D/g, '').slice(0, 6); }); setTimeout(function () { pin.focus(); }, 80); }
    $('#wpBatal', el).addEventListener('click', function () { m.tutup(); });
    var bb = $('#wpBayar', el); if (!bb) return;
    var bayar = function () {
      if (pin.value.length !== 6) { $('#wpPesan', el).textContent = 'PIN 6 angka.'; return; }
      UI.tombolSibuk(bb, T(o.bayar, { kode: kode, pin: pin.value }).then(function (x) {
        if (!x.ok) { pin.value = ''; $('#wpPesan', el).textContent = x.pesan; if (!/PIN/.test(x.pesan)) setTimeout(function () { gagal(x.pesan); }, 900); return; }
        berhasil(x);
      })).catch(function (er) { $('#wpPesan', el).textContent = er.message; });
    };
    bb.addEventListener('click', bayar);
    pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); bayar(); } });
  };
  var jamHidup = null;
  var berhasil = function (x) {
    if (navigator.vibrate) navigator.vibrate([40, 40, 40]);
    sub('Pembayaran berhasil');
    isi('<div class="hasil-ok wp-ok"><div class="bulat">' + ikon('centang', 'b') + '</div><b class="angka">' + rp(x.nominal) + '</b><span>' + esc(x.usaha) + ' · ' + esc(x.kategori) + '</span><small>' + esc(x.no) + ' · dibayar ' + esc(String(x.waktu || '').slice(11, 16)) + '</small>' +
      '<div class="wp-jam" id="wpJam"></div><div class="wp-saldo"><span>Sisa saldo</span><b>' + rp(x.saldo) + '</b></div></div>' +
      (x.toko ? '<p class="wp-tunjuk">' + ikon('info', 'k') + ' Tunjukkan layar ini ke kasir.</p>' : '') + '<button class="btn penuh" id="wpSelesai">Selesai</button>');
    var jam = function () { var j = $('#wpJam', el); if (!j) return clearInterval(jamHidup); var d = new Date(); j.textContent = 'Sekarang ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2); };
    jam(); jamHidup = setInterval(jam, 1000);
    $('#wpSelesai', el).addEventListener('click', function () { m.tutup(); });
  };
  /** v2.0.27: QR toko — pembeli mengetik nominal & memilih kategori sendiri. */
  var tampilToko = function (d) {
    var id = 'TX' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(), n = 0, kat = d.kategori.length === 1 ? d.kategori[0] : '';
    sub('Ketik nominal sesuai harga dari kasir');
    isi('<div class="wp-tagih"><small>QR toko</small><b>' + esc(d.usaha) + '</b><span>' + esc([d.jenis, d.lokasi].filter(Boolean).join(' · ')) + '</span></div>' +
      (!d.punyaPin ? '<div class="alert tunggu">' + ikon('peringatan') + '<div>Buat PIN dompet dulu di menu Dompet, lalu pindai ulang.</div></div><button class="btn hantu penuh" id="wpBatal">Tutup</button>' :
      '<div class="f"><label for="wpNom">Nominal</label><div class="wp-nom"><span>Rp</span><input id="wpNom" inputmode="numeric" autocomplete="off" placeholder="0"></div>' +
        '<div class="chip-hp wl-chip-nom">' + [2000, 5000, 10000, 20000, 50000].map(function (v) { return '<button type="button" class="chip" data-nom="' + v + '">' + rpSingkat(v) + '</button>'; }).join('') + '</div></div>' +
      '<div class="f"><label>Kategori</label><div class="chip-hp">' + d.kategori.map(function (k) { return '<button type="button" class="chip' + (k === kat ? ' aktif' : '') + '" data-kat="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div></div>' +
      '<div class="wp-saldo"><span>Saldo ' + esc(o.dompet) + '</span><b>' + rp(d.saldo) + '</b></div>' +
      pinIn() + '<div class="wp-pesan" id="wpPesan"></div><button class="btn penuh" id="wpBayar" disabled>' + ikon('gembok', 'k') + ' Bayar</button>' +
      '<p class="wp-tunjuk">' + ikon('info', 'k') + ' Pastikan nominal sama dengan yang disebut kasir.</p><button class="btn hantu penuh" id="wpBatal">Batal</button>'));
    $('#wpBatal', el).addEventListener('click', function () { m.tutup(); });
    if (!d.punyaPin) return;
    var nom = $('#wpNom', el), pin = $('[name=pin]', el), bb = $('#wpBayar', el), pesan = $('#wpPesan', el);
    var segar = function () {
      $$('[data-nom]', el).forEach(function (c) { c.classList.toggle('aktif', Number(c.dataset.nom) === n); });
      $$('[data-kat]', el).forEach(function (c) { c.classList.toggle('aktif', c.dataset.kat === kat); });
      var ok = n >= d.min && n <= d.maks && kat && n <= d.saldo;
      bb.disabled = !ok; bb.innerHTML = ikon('gembok', 'k') + ' Bayar' + (n ? ' ' + rp(n) : '');
      pesan.textContent = n > d.maks ? 'Maksimal ' + rp(d.maks) + ' per pembayaran.' : n > d.saldo ? 'Saldo tidak cukup.' : '';
    };
    nom.addEventListener('input', function () { n = angka(nom.value); nom.value = n ? n.toLocaleString('id-ID') : ''; segar(); });
    $$('[data-nom]', el).forEach(function (c) { c.addEventListener('click', function () { n = Number(c.dataset.nom); nom.value = n.toLocaleString('id-ID'); segar(); }); });
    $$('[data-kat]', el).forEach(function (c) { c.addEventListener('click', function () { kat = c.dataset.kat; segar(); }); });
    pin.addEventListener('input', function () { pin.value = pin.value.replace(/\D/g, '').slice(0, 6); });
    setTimeout(function () { nom.focus(); }, 80);
    var bayar = function () {
      if (bb.disabled) return;
      if (pin.value.length !== 6) { pesan.textContent = 'PIN 6 angka.'; pin.focus(); return; }
      UI.tombolSibuk(bb, T(o.bayarToko, { kode: kode, id: id, nominal: n, kategori: kat, pin: pin.value }).then(function (x) {
        if (!x.ok) { pin.value = ''; pesan.textContent = x.pesan; return; }
        x.toko = true; berhasil(x);
      })).catch(function (er) { pesan.textContent = er.message; });
    };
    bb.addEventListener('click', bayar);
    pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); bayar(); } });
  };
  this.mulai($('#wpVid', el), function (teks) {
    if (tutup) return;
    teks = String(teks || '').trim();
    var toko = /^SITARA-U1\./.test(teks);
    if (!/^SITARA-K1\./.test(teks) && !toko) return gagal(o.qrSendiri && o.qrSendiri.test(teks) ? 'Itu QR Anda sendiri. Pindai QR yang tampil di layar kasir atau yang ditempel di meja kasir.' : 'Ini bukan QR kasir SITARA.', true);
    kode = teks;
    isi(UI.sk(120) + UI.sk(60));
    API.panggil(o.cek, { kode: kode }).then(function (d) { if (!tutup) (d.toko ? tampilToko(d) : tampil(d)); }, function (er) { if (!tutup) gagal(er.message, true); });
  }).then(function () { var k = $('#wpKet', el); if (k) k.innerHTML = ikon('qr', 'k') + ' Arahkan ke QR di layar kasir atau QR yang ditempel'; }, function (er) {
    gagal((er && er.message) || 'Kamera tidak bisa dibuka.');
  });
};
