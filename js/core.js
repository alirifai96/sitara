/* SITARA — core.js: klien API (turbo2), lapisan data SWR, sesi, router, UI & grafik. */
var VERSI_APP = '2.0.86';
/* Peringatan bila backend (Apps Script) lebih lama dari frontend: fitur baru butuh .gs terbaru + "Versi baru". Tidak tampil di Portal Wali. */
function cekVersiServer(v) {
  var lebihLama = function (a, b) { a = String(a).split('.').map(Number); b = String(b).split('.').map(Number); for (var i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); } return false; };
  if ((window.CONFIG || {}).APP === 'wali' || (window.CONFIG || {}).APP === 'mhs' || !lebihLama(v, VERSI_APP) || document.getElementById('versiBeda')) return;
  var d = document.createElement('div'); d.id = 'versiBeda'; d.className = 'versi-beda';
  var admin = false; try { admin = Sesi.is('ADMIN'); } catch (e) { }   // v2.0.86: petunjuk teknis hanya untuk Admin
  d.innerHTML = (admin ? '<b>Server SITARA masih v' + esc(v) + ', tampilan sudah v' + esc(VERSI_APP) + '.</b> Tempel berkas .gs terbaru di Apps Script, lalu Deploy → Kelola deployment → Versi baru. Sebelum itu, sebagian fitur baru belum bisa dipakai.'
    : '<b>SITARA sedang diperbarui.</b> Sebagian fitur baru mungkin belum bisa dipakai. Bila ada kendala, beri tahu Admin.') + ' <button type="button" aria-label="Tutup">×</button>';
  d.querySelector('button').onclick = function () { d.remove(); };
  document.body.appendChild(d);
}
var CFG = window.CONFIG || {};

function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function rp(n, tanpa) { n = Number(n) || 0; var s = Math.abs(Math.round(n)).toLocaleString('id-ID'); return (n < 0 ? '-' : '') + (tanpa ? '' : 'Rp ') + s; }
function rpSingkat(n) { n = Number(n) || 0; var a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' M' : a >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' jt' : a >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(n); }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function tgl(s, jam) { if (!s) return '-'; s = String(s); var d = s.slice(8, 10), m = Number(s.slice(5, 7)), y = s.slice(0, 4); if (!m) return s; return Number(d) + ' ' + BULAN[m - 1] + ' ' + y + (jam && s.length > 11 ? ', ' + s.slice(11, 16) : ''); }
function jamSaja(s) { return String(s || '').slice(11, 16); }
function periodeTeks(p) { if (!/^\d{4}-\d{2}/.test(p || '')) return p || '-'; return BULAN_P[Number(p.slice(5, 7)) - 1] + ' ' + p.slice(0, 4); }
function inisial(n) { return String(n || '?').replace(/^(Bpk|Ibu|Ust|Ustz|Ustadz|H)\.?\s+/i, '').split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase(); }
function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function angka(v) { var n = Number(String(v == null ? '' : v).replace(/[^\d\-]/g, '')); return isFinite(n) ? n : 0; }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function idUnik(awalan) { return (awalan || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

/* ---------- Bilah progres ---------- */
var Muat = { n: 0, mulai: function () { if (this.n++ === 0) { var b = $('#progres'); if (b) { b.className = ''; void b.offsetWidth; b.className = 'jalan'; } } },
  selesai: function () { if (--this.n <= 0) { this.n = 0; var b = $('#progres'); if (b) b.className = 'selesai'; } } };

/* ---------- Klien API ---------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('waliDompet.saya waliDompet.cari waliDompet.daftar waliDompet.mutasi waliDompet.qr kasir.wali');
aksiBaca('rekening.ringkasan rekening.belumCair rekening.cocokkan rekening.pencairan rekening.pencairanDetail rekening.mutasi guru.list guru.mutasi dompet.saya dompet.penerima ubahTagihan.list tarifSantri.pratinjau daftarwali.list daftarwali.info daftarwali.cari pencairan.list pencairan.hitung pencairan.detail online.list wali.bayarInfo tarik.list tarik.penyelesaian opname.list opname.detail laporan.data wali.tarik notif.status integrasi.status izin.list izin.detail izin.ringkas absensi.kamar sambangan.list kartu.list pos.boot pos.diluar pos.sambangan.list pos.cari pos.santri wali.izin kuitansi.detail koreksi.list waliakun.list wali.beranda wali.anak wali.suratLihat wali.kuitansi loket.data tagihan.hitung auth.config auth.boot santri.list santri.detail santri.riwayat tarif.data tagihan.batch tagihan.list pembayaran.list uangsaku.list kas.saya kas.setoran bukukas.list dash.data tindakan.list kasir.boot kasir.riwayat usaha.list usaha.dash pengguna.list pengaturan.get log.list sinkron.log');
aksiBaca('kas.rincian online.baru setorDompet.data santri.pesanWa loket.dimuka rekening.tarikList kasusaha.data');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (!o.sesudah && !BACA[action] && action !== 'batch' && action.indexOf('auth.') !== 0 && !o.diam && Data.sesudahOtomatis) {
      try { var ss = Data.sesudahOtomatis(action); if (ss && ss.length) o.sesudah = ss.slice(0, 6); } catch (e) { }
    }
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (window.KLIEN_MENUNGGU) return new Promise(function () { });   // v2.1: frontend bersama sedang mencari alamat server pondok
    if (!CFG.GAS_API_URL || /GANTI|XXXX/.test(CFG.GAS_API_URL)) return Promise.reject(new ApiError('CONFIG', 'Aplikasi belum tersambung ke server pondok. Admin perlu mengisi alamat server di berkas config.js.'));
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) cekVersiServer(res.v);
      if (res.lat) Latihan.tampil(); else if (res.v) Latihan.lepas();
      if (res.lis) Lisensi.simpan(res.lis);
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'LISENSI_HABIS') { Lisensi.blokir(res.lisensi); throw new ApiError(er.code, er.message); }
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi internet terputus. Periksa jaringan, lalu coba lagi.'); });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error(r.status >= 500 ? 'Server pondok sedang bermasalah. Tunggu sebentar, lalu coba lagi.' : 'Server pondok menolak permintaan (kode ' + r.status + '). Coba lagi atau hubungi Admin.'); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server pondok belum bisa dihubungi. Admin perlu memeriksa alamat server dan izin aksesnya.'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server terlalu lama menjawab. Periksa internet, lalu coba lagi.' : 'Tidak bisa terhubung. Periksa internet, lalu coba lagi.');
      });
  },
  hangatkan: function (lingkup) {
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000 || !CFG.GAS_API_URL) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};

/* ---------- Lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  _jaringan: function (a, p, k, latar, segarkan) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pp = segarkan ? Object.assign({ _fresh: true }, p || {}) : p;
    var pr = this._antre(a, pp, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    BACA[a] = 1;   // v2.0.30: semua yang lewat Q()/prefetch adalah aksi baca — jangan dianggap tulis (yang membuang cache & hasil prefetch)
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  /* Daftar baca yang dibutuhkan halaman aktif setelah menulis → ikut dijalankan server di eksekusi yang sama (0 panggilan tambahan). */
  sesudahOtomatis: function () {
    var s = Router.saatIni, def = s && Halaman[s.id];
    return def && def.muat ? def.muat(s.ctx.q, s.ctx.arg) : null;
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid()); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- Sesi ---------- */
var Sesi = {
  KUNCI: 'sitara_' + (CFG.APP || 'panel') + (window.SITARA_AKHIRAN || ''), me: null, boot: null,
  uid: function () { return Sesi.me ? Sesi.me.id + '_' + Sesi.me.peran : 'anon'; },
  muat: function () { try { var o = JSON.parse(localStorage.getItem(this.KUNCI) || 'null'); if (o && o.token) { API.token = o.token; this.me = o.me; return true; } } catch (e) { } return false; },
  simpan: function (token, me) { API.token = token; this.me = me; localStorage.setItem(this.KUNCI, JSON.stringify({ token: token, me: me })); },
  simpanToken: function (t) { try { var o = JSON.parse(localStorage.getItem(this.KUNCI) || '{}'); o.token = t; localStorage.setItem(this.KUNCI, JSON.stringify(o)); } catch (e) { } },
  terapkanBoot: function (b) { this.boot = b; this.me = Object.assign({}, this.me || {}, b.me); try { sessionStorage.setItem('boot_' + this.uid(), JSON.stringify(b)); } catch (e) { } },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid()) || 'null'); } catch (e) { return null; } },
  hapus: function () { Data.hapusSemua(); try { sessionStorage.removeItem('boot_' + this.uid()); } catch (e) { } localStorage.removeItem(this.KUNCI); API.token = ''; this.me = null; this.boot = null; },
  berakhir: function (pesan) { if (!this.me) return; this.hapus(); UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'tunggu'); setTimeout(function () { location.hash = ''; location.reload(); }, 900); },
  is: function () { var p = this.me && this.me.peran; return Array.prototype.slice.call(arguments).indexOf(p) > -1; }
};

/* ---------- PIN (rumus sama dengan hashPin_ di Auth.gs) ---------- */
var PIN = {
  hash: async function (pin, salt) {
    var enc = new TextEncoder(), h = '';
    for (var i = 0; i < 200; i++) { var b = await crypto.subtle.digest('SHA-256', enc.encode(salt + ':' + pin + ':' + h)); h = Array.from(new Uint8Array(b)).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
    return h;
  }
};

/* ---------- UI ---------- */
var UI = {
  /** true bila layar HP (≤760px). Tampilan kartu & lembar bawah memakai ini. */
  hp: function () { return !!(window.matchMedia && matchMedia('(max-width: 760px)').matches); },
  /** Satu baris daftar HP: { av, judul, pil, sub, kanan, kananSub, warna, panah } — semua sudah aman-HTML kecuali judul/sub (di-escape). */
  itemHp: function (o) {
    return (o.av != null ? '<div class="avatar">' + esc(o.av) + '</div>' : o.ikon ? '<div class="ikon-hp ' + (o.ikonWarna || '') + '">' + ikon(o.ikon) + '</div>' : '') +
      '<div class="utama"><div class="jd">' + esc(o.judul) + (o.pil ? ' ' + o.pil : '') + '</div>' + (o.sub ? '<div class="sb">' + esc(o.sub) + '</div>' : '') + (o.subHtml || '') + '</div>' +
      (o.kanan != null ? '<div class="ujung"><div class="nl" style="' + (o.warna ? 'color:' + o.warna : '') + '">' + o.kanan + '</div>' + (o.kananSub ? '<div class="sb">' + o.kananSub + '</div>' : '') + '</div>' : '') +
      (o.panah ? ikon('kanan', 'k panah-hp') : '');
  },
  toast: function (pesan, jenis) {
    var wadah = $('#toast'); if (!wadah) { wadah = document.createElement('div'); wadah.id = 'toast'; document.body.appendChild(wadah); }
    var ik = { ok: 'centang', gagal: 'peringatan', info: 'info', tunggu: 'jam' }[jenis || 'ok'] || 'info';
    var el = document.createElement('div'); el.className = 'toast ' + (jenis || 'ok'); el.setAttribute('role', 'status');
    el.innerHTML = ikon(ik) + '<div>' + esc(pesan) + '</div>';
    var lama = Math.min(12000, (jenis === 'gagal' ? 6000 : 4000) + Math.max(0, String(pesan || '').length - 60) * 50);   // v2.0.86: pesan panjang tampil lebih lama; ketuk untuk menutup
    el.addEventListener('click', function () { el.remove(); });
    wadah.appendChild(el); setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 320); }, lama);
  },
  galat: function (er) {
    var m = (er && er.message) || '';
    if (!m || /^(TypeError|ReferenceError|SyntaxError)|is not (a function|defined)|Cannot read|undefined|null/.test(m)) { try { console.error(er); } catch (e) { } m = 'Terjadi kendala di aplikasi. Muat ulang halaman, lalu coba lagi.'; }
    UI.toast(m, 'gagal');
  },
  modal: function (o) {
    var latar = document.createElement('div'); latar.className = 'latar';
    latar.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true"><div class="modal-kepala"><div><h3>' + esc(o.judul) + '</h3>' + (o.sub ? '<small>' + esc(o.sub) + '</small>' : '') +
      '</div><button class="btn ikon" data-tutup aria-label="Tutup">' + ikon('tutup') + '</button></div><div class="modal-isi">' + (o.isi || '') + '</div>' +
      (o.kaki === false ? '' : '<div class="modal-kaki">' + (o.kaki || '<button class="btn dua" data-tutup>Batal</button><button class="btn" data-ok>' + esc(o.ok || 'Simpan') + '</button>') + '</div>') + '</div>';
    document.body.appendChild(latar);
    var tutup = function () { latar.remove(); document.removeEventListener('keydown', esck); if (o.saatTutup) o.saatTutup(); };
    var esck = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esck);
    latar.addEventListener('click', function (e) { if (e.target === latar || e.target.closest('[data-tutup]')) tutup(); });
    var okBtn = $('[data-ok]', latar);
    if (okBtn && o.saatOk) okBtn.addEventListener('click', function () {
      var r = o.saatOk(latar, okBtn);
      if (r && r.then) { okBtn.disabled = true; var t = okBtn.innerHTML; okBtn.innerHTML = ikon('segar', 'k putar') + ' Menyimpan…';
        r.then(function (x) { if (x !== false) tutup(); }, function (er) { UI.galat(er); }).finally(function () { okBtn.disabled = false; okBtn.innerHTML = t; }); }
      else if (r !== false) tutup();
    });
    var f = $('input,select,textarea', latar); if (f) setTimeout(function () { f.focus(); }, 50);
    if (o.siap) o.siap(latar, tutup);
    return { el: latar, tutup: tutup };
  },
  konfirmasi: function (judul, pesan, ok, bahaya) {
    return new Promise(function (res) {
      UI.modal({ judul: judul, isi: '<p>' + pesan + '</p>', kaki: '<button class="btn dua" data-tutup>Batal</button><button class="btn ' + (bahaya ? 'bahaya' : '') + '" data-ok>' + esc(ok || 'Ya, lanjutkan') + '</button>',
        saatOk: function () { res(true); }, saatTutup: function () { res(false); } });
    });
  },
  form: function (el) { var o = {}; $$('[name]', el).forEach(function (i) { if (i.type === 'checkbox') o[i.name] = i.checked; else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; } else o[i.name] = i.value; }); return o; },
  tombolSibuk: function (btn, janji) { var t = btn.innerHTML; btn.disabled = true; btn.innerHTML = ikon('segar', 'k putar') + ' Memproses…'; return janji.finally(function () { btn.disabled = false; btn.innerHTML = t; }); },
  kosong: function (judul, sub, ik) { return '<div class="kosong"><div class="ilus">' + ikon(ik || 'centang', 'b') + '</div><b>' + esc(judul) + '</b>' + esc(sub || '') + '</div>'; },
  sk: function (h, w) { return '<div class="sk" style="height:' + (h || 16) + 'px;width:' + (w || '100%') + '"></div>'; },
  pilStatus: function (s) {
    var m = { lunas: ['ok', 'Lunas'], sah: ['ok', 'Sah'], diterima: ['ok', 'Diterima'], aktif: ['ok', 'Aktif'], disetujui: ['ok', 'Disetujui'], online: ['ok', 'Online'],
      sebagian: ['tunggu', 'Sebagian'], menunggu: ['tunggu', 'Menunggu'], diajukan: ['tunggu', 'Menunggu persetujuan'], draf: ['abu', 'Draf'], offline: ['tunggu', 'Offline'],
      belum: ['gagal', 'Belum Lunas'], ditolak: ['gagal', 'Ditolak'], dikembalikan: ['gagal', 'Dikembalikan'], batal: ['abu', 'Batal'], kedaluwarsa: ['abu', 'Kedaluwarsa'], ditarik: ['abu', 'Ditarik'], nonaktif: ['abu', 'Nonaktif'], ditahan: ['gagal', 'Ditahan'], dicabut: ['abu', 'Dicabut'], diganti: ['abu', 'Diganti'], dibatalkan: ['abu', 'Dibatalkan'], terjadwal: ['info', 'Terjadwal'], selesai: ['abu', 'Selesai'] };
    var x = m[s] || ['abu', s || '-']; return '<span class="pil ' + x[0] + '">' + esc(x[1]) + '</span>';
  },
  pilKategori: function (k) { return k === 'MUKIM' ? '<span class="pil mukim">MUKIM</span>' : '<span class="pil nonmukim">NONMUKIM</span>'; },
  pilihan: function (daftar, nilai, kosong) { return (kosong != null ? '<option value="">' + esc(kosong) + '</option>' : '') + daftar.map(function (d) { var v = typeof d === 'object' ? d.v : d, l = typeof d === 'object' ? d.l : d; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); },
  rpInput: function (el) { el.addEventListener('input', function () { var pos = el.value.length - el.selectionStart, v = angka(el.value); el.value = v ? v.toLocaleString('id-ID') : ''; try { el.setSelectionRange(el.value.length - pos, el.value.length - pos); } catch (e) { } }); }
};

/* ---------- Tabel klien: cari, saring, urut, halaman ---------- */
function Tabel(o) {
  this.o = o; this.hal = 1; this.per = o.per || 20; this.urut = o.urut || null; this.balik = false; this.data = []; this.cari = ''; this.saring = {};
}
Tabel.prototype.isi = function (data) { this.data = data || []; this.gambar(); };
Tabel.prototype.saringan = function () {
  var self = this, q = this.cari.toLowerCase(), keys = this.o.cari || [];
  var rows = this.data.filter(function (r) {
    if (q && !keys.some(function (k) { return String(r[k] || '').toLowerCase().indexOf(q) > -1; })) return false;
    return Object.keys(self.saring).every(function (k) { var v = self.saring[k]; return v === '' || v == null || (typeof v === 'function' ? v(r) : String(r[k]) === String(v)); });
  });
  if (this.urut) { var u = this.urut, b = this.balik ? -1 : 1; rows.sort(function (a, c) { var x = a[u], y = c[u]; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'id')) * b; }); }
  return rows;
};
Tabel.prototype.gambar = function () {
  var self = this, el = this.o.el; if (!el) return;
  var rows = this.saringan(), total = rows.length, halMaks = Math.max(1, Math.ceil(total / this.per));
  if (this.hal > halMaks) this.hal = halMaks;
  if (this.o.kartu && UI.hp()) return this.gambarHp(rows);
  var potong = rows.slice((this.hal - 1) * this.per, this.hal * this.per);
  var kol = this.o.kolom;
  var head = '<tr>' + kol.map(function (k) { return '<th class="' + (k.n ? 'n' : '') + '"' + (k.urut ? ' data-urut="' + k.urut + '" style="cursor:pointer"' : '') + '>' + esc(k.judul) + (self.urut && self.urut === k.urut ? (self.balik ? ' ↓' : ' ↑') : '') + '</th>'; }).join('') + '</tr>';
  var body = potong.length ? potong.map(function (r, i) { return '<tr class="' + (self.o.klik ? 'klik' : '') + '" data-i="' + ((self.hal - 1) * self.per + i) + '">' + kol.map(function (k) { return '<td class="' + (k.n ? 'n' : '') + '">' + k.isi(r) + '</td>'; }).join('') + '</tr>'; }).join('')
    : '<tr><td colspan="' + kol.length + '">' + UI.kosong(this.o.kosong || 'Belum ada data', this.cari ? 'Coba kata kunci lain.' : '', 'cari') + '</td></tr>';
  var nomor = []; for (var p = 1; p <= halMaks; p++) if (p === 1 || p === halMaks || Math.abs(p - this.hal) <= 1) nomor.push(p); else if (nomor[nomor.length - 1] !== '…') nomor.push('…');
  el.innerHTML = '<div class="tabel-bungkus"><table class="t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
    (total > this.per ? '<div class="halaman">Menampilkan ' + ((this.hal - 1) * this.per + 1) + '–' + Math.min(total, this.hal * this.per) + ' dari ' + total.toLocaleString('id-ID') + '<div class="kanan"><button data-h="' + (this.hal - 1) + '"' + (this.hal === 1 ? ' disabled' : '') + '>‹</button>' +
      nomor.map(function (n) { return n === '…' ? '<span style="padding:6px">…</span>' : '<button data-h="' + n + '" class="' + (n === self.hal ? 'aktif' : '') + '">' + n + '</button>'; }).join('') + '<button data-h="' + (this.hal + 1) + '"' + (this.hal === halMaks ? ' disabled' : '') + '>›</button></div></div>'
      : '<div class="halaman">' + total.toLocaleString('id-ID') + ' data</div>');
  this.terakhir = rows;
  if (!el._tabel) { el._tabel = true; this._pasangKlik(el); }
};
/** Tampilan HP: daftar kartu ringkas + "Muat lebih banyak" (bukan tabel & nomor halaman). */
Tabel.prototype.gambarHp = function (rows) {
  var self = this, el = this.o.el; this.tampil = this.tampil || 30;
  var potong = rows.slice(0, this.tampil);
  el.innerHTML = (potong.length ? '<div class="daftar-hp">' + potong.map(function (r, i) { return '<div class="item-hp' + (self.o.klik ? ' klik' : '') + '" data-i="' + i + '"' + (self.o.klik ? ' role="button" tabindex="0"' : '') + '>' + self.o.kartu(r) + '</div>'; }).join('') + '</div>'
      : UI.kosong(this.o.kosong || 'Belum ada data', this.cari ? 'Coba kata kunci lain.' : '', 'cari')) +
    '<div class="halaman">' + (rows.length > potong.length ? '<button class="btn dua penuh" data-lagi>Muat lebih banyak (' + (rows.length - potong.length).toLocaleString('id-ID') + ' lagi)</button>' : rows.length.toLocaleString('id-ID') + ' data') + '</div>';
  this.terakhir = rows;
  if (!el._tabel) { el._tabel = true; this._pasangKlik(el); }
};
Tabel.prototype._pasangKlik = function (el) {
  var self = this;
  el.addEventListener('click', function (e) {
    var h = e.target.closest('[data-h]'); if (h && !h.disabled) { self.hal = Number(h.dataset.h); self.gambar(); return; }
    var u = e.target.closest('[data-urut]'); if (u) { if (self.urut === u.dataset.urut) self.balik = !self.balik; else { self.urut = u.dataset.urut; self.balik = false; } self.gambar(); return; }
    if (e.target.closest('[data-lagi]')) { self.tampil += 30; self.gambar(); return; }
    if (e.target.closest('button,a,input,select,label')) return;
    var tr = e.target.closest('[data-i]'); if (tr && self.o.klik) self.o.klik(self.terakhir[Number(tr.dataset.i)]);
  });
  el.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.item-hp.klik')) { e.preventDefault(); e.target.click(); } });
};
Tabel.prototype.pasangCari = function (input) { var self = this; input.addEventListener('input', debounce(function () { self.cari = input.value.trim(); self.hal = 1; self.tampil = 30; self.gambar(); }, 120)); };
Tabel.prototype.pasangSaring = function (select, kunci) { var self = this; select.addEventListener('change', function () { self.saring[kunci] = select.value; self.hal = 1; self.tampil = 30; self.gambar(); }); };

/* ---------- Grafik SVG buatan sendiri ---------- */
var WARNA = ['#1B4332', '#D4A017', '#52B788', '#94A3B8', '#2563EB', '#F87171'];
var Grafik = {
  /** Lebar kanvas SVG: di HP mengikuti layar agar teks sumbu tetap terbaca (±11px). */
  lebar: function (minta) { var w = window.innerWidth || 1024; return w < 760 ? Math.max(300, Math.min(w - 64, 520)) : (minta || 640); },
  garis: function (data, o) {
    o = o || {}; var W = Grafik.lebar(o.lebar), H = o.tinggi || (W < 500 ? 200 : 240), pl = 48, pr = 16, pt = 16, pb = 30;
    var vals = data.map(function (d) { return d.v; }), maks = Math.max.apply(null, vals.concat([1])), langkah = Grafik.langkah(maks), atas = Math.ceil(maks / langkah) * langkah || 1;
    var x = function (i) { return pl + (data.length < 2 ? 0 : i * (W - pl - pr) / (data.length - 1)); }, y = function (v) { return pt + (H - pt - pb) * (1 - v / atas); };
    var grid = ''; for (var v = 0; v <= atas; v += langkah) grid += '<line class="garis-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + rpSingkat(v) + '</text>';
    var pts = data.map(function (d, i) { return x(i) + ',' + y(d.v); }).join(' ');
    var area = 'M' + x(0) + ',' + y(0) + ' L' + pts.replace(/ /g, ' L') + ' L' + x(data.length - 1) + ',' + y(0) + 'Z';
    var titik = data.map(function (d, i) { var akhir = i === data.length - 1; return '<circle cx="' + x(i) + '" cy="' + y(d.v) + '" r="' + (akhir ? 4.5 : 3.5) + '" fill="' + (akhir ? '#D4A017' : '#fff') + '" stroke="#1B4332" stroke-width="2"><title>' + esc(d.l) + ': ' + rp(d.v) + '</title></circle>'; }).join('');
    var lbl = data.map(function (d, i) { return '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle"' + (i === data.length - 1 ? ' style="font-weight:700;fill:#111827"' : '') + '>' + esc(d.l) + '</text>'; }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik garis') + '"><defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1B4332" stop-opacity=".14"/><stop offset="1" stop-color="#1B4332" stop-opacity="0"/></linearGradient></defs>' + grid + '<path d="' + area + '" fill="url(#ga)"/><polyline points="' + pts + '" fill="none" stroke="#1B4332" stroke-width="2.4" stroke-linejoin="round"/>' + titik + lbl + '</svg>';
  },
  batang: function (data, o) {
    o = o || {}; var W = Grafik.lebar(o.lebar), H = o.tinggi || (W < 500 ? 200 : 240), pl = 48, pr = 12, pt = 14, pb = 30, seri = o.seri || [{ k: 'v', w: WARNA[0] }];
    var maks = 1; data.forEach(function (d) { seri.forEach(function (s) { maks = Math.max(maks, d[s.k] || 0); }); });
    var langkah = o.angka ? Math.max(1, Math.round(Grafik.langkah(maks))) : Grafik.langkah(maks), atas = Math.ceil(maks / langkah) * langkah || 1, y = function (v) { return pt + (H - pt - pb) * (1 - v / atas); };
    var lebarG = (W - pl - pr) / Math.max(1, data.length), bw = Math.min(36, (lebarG * .7) / seri.length);
    var grid = ''; for (var v = 0; v <= atas; v += langkah) grid += '<line class="garis-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (o.persen ? v + '%' : o.angka ? v : rpSingkat(v)) + '</text>';
    var bar = data.map(function (d, i) {
      var x0 = pl + i * lebarG + (lebarG - bw * seri.length) / 2;
      return seri.map(function (s, j) { var val = d[s.k] || 0; return '<rect x="' + (x0 + j * bw) + '" y="' + y(val) + '" width="' + (bw - 2) + '" height="' + Math.max(0, y(0) - y(val)) + '" rx="4" fill="' + s.w + '"><title>' + esc(d.l) + ' · ' + esc(s.l || '') + ' ' + (o.persen ? val + '%' : o.angka ? val : rp(val)) + '</title></rect>'; }).join('') +
        '<text x="' + (pl + i * lebarG + lebarG / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.l) + '</text>';
    }).join('');
    return '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik batang') + '">' + grid + '<line class="sumbu" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>' + bar + '</svg>';
  },
  batangH: function (data, o) {
    o = o || {}; var maks = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([1]));
    return '<div class="batang-h">' + data.map(function (d, i) { return '<div><div class="baris"><span>' + esc(d.l) + '</span><b>' + (o.persen ? d.v + '%' : o.angka ? Number(d.v).toLocaleString('id-ID') + (o.satuan || '') : rp(d.v)) + (d.ket ? ' <span style="color:var(--teks-2);font-weight:400">' + esc(d.ket) + '</span>' : '') + '</b></div><div class="bar"><i style="width:' + (o.persen ? d.v : d.v / maks * 100) + '%;background:' + (d.w || WARNA[i % WARNA.length]) + '"></i></div></div>'; }).join('') + '</div>';
  },
  langkah: function (maks) { var mentah = maks / 4, p = Math.pow(10, Math.floor(Math.log10(mentah || 1))), n = mentah / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
};

/* ---------- Router instan (turbo2 §4.5) ---------- */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, saatIni: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () { var h = location.hash.replace(/^#\/?/, ''), q = {}, bagian = h.split('?'); (bagian[1] || '').split('&').forEach(function (kv) { if (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); } }); var seg = bagian[0].split('/'); return { id: seg[0] || '', arg: seg.slice(1), q: q }; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var self = this, r = this.parse(), id = r.id || App.awal(), def = Halaman[id];
    if (!def || !App.boleh(id)) { location.hash = '#/' + App.awal(); return; }
    var seq = ++this.seq, wadah = $('#isi'), el = document.createElement('div'); el.className = 'isi-hal';
    App.tandaiMenu(id); App.judul(def.judul, r);
    var lama = wadah.firstElementChild, tSk = null;
    if (opsi.diam && lama) lama.classList.add('memuat-ulang');
    else tSk = setTimeout(function () { if (seq === self.seq) wadah.innerHTML = '<div class="isi-hal">' + (def.kerangka ? def.kerangka() : Router.kerangka()) + '</div>'; }, 90);
    var ctx = { el: el, q: r.q, arg: r.arg, id: id, basi: function () { return seq !== self.seq; }, nanti: function (fn) { setTimeout(fn, 0); }, st: (HST[id] = HST[id] || {}) };
    this.saatIni = { id: id, ctx: ctx };
    return Promise.resolve(def.render(ctx)).then(function () {
      clearTimeout(tSk); if (ctx.basi()) return;
      var y = opsi.diam ? window.scrollY : 0;
      wadah.innerHTML = ''; wadah.appendChild(el);
      if (!opsi.diam) window.scrollTo(0, 0); else window.scrollTo(0, y);
      if (def.siap) def.siap(ctx);
    }, function (er) {
      clearTimeout(tSk); if (ctx.basi()) return;
      wadah.innerHTML = '<div class="isi-hal"><div class="kartu">' + UI.kosong('Gagal memuat halaman', er.message, 'peringatan') + '<div style="text-align:center;padding-bottom:24px"><button class="btn dua" onclick="Router.tampilkan()">Coba lagi</button></div></div></div>';
    });
  },
  segarkanDiam: debounce(function () { if (Router.saatIni && !document.querySelector('.latar')) Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { return Router.tampilkan({ diam: true }); },
  kerangka: function () { return '<div style="display:flex;flex-direction:column;gap:16px">' + UI.sk(34, '280px') + '<div class="grid g4">' + [1, 2, 3, 4].map(function () { return '<div class="kartu kpi">' + UI.sk(14, '60%') + UI.sk(28, '80%') + '</div>'; }).join('') + '</div><div class="kartu p">' + [1, 2, 3, 4, 5, 6].map(function () { return UI.sk(18) + '<div style="height:14px"></div>'; }).join('') + '</div></div>'; },
  ke: function (hash) { if (location.hash === hash) Router.tampilkan(); else location.hash = hash; }
};

/* Label kolom untuk tampilan tabel-kartu di HP: setiap <td> diberi data-l = judul kolomnya. */
(function () {
  function label(root) {
    (root.querySelectorAll ? root : document).querySelectorAll('table.t:not(.matriks)').forEach(function (t) {
      var head = t.tHead && t.tHead.rows[0]; if (!head) return;
      var judul = []; Array.prototype.forEach.call(head.cells, function (c) { for (var k = 0; k < (c.colSpan || 1); k++) judul.push((c.textContent || '').trim()); });
      Array.prototype.forEach.call(t.tBodies, function (b) { Array.prototype.forEach.call(b.rows, function (r) { var i = 0; Array.prototype.forEach.call(r.cells, function (c) { if (!c.hasAttribute('data-l')) c.setAttribute('data-l', c.colSpan > 1 ? '' : (judul[i] || '')); i += c.colSpan || 1; }); }); });
    });
  }
  var jadwal = 0;
  new MutationObserver(function () { if (jadwal) return; jadwal = requestAnimationFrame(function () { jadwal = 0; label(document); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();

/* HP: filter dropdown dilipat di balik tombol "Filter", dan halaman digambar ulang saat lebar layar melewati batas HP. */
(function () {
  function lipat() {
    document.querySelectorAll('.saring').forEach(function (sr) {
      var sel = sr.querySelectorAll(':scope > select'); if (sel.length < 2 || !sr.querySelector('.cari')) return;
      var b = sr.querySelector('.saring-tombol');
      if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn dua saring-tombol'; b.addEventListener('click', function () { sr.classList.toggle('buka'); }); sr.addEventListener('change', lipat); var c = sr.querySelector('.cari'); if (c) c.after(b); else sr.prepend(b); }
      var n = Array.prototype.filter.call(sel, function (x) { return x.value !== '' && x.selectedIndex > 0; }).length;
      b.innerHTML = ikon('saring', 'k') + ' Filter' + (n ? ' <span class="jml">' + n + '</span>' : '');
    });
  }
  var j = 0; new MutationObserver(function () { if (!j) j = requestAnimationFrame(function () { j = 0; lipat(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  if (window.matchMedia) { var mq = matchMedia('(max-width: 760px)'), ubah = function () { if (window.Router && Router.saatIni) Router.tampilkan({ diam: true }); }; if (mq.addEventListener) mq.addEventListener('change', ubah); else if (mq.addListener) mq.addListener(ubah); }
})();

/* ---------- Tombol mata di SETIAP kolom sandi (otomatis, termasuk di jendela/modal) ---------- */
(function () {
  function atur(i, b, tampak) {
    i.type = tampak ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(tampak)); b.setAttribute('aria-label', tampak ? 'Sembunyikan sandi' : 'Tampilkan sandi'); b.title = b.getAttribute('aria-label');
    b.innerHTML = ikon(tampak ? 'mataTutup' : 'lihat', 'k');
  }
  function pasang() {
    $$('input[type=password]:not([data-mata])').forEach(function (i) {
      i.setAttribute('data-mata', '1');
      var ada = i.parentElement && i.parentElement.querySelector('.lihat-sandi'), b;
      if (ada) {                                    // tombol bawaan (kasir, portal wali): cukup samakan ikonnya
        b = ada; var lama = b.cloneNode(false); b.parentNode.replaceChild(lama, b); b = lama;
      } else {
        var w = document.createElement('span'); w.className = 'sandi-bungkus';
        i.parentNode.insertBefore(w, i); w.appendChild(i);
        b = document.createElement('button'); b.type = 'button'; b.className = 'lihat-sandi'; w.appendChild(b);
      }
      atur(i, b, false);
      b.addEventListener('click', function () { atur(i, b, i.type === 'password'); i.focus({ preventScroll: true }); var n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) { } });
    });
  }
  pasang();
  var j = 0; new MutationObserver(function () { if (!j) j = requestAnimationFrame(function () { j = 0; pasang(); }); }).observe(document.documentElement, { childList: true, subtree: true });
})();

/* Perizinan (dipakai panel & Portal Wali) */
var PIL_IZIN = { menunggu_musyrif: 'tunggu', menunggu_acc: 'tunggu', siap: 'info', keluar: 'ungu', terlambat: 'gagal', kembali: 'ok', ditolak: 'gagal', dibatalkan: 'abu', hangus: 'abu' };
function pilIzin(r) { return '<span class="pil ' + (PIL_IZIN[r.status] || 'abu') + '">' + esc(r.label || r.status) + '</span>'; }
function waktuIzin(s) { s = String(s || ''); return s ? tgl(s.slice(0, 10)) + (s.length > 10 ? ' ' + s.slice(11, 16) : '') : '-'; }
function rentangIzin(r) { return r.jenis === 'keluar' ? 'Hari ini, kembali ' + String(r.rencana_kembali).slice(11, 16) : tgl(r.tgl_keluar) + ' → ' + waktuIzin(r.rencana_kembali); }

/* ---------- Pasang aplikasi (PWA) — dipakai panel, Portal Wali, Kasir, Pos ----------
 * Android/Chrome/Edge: memakai prompt instalasi asli (beforeinstallprompt).
 * iPhone/iPad (Safari): tidak ada prompt → tampilkan langkah Bagikan → Tambahkan ke Layar Utama.
 * Browser lain / prompt belum tersedia: tampilkan langkah lewat menu browser.
 * Sudah terpasang (dibuka sebagai aplikasi): tombol disembunyikan.
 */
var Instal = {
  ev: null,
  terpasang: function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || (window.matchMedia && matchMedia('(display-mode: fullscreen)').matches) || navigator.standalone === true; },
  ios: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  /** Tombol pasang; tersembunyi otomatis bila sudah terpasang. nama = nama aplikasi untuk teks panduan. */
  tombol: function (nama, kelas) {
    if (this.terpasang()) return '';
    return '<button type="button" class="btn ' + (kelas || 'hantu penuh') + ' instal-app" data-instal="' + esc(nama || 'SITARA') + '">' + ikon('unduh', 'k') + ' Pasang aplikasi ' + esc(nama || '') + '</button>';
  },
  /** Kartu ajakan kecil yang bisa ditutup (sekali tutup tidak muncul 30 hari). */
  ajakan: function (nama, kunci) {
    if (this.terpasang()) return '';
    try { var t = Number(localStorage.getItem('instal_tutup_' + kunci) || 0); if (Date.now() - t < 30 * 864e5) return ''; } catch (e) { }
    return '<div class="instal-ajak" data-instal-ajak="' + esc(kunci) + '"><span class="instal-ik">' + ikon('unduh') + '</span><div><b>Pasang ' + esc(nama) + ' di HP</b><small>Buka lebih cepat dari layar utama, tampil layar penuh.</small></div>' +
      '<button type="button" class="btn kecil" data-instal="' + esc(nama) + '">Pasang</button><button type="button" class="btn ikon kecil" data-instal-tutup aria-label="Tutup">' + ikon('tutup', 'k') + '</button></div>';
  },
  pasang: function (nama) {
    var self = this;
    if (this.terpasang()) return UI.toast('Aplikasi sudah terpasang di perangkat ini.', 'info');
    if (this.ev) {
      var e = this.ev; this.ev = null; e.prompt();
      return e.userChoice.then(function (c) { if (c && c.outcome === 'accepted') { UI.toast('Aplikasi dipasang. Buka dari layar utama.'); $$('.instal-app,.instal-ajak').forEach(function (b) { b.remove(); }); } }).catch(function () { });
    }
    var ios = this.ios(), langkah = ios
      ? ['Buka halaman ini di <b>Safari</b> (bukan Chrome/WhatsApp).', 'Ketuk tombol <b>Bagikan</b> ' + ikon('kirim', 'k') + ' di bawah layar.', 'Pilih <b>Tambahkan ke Layar Utama</b>, lalu <b>Tambah</b>.']
      : ['Buka halaman ini di <b>Chrome</b> atau <b>Edge</b> (bukan dari dalam WhatsApp).', 'Ketuk menu <b>⋮</b> di pojok kanan atas.', 'Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>, lalu <b>Instal</b>.'];
    UI.modal({ judul: 'Pasang ' + (nama || 'aplikasi'), sub: ios ? 'iPhone / iPad' : 'Android / laptop', kaki: '<button class="btn" data-tutup>Mengerti</button>',
      isi: '<ol class="instal-langkah">' + langkah.map(function (l) { return '<li>' + l + '</li>'; }).join('') + '</ol><p class="bantu">' + ikon('info', 'k') + '<span>Setelah terpasang, ikon ' + esc(nama || 'SITARA') + ' muncul di layar utama dan terbuka tanpa bilah browser.</span></p>' });
    return null;
  }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Instal.ev = e; $$('.instal-app').forEach(function (b) { b.hidden = false; }); });
window.addEventListener('appinstalled', function () { Instal.ev = null; $$('.instal-app,.instal-ajak').forEach(function (b) { b.remove(); }); });
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-instal]'); if (b) { e.preventDefault(); Instal.pasang(b.dataset.instal); return; }
  var t = e.target.closest && e.target.closest('[data-instal-tutup]'); if (t) { var k = t.closest('[data-instal-ajak]'); try { localStorage.setItem('instal_tutup_' + k.dataset.instalAjak, Date.now()); } catch (x) { } k.remove(); }
});

/* v1.8.0 — Tombol "Masuk dengan Google" bersama untuk kasir & pos. cb(credential) dipanggil setelah pengguna memilih akun. */
var GoogleMasuk = {
  pasang: function (el, cb) {
    if (!el) return;
    el.innerHTML = '<div class="alert info">' + ikon('segar', 'putar') + '<div>Menyiapkan tombol Google…</div></div>';
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {
      if (!c.googleClientId) { el.innerHTML = c.latihan ? '' : '<div class="alert tunggu">' + ikon('peringatan') + '<div>Login Google belum dikonfigurasi. Minta Admin mengisi <b>GOOGLE_CLIENT_ID</b>.</div></div>'; return; }
      var gambar = function () {
        google.accounts.id.initialize({ client_id: c.googleClientId, callback: function (r) { cb(r.credential); }, ux_mode: 'popup' });
        el.innerHTML = ''; var lebar = Math.min(360, Math.max(240, el.clientWidth || 300));
        google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: lebar, logo_alignment: 'center', locale: 'id' });
      };
      if (window.google && google.accounts && google.accounts.id) return gambar();
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = gambar;
      s.onerror = function () { el.innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>Tombol Google gagal dimuat. Periksa internet lalu muat ulang.</div></div>'; };
      document.head.appendChild(s);
    }).catch(function (er) { el.innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message) + '</div></div>'; });
  },
  /* Login perangkat (KASIR/POS): minta nama perangkat bila belum terdaftar, lalu kirim idToken. */
  perangkat: function (o) {
    var tunda = null, dv = o.dv(), formDv = $('#fDv'), lanjut = $('#dvLanjut');
    var kirim = function () {
      var nama = ($('[name=nama_perangkat]') || {}).value || '';
      if (!dv.id && !nama.trim()) { formDv.hidden = false; lanjut.hidden = false; $('[name=nama_perangkat]').focus(); UI.toast('Isi nama perangkat ini dulu.', 'tunggu'); return; }
      var pesan = $('#lgPesan'); if (pesan) pesan.innerHTML = '<div class="alert info">' + ikon('segar', 'putar') + '<div>Memeriksa akun…</div></div>';
      T('auth.googlePerangkat', { idToken: tunda, peran: o.peran, id_perangkat: dv.id || '', nama_perangkat: nama.trim() }).then(function (d) {
        if (pesan) pesan.innerHTML = ''; selesai(d);
      }).catch(gagal);
    };
    var selesai = function (d) {
        if (d.perluPerangkat) { dv = {}; formDv.hidden = false; lanjut.hidden = false; $('[name=nama_perangkat]').focus(); UI.toast('Perangkat baru: beri nama perangkat ini.', 'tunggu'); return; }
        if (!d.me || d.me.peran !== o.peran) return UI.toast(o.peran === 'POS' ? 'Akun ini bukan akun petugas pos.' : 'Akun ini bukan akun kasir.', 'gagal');
        localStorage.setItem(o.kunci, JSON.stringify({ id: d.id_perangkat, nama: d.nama_perangkat }));
        Sesi.simpan(d.token, d.me); o.masuk();
    };
    var gagal = function (er) {
      var pesan = $('#lgPesan'); if (pesan) pesan.innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div><b>' + esc(er.message) + '</b></div></div>';
      if (/dicabut/i.test(er.message)) { localStorage.removeItem(o.kunci); dv = {}; formDv.hidden = false; lanjut.hidden = false; }
    };
    // v2.0.30: masuk cepat di SITARA mode latihan
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {
      if (!c.latihan || !$('#gbtn')) return;
      Latihan.tampil();
      var lt = document.createElement('div'); $('#gbtn').parentNode.insertBefore(lt, $('#gbtn'));
      Latihan.kotak(lt, (c.latihanAkun || []).filter(function (a) { return a.peran === o.peran; }), 'perangkat', function () {
        var nama = (($('[name=nama_perangkat]') || {}).value || '').trim();
        return T('auth.latihan', { peran: o.peran, id_perangkat: dv.id || '', nama_perangkat: nama }).then(selesai, function (er) { gagal(er); });
      });
    }).catch(function () { });
    if (lanjut) lanjut.addEventListener('click', function () { if (!tunda) return UI.toast('Tekan tombol Masuk dengan Google dulu.', 'tunggu'); kirim(); });
    GoogleMasuk.pasang($('#gbtn'), function (cred) { tunda = cred; kirim(); });
  }
};

/* v2.0.30 — MODE LATIHAN: bingkai + pita oranye di semua layar, dan tombol "Masuk cepat" per peran.
 * Tanda datang dari server (res.lat / auth.config.latihan), disimpan per URL backend agar tampil seketika saat dibuka ulang. */
var Latihan = {
  kunci: function () { var s = String(CFG.GAS_API_URL || ''), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 'sitara_latihan_' + h; },
  aktif: function () { try { return localStorage.getItem(this.kunci()) === '1'; } catch (e) { return false; } },
  tampil: function () {
    try { localStorage.setItem(this.kunci(), '1'); } catch (e) { }
    if (!this._amati && window.MutationObserver && document.body) {     // layar yang mengganti seluruh body tidak menghapus pita
      this._amati = new MutationObserver(function () { if (!document.getElementById('latPita')) Latihan.pasang(); });
      this._amati.observe(document.body, { childList: true });
    }
    this.pasang();
  },
  pasang: function () {
    if (!document.body || document.getElementById('latPita')) return;
    document.documentElement.classList.add('mode-latihan');
    var b = document.createElement('div'); b.className = 'lat-bingkai'; b.setAttribute('aria-hidden', 'true');
    var p = document.createElement('button'); p.type = 'button'; p.id = 'latPita'; p.className = 'lat-pita'; p.innerHTML = '<b>MODE LATIHAN</b><span> · data contoh</span>';
    p.title = 'Apa itu mode latihan?';
    p.addEventListener('click', function () {
      UI.modal({ judul: 'Mode Latihan', sub: 'SITARA ini khusus untuk pelatihan dan demo.', ok: 'Mengerti',
        isi: '<ul class="lat-daftar"><li>Semua data adalah <b>data contoh</b>. Silakan mencoba apa saja, tidak ada yang memengaruhi SITARA asli.</li>' +
          '<li><b>WhatsApp tidak dikirim</b> ke wali (antrean ditandai "latihan").</li><li><b>Pembayaran online (Midtrans) dimatikan</b>; uang yang dicatat bukan uang sungguhan.</li>' +
          '<li>SIDAYA, Kedisiplinan, dan SINAYA <b>tidak dihubungi</b>.</li><li>Admin dapat <b>mengatur ulang</b> semua data ke kondisi awal di Pengaturan → Mode Latihan.</li></ul>' });
    });
    document.body.appendChild(b); document.body.appendChild(p);
  },
  lepas: function () {
    if (!this.aktif() && !document.getElementById('latPita')) return;
    try { localStorage.removeItem(this.kunci()); } catch (e) { }
    if (this._amati) { this._amati.disconnect(); this._amati = null; }
    document.documentElement.classList.remove('mode-latihan');
    $$('.lat-bingkai,#latPita').forEach(function (x) { x.remove(); });
  },
  /** Kotak tombol masuk cepat. jenis: 'panel' | 'perangkat' | 'wali'. cb(akun) dipanggil saat tombol ditekan. */
  kotak: function (el, akun, jenis, cb, tautan) {
    if (!el) return;
    var daftar = (akun || []).filter(function (a) { return a.jenis === jenis; });
    el.innerHTML = '<div class="lat-kotak"><div class="lat-kotak-k"><b>Masuk cepat (latihan)</b><small>Tanpa Google dan tanpa PIN. Pilih peran yang ingin dicoba.</small></div>' +
      '<div class="lat-peran">' + daftar.map(function (a, i) { return '<button type="button" class="lat-tb" data-lat="' + i + '"><b>' + esc(a.label) + '</b><small>' + esc(a.nama) + '</small></button>'; }).join('') + '</div>' +
      (tautan ? '<div class="lat-tautan">' + tautan + '</div>' : '') + '</div>';
    $$('[data-lat]', el).forEach(function (b) {
      b.addEventListener('click', function () { var a = daftar[Number(b.dataset.lat)]; $$('[data-lat]', el).forEach(function (x) { x.disabled = true; }); b.classList.add('sibuk');
        Promise.resolve(cb(a)).catch(function (er) { UI.galat(er); }).then(function () { $$('[data-lat]', el).forEach(function (x) { x.disabled = false; }); b.classList.remove('sibuk'); }); });
    });
  }
};
if (Latihan.aktif()) { if (document.body) Latihan.tampil(); else document.addEventListener('DOMContentLoaded', function () { Latihan.tampil(); }); }
