/* SITARA — Layar Kasir Unit Usaha (F37 + F38).
 * Identifikasi kartu RFID atau QR NISN → nominal → PIN santri → struk (v2.0.61: tanpa kategori).
 * Tetap jalan saat internet putus: salinan data di IndexedDB, PIN dicek di perangkat, antrean disinkron otomatis.
 */
var Simpan = {
  db: null,
  buka: function () {
    var self = this;
    if (this.db) return Promise.resolve(this.db);
    return new Promise(function (ok, gagal) {
      var r = indexedDB.open('sitara_kasir' + (window.SITARA_AKHIRAN || ''), 1);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('antre')) d.createObjectStore('antre', { keyPath: 'id' }); };
      r.onsuccess = function () { self.db = r.result; ok(self.db); };
      r.onerror = function () { gagal(r.error); };
    });
  },
  _tx: function (toko, mode, fn) {
    return this.buka().then(function (db) {
      return new Promise(function (ok, gagal) {
        var tx = db.transaction(toko, mode), st = tx.objectStore(toko), hasil = fn(st);
        tx.oncomplete = function () { ok(hasil && 'result' in hasil ? hasil.result : undefined); };
        tx.onerror = function () { gagal(tx.error); };
      });
    });
  },
  ambil: function (k) { return this._tx('kv', 'readonly', function (s) { return s.get(k); }); },
  taruh: function (k, v) { return this._tx('kv', 'readwrite', function (s) { s.put(v, k); }); },
  antreSemua: function () { return this._tx('antre', 'readonly', function (s) { return s.getAll(); }).then(function (r) { return (r || []).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; }); }); },
  antreTambah: function (it) { return this._tx('antre', 'readwrite', function (s) { s.put(it); }); },
  antreHapus: function (ids) { return this._tx('antre', 'readwrite', function (s) { ids.forEach(function (id) { s.delete(id); }); }); },
  kosongkan: function () { return Promise.all([this._tx('kv', 'readwrite', function (s) { s.clear(); }), this._tx('antre', 'readwrite', function (s) { s.clear(); })]); }
};

/** NIY guru dinormalkan (huruf besar, tanpa spasi), sama dengan normNiy_ di server. */
function normNiy(v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, ''); }
/** QR Dompet guru: SITARA-G1.<id>.<kedaluwarsa menit>.<tanda>. Tanda diperiksa server; di sini hanya bentuk & masa berlaku. */
/** v2.0.25: QR kartu mahram (kartu bayar keluarga): MH<kode>v<versi>.<tanda>. */
function qrKartu(t) { return /^MH[\d-]+v\d+\.[\w-]+$/.test(String(t || '').trim()); }
function qrWali(t) { return /^SITARA-W1\.[A-Za-z0-9_-]+\.\d{6,10}\.[A-Za-z0-9_-]{22}$/.test(String(t || '').trim()); }
function qrGuru(t) { var m = String(t || '').trim().match(/^SITARA-G1\.([A-Za-z0-9_-]+)\.(\d{6,10})\.([A-Za-z0-9_-]{22})$/); return m ? { id: m[1], basi: Number(m[2]) * 60000 < Date.now() - 60000 } : null; }
var Kasir = {
  sal: null, uid: {}, nisn: {}, niy: {}, niyD: {}, byId: {}, antre: [], gagal: [],
  st: { cara: 'rfid', santri: null, kat: '', nominal: 0 },
  online: navigator.onLine, sinkronJalan: false, kunciPin: {},
  DV: 'sitara_kasir_dv' + (window.SITARA_AKHIRAN || ''),

  dv: function () { try { return JSON.parse(localStorage.getItem(this.DV) || '{}'); } catch (e) { return {}; } },
  mulai: function () {
    window.addEventListener('online', function () { Kasir.online = true; Kasir.status(); Kasir.sinkron(); });
    window.addEventListener('offline', function () { Kasir.online = false; Kasir.status(); });
    if (Sesi.muat() && Sesi.me && Sesi.me.peran === 'KASIR') return this.layarUtama();
    this.layarLogin();
  },

  /* ---------- Login + pendaftaran perangkat ---------- */
  layarLogin: function (pesan) {
    API.hangatkan('kasir');
    var dv = this.dv();
    document.body.innerHTML = '<div id="progres"></div><div class="login login-kasir"><div class="login-kiri"><div class="logo-blok"><div class="logo">' + ikon('usaha', 'b') + '</div><div><b>Pondok Pesantren An-Nur</b><div style="opacity:.75;font-size:13px">Tebing Suluh</div></div></div>' +
      '<div><span class="chip-emas">Kasir Unit Usaha</span><h1>SITARA Kasir</h1><p>Belanja santri dan guru dengan kartu RFID atau QR Scan — tetap jalan saat internet putus.</p></div><div class="hak-cipta" style="opacity:.6;font-size:13px">' + (dv.nama ? 'Perangkat: ' + esc(dv.nama) : 'Perangkat belum terdaftar') + '</div>' +
      '<div class="hero-login-hp"><div class="logo-hp">' + ikon('usaha') + '</div><b>SITARA Kasir</b><small>' + esc(dv.nama || 'Perangkat belum terdaftar') + '</small></div></div>' +
      '<div class="login-kanan"><div class="kartu-login"><h2>Masuk Kasir</h2><p class="sub">Masuk dengan akun Google yang didaftarkan Admin sebagai kasir.</p>' + (pesan ? '<div class="alert tunggu">' + ikon('info') + '<div>' + esc(pesan) + '</div></div>' : '') +
      '<div class="grid"><div class="f" id="fDv"' + (dv.id ? ' hidden' : '') + '><label>Nama perangkat <span class="wajib">*</span></label><input class="in" name="nama_perangkat" placeholder="mis. HP Kasir Kantin Putra 1"><small style="color:var(--teks-2)">Perangkat ini didaftarkan sekali dan bisa dicabut Admin.</small></div>' +
      '<div id="gbtn" class="gbtn"></div><button type="button" class="btn penuh" id="dvLanjut" hidden>Lanjutkan</button><div id="lgPesan"></div></div>' +
      Instal.tombol('Kasir', 'dua penuh mt') + '<div class="atau">atau</div><a class="btn hantu penuh" href="./">' + ikon('kiri', 'k') + ' Kembali ke portal pengurus</a></div></div></div>';
    GoogleMasuk.perangkat({ peran: 'KASIR', kunci: Kasir.DV, dv: function () { return Kasir.dv(); }, masuk: function () { Kasir.layarUtama(); } });
  },

  /* ---------- Layar utama ---------- */
  layarUtama: function () {
    var dv = this.dv();
    document.body.innerHTML = '<div id="progres"></div><div class="kasir-app"><div class="kasir-atas"><div class="logo">' + ikon('usaha') + '</div><div><b id="kUsaha">Memuat…</b><small>' + esc(Sesi.me.nama) + ' · ' + esc(dv.nama || 'Perangkat') + '</small></div>' +
      '<div class="kanan"><div class="status-koneksi" id="kStatus"></div><button class="btn dua kecil" id="kRiwayat">' + ikon('log', 'k') + '<span class="teks-hp"> Riwayat</span></button>' + (Instal.terpasang() ? '' : '<button class="btn ikon instal-app" data-instal="Kasir" title="Pasang aplikasi" aria-label="Pasang aplikasi">' + ikon('unduh', 'k') + '</button>') + '' + this.htmlSuara() + '<button class="btn ikon" id="kKeluar" title="Keluar">' + ikon('keluar', 'k') + '</button></div></div>' +
      '<ol class="langkah-kasir" id="kLangkah" aria-label="Langkah transaksi"><li data-l="1">Santri</li><li data-l="2">Belanja</li><li data-l="3">PIN</li></ol>' +
      '<div class="kasir-isi"><div class="grid"><div class="kartu p" id="kKartuId"><div class="id-tile"><button data-cara="rfid" class="aktif">' + ikon('rfid', 'k') + ' Kartu RFID</button><button data-cara="qr">' + ikon('qr', 'k') + ' QR Scan</button></div><div id="kId"></div></div>' +
      '<div class="kartu p" id="kSantri"></div></div><div class="kartu p" id="kBayar"></div></div></div>';
    $('#kKeluar').addEventListener('click', function () { Kasir.keluar(); });
    $('#kSuara').addEventListener('click', function () { Kasir.gantiSuara(); });
    $('#kRiwayat').addEventListener('click', function () { Kasir.riwayat(); });
    document.body.insertAdjacentHTML('beforeend', '<div class="k-masuk" id="kMasuk" aria-live="assertive"></div>');
    $$('[data-cara]').forEach(function (b) { b.addEventListener('click', function () { Kasir.gantiCara(b.dataset.cara); }); });
    try { if (localStorage.getItem('sitara_kasir_cara') === 'qr') this.st.cara = 'qr'; } catch (e) { }
    $$('[data-cara]').forEach(function (b) { b.classList.toggle('aktif', b.dataset.cara === Kasir.st.cara); });
    this.gambarId(); this.gambarSantri(); this.gambarBayar(); this.langkah(1);
    var self = this, awal = null, kAwal = 'sitara_kasir_awal' + (window.SITARA_AKHIRAN || '');
    try { awal = JSON.parse(sessionStorage.getItem(kAwal) || 'null'); sessionStorage.removeItem(kAwal); } catch (e) { }
    if (awal && awal.santri) { this.pasangSalinan(awal); Simpan.taruh('salinan', awal).catch(function () { }); }   // v2.0.61: data dari panggilan login, tampil seketika
    (awal ? Promise.resolve(null) : Simpan.ambil('salinan')).then(function (s) { if (s) self.pasangSalinan(s); }).catch(function () { }).then(function () { return Simpan.antreSemua(); }).then(function (a) {
      self.antre = a || [];
      self.status(); if (!awal || self.antre.length) self.segarkan(); self.sinkron();
    });
    setInterval(function () { self.segarkan(); }, 5 * 60000);
    setInterval(function () { self.sinkron(); }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { self.hentikanKamera(); return; }             // kamera dimatikan saat aplikasi ditinggal
      self.sinkron(); self.fokus(); self.kameraOtomatis(); self.jagaLayar();   // Wake Lock lepas sendiri saat layar disembunyikan
    });
  },
  segarkan: function () {
    var self = this;
    return API.panggil('kasir.boot', {}, { diam: !!this.sal }).then(function (s) { self.online = true; self.pasangSalinan(s); return Simpan.taruh('salinan', s); }, function (er) {
      if (er.code === 'JARINGAN') { self.online = false; self.status(); if (!self.sal) UI.toast('Tidak ada internet dan belum ada salinan data. Sambungkan internet sekali dulu.', 'gagal'); }
      else UI.galat(er);
    });
  },
  pasangSalinan: function (s) {
    var self = this;
    this.sal = s; this.uid = {}; this.nisn = {}; this.niy = {}; this.niyD = {}; this.byId = {};
    s.santri.forEach(function (x) { self.byId[x.id] = x; if (x.uid) self.uid[x.uid] = x; if (x.nisn) self.nisn[x.nisn] = x; if (x.niy) { self.niy[x.niy] = x; var d = String(x.niy).replace(/\D/g, ''); if (d.length >= 4) self.niyD[d] = x; } });
    // terapkan belanja antrean yang belum tersinkron ke saldo salinan
    this.antre.forEach(function (it) { var x = self.cari(it); if (x) { x.sd -= it.nominal; if (String(it.waktu).slice(0, 10) === s.waktu.slice(0, 10)) x.bl += it.nominal; } });
    $('#kUsaha').textContent = s.usaha.nama;
    if (s.usaha.qrToko) this.mulaiMasuk(s.waktu);
    if (this.st.santri) this.st.santri = this.byId[this.st.santri.id] || null;
    this.status(); this.gambarSantri(); this.gambarBayar();
  },
  cari: function (it) {
    if (it.qrw) return this.waliX && this.waliX.qrw === it.qrw ? this.waliX : null;
    if (it.qrm) return this.waliX && this.waliX.qrm === it.qrm ? this.waliX : null;
    if (it.qrg) { var q = qrGuru(it.qrg); return q && !q.basi && this.byId[q.id] && this.byId[q.id].guru ? this.byId[q.id] : null; }
    return it.uid ? this.uid[String(it.uid).toUpperCase()] : it.niy ? this.niy[normNiy(it.niy)] : it.nisn ? this.nisn[String(it.nisn)] : this.byId[it.id_orang];
  },
  status: function () {
    var el = $('#kStatus'); if (!el) return;
    el.className = 'status-koneksi' + (this.online ? '' : ' off');
    el.innerHTML = '<span class="on">' + (this.online ? 'Online' : 'Offline') + '</span>' + (this.antre.length ? '<span>' + this.antre.length + ' antre</span>' : '<span>' + (this.sal ? 'Data ' + jamSaja(this.sal.waktu) : 'Belum ada data') + '</span>');
  },

  /** Langkah tampilan HP: 1 kenali santri → 2 nominal → 3 PIN. Di layar lebar semua tampil sekaligus. */
  langkah: function (n) {
    var app = $('.kasir-app'); if (!app) return;
    app.dataset.langkah = n;
    $$('#kLangkah li').forEach(function (li) { var l = Number(li.dataset.l); li.className = l < n ? 'selesai' : l === n ? 'kini' : ''; li.setAttribute('aria-current', l === n ? 'step' : 'false'); });
    if (n === 1) { this.fokus(); this.kameraOtomatis(); }
  },
  /* ---------- Identifikasi ---------- */
  gantiCara: function (c) {
    this.st.cara = c; this.hentikanKamera(); this.kameraDitolak = false;
    try { localStorage.setItem('sitara_kasir_cara', c); } catch (e) { }     // perangkat ini ingat cara pindai terakhir
    $$('[data-cara]').forEach(function (b) { b.classList.toggle('aktif', b.dataset.cara === c); });
    this.gambarId();
  },
  gambarId: function () {
    var el = $('#kId'), self = this;
    if (this.st.cara === 'rfid') {
      el.innerHTML = '<div class="pindai-area">' + ikon('rfid', 'b') + '<div style="flex:1"><b>Tempelkan kartu ke pembaca</b><input class="in mt" id="kUid" placeholder="UID kartu" autocomplete="off" inputmode="none"></div></div>';
      var inp = $('#kUid', el);
      inp.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return; e.preventDefault(); var v = inp.value.trim(); inp.value = ''; if (!v) return;
        // v2.0.61: pemindai QR USB juga mengetik ke kolom ini; QR NIY/NISN/wali/guru tetap dikenali di tab Kartu RFID
        if (self.uid[v.toUpperCase()]) return self.kenali({ uid: v.toUpperCase() });
        if (qrWali(v)) return self.kenaliWali(v); if (qrKartu(v)) return self.kenaliKartu(v); if (/^SITARA-G1\./.test(v)) return self.kenali({ qrg: v });
        self.kenaliTeks(v, false, { uid: v.toUpperCase() });
      });
      this.fokus();
    } else {
      el.innerHTML = '<div class="pindai-area" style="flex-direction:column;align-items:stretch"><video class="video-qr" id="kVid" playsinline muted hidden></video><div style="display:flex;gap:8px"><input class="in" id="kNisn" placeholder="Ketik NISN atau NIY bila kamera tidak bisa" autocomplete="off"><button class="btn" id="kCariNisn">Cari</button></div>' +
        '<button class="btn dua" id="kKamera">' + ikon('kamera', 'k') + ' Buka kamera</button><small class="ket-kamera">Arahkan QR NISN kartu santri, QR kartu guru (NIY), QR Dompet guru/wali, atau QR kartu keluarga (kartu mahram) ke kamera.</small></div>';
      var n = $('#kNisn', el), cari = function () { var v = n.value.trim(); if (!v) return; n.value = ''; if (qrWali(v)) return self.kenaliWali(v); if (qrKartu(v)) return self.kenaliKartu(v); if (/^SITARA-G1\./.test(v)) return self.kenali({ qrg: v }); self.kenaliTeks(v); };
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); cari(); } });
      $('#kCariNisn', el).addEventListener('click', cari);
      $('#kKamera', el).addEventListener('click', function () { self.kameraDitolak = false; self.kamera(); });
      this.kameraOtomatis();
    }
    this.pasangTombolQr();
  },
  /** v2.0.25: tombol "Wali bayar dari HP" di bawah area pindai. */
  pasangTombolQr: function () {
    var el = $('#kKartuId'), self = this; if (!el || $('#kQrWali', el)) return;
    el.insertAdjacentHTML('beforeend', '<button class="btn dua penuh mt kasir-qrwali" id="kQrWali">' + ikon('qr', 'k') + ' Bayar dari HP <small>(wali / guru pindai QR kasir)</small></button>');
    $('#kQrWali', el).addEventListener('click', function () {
      if (!self.online) return UI.toast('Pembayaran QR kasir hanya bisa saat online.', 'gagal');
      self.hentikanKamera(); self.st.santri = null; self.st.modeQr = true; self.gambarSantri(); self.gambarBayar(); self.langkah(2);
    });
  },
  qrTagih: function () {
    var self = this, n = this.st.nominal, kat = this.st.kat, id = 'TX' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
    var tutup = false, putar = null, habis = 0, selesai = false;
    var m = UI.modal({ judul: 'Bayar dari HP', sub: kat + ' · ' + rp(n), kaki: '<button class="btn dua" data-tutup>Batalkan tagihan</button>',
      isi: '<div class="kq"><div class="kq-qr" id="kqQr">' + UI.sk(240) + '</div><div class="kq-nom angka">' + rp(n) + '</div><div class="kq-st" id="kqSt">' + ikon('segar', 'k putar') + ' Membuat QR…</div>' +
        '<ol class="dq-langkah"><li>Wali: <b>Portal Wali → Dompet → Pindai kasir</b>. Guru: <b>SITARA → Dompet → Pindai kasir</b>.</li><li>Pindai QR ini, lalu ketik <b>PIN dompet di HP sendiri</b>.</li><li>Layar ini otomatis berubah saat pembayaran masuk.</li></ol></div>',
      saatTutup: function () {
        tutup = true; clearTimeout(putar);
        if (selesai) return;
        API.panggil('kasir.qrBatal', { id: id }, { diam: true }).then(function (r) { if (r.status === 'lunas') self.lunasQr(r.hasil, n, kat); }).catch(function () { });
      } });
    var el = m.el, st = function (h, kls) { var e = $('#kqSt', el); if (e) { e.className = 'kq-st ' + (kls || ''); e.innerHTML = h; } };
    var cek = function () {
      if (tutup) return;
      API.panggil('kasir.qrStatus', { id: id }, { diam: true, batasMs: 10000 }).then(function (r) {
        if (tutup) return;
        if (r.status === 'lunas') { selesai = true; m.tutup(); self.lunasQr(r.hasil, n, kat); return; }
        if (r.status === 'kedaluwarsa' || r.status === 'batal') { st(ikon('peringatan', 'k') + ' QR kedaluwarsa. Tutup lalu buat tagihan baru.', 'gagal'); var q = $('#kqQr', el); if (q) q.classList.add('basi'); return; }
        var sd = Math.max(0, Math.round((habis - Date.now()) / 1000));
        st(ikon('jam', 'k') + ' Menunggu pembayaran · ' + Math.floor(sd / 60) + ':' + ('0' + sd % 60).slice(-2));
        putar = setTimeout(cek, 2500);
      }, function () { if (!tutup) putar = setTimeout(cek, 4000); });
    };
    Promise.all([API.panggil('kasir.qrBuat', { id: id, nominal: n, kategori: kat }, { batasMs: 12000 }), Struk.muatQr()]).then(function (h) {
      if (tutup) return;
      habis = h[0].berlaku; $('#kqQr', el).innerHTML = Struk.qrSvg(h[0].kode, 260); cek();
    }).catch(function (er) { st(ikon('peringatan', 'k') + ' ' + esc(er.message || 'QR gagal dibuat.'), 'gagal'); selesai = true; });
  },
  lunasQr: function (h, n, kat) {
    h = h || {};
    this.st.modeQr = false;
    this.st.santri = { id: '', n: h.nama || 'Wali santri', u: 'Dibayar dari HP', k: (h.struk && /Guru/.test(h.struk.metode)) ? 'Dompet guru' : 'Dompet wali', km: '', kt: 'WALI', sd: h.saldo == null ? 0 : h.saldo, bt: 0, bl: 0, kb: [], ub: 0, th: 0, wali: 1 };
    this.st.nominal = n; this.st.kat = kat;
    this.berhasil({ saldo: h.saldo, struk: h.struk, qr: true });
  },
  fokus: function () { var i = $('#kUid'); if (i && !document.querySelector('.latar')) i.focus({ preventScroll: true }); },
  /** v2.0.1: QR Dompet Wali → tanya server (butuh internet), lalu lanjut seperti pembeli lain. */
  kenaliWali: function (qrw) {
    var self = this;
    if (!this.online) return UI.toast('Dompet wali hanya bisa dipakai saat kasir online.', 'gagal');
    this.hentikanKamera();
    API.panggil('kasir.wali', { qrw: qrw }, { batasMs: 12000 }).then(function (d) {
      self.waliX = { id: d.id, n: d.nama, u: 'Dompet wali', k: d.anak, km: '', kt: 'WALI', uid: '', sd: d.saldo, bt: 0, bl: 0, kb: [], ub: 0, th: 0, ps: '', ph: d.punyaPin ? '1' : '', wali: 1, qrw: qrw };
      self.kenali({ qrw: qrw });
    }, function (er) { UI.toast(er.message, 'gagal'); self.kameraOtomatis(); });
  },
  /** v2.0.25: kartu keluarga (kartu mahram) → tanya server, tampilkan foto agar kasir mencocokkan wajah. */
  kenaliKartu: function (qrm) {
    var self = this;
    if (!this.online) return UI.toast('Kartu keluarga hanya bisa dipakai saat kasir online.', 'gagal');
    this.hentikanKamera();
    API.panggil('kasir.mahram', { qrm: qrm }, { batasMs: 12000 }).then(function (d) {
      if (d.terkunci) UI.toast('PIN kartu ini sedang terkunci 15 menit.', 'tunggu');
      self.waliX = { id: d.id, n: d.nama, u: 'Kartu keluarga · ' + d.hubungan, k: 'Dompet ' + d.wali, km: '', kt: 'WALI', uid: '', sd: d.saldo, bt: d.batas, bl: d.terpakai, kb: [], ub: 0, th: 0, ps: '', ph: '1', wali: 1, kartu: 1, foto: d.foto, qrm: qrm };
      self.kenali({ qrm: qrm });
    }, function (er) { UI.toast(er.message, 'gagal'); self.kameraOtomatis(); });
  },
  /** v2.0.61: kenali teks hasil pindai/ketik: NIY guru atau NISN santri. Bila tidak ada di salinan, ambil data terbaru sekali lalu coba lagi. */
  kenaliTeks: function (teks, sudahSegar, cadangan) {
    var self = this, t = String(teks || '').trim(), ny = normNiy(t), dg = t.replace(/\D/g, ''), polos = t.replace(/[\s.\-]/g, '');
    if (!t) return;
    if (!this.sal) return UI.toast('Data santri belum termuat. Periksa internet.', 'gagal');
    if (this.niy[ny]) return this.kenali({ niy: ny });
    if (dg && dg === polos && this.niyD[dg]) return this.kenali({ niy: this.niyD[dg].niy });   // NIY bertanda titik/strip yang terbaca tanpa tanda
    if (dg && dg === polos && this.nisn[dg]) return this.kenali({ nisn: dg });
    if (!sudahSegar && this.online && Date.now() - (this._segarCari || 0) > 15000) {
      this._segarCari = Date.now(); UI.toast('Mencocokkan dengan data terbaru…');
      return this.segarkan().then(function () { return self.kenaliTeks(t, true, cadangan); }, function () { return self.kenaliTeks(t, true, cadangan); });
    }
    if (cadangan && this.uid[cadangan.uid]) return this.kenali(cadangan);
    var adaNiy = (this.sal.santri || []).some(function (x) { return x.guru && 'niy' in x; });
    if (!adaNiy && (this.sal.santri || []).some(function (x) { return x.guru; }) && !(dg.length >= 8 && dg === polos)) return UI.toast('Server SITARA belum mendukung QR kartu guru (NIY). Perbarui backend ke v2.0.61, lalu muat ulang layar kasir.', 'gagal');
    if (cadangan) return UI.toast('Kartu atau QR "' + t + '" tidak dikenal (bukan UID kartu, NIY guru, maupun NISN santri).', 'gagal');
    if (dg.length >= 8 && dg === polos) return UI.toast('QR terbaca "' + t + '": bukan NISN santri maupun NIY guru yang terdaftar. Periksa NIY di Data Guru, lalu cetak ulang kartunya.', 'gagal');
    return this.kenali(dg.length >= 8 && dg === polos ? { nisn: dg } : { niy: ny || t });
  },
  kenali: function (it) {
    this.st.modeQr = false;
    if (!this.sal) return UI.toast('Data santri belum termuat. Periksa internet.', 'gagal');
    var x = this.cari(it);
    if (!x) { var qg = it.qrg && qrGuru(it.qrg); return UI.toast(qg && qg.basi ? 'QR sudah kedaluwarsa. Minta guru membuka ulang QR di Dompet.' : it.qrg ? 'QR guru tidak dikenal atau akun nonaktif.' : it.niy ? 'NIY ' + it.niy + ' tidak dikenal.' : it.nisn ? 'NISN ' + it.nisn + ' tidak dikenal.' : 'Kartu tidak dikenal atau nonaktif.', 'gagal'); }
    this.st.santri = x; this.st.id = it; this.st.kat = 'Belanja';
    this.hentikanKamera(); this.gambarSantri(); this.gambarBayar(); this.langkah(2);
  },
  /** Buka kamera sendiri bila tab QR NISN aktif di langkah 1 (tanpa perlu menekan tombol). */
  kameraOtomatis: function () {
    var app = $('.kasir-app');
    if (this.st.cara !== 'qr' || this.stream || this.kameraMulai || this.kameraDitolak || document.hidden || document.querySelector('.latar')) return;
    if (app && app.dataset.langkah && app.dataset.langkah !== '1' && window.innerWidth <= 760) return;
    if (!$('#kVid')) return;
    this.kamera();
  },
  /** Pendeteksi QR: BarcodeDetector bawaan (Chrome Android) bila mendukung qr_code, selain itu jsQR (iPhone, desktop). Dimuat sekali. */
  detektor: function () {
    if (this._det) return this._det;
    var pakaiJsQr = function () {
      return muatSkrip('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js').then(function () {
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
    var self = this; this._det.catch(function () { self._det = null; });
    return this._det;
  },
  /** Buka kamera belakang langsung, lalu pindai QR NISN begitu pendeteksi siap. */
  kamera: function () {
    var self = this;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return UI.toast('Kamera tidak tersedia di perangkat ini. Ketik NISN/NIY.', 'tunggu');
    if (this.stream || this.kameraMulai) return;
    this.kameraMulai = true;
    var det = this.detektor();
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }).then(function (s) {
      self.kameraMulai = false;
      var vid = $('#kVid');
      if (self.st.cara !== 'qr' || !vid) { s.getTracks().forEach(function (t) { t.stop(); }); return; }     // tab sudah diganti
      var tb = $('#kKamera'); if (tb) tb.hidden = true;
      self.stream = s; vid.srcObject = s; vid.hidden = false; vid.setAttribute('playsinline', ''); vid.play().catch(function () { });
      var kanvas = document.createElement('canvas'), ctx2 = kanvas.getContext('2d', { willReadFrequently: true });
      det.then(function (deteksi) {
        var loop = function () {
          if (!self.stream) return;
          deteksi(vid, kanvas, ctx2).then(function (teks) {
            if (teks && qrWali(teks)) { if (navigator.vibrate) navigator.vibrate(60); self.kenaliWali(String(teks).trim()); return; }
            if (teks && qrKartu(teks)) { if (navigator.vibrate) navigator.vibrate(60); self.kenaliKartu(String(teks).trim()); return; }
            if (teks && /^SITARA-G1\./.test(String(teks).trim())) { if (navigator.vibrate) navigator.vibrate(60); self.kenali({ qrg: String(teks).trim() }); return; }
            if (teks && String(teks).trim()) {   // v2.0.61: QR NISN santri atau QR NIY kartu guru; yang tak dikenal diberi tahu, kamera lanjut
              if (navigator.vibrate) navigator.vibrate(60);
              Promise.resolve(self.kenaliTeks(teks)).then(function () { if (self.stream) setTimeout(loop, 1800); });
            } else setTimeout(loop, 180);
          }, function () { setTimeout(loop, 300); });
        };
        if (vid.readyState >= 2) loop(); else vid.addEventListener('loadeddata', loop, { once: true });
      }, function () { UI.toast('Pemindai QR gagal dimuat (periksa internet). Ketik NISN/NIY.', 'gagal'); });
    }).catch(function (e) {
      self.kameraMulai = false; self.kameraDitolak = true;
      UI.toast(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, atau ketik NISN/NIY.' : 'Kamera tidak bisa dibuka. Ketik NISN/NIY.', 'gagal');
    });
  },
  hentikanKamera: function () { if (this.stream) { this.stream.getTracks().forEach(function (t) { t.stop(); }); this.stream = null; } var v = $('#kVid'); if (v) v.hidden = true; var tb = $('#kKamera'); if (tb) tb.hidden = false; },

  sisaJajan: function (x) { return x.bt ? Math.max(0, x.bt - x.bl) : null; },
  gambarSantri: function () {
    var el = $('#kSantri'); if (!el) return;
    var x = this.st.santri;
    if (!x && this.st.modeQr) { el.innerHTML = '<div class="santri-k"><div class="avatar" style="width:64px;height:64px">' + ikon('qr') + '</div><div style="flex:1"><h3>Bayar dari HP</h3><div style="color:var(--teks-2)">Pilih kategori &amp; nominal, lalu tampilkan QR tagihan. Wali (Portal Wali) atau guru (SITARA → Dompet) memindai, lalu mengetik PIN di HP-nya sendiri.</div></div></div><div class="ganti-santri"><button class="btn hantu kecil" id="kBatalSantri">' + ikon('kiri', 'k') + ' Kembali</button></div>'; $('#kBatalSantri', el).addEventListener('click', function () { Kasir.reset(); }); return; }
    if (!x) { el.innerHTML = UI.kosong('Belum ada santri', 'Tempelkan kartu RFID atau pindai QR.', 'santri'); return; }
    var sisa = this.sisaJajan(x);
    el.innerHTML = (x.foto ? '<div class="santri-k kasir-kartu"><img class="kasir-foto" src="' + x.foto + '" alt="Foto ' + esc(x.n) + '">' : '<div class="santri-k"><div class="avatar" style="width:64px;height:64px;font-size:20px">' + esc(inisial(x.n)) + '</div>') + '<div style="flex:1"><h3>' + esc(x.n) + '</h3><div style="color:var(--teks-2)">' + esc([x.u, x.k, x.km].filter(Boolean).join(' · ')) + '</div></div>' + (x.kartu ? '<span class="pil emas">Kartu keluarga</span>' : x.wali ? '<span class="pil tunggu">Wali</span>' : x.guru ? '<span class="pil info">Guru</span>' : UI.pilKategori(x.kt)) + '</div>' + (x.kartu ? '<div class="alert info mt">' + ikon('info') + '<div>Cocokkan wajah pembeli dengan foto. Saldo diambil dari Dompet Wali; pembeli mengetik <b>PIN kartu</b>.</div></div>' : '') +
      (x.th ? '<div class="alert gagal mt">' + ikon('blokir') + '<div><b>Kartu ditahan.</b> Saldo minus — ' + (x.guru ? 'guru perlu mengisi saldo di loket dulu.' : 'wali perlu mengisi saldo dulu.') + '</div></div>' : '') +
      (x.ub ? '<div class="alert gagal mt">' + ikon('blokir') + '<div>Wali memblokir belanja di unit usaha ini.</div></div>' : '') +
      '<div class="saldo-grid"><div><small>' + (x.wali ? 'Saldo dompet wali' : x.guru ? 'Saldo guru' : 'Saldo uang saku') + '</small><div class="nil">' + rp(x.sd) + '</div></div><div><small>' + (x.kartu ? 'Sisa batas kartu hari ini' : x.guru || x.wali ? 'Batas belanja' : 'Sisa jajan hari ini') + '</small><div class="nil" style="color:' + (sisa === 0 ? '#DC2626' : 'var(--emas-tua, #A16207)') + '">' + (sisa == null ? 'Bebas' : rp(sisa)) + '</div></div></div>' +
      '<div class="ganti-santri"><button class="btn hantu kecil" id="kBatalSantri">' + ikon('kiri', 'k') + (x.guru || x.wali ? ' Ganti pembeli' : ' Ganti santri') + '</button></div>';
    $('#kBatalSantri', el).addEventListener('click', function () { Kasir.reset(); });
  },
  gambarBayar: function () {
    var el = $('#kBayar'); if (!el) return;
    var self = this;
    this.st.kat = 'Belanja';   // v2.0.61: belanja tanpa memilih kategori
    el.innerHTML = ''+
      '<h3 class="jdl-k jdl-nom">Nominal</h3><div class="nominal-box"><span>Rp</span><b id="kNom">' + (this.st.nominal ? this.st.nominal.toLocaleString('id-ID') : '0') + '</b></div>' +
      '<div class="cepat">' + [2000, 5000, 10000, 20000].map(function (n) { return '<button data-cepat="' + n + '">' + rpSingkat(n).replace(' rb', 'rb') + '</button>'; }).join('') + '</div>' +
      '<div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '000'].map(function (d) { return '<button data-d="' + d + '" class="' + (d === 'C' ? 'c' : '') + '">' + d + '</button>'; }).join('') + '</div>' +
      (this.st.modeQr && !this.st.santri ? '<button class="btn penuh mt" id="kLanjut"' + (this.siap() ? '' : ' disabled') + '>' + ikon('qr', 'k') + ' Tampilkan QR tagihan</button>' :
      '<button class="btn penuh mt" id="kLanjut"' + (this.siap() ? '' : ' disabled') + '>' + ikon('gembok', 'k') + (this.st.santri && this.st.santri.kartu ? ' Lanjut ke PIN kartu' : this.st.santri && this.st.santri.wali ? ' Lanjut ke PIN dompet wali' : this.st.santri && this.st.santri.guru ? ' Lanjut ke PIN guru' : ' Lanjut ke PIN santri') + '</button>');
    el.onclick = function (e) {
      var c = e.target.closest('[data-cepat]'); if (c) { self.st.nominal = Number(c.dataset.cepat); return self.gambarBayar(); }
      var d = e.target.closest('[data-d]'); if (d) {
        var v = d.dataset.d, s = String(self.st.nominal || '');
        self.st.nominal = v === 'C' ? 0 : Math.min(10000000, Number((s === '0' ? '' : s) + v) || 0);
        return self.gambarBayar();
      }
      if (e.target.closest('#kLanjut')) { if (self.st.modeQr && !self.st.santri) self.qrTagih(); else self.mintaPin(); }
    };
  },
  siap: function () { var x = this.st.santri; if (!x && this.st.modeQr) return !!(this.st.kat && this.st.nominal > 0); return !!(x && this.st.kat && this.st.nominal > 0 && !x.th && !x.ub); },
  reset: function () { this.st.modeQr = false; this.st.santri = null; this.st.nominal = 0; this.st.kat = 'Belanja'; this.gambarSantri(); this.gambarBayar(); this.langkah(1); },

  /* ---------- PIN & transaksi ---------- */
  mintaPin: function () {
    var self = this, x = this.st.santri, pin = '', n = this.st.nominal;
    var kunci = this.kunciPin[x.id];
    if (kunci && kunci > Date.now()) return UI.toast('PIN terkunci ' + Math.ceil((kunci - Date.now()) / 60000) + ' menit lagi.', 'gagal');
    this.langkah(3);
    var m = UI.modal({ judul: x.kartu ? 'PIN Kartu Keluarga' : x.wali ? 'PIN Dompet Wali' : x.guru ? 'PIN Guru' : 'PIN Santri', sub: x.n + ' · ' + rp(n), kaki: false,
      isi: '<p style="text-align:center;color:var(--teks-2)">Minta ' + (x.kartu ? 'pemegang kartu' : x.wali ? 'wali' : x.guru ? 'guru' : 'santri') + ' mengetik 6 angka PIN' + (x.kartu ? ' kartu' : x.wali ? ' dompet' : '') + '.</p><div class="pin-dot" id="pDot">' + '<i></i>'.repeat(6) + '</div><div id="pPesan" style="min-height:22px;text-align:center;color:#DC2626;margin:8px 0"></div>' +
        '<div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map(function (d) { return '<button data-p="' + d + '" class="' + (d === 'C' ? 'c' : '') + '">' + d + '</button>'; }).join('') + '</div>',
      siap: function (el) {
        var gambar = function () { $$('#pDot i', el).forEach(function (i, j) { i.classList.toggle('isi', j < pin.length); }); };
        var tekan = function (d) {
          if (el._sibuk) return;
          if (d === 'C') pin = ''; else if (d === '⌫') pin = pin.slice(0, -1); else if (pin.length < 6) pin += d;
          gambar();
          if (pin.length === 6) {
            el._sibuk = true; $('#pPesan', el).innerHTML = '<span style="color:var(--teks-2)">' + ikon('segar', 'k putar') + ' Memproses…</span>';
            self.bayar(pin).then(function (r) {
              el._sibuk = false;
              if (r.ok) { m.tutup(); self.berhasil(r); return; }
              pin = ''; gambar(); $('#pPesan', el).textContent = r.pesan;
              if (!/^PIN/.test(r.kode || '')) setTimeout(function () { m.tutup(); UI.toast(r.pesan, 'gagal'); }, 1400);
            });
          }
        };
        el.addEventListener('click', function (e) { var b = e.target.closest('[data-p]'); if (b) tekan(b.dataset.p); });
        el._kunci = function (e) { if (/^\d$/.test(e.key)) tekan(e.key); else if (e.key === 'Backspace') tekan('⌫'); };
        document.addEventListener('keydown', el._kunci);
      },
      saatTutup: function () { document.removeEventListener('keydown', m.el._kunci); if (self.st.santri) self.langkah(2); else self.langkah(1); } });
  },
  /** Coba online; bila jaringan putus → proses offline di perangkat. */
  bayar: function (pin) {
    var self = this, x = this.st.santri, it = Object.assign({ id: 'TX' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(), nominal: this.st.nominal, kategori: this.st.kat, waktu: sekarangLokal() }, this.st.id);
    if (!this.online) return x.wali ? Promise.resolve({ ok: false, kode: 'OFFLINE', pesan: 'Dompet wali hanya bisa dipakai saat kasir online.' }) : this.bayarOffline(it, pin, x);
    return API.panggil('kasir.trx', Object.assign({ pin: pin }, it), { batasMs: 12000 }).then(function (r) {
      if (r.ok) { x.sd = r.saldo; x.bl += it.nominal; self.simpanSalinan(); }
      if (r.kode === 'PIN_SALAH' && /dikunci/.test(r.pesan)) self.kunciPin[x.id] = Date.now() + 15 * 60000;
      return r;
    }, function (er) {
      if (er.code === 'JARINGAN') { self.online = false; self.status(); return x.wali ? { ok: false, kode: 'OFFLINE', pesan: 'Koneksi terputus. Pembayaran dompet wali belum diproses; coba lagi saat online.' } : self.bayarOffline(it, pin, x); }
      return { ok: false, pesan: er.message };
    });
  },
  bayarOffline: function (it, pin, x) {
    var self = this, a = this.sal.aturan, n = it.nominal, hariIniBelanja = this.antre.filter(function (q) { return (q.id_orang === x.id) && String(q.waktu).slice(0, 10) === hariIni(); }).reduce(function (s, q) { return s + q.nominal; }, 0);
    if (!x.ph) return Promise.resolve({ ok: false, kode: 'PIN_BELUM', pesan: x.guru ? 'Guru belum membuat PIN di menu Dompet.' : 'PIN santri belum diatur.' });
    return PIN.hash(pin, x.ps).then(function (h) {
      if (h !== x.ph) {
        var g = (self.kunciPin['g' + x.id] || 0) + 1; self.kunciPin['g' + x.id] = g;
        if (g >= 3) { self.kunciPin['g' + x.id] = 0; self.kunciPin[x.id] = Date.now() + 15 * 60000; return { ok: false, kode: 'PIN_SALAH', pesan: 'PIN salah 3 kali. Dikunci 15 menit.' }; }
        return { ok: false, kode: 'PIN_SALAH', pesan: 'PIN salah. Sisa percobaan: ' + (3 - g) + '.' };
      }
      self.kunciPin['g' + x.id] = 0;
      if (a.offlineTrx && n > a.offlineTrx) return { ok: false, kode: 'BATAS_OFFLINE', pesan: 'Mode offline: maksimal ' + rp(a.offlineTrx) + ' per transaksi.' };
      if (a.offlineHarian && hariIniBelanja + n > a.offlineHarian) return { ok: false, kode: 'BATAS_OFFLINE', pesan: 'Mode offline: batas ' + rp(a.offlineHarian) + ' per santri per hari tercapai.' };
      if (x.sd < n) return { ok: false, kode: 'SALDO', pesan: 'Saldo tidak cukup (' + rp(x.sd) + ').' };
      var sisa = self.sisaJajan(x); if (sisa != null && n > sisa) return { ok: false, kode: 'BATAS', pesan: 'Melebihi batas jajan. Sisa hari ini ' + rp(sisa) + '.' };
      var simpan = { id: it.id, uid: it.uid || '', nisn: it.nisn || '', niy: it.niy || '', qrg: it.qrg || '', id_orang: x.id, nominal: n, kategori: it.kategori, waktu: it.waktu };
      return Simpan.antreTambah(simpan).then(function () {
        self.antre.push(simpan); x.sd -= n; x.bl += n; self.status();
        return { ok: true, offline: true, id: it.id, saldo: x.sd, santri: x.n,
          struk: { no: it.id, waktu: it.waktu, usaha: self.sal.usaha.nama, santri: x.n, unit: x.u, kelas: x.k, rincian: [{ jenis: it.kategori, nominal: n }], total: n, metode: it.qrg ? 'QR Dompet Guru' : it.niy ? 'QR Kartu Guru (NIY)' : it.nisn ? 'QR NISN' : 'Kartu RFID', saldo: x.sd, petugas: Sesi.me.nama, footer: 'OFFLINE - menunggu sinkron', qr: '' } };
      });
    });
  },
  simpanSalinan: function () { if (this.sal) Simpan.taruh('salinan', this.sal).catch(function () { }); },
  berhasil: function (r) {
    var self = this, x = this.st.santri, n = this.st.nominal;
    this.gambarSantri();
    UI.modal({ judul: 'Transaksi berhasil', kaki: (r.struk ? '<button class="btn dua" id="sCetak">' + ikon('cetak', 'k') + ' Cetak struk</button>' : '') + '<button class="btn" data-tutup>Transaksi baru</button>',
      isi: '<div class="hasil-ok"><div class="bulat">' + ikon('centang', 'b') + '</div><div style="font-size:28px;font-weight:800" class="angka">' + rp(n) + '</div><div style="color:var(--teks-2)">' + esc(x.n) + ' · ' + esc(self.st.kat) + '</div>' +
        (r.qr ? '<div class="mt">' + ikon('centang', 'k') + ' Dibayar dari HP pembeli</div>' : '<div class="mt">Sisa saldo <b>' + rp(r.saldo) + '</b></div>') + (r.offline ? '<div class="alert tunggu mt">' + ikon('offline') + '<div>Tersimpan di perangkat. Akan dikirim otomatis saat internet kembali.</div></div>' : '') + '</div>',
      siap: function (el) { if (r.struk) $('#sCetak', el).addEventListener('click', function () { var s = Object.assign({ lembaga: self.sal.aturan.lembaga, header: self.sal.aturan.strukHeader }, r.struk); s.footer = s.footer || self.sal.aturan.strukFooter; Struk.pratinjau(s, 'STRUK BELANJA'); }); },
      saatTutup: function () { self.reset(); } });
    if (navigator.vibrate) navigator.vibrate([40, 40, 40]);
    if (r.qr) this.umumkan(n);
  },

  /* ---------- v2.0.27: pembayaran masuk lewat QR toko (dipindai wali/guru, tanpa kasir menyiapkan apa pun) ---------- */
  mulaiMasuk: function (sejak) {
    var self = this;
    if (this.masukJalan) return;
    this.masukJalan = true; this.masukSejak = sejak; this.masukLihat = {};
    try { var lama = JSON.parse(sessionStorage.getItem('sitara_kasir_masuk') || '{}'); if (lama.hari === String(sejak).slice(0, 10)) this.masukLihat = lama.id || {}; } catch (e) { }
    var putar = function () {
      // v2.0.61 mode soundbox: bila suara aktif, tetap memeriksa walau kasir membuka aplikasi lain
      if (!self.online || (document.hidden && !self.suaraAktif()) || !(self.sal && self.sal.usaha.qrToko)) return setTimeout(putar, 6000);
      API.panggil('kasir.masuk', { sejak: self.masukSejak }, { diam: true, batasMs: 10000 }).then(function (r) {
        r.rows.forEach(function (x) { if (!self.masukLihat[x.id] && x.status === 'sah') { self.masukLihat[x.id] = 1; self.tampilMasuk(x); } });
        try { sessionStorage.setItem('sitara_kasir_masuk', JSON.stringify({ hari: String(self.masukSejak).slice(0, 10), id: self.masukLihat })); } catch (e) { }
        setTimeout(putar, 4000);
      }, function () { setTimeout(putar, 8000); });
    };
    setTimeout(putar, 1500);
    this.jagaLayar();
    var izin = function () { document.removeEventListener('pointerdown', izin, true); Kasir.mintaIzinNotif(); Kasir.jagaLayar(); };
    document.addEventListener('pointerdown', izin, true);          // izin notifikasi diminta pada sentuhan pertama
  },
  /* ---------- v2.0.61: MODE SOUNDBOX ----------
   * Selama layar kasir terbuka dan suara aktif: layar HP ditahan tetap menyala (Wake Lock),
   * pembayaran QR tetap diperiksa walau kasir membuka aplikasi lain, dan muncul notifikasi HP bila layar kasir tidak tampil.
   * Bila halaman kasir ditutup, pemeriksaan berhenti (batas browser). */
  sbAktif: function () { return this.suaraAktif() && !!(this.sal && this.sal.usaha.qrToko); },
  jagaLayar: function () {
    var self = this;
    if (!this.sbAktif() || document.hidden || !('wakeLock' in navigator)) { if (!this.sbAktif() && this._wl) { this._wl.release().catch(function () { }); this._wl = null; } this.tandaSb(); return; }
    if (this._wl || this._wlMinta) return;
    this._wlMinta = true;
    navigator.wakeLock.request('screen').then(function (w) {
      self._wl = w; self._wlMinta = false; self.tandaSb();
      w.addEventListener('release', function () { self._wl = null; self.tandaSb(); });
    }, function () { self._wlMinta = false; self.tandaSb(); });
  },
  tandaSb: function () {
    var b = $('#kSuara'); if (!b) return;
    b.classList.toggle('sb-on', !!this._wl);
    b.title = this._wl ? 'Mode soundbox: layar tetap menyala & pembayaran QR diumumkan' : (this.suaraAktif() ? 'Suara pengumuman aktif' : 'Suara pengumuman mati');
  },
  mintaIzinNotif: function () {
    try { if (window.Notification && Notification.permission === 'default' && this.sbAktif()) Notification.requestPermission().catch(function () { }); } catch (e) { }
  },
  notifHp: function (x) {
    try {
      if (!document.hidden || !window.Notification || Notification.permission !== 'granted' || !navigator.serviceWorker) return;
      navigator.serviceWorker.ready.then(function (reg) {
        reg.showNotification('Pembayaran masuk ' + rp(x.nominal), { body: (x.nama || 'Pembeli') + ' · ' + (x.kategori || 'QR toko'), tag: 'kasir-' + x.id, renotify: true, vibrate: [120, 80, 120], icon: './img/icon-192.png', badge: './img/favicon.png', data: { url: './kasir.html' } });
      }).catch(function () { });
    } catch (e) { }
  },
  bunyi: function () {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var c = this._audio || (this._audio = new A()), t = c.currentTime;
      [880, 1320].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t + i * 0.18); g.gain.exponentialRampToValueAtTime(0.35, t + i * 0.18 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.16); o.connect(g); g.connect(c.destination); o.start(t + i * 0.18); o.stop(t + i * 0.18 + 0.18); });
    } catch (e) { }
    if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
  },
  /* ---------- v2.0.61: pengumuman suara "Pembayaran QR diterima, lima belas ribu rupiah" (seperti soundbox QRIS) ---------- */
  suaraAktif: function () { try { return localStorage.getItem('sitara_kasir_suara') !== 'mati'; } catch (e) { return true; } },
  htmlSuara: function () { var on = this.suaraAktif(); return '<button class="btn ikon" id="kSuara" aria-pressed="' + on + '" title="' + (on ? 'Suara pengumuman aktif' : 'Suara pengumuman mati') + '" aria-label="Suara pengumuman pembayaran">' + ikon(on ? 'suara' : 'senyap', 'k') + '</button>'; },
  gantiSuara: function () {
    var on = !this.suaraAktif(); try { localStorage.setItem('sitara_kasir_suara', on ? 'nyala' : 'mati'); } catch (e) { }
    var b = $('#kSuara'); if (b) b.outerHTML = this.htmlSuara(); $('#kSuara').addEventListener('click', function () { Kasir.gantiSuara(); });
    UI.toast(on ? 'Suara aktif' + (this.sal && this.sal.usaha.qrToko ? ' · mode soundbox: layar tetap menyala' : '') : 'Suara dimatikan · layar boleh mati lagi');
    this.jagaLayar(); if (on) this.mintaIzinNotif();
    if (on) this.ucap('Suara pengumuman aktif.');
  },
  ucap: function (teks) {
    var ss = window.speechSynthesis; if (!ss || !window.SpeechSynthesisUtterance) return false;
    var u = new SpeechSynthesisUtterance(teks), v = (ss.getVoices() || []).filter(function (x) { return /^id([-_]|$)/i.test(x.lang); });
    u.lang = 'id-ID'; u.rate = 0.95; u.volume = 1; if (v.length) u.voice = v.filter(function (x) { return x.localService; })[0] || v[0];
    ss.speak(u); return true;
  },
  umumkan: function (nominal, dari) {
    if (!this.suaraAktif() || !(nominal > 0)) return;
    var self = this; setTimeout(function () { var t = terbilang(nominal); self.ucap('Pembayaran ' + (dari || 'QR') + ' diterima. ' + t.charAt(0).toUpperCase() + t.slice(1) + ' rupiah.'); }, 450);
  },
  tampilMasuk: function (x) {
    var box = $('#kMasuk'), self = this; if (!box) return;
    var el = document.createElement('div'); el.className = 'k-masuk-k';
    el.innerHTML = '<div class="k-masuk-atas">' + ikon('qr', 'k') + ' Pembayaran masuk · QR toko<span>' + esc(String(x.waktu).slice(11, 16)) + '</span></div><b class="angka">' + rp(x.nominal) + '</b><div class="k-masuk-nama">' + esc(x.nama || 'Pembeli') + (x.jenis ? ' <small>' + esc(x.jenis) + '</small>' : '') + '</div><div class="k-masuk-kat">' + esc(x.kategori) + ' · ' + esc(x.id) + '</div>' +
      '<div class="k-masuk-aksi"><button class="btn hantu kecil" data-mb>Batalkan</button><button class="btn kecil" data-mo>' + ikon('centang', 'k') + ' Oke, sesuai</button></div>';
    box.prepend(el); this.bunyi(); this.umumkan(x.nominal); this.notifHp(x);
    el.querySelector('[data-mo]').addEventListener('click', function () { el.remove(); });
    el.querySelector('[data-mb]').addEventListener('click', function () {
      UI.konfirmasi('Batalkan pembayaran ' + rp(x.nominal) + '?', 'Saldo dikembalikan ke ' + (x.nama || 'pembeli') + '. Minta pembeli membayar ulang dengan nominal yang benar.', 'Batalkan', true).then(function (y) {
        if (y) return API.panggil('kasir.batal', { id: x.id, alasan: 'Dibatalkan kasir (QR toko)' }).then(function (r) { UI.toast(r.pesan); el.remove(); });
      }).catch(UI.galat);
    });
  },

  /* ---------- Sinkron antrean offline ---------- */
  sinkron: function () {
    var self = this;
    if (this.sinkronJalan || !this.antre.length || !navigator.onLine) return Promise.resolve();
    this.sinkronJalan = true;
    var paket = this.antre.slice(0, 60);
    return API.panggil('kasir.sinkron', { items: paket.map(function (q) { return { id: q.id, uid: q.uid, nisn: q.nisn, niy: q.niy || '', nominal: q.nominal, kategori: q.kategori, waktu: q.waktu }; }), sisa: Math.max(0, this.antre.length - paket.length) }, { diam: true })
      .then(function (d) {
        self.online = true;
        var selesai = d.hasil.map(function (h) { return h.id; });
        d.hasil.forEach(function (h, i) { if (!h.ok) self.gagal.push({ id: h.id, pesan: h.pesan, it: paket[i] }); });
        return Simpan.antreHapus(selesai).then(function () {
          self.antre = self.antre.filter(function (q) { return selesai.indexOf(q.id) === -1; });
          self.status();
          var g = d.hasil.filter(function (h) { return !h.ok; }).length;
          UI.toast(d.hasil.length - g + ' transaksi offline terkirim' + (g ? ', ' + g + ' ditolak server (lihat Riwayat)' : '') + '.', g ? 'tunggu' : 'ok');
        });
      }, function (er) { if (er.code === 'JARINGAN') { self.online = false; self.status(); } })
      .then(function () { self.sinkronJalan = false; if (self.antre.length && self.online) return self.sinkron(); return self.segarkan(); });
  },

  /* ---------- Riwayat & pembatalan ---------- */
  riwayat: function () {
    var self = this;
    var m = UI.modal({ judul: 'Riwayat hari ini', lebar: true, kaki: false, isi: '<div id="rIsi">' + UI.sk(18) + '<div style="height:10px"></div>' + UI.sk(18) + '</div>' });
    var antre = this.antre.map(function (q) { return '<tr><td>' + jamSaja(q.waktu) + '</td><td>' + esc((self.byId[q.id_orang] || {}).n || '') + '</td><td>' + esc(q.kategori) + '</td><td class="n">' + rp(q.nominal) + '</td><td><span class="pil tunggu">Antre</span></td><td></td></tr>'; }).join('');
    var gagal = this.gagal.length ? '<div class="alert gagal mb">' + ikon('peringatan') + '<div><b>Ditolak saat sinkron:</b><br>' + this.gagal.slice(-10).map(function (g) { return esc(g.id + ' — ' + g.pesan); }).join('<br>') + '</div></div>' : '';
    API.panggil('kasir.riwayat', {}, { diam: true }).then(function (d) {
      $('#rIsi', m.el).innerHTML = gagal + '<div class="grid g2 mb"><div class="kartu kpi"><div class="lbl">Total sah hari ini</div><div class="nil">' + rp(d.total) + '</div></div><div class="kartu kpi"><div class="lbl">Transaksi</div><div class="nil">' + d.jumlah + '</div></div></div>' +
        '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Jam</th><th>Santri</th><th>Kategori</th><th class="n">Nominal</th><th>Status</th><th></th></tr></thead><tbody>' + antre + d.rows.map(function (r) {
          var boleh = r.milikSaya && r.status === 'sah' && Date.now() - new Date(r.waktu.replace(' ', 'T')).getTime() < 15 * 60000;
          return '<tr><td>' + jamSaja(r.waktu) + '</td><td>' + esc(r.santri) + '</td><td>' + esc(r.kategori) + '</td><td class="n">' + rp(r.nominal) + '</td><td>' + UI.pilStatus(r.status) + (r.mode === 'offline' ? ' <span class="pil abu">offline</span>' : '') + (r.cara === 'qr_toko' ? ' <span class="pil info">QR toko</span>' : r.cara === 'qr_kasir' ? ' <span class="pil info">dari HP</span>' : r.cara === 'kartu_mahram' ? ' <span class="pil emas">kartu keluarga</span>' : '') + '</td><td>' + (boleh ? '<button class="btn bahaya kecil" data-batal="' + esc(r.id) + '">Batalkan</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }, function (er) { $('#rIsi', m.el).innerHTML = gagal + (antre ? '<table class="t"><tbody>' + antre + '</tbody></table>' : '') + '<div class="alert tunggu mt">' + ikon('offline') + '<div>' + esc(er.message) + '</div></div>'; });
    m.el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-batal]'); if (!b) return;
      UI.konfirmasi('Batalkan transaksi', 'Saldo santri dikembalikan. Lanjutkan?', 'Batalkan', true).then(function (y) {
        if (y) UI.tombolSibuk(b, T('kasir.batal', { id: b.dataset.batal, alasan: 'Dibatalkan kasir' }).then(function (r) { UI.toast(r.pesan); m.tutup(); self.segarkan(); })).catch(UI.galat);
      });
    });
  },
  keluar: function () {
    var self = this;
    var lanjut = function () { Sesi.hapus(); Simpan.kosongkan().catch(function () { }).then(function () { self.layarLogin(); }); };
    if (this.antre.length) return UI.konfirmasi('Masih ada antrean', this.antre.length + ' transaksi offline belum terkirim. Sambungkan internet dulu agar tidak hilang. Tetap keluar?', 'Tetap keluar', true).then(function (y) { if (y) lanjut(); });
    UI.konfirmasi('Keluar', 'Keluar dari akun kasir di perangkat ini?', 'Keluar').then(function (y) { if (y) lanjut(); });
  }
};

function sekarangLokal() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); }
function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); }); }

Kasir.mulai();
if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });

/** Angka ke kata Indonesia untuk pengumuman suara: 15000 -> "lima belas ribu". */
function terbilang(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  var f = function (x) {
    if (x < 12) return s[x]; if (x < 20) return s[x - 10] + ' belas'; if (x < 100) return s[Math.floor(x / 10)] + ' puluh ' + s[x % 10];
    if (x < 200) return 'seratus ' + f(x - 100); if (x < 1000) return s[Math.floor(x / 100)] + ' ratus ' + f(x % 100);
    if (x < 2000) return 'seribu ' + f(x - 1000); if (x < 1e6) return f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000);
    if (x < 1e9) return f(Math.floor(x / 1e6)) + ' juta ' + f(x % 1e6); return f(Math.floor(x / 1e9)) + ' miliar ' + f(x % 1e9);
  };
  return n ? f(n).replace(/\s+/g, ' ').trim() : 'nol';
}
if (window.speechSynthesis) { try { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = function () { speechSynthesis.getVoices(); }; } catch (e) { } }
