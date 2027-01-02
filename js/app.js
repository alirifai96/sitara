/* SITARA — app.js: login pengurus, kerangka panel, menu per peran, ganti peran, boot instan. */
var MENU_DEF = [
  { id: 'dashboard', label: 'Beranda', ikon: 'dashboard', grup: 'Utama' },
  { id: 'dompet', label: 'Dompet', ikon: 'uangsaku', grup: 'Utama' },
  { id: 'loket', label: 'Loket', ikon: 'loket', grup: 'Utama' },
  { id: 'tindakan', label: 'Perlu Tindakan', ikon: 'tindakan', grup: 'Utama', badge: 'tindakan' },
  { id: 'santri', label: 'Data Santri', ikon: 'santri', grup: 'Keuangan' },
  { id: 'tagihan', label: 'Tarif & Tagihan', ikon: 'tagihan', grup: 'Keuangan' },
  { id: 'pembayaran', label: 'Pembayaran', ikon: 'pembayaran', grup: 'Keuangan' },
  { id: 'uangsaku', label: 'Uang Saku', ikon: 'uangsaku', grup: 'Keuangan' },
  { id: 'kas', label: 'Kas Harian', ikon: 'kas', grup: 'Keuangan' },
  { id: 'bukukas', label: 'Buku Kas', ikon: 'bukukas', grup: 'Keuangan' },
  { id: 'penarikan', label: 'Tarik Tunai', ikon: 'penarikan', grup: 'Keuangan' },
  { id: 'opname', label: 'Hitung Kas', ikon: 'centang', grup: 'Keuangan' },
  { id: 'laporan', label: 'Laporan', ikon: 'laporan', grup: 'Keuangan' },
  { id: 'online', label: 'Pembayaran Online', ikon: 'bank', grup: 'Keuangan' },
  { id: 'rekening', label: 'Rekening Yayasan', ikon: 'kas', grup: 'Keuangan' },
  { id: 'izin', label: 'Perizinan', ikon: 'perizinan', grup: 'Kesantrian' },
  { id: 'absensi', label: 'Absensi Malam', ikon: 'absensi', grup: 'Kesantrian' },
  { id: 'sambangan', label: 'Sambangan', ikon: 'sambangan', grup: 'Kesantrian' },
  { id: 'mahram', label: 'Kartu Mahram', ikon: 'kartu', grup: 'Kesantrian' },
  { id: 'kartu', label: 'Kartu Santri', ikon: 'kartu', grup: 'Kesantrian' },
  { id: 'guru', label: 'Data Guru', ikon: 'guru', grup: 'Guru' },
  { id: 'kopontren', label: 'Kopontren', ikon: 'uangsaku', grup: 'Keuangan' },
  { id: 'usaha', label: 'Unit Usaha', ikon: 'usaha', grup: 'Usaha' },
  { id: 'pencairan', label: 'Pencairan Usaha', ikon: 'pencairan', grup: 'Usaha' },
  { id: 'kasusaha', label: 'Kas Unit Usaha', ikon: 'bukukas', grup: 'Usaha' },
  { id: 'pengguna', label: 'Pengguna & Peran', ikon: 'pengguna', grup: 'Sistem' },
  { id: 'akunwali', label: 'Akun Wali', ikon: 'akunwali', grup: 'Sistem' },
  { id: 'akunmhs', label: 'Akun Mahasiswa', ikon: 'santri', grup: 'Sistem' },   // v2.0.69
  { id: 'daftarwali', label: 'Pengajuan Nomor Wali', ikon: 'pengguna1', grup: 'Sistem' },
  { id: 'notifikasi', label: 'WhatsApp & Koneksi', ikon: 'pesan', grup: 'Sistem' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan', grup: 'Sistem' },
  { id: 'log', label: 'Riwayat Aktivitas', ikon: 'log', grup: 'Sistem' }
];

/* Menu samping per peran: menu yang dikelompokkan ulang agar sesuai pekerjaan peran itu. */
var GRUP_URUT = ['Utama', 'Riwayat & persetujuan', 'Keuangan', 'Kesantrian', 'Guru', 'Usaha', 'Laporan', 'Sistem', 'Lainnya'];
/* v2.0.36.1 — menu ringkas: peran di sini hanya melihat menu inti di atas; menu lain dilipat di "Lainnya" (hak akses tidak berubah). */
var MENU_INTI = { KABAG: { dashboard: 'Beranda', kas: 'Terima Setoran', bukukas: 'Buku Kas', tindakan: 'Persetujuan' } };
/* v2.0.36.2 — Staf Keuangan (pusat & unit) tampil seperti kasir: buka langsung di Loket, 4 menu kerja + Perlu Tindakan. */
MENU_INTI.STAF = MENU_INTI.PETUGAS_UNIT = { loket: 'Loket Kasir', kas: 'Tutup Kas', pembayaran: 'Riwayat Transaksi', tindakan: 'Perlu Tindakan' };   // v2.0.39: tanpa menu Lainnya   // v2.0.37: hanya menerima & setor
/* v2.0.36.3 — semua peran: hanya menu kerja harian yang tampil, sisanya dilipat di "Lainnya". GURU cukup satu menu (Dompet). */
MENU_INTI.ADMIN = { dashboard: 'Beranda', tindakan: 'Perlu Tindakan', santri: 'Data Santri', pengguna: 'Pengguna & Peran', pengaturan: 'Pengaturan' };
MENU_INTI.BENDAHARA = { dashboard: 'Beranda', tagihan: 'Tarif & Tagihan', rekening: 'Rekening Yayasan', tindakan: 'Persetujuan', laporan: 'Laporan' };
MENU_INTI.ADMIN_UNIT = { dashboard: 'Beranda', tagihan: 'Tagihan Unit', santri: 'Data Siswa', tindakan: 'Perlu Tindakan', laporan: 'Laporan' };
MENU_INTI.PERIZINAN = { dashboard: 'Beranda', izin: 'Perizinan', sambangan: 'Sambangan', mahram: 'Kartu Mahram', tindakan: 'Perlu Tindakan' };
MENU_INTI.PENGASUH = { dashboard: 'Beranda', izin: 'Perizinan', absensi: 'Absensi Malam', laporan: 'Laporan' };
MENU_INTI.MUSYRIF = { dashboard: 'Beranda', absensi: 'Absensi Malam', izin: 'Perizinan', loket: 'Titip Saku & Tabungan', kas: 'Setor ke Kopontren', tindakan: 'Perlu Tindakan' };   // v2.0.46
MENU_INTI.PENGELOLA_USAHA = { dashboard: 'Beranda', kasusaha: 'Kas Usaha', pencairan: 'Pencairan', laporan: 'Laporan' };
MENU_INTI.MANAJER_KOPONTREN = { loket: 'Loket Tarik Tunai', kopontren: 'Kas Kopontren', tindakan: 'Perlu Tindakan' };   // v2.0.42: santri, wali, guru, unit usaha dilayani di satu loket
var LABEL_MENU_PERAN = { MANAJER_KOPONTREN: { penarikan: 'Tarik Tunai Santri', pencairan: 'Tarik Tunai Unit Usaha' }, ADMIN: { kas: 'Setoran Kas' }, BENDAHARA: { kas: 'Setoran Kas' } };   // v2.0.64: Admin & Bendahara hanya memantau setoran   // v2.0.37: tabungan & semua uang keluar
var TANPA_LIPAT = { KABAG: 1, ADMIN_UNIT: 1, STAF: 1, PETUGAS_UNIT: 1, MANAJER_KOPONTREN: 1 };   // v2.0.40: menu lain tampil sesuai kelompoknya, tanpa "Lainnya"
var AWAL_PERAN = { STAF: 'loket', PETUGAS_UNIT: 'loket', MANAJER_KOPONTREN: 'loket' };
var GRUP_GANTI = {
  PERIZINAN: { santri: 'Kesantrian' }, MUSYRIF: { santri: 'Kesantrian' },
  PENGASUH: { santri: 'Kesantrian', laporan: 'Laporan' },
  PENGELOLA_USAHA: { laporan: 'Usaha' },
  ADMIN_UNIT: { kartu: 'Keuangan' },
  MANAJER_KOPONTREN: { penarikan: 'Riwayat & persetujuan', pencairan: 'Riwayat & persetujuan' }
};
function menuPeran() {
  var peran = Sesi.me && Sesi.me.peran, ganti = GRUP_GANTI[peran] || {}, inti = MENU_INTI[peran];
  if (inti) {
    var urutInti = Object.keys(inti);
    return MENU_DEF.filter(function (m) { return App.boleh(m.id); }).map(function (m, i) { var k = urutInti.indexOf(m.id);
        return { id: m.id, ikon: m.ikon, badge: m.badge, grup: k > -1 ? 'Utama' : TANPA_LIPAT[peran] ? (ganti[m.id] || m.grup) : 'Lainnya', label: k > -1 ? inti[m.id] : ((LABEL_MENU_PERAN[peran] || {})[m.id] || m.label), i: k > -1 ? k : 100 + i }; })
      .sort(function (a, b) { return GRUP_URUT.indexOf(a.grup) - GRUP_URUT.indexOf(b.grup) || a.i - b.i; });
  }
  return MENU_DEF.filter(function (m) { return App.boleh(m.id); }).map(function (m, i) { return { id: m.id, label: m.label, ikon: m.ikon, badge: m.badge, grup: ganti[m.id] || m.grup, i: ganti[m.id] ? i + 1000 : i }; })
    .sort(function (a, b) { return GRUP_URUT.indexOf(a.grup) - GRUP_URUT.indexOf(b.grup) || a.i - b.i; });
}
/* Bilah bawah HP: 3 pintasan utama tiap peran (+ Akun). */
var NAV_HP = {
  GURU: ['dompet'], STAF: ['loket', 'kas', 'pembayaran'], PETUGAS_UNIT: ['loket', 'kas', 'pembayaran'],
  ADMIN: ['dashboard', 'santri', 'pengguna'], BENDAHARA: ['dashboard', 'tindakan', 'tagihan', 'rekening'],   // v2.0.86: + Persetujuan (konfirmasi QRIS) KABAG: ['kas', 'bukukas', 'tindakan'], ADMIN_UNIT: ['dashboard', 'tagihan', 'santri'],
  PERIZINAN: ['dashboard', 'izin', 'tindakan'], PENGASUH: ['dashboard', 'izin', 'laporan'], MUSYRIF: ['dashboard', 'absensi', 'izin', 'loket'],   // v2.0.62: Beranda tugas harian + 3 pintasan
  PENGELOLA_USAHA: ['dashboard', 'kasusaha', 'pencairan'], MANAJER_KOPONTREN: ['dashboard', 'loket', 'kopontren', 'tindakan']
};
/* Label peran aktif dengan nama unit usaha/kamar, bukan kodenya. */
function labelPeranAktif(b) {
  var k = Sesi.me.konteks || '', r = (b.me.peranList || []).filter(function (x) { return x.peran === b.me.peran && (x.konteks || '') === k; })[0];
  return r ? r.label : b.me.labelPeran + (k ? ' · ' + String(k).split(',')[0] : '');
}
var App = {
  menu: [],
  boleh: function (id) { return !!Halaman[id] && App.menu.indexOf(id) > -1; },
  awal: function () { var a = AWAL_PERAN[Sesi.me && Sesi.me.peran]; if (a && App.menu.indexOf(a) > -1) return a; return App.menu.indexOf('dashboard') > -1 ? 'dashboard' : (App.menu[0] || 'dashboard'); },
  judul: function (j, r) { if (j === 'Dashboard' && UI.hp()) j = 'Beranda'; var el = $('#judul'); if (el) el.innerHTML = r && r.arg && r.arg.length && Halaman[r.id] && Halaman[r.id].judulAnak ? '<span class="remah">SITARA / ' + esc(j) + ' /</span> ' + esc(Halaman[r.id].judulAnak) : esc(j); document.title = j + ' · SITARA'; },
  tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); if (a.dataset.menu === id) { var d = a.closest && a.closest('details.lipat'); if (d) d.open = true; } }); App.laci(false); },
  /** Buka/tutup laci menu (HP & tablet). */
  laci: function (buka) {
    var s = $('#sisi'), l = $('#latarLaci'); if (!s) return;
    if (buka === !!s.classList.contains('buka')) return;
    s.classList.toggle('buka', buka); if (l) l.classList.toggle('buka', buka);
    document.documentElement.classList.toggle('laci-buka', buka);
    var b = $('#burger'); if (b) b.setAttribute('aria-expanded', buka ? 'true' : 'false');
    if (buka) { try { history.pushState({ laci: 1 }, ''); } catch (e) { } var t = $('#tutupLaci'); if (t) t.focus({ preventScroll: true }); }
    else if (history.state && history.state.laci) { try { history.back(); } catch (e) { } }
  },
  pasangLaci: function () {
    if ($('#latarLaci')) return;
    var l = document.createElement('div'); l.id = 'latarLaci'; l.className = 'latar-laci'; document.body.appendChild(l);
    l.addEventListener('click', function () { App.laci(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#sisi.buka')) App.laci(false); });
    window.addEventListener('popstate', function () { var s = $('#sisi'); if (s && s.classList.contains('buka')) { s.classList.remove('buka'); l.classList.remove('buka'); document.documentElement.classList.remove('laci-buka'); } });
    var x0 = null, y0 = 0, sisi = $('#sisi');
    sisi.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    sisi.addEventListener('touchmove', function (e) { if (x0 == null) return; var dx = e.touches[0].clientX - x0; if (dx < 0 && Math.abs(dx) > Math.abs(e.touches[0].clientY - y0)) sisi.style.transform = 'translateX(' + dx + 'px)'; }, { passive: true });
    sisi.addEventListener('touchend', function (e) { if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; sisi.style.transform = ''; x0 = null; if (dx < -60) App.laci(false); });
    sisi.addEventListener('click', function (e) {
      if (e.target.closest('#tutupLaci')) return App.laci(false);
      var a = e.target.closest('a[href^="#/"]'); if (!a || !sisi.classList.contains('buka')) return;
      e.preventDefault(); var tujuan = a.getAttribute('href'), pakaiBack = history.state && history.state.laci;
      App.laci(false);                                   // history.back() bila laci menambah riwayat
      if (pakaiBack) window.addEventListener('popstate', function sekali() { window.removeEventListener('popstate', sekali); location.hash = tujuan; });
      else location.hash = tujuan;
    });
  },
  /** Tombol "Pasang aplikasi" bila browser menawarkan instalasi PWA. */
  pasangTombolInstal: function () {
    /* digantikan helper bersama Instal (core.js) */
  },

  /** v2.0.22: ganti isi halaman; layar pembuka (bila masih ada) ditaruh di atas lalu memudar keluar, bukan hilang mendadak. */
  gantiBody: function (html) {
    var gaya = document.getElementById('gayaUtama');   // style.css dimuat non-blok (preload): tunggu sampai siap agar tidak ada tampilan tanpa gaya
    if (gaya && !window.__gayaSiap) {
      App._htmlTunda = html;
      if (!App._tungguGaya) {
        App._tungguGaya = true;
        var lanjut = function () { if (window.__gayaSiap === 2) return; gaya.rel = 'stylesheet'; window.__gayaSiap = 2; setTimeout(function () { App.gantiBody(App._htmlTunda); }, 30); };
        gaya.addEventListener('load', lanjut); setTimeout(lanjut, 4000);
      }
      return;
    }
    var la = document.getElementById('layarAwal');
    document.body.innerHTML = html;
    if (!la) return;
    if (window.__laTimer) clearInterval(window.__laTimer);
    document.body.appendChild(la);
    requestAnimationFrame(function () { requestAnimationFrame(function () { la.classList.add('keluar'); }); });
    setTimeout(function () { if (la.parentNode) la.parentNode.removeChild(la); }, 520);
  },

  /* ---------- Mulai ---------- */
  mulai: function () {
    if (location.hash === '#darurat') return App.layarLogin(true);
    var qb = location.search.match(/[?&](?:bayar|order_id)=([^&]+)/);   // kembali dari Midtrans (isi saldo guru)
    if (qb) { try { sessionStorage.setItem('sitara_cek_bayar', decodeURIComponent(qb[1])); } catch (e) { } history.replaceState(null, '', location.pathname + '#/dompet'); }
    var ada = Sesi.muat(), bootLama = ada ? Sesi.bootTersimpan() : null;
    if (ada && bootLama) {                     // F5 tanpa menunggu (turbo2 §4.3)
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); App.shell(); Router.tampilkan();
      Data._antre('auth.boot', {}, true).then(function (b) { if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); App.gambarMenu(); } }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    } else if (ada) {                           // layar pembuka tetap tampil (tidak diganti ikon putar) sampai kerangka siap
      var r0 = Router.parse(), d0 = Halaman[r0.id || AWAL_PERAN[Sesi.me && Sesi.me.peran] || 'dashboard'], dini = window.__bootDini; window.__bootDini = null;
      var biasa = function () {
        var p = Data._antre('auth.boot', {}, false);
        if (d0 && d0.muat) Data.prefetch(d0.muat(r0.q, r0.arg), true);         // ikut tik yang sama → 1 batch
        return p;
      };
      var pb = dini ? dini.janji.then(function (res) {                         // v2.0.22 boot dini (index.html)
        var b = res && res.ok && res.data && res.data[0];
        if (!b || !b.ok) { var e = new Error((b && b.error && b.error.message) || 'boot dini gagal'); e.code = b && b.error && b.error.code; throw e; }
        res.data.forEach(function (x) { if (x && x.tokenBaru) { API.token = x.tokenBaru; Sesi.simpanToken(x.tokenBaru); } });
        (dini.ikut || (dini.beranda ? [['dash.data', {}]] : [])).forEach(function (x, i) { var r = res.data[i + 1]; if (r && r.ok) Data.c[Data.kunci(x[0], x[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
        return b.data;
      }).catch(function (e) { if (e && e.code === 'AUTH_REQUIRED') throw e; return biasa(); }) : biasa();
      if (dini && !dini.beranda && d0 && d0.muat) Data.prefetch(d0.muat(r0.q, r0.arg), true);   // data halaman tujuan ikut berjalan bersamaan
      pb.then(function (b) { Sesi.terapkanBoot(b); App.shell(); Router.tampilkan(); }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); App.layarLogin(); } else { App.layarLogin(); UI.galat(er); } });
    } else App.layarLogin();
  },

  /* ---------- Layar login ---------- */
  layarLogin: function (darurat) {
    API.hangatkan('panel');
    App.gantiBody('<div id="progres"></div><div class="login"><div class="login-kiri"><div class="logo-blok"><div class="logo"><img src="./img/logo-putih.png" alt="Logo SITARA"></div><div><b id="lgNama">Pondok Pesantren An-Nur</b><div style="opacity:.75;font-size:13px" id="lgSub">Tebing Suluh · Terintegrasi</div></div></div>' +
      '<div><span class="chip-emas">Pengurus, Staf, Guru & Petugas</span><img class="logo-besar" src="./img/logo-putih.png" alt=""><h1>SITARA</h1><p>Administrasi keuangan & kesantrian dalam satu sistem</p></div><div class="hak-cipta" style="opacity:.6;font-size:13px">© ' + new Date().getFullYear() + ' SITARA · Pondok Pesantren An-Nur</div>' +
      '<div class="hero-login-hp"><div class="logo-hp"><img src="./img/logo-putih.png" alt="Logo SITARA"></div><b>SITARA</b><small id="lgSubHp">Pondok Pesantren An-Nur · Tebing Suluh</small></div></div>' +
      '<div class="login-kanan"><div class="kartu-login">' + (darurat ?
        '<h2>Akses Darurat</h2><p class="sub">Hanya untuk keadaan darurat. Setiap percobaan tercatat.</p><form id="fDar" class="grid"><div class="f"><label>Nama pengguna</label><input class="in" name="username" autocomplete="off" required></div><div class="f"><label>Kata sandi</label><input class="in" name="sandi" type="password" autocomplete="off" required></div><button class="btn penuh">Masuk</button></form>'
        : '<h2>Masuk ke SITARA</h2><p class="sub">Pengurus, staf, guru, kasir, dan petugas pos masuk dengan akun Google yang terdaftar di Pondok Pesantren An-Nur.</p><div id="lgLatihan"></div><div id="gbtn">' + UI.sk(44) + '</div><p style="text-align:center;color:var(--teks-2);font-size:13px;margin-top:12px">Hanya akun Google yang terdaftar</p><div id="lgPesan"></div>' +
          '<div class="portal-judul"><span>Portal lain</span></div>' +
          '<a class="portal-wali" href="wali.html"><span class="pw-ik">' + ikon('akunwali') + '</span><span class="pw-teks"><small>Untuk orang tua</small><b>Portal Wali Santri</b><span>Tagihan, uang saku, tabungan & surat bebas</span></span><span class="pw-panah">' + ikon('kanan', 'k') + '</span></a>' +
          '<div class="portal-grid">' +
          '<a class="portal-ubin abu" href="mahasiswa.html"><span class="pu-ik">' + ikon('santri') + '</span><b>Portal Mahasiswa</b><small>Mahasiswa STIQ</small></a>' +
          '<a class="portal-ubin abu" href="verifikasi.html"><span class="pu-ik">' + ikon('qr') + '</span><b>Cek kuitansi</b><small>Pindai QR asli</small></a>' +
          '</div>' +
          Instal.tombol('SITARA', 'hantu penuh pasang-app')) +
      '</div><div class="versi-login">SITARA v' + esc(VERSI_APP) + '</div></div></div>');
    App.pasangTombolInstal();
    if (darurat) {
      $('#fDar').addEventListener('submit', function (e) {
        e.preventDefault(); var f = UI.form(e.target), b = $('button', e.target);
        UI.tombolSibuk(b, T('auth.darurat', f).then(function (d) { Sesi.simpan(d.token, d.me); location.hash = ''; return App.setelahLogin(); })).catch(UI.galat);
      });
      return;
    }
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {
      $('#lgNama').textContent = c.nama; $('#lgSub').textContent = c.sub + ' · Terintegrasi'; $('#lgSubHp').textContent = c.nama + ' · ' + c.sub;
      if (c.latihan) {                                   // v2.0.30: masuk cepat per peran
        Latihan.tampil();
        Latihan.kotak($('#lgLatihan'), c.latihanAkun, 'panel', App.masukLatihan,
          '<a href="./kasir.html">' + ikon('usaha', 'k') + ' Kasir</a><a href="./pos.html">' + ikon('perizinan', 'k') + ' Pos gerbang</a><a href="./wali.html">' + ikon('pengguna1', 'k') + ' Portal wali</a>');
        if (!c.googleClientId) { $('#gbtn').innerHTML = ''; return; }
      }
      if (!c.googleClientId) { $('#gbtn').innerHTML = '<div class="alert tunggu">' + ikon('peringatan') + '<div>Login Google belum dikonfigurasi. Admin perlu mengisi <b>GOOGLE_CLIENT_ID</b> lewat akses darurat (tambahkan <code>#darurat</code> di alamat).</div></div>'; return; }
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        google.accounts.id.initialize({ client_id: c.googleClientId, callback: App.saatGoogle, ux_mode: 'popup' });
        $('#gbtn').innerHTML = ''; var hp = UI.hp(), lebar = Math.min(360, Math.max(240, $('#gbtn').clientWidth || 300));
        google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: hp ? 'pill' : 'rectangular', width: lebar, logo_alignment: 'center', locale: 'id' });
      };
      document.head.appendChild(s);
    }).catch(function (er) { $('#gbtn').innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message) + '</div></div>'; });
  },
  saatGoogle: function (resp) {
    var p = $('#lgPesan'); if (p) p.innerHTML = '<div class="alert info mt">' + ikon('segar', 'putar') + '<div>Memeriksa akun…</div></div>';
    App._idt = resp.credential; App._dariSesi = false;
    var dv = App.dvPerangkat(); App._ses = [['auth.boot', {}], ['dash.data', {}]].concat(dv.KASIR ? [['kasir.boot', {}]] : []);   // v2.0.62: HP kasir terdaftar → data kasir ikut di panggilan login yang sama
    T('auth.google', { idToken: resp.credential, dv: dv }, { lengkap: true, sesudah: App._ses }).then(App.terimaLogin).catch(function (er) {
      if (p) p.innerHTML = '<div class="alert gagal mt">' + ikon('peringatan') + '<div><b>' + esc(er.message) + '</b></div></div>';
    });
  },
  /** v2.0.30: masuk cepat di SITARA mode latihan (tanpa Google). */
  masukLatihan: function (a) {
    Data.hapusSemua();
    return T('auth.latihan', { peran: a.peran }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(App.terimaLogin);
  },
  /* v2.0.62: kasir & petugas pos masuk dari halaman login yang sama, lalu dibawa ke layarnya */
  HAL_ALAT: { KASIR: { url: 'kasir.html', app: 'kasir', label: 'Kasir (kantin & koperasi)' }, POS: { url: 'pos.html', app: 'pos', label: 'Petugas pos gerbang' } },
  dvPerangkat: function () {
    var o = {}, ak = window.SITARA_AKHIRAN || '';
    ['KASIR', 'POS'].forEach(function (p) { try { var d = JSON.parse(localStorage.getItem('sitara_' + App.HAL_ALAT[p].app + '_dv' + ak) || '{}'); if (d.id) o[p] = d.id; } catch (e) { } });
    return o;
  },
  masukPerangkat: function (peran, nama) {
    var pesan = $('#lgPesan'), teks = 'Menyiapkan layar ' + (peran === 'POS' ? 'pos' : 'kasir') + '…';
    if (pesan) pesan.innerHTML = '<div class="alert info mt">' + ikon('segar', 'putar') + '<div>' + teks + '</div></div>'; else UI.toast(teks, 'info');
    App._ses = peran === 'KASIR' ? [['kasir.boot', {}]] : [];
    var dv = App.dvPerangkat(), o = { lengkap: true, sesudah: App._ses.length ? App._ses : undefined };
    // v2.0.62: dari panel yang sudah masuk (ganti peran) memakai sesi; dari halaman login memakai token Google
    var jalan = App._dariSesi ? T('auth.kePerangkat', { peran: peran, id_perangkat: dv[peran] || '', nama_perangkat: nama || '' }, o)
      : T('auth.google', { idToken: App._idt, perangkat: peran, dv: dv, nama_perangkat: nama || '' }, o);
    return jalan.then(App.terimaLogin).catch(function (er) {
      if (/dicabut/i.test(er.message)) try { localStorage.removeItem('sitara_' + App.HAL_ALAT[peran].app + '_dv' + (window.SITARA_AKHIRAN || '')); } catch (e) { }
      if (pesan) pesan.innerHTML = '<div class="alert gagal mt">' + ikon('peringatan') + '<div><b>' + esc(er.message) + '</b></div></div>'; else UI.galat(er);
    });
  },
  mintaNamaPerangkat: function (peran) {
    UI.modal({ judul: 'Daftarkan perangkat ini', sub: 'Perangkat ' + (peran === 'POS' ? 'pos gerbang' : 'kasir') + ' baru. Cukup sekali; Admin dapat mencabutnya kapan saja.', ok: 'Lanjutkan',
      isi: '<div class="f"><label>Nama perangkat <span class="wajib">*</span></label><input class="in" name="nama_perangkat" maxlength="60" placeholder="' + (peran === 'POS' ? 'mis. Tablet Pos Gerbang Putra' : 'mis. HP Kasir Kantin Putra 1') + '"></div>',
      saatOk: function (el) { var n = ($('[name=nama_perangkat]', el).value || '').trim(); if (!n) { UI.toast('Isi nama perangkat dulu.', 'tunggu'); return false; } App.masukPerangkat(peran, n); } });
  },
  bukaPerangkat: function (d, res) {
    var h = App.HAL_ALAT[d.arah], ak = window.SITARA_AKHIRAN || '';
    try {
      (App._ses || []).forEach(function (q, i) {                       // salinan data kasir dibawa ke kasir.html (tanpa panggilan ulang)
        var r = res && res.sesudah && res.sesudah[i];
        if (q[0] === 'kasir.boot' && d.arah === 'KASIR' && r && r.ok) sessionStorage.setItem('sitara_kasir_awal' + ak, JSON.stringify(r.data));
      });
    } catch (e) { }
    try {
      localStorage.setItem('sitara_' + h.app + '_dv' + ak, JSON.stringify({ id: d.id_perangkat, nama: d.nama_perangkat }));
      localStorage.setItem('sitara_' + h.app + ak, JSON.stringify({ token: d.token, me: d.me }));
    } catch (e) { }
    var pesan = $('#lgPesan'); if (pesan) pesan.innerHTML = '<div class="alert ok mt">' + ikon('centang', 'k') + '<div>Membuka layar ' + (d.arah === 'POS' ? 'pos gerbang' : 'kasir') + '…</div></div>';
    location.replace('./' + h.url);
  },
  terimaLogin: function (res) {
      var d = res.data;
      if (d.pilihPerangkat) return UI.modal({ judul: 'Masuk Sebagai', sub: 'Akun Anda dipakai untuk lebih dari satu layar.', ok: 'Lanjutkan',
        isi: d.pilihPerangkat.map(function (p, i) { return '<label class="kartu" style="display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer"><input type="radio" name="pa" value="' + p + '"' + (i === 0 ? ' checked' : '') + '><div><b>' + esc(App.HAL_ALAT[p].label) + '</b></div></label>'; }).join(''),
        saatOk: function (el) { App.masukPerangkat($('input[name=pa]:checked', el).value); } });
      if (d.perluPerangkat) return App.mintaNamaPerangkat(d.peran);
      if (d.arah) return App.bukaPerangkat(d, res);
      Sesi.simpan(d.token, d.me);
      if (d.pilihPeran) return App.pilihPeranAwal(d);
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); if (res.sesudah[1] && res.sesudah[1].ok) Data.c[Data.kunci('dash.data', {})] = { d: res.sesudah[1].data, t: Date.now(), h: 0 }; App.shell(); Router.ke('#/dashboard'); }
      else return App.setelahLogin();
  },
  pilihPeranAwal: function (d) {
    var alat = d.perangkat || [], baris = function (v, lbl, i, sub) { return '<label class="kartu" style="display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer"><input type="radio" name="pr" value="' + v + '"' + (i === 0 ? ' checked' : '') + '><div><b>' + esc(lbl) + '</b>' + (sub ? '<div style="font-size:13px;color:var(--teks-2)">' + esc(sub) + '</div>' : '') + '</div></label>'; };
    UI.modal({ judul: 'Masuk Sebagai', sub: 'Akun Anda memiliki lebih dari satu akses peran.', ok: 'Lanjutkan',
      isi: d.peranList.map(function (r, i) { return baris(String(i), r.label, i); }).join('') + alat.map(function (p) { return baris('alat:' + p, App.HAL_ALAT[p].label, 1, 'Buka layar ' + (p === 'POS' ? 'pos gerbang' : 'kasir') + ' di perangkat ini'); }).join(''),
      saatOk: function (el) {
        var v = $('input[name=pr]:checked', el).value;
        if (v.indexOf('alat:') === 0) { Sesi.hapus(); App._dariSesi = false; App.masukPerangkat(v.slice(5)); return; }
        return App.gantiPeran(d.peranList[Number(v)], true);
      } });
  },
  gantiPeran: function (r, awal) {
    if (App.HAL_ALAT[r.peran]) { App._dariSesi = true; App.masukPerangkat(r.peran); return; }   // Kasir/Pos punya layar sendiri
    return T('auth.pilihPeran', { peran: r.peran, konteks: r.konteks }).then(function (x) {
      var lamaUid = Sesi.uid(); try { sessionStorage.removeItem('boot_' + lamaUid); } catch (e) { }
      Data.hapusSemua(); HST = {};
      Sesi.simpan(x.token, Object.assign({}, Sesi.me, { peran: x.peran, konteks: x.konteks }));
      return App.setelahLogin(awal ? null : 'Peran aktif: ' + r.label);
    });
  },
  setelahLogin: function (pesan) {
    return T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); App.shell(); location.hash = '#/' + App.awal(); Router.tampilkan(); if (pesan) UI.toast(pesan, 'info'); });
  },

  /* ---------- Kerangka ---------- */
  /** Pengingat langganan untuk Admin & Kabag (H-7 s.d. hari terakhir), bisa ditutup per hari. */
  bannerLisensi: function () {
    var el = $('#lisBanner'), l = Sesi.boot && Sesi.boot.lisensi; if (!el) return;
    if (!l || (l.s !== 'peringatan' && l.s !== 'tenggang') || !Sesi.is('ADMIN', 'KABAG')) { el.innerHTML = ''; return; }
    var tg = l.s === 'tenggang', sisaT = tg && l.t ? Math.max(0, Math.round((new Date(l.t + 'T12:00:00') - new Date(hariIni() + 'T12:00:00')) / 864e5)) : 0;
    var kunci = 'sitara_lis_tutup_' + hariIni(); try { if (localStorage.getItem(kunci)) return; } catch (e) { }
    el.innerHTML = '<div class="lis-banner" role="status">' + ikon('peringatan', 'k') + '<span><b>' + (tg ? 'Langganan SITARA sudah berakhir ' + tgl(l.d) + '. Masa tenggang ' + (sisaT === 0 ? 'berakhir hari ini.' : 'tersisa ' + sisaT + ' hari (sampai ' + tgl(l.t) + ').') : l.n === 0 ? 'Langganan SITARA berakhir hari ini.' : 'Langganan SITARA berakhir dalam ' + l.n + ' hari (' + tgl(l.d) + ').') + '</b> ' + (tg ? 'Setelah masa tenggang, semua pengguna tidak dapat memakai aplikasi. ' : 'Setelah itu semua pengguna tidak dapat memakai aplikasi. ') + (l.b ? 'Bayar lewat QRIS di halaman bayar, lalu tekan Saya sudah bayar. Tidak perlu mengirim bukti.' : 'Segera hubungi vendor untuk perpanjangan.') + '</span>' +
      (/^https:\/\//.test(l.b || '') ? '<a class="btn kecil" href="' + esc(l.b) + '" target="_blank" rel="noopener">' + ikon('qr', 'k') + ' Bayar sekarang</a>' : '') +
      '<button class="btn ikon kecil dua" id="lisTutup" aria-label="Tutup pengingat hari ini">' + ikon('tutup', 'k') + '</button></div>';
    $('#lisTutup').addEventListener('click', function () { try { localStorage.setItem(kunci, '1'); } catch (e) { } el.innerHTML = ''; });
  },
  shell: function () {
    var b = Sesi.boot; App.menu = b.menu;
    App.gantiBody('<div id="progres"></div><div class="shell"><aside class="sisi" id="sisi"></aside><div class="utama"><header class="atas"><button class="btn ikon burger" id="burger" aria-label="Menu">' + ikon('menu') + '</button>' +
      '<div class="judul" id="judul">SITARA</div><div class="kanan"><button class="peran-btn" id="peranBtn">' + ikon('pengguna1', 'k') + '<span>Peran aktif: ' + esc(labelPeranAktif(b)) + '</span> ' + ikon('bawah', 'k') + '</button>' +
      (Sesi.is('ADMIN') ? '<button class="sinkron-chip' + (b.sinkron.gagal ? ' gagal' : '') + '" id="sinkChip" title="Data santri dari SINAYA">' + (b.sinkron.gagal ? 'Ambil data SINAYA gagal' : 'Data SINAYA ' + (b.sinkron.terakhir ? jamSaja(b.sinkron.terakhir) : '–')) + '</button>' : '') +   // v2.0.86: hanya Admin
      '<div class="avatar" title="' + esc(b.me.nama) + '">' + esc(inisial(b.me.nama)) + '</div><span class="nama-user" style="font-weight:600">' + esc(b.me.nama) + '</span></div></header><div id="lisBanner"></div><main id="isi"></main></div></div><nav class="navbawah" id="navbawah"></nav>');
    App.gambarMenu(); App.bannerLisensi();
    $('#burger').addEventListener('click', function () { App.laci(true); });
    App.pasangLaci();
    $('#peranBtn').addEventListener('click', App.menuPeran);
    if ($('#sinkChip')) $('#sinkChip').addEventListener('click', function () {
      UI.konfirmasi('Ambil data SINAYA', 'Ambil perubahan data santri, kamar, dan wali dari SINAYA sekarang?', 'Ambil sekarang').then(function (ya) {
        if (ya) T('sinkron.sekarang', {}).then(function (h) { UI.toast(h.pesan, h.ok ? 'ok' : 'gagal'); Data.setelahTulis(); Router.muatUlang(); }).catch(UI.galat);
      });
    });
    window.onhashchange = function () { Router.tampilkan(); };
    App.pasangNiat(); App.polling();
    Data.prefetch(App.menu.slice(0, 8).reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
    if (b.me.darurat) setTimeout(function () { UI.toast('Anda masuk dengan akses darurat. Segera isi GOOGLE_CLIENT_ID dan ganti sandi darurat di Pengaturan.', 'tunggu'); }, 600);
  },
  gambarMenu: function () {
    var b = Sesi.boot, grup = '', html = '<div class="merek"><img class="logo" src="./img/logo-ikon.png" alt="Logo SITARA"><div><b>SITARA</b><small>' + esc(b.lembaga.nama) + '</small></div><button type="button" class="tutup-laci" id="tutupLaci" aria-label="Tutup menu">' + ikon('tutup') + '</button></div>';
    App.menu = b.menu;
    var lipat = !!MENU_INTI[Sesi.me.peran], buka = false;
    try { buka = localStorage.getItem('sitara_lainnya') === '1'; } catch (e) { }
    menuPeran().forEach(function (m) {
      if (m.grup !== grup) {
        if (lipat && grup === 'Lainnya') html += '</details>';
        grup = m.grup;
        html += lipat && grup === 'Lainnya' ? '<details class="lipat"' + (buka ? ' open' : '') + '><summary class="grup">Lainnya' + ikon('bawah', 'k') + '</summary>' : '<div class="grup">' + esc(grup) + '</div>';
      }
      var bd = m.badge && b.badge[m.badge];
      html += '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span>' + (bd ? '<span class="badge">' + bd + '</span>' : '') + '</a>';
    });
    if (lipat && grup === 'Lainnya') html += '</details>';
    html += '<div class="bawah"><a href="#" id="keluar">' + ikon('keluar') + '<span>Keluar</span></a></div>';
    $('#sisi').innerHTML = html;
    var dl = $('#sisi details.lipat'); if (dl) dl.addEventListener('toggle', function () { try { localStorage.setItem('sitara_lainnya', dl.open ? '1' : '0'); } catch (e) { } });
    var LBL_PERAN = { KABAG: { kas: 'Setoran', tindakan: 'Setujui' }, BENDAHARA: { tindakan: 'Setujui' }, STAF: { kas: 'Tutup kas', pembayaran: 'Riwayat' }, PETUGAS_UNIT: { kas: 'Tutup kas', pembayaran: 'Riwayat' }, MANAJER_KOPONTREN: { loket: 'Tarik tunai', kopontren: 'Kas', tindakan: 'Tindakan' }, MUSYRIF: { loket: 'Titipan' } }[Sesi.me.peran] || {};
    var LBL = { pengguna: 'Pengguna', kasusaha: 'Kas usaha', kopontren: 'Kopontren', rekening: 'Rekening', laporan: 'Laporan', izin: 'Izin', absensi: 'Absensi', sambangan: 'Sambang', kartu: 'Kartu', loket: 'Loket', dashboard: 'Beranda', pembayaran: 'Bayar', santri: 'Santri', kas: 'Kas', tindakan: 'Tindakan', tagihan: 'Tagihan', usaha: 'Usaha', pencairan: 'Cair', bukukas: 'Buku kas', uangsaku: 'Saku', dompet: 'Dompet', guru: 'Guru', gaji: 'Gaji' };
    var IK = { dashboard: 'rumah' }, urut = NAV_HP[Sesi.me.peran] || ['dashboard', 'loket', 'pembayaran', 'santri', 'tindakan'];
    var pilih = urut.filter(function (id) { return App.boleh(id); }).slice(0, 4);
    $('#navbawah').innerHTML = pilih.map(function (id) { var m = MENU_DEF.filter(function (x) { return x.id === id; })[0]; var bd = m.badge && b.badge[m.badge];
        return '<a href="#/' + id + '" data-menu="' + id + '">' + ikon(IK[id] || m.ikon) + (bd ? '<span class="bd-nav">' + bd + '</span>' : '') + '<span>' + esc(LBL_PERAN[id] || LBL[id] || m.label) + '</span></a>'; }).join('') +
      '<a href="#" id="akunHp">' + ikon('pengguna1') + '<span>Akun</span></a>';
    $('#akunHp').addEventListener('click', function (e) { e.preventDefault(); App.akunHp(); });
    $('#keluar').addEventListener('click', function (e) { e.preventDefault(); UI.konfirmasi('Keluar', 'Keluar dari SITARA di perangkat ini?', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); location.hash = ''; location.reload(); } }); });
    var r = Router.parse(); App.tandaiMenu(r.id || App.awal());
  },
  /** Lembar "Akun" di HP: profil, ganti peran, semua menu, keluar. */
  akunHp: function () {
    var me = Sesi.boot.me, banyak = me.peranList && me.peranList.length > 1;
    var m = UI.modal({ judul: 'Akun', kaki: false,
      isi: '<div style="display:flex;gap:14px;align-items:center"><div class="avatar" style="width:52px;height:52px;font-size:18px">' + esc(inisial(me.nama)) + '</div><div style="min-width:0"><b style="font-size:17px">' + esc(me.nama) + '</b><div style="color:var(--teks-2);font-size:13px;overflow-wrap:anywhere">' + esc(me.email || me.username || '') + '</div><span class="pil nonmukim" style="margin-top:4px">' + esc(me.labelPeran) + '</span></div></div>' +
        '<div class="kartu daftar-hp">' +
        (banyak ? '<button type="button" class="item-hp klik" data-ak="peran" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis-2)">' + UI.itemHp({ ikon: 'pengguna', judul: 'Ganti peran', sub: me.peranList.length + ' peran tersedia', panah: true }) + '</button>' : '') +
        '<button type="button" class="item-hp klik" data-ak="menu" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis-2)">' + UI.itemHp({ ikon: 'menu', judul: 'Semua menu', sub: 'Daftar lengkap menu peran ini', panah: true }) + '</button>' +
        (Instal.terpasang() ? '' : '<button type="button" class="item-hp klik" data-instal="SITARA" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis-2)">' + UI.itemHp({ ikon: 'unduh', ikonWarna: 'hijau', judul: 'Pasang aplikasi di HP', sub: 'Buka SITARA langsung dari layar utama', panah: true }) + '</button>') +
        '<button type="button" class="item-hp klik" data-ak="semua" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis-2)">' + UI.itemHp({ ikon: 'gembok', judul: 'Keluar dari perangkat lain', sub: 'Akhiri sesi di HP/laptop lain', panah: true }) + '</button>' +
        '<button type="button" class="item-hp klik" data-ak="keluar" style="width:100%;text-align:left;background:none;border:0">' + UI.itemHp({ ikon: 'keluar', ikonWarna: 'merah', judul: 'Keluar', sub: 'Keluar dari SITARA di HP ini' }) + '</button></div>' +
        '<p style="color:var(--teks-2);font-size:12px;text-align:center;margin:4px 0 0">SITARA v' + esc(Sesi.boot.versi || '') + ' · ' + esc(Sesi.boot.lembaga.nama) + '</p>',
      siap: function (el, tutup) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-ak]'); if (!b) return; var k = b.dataset.ak; tutup();
          if (k === 'peran') App.menuPeran();
          else if (k === 'menu') App.laci(true);
          else if (k === 'semua') T('auth.keluarSemua', {}).then(function (h) { UI.toast(h.pesan); Sesi.hapus(); location.reload(); }).catch(UI.galat);
          else UI.konfirmasi('Keluar', 'Keluar dari SITARA di perangkat ini?', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); location.hash = ''; location.reload(); } });
        });
      } });
    return m;
  },
  menuPeran: function () {
    var daftar = Sesi.boot.me.peranList;
    UI.modal({ judul: 'Ganti Peran Aktif', sub: daftar.length > 1 ? 'Menu dan data mengikuti peran yang dipilih.' : 'Akun Anda hanya memiliki satu peran.', ok: 'Ganti',
      isi: daftar.map(function (r, i) { var aktif = r.peran === Sesi.boot.me.peran && (r.konteks || '') === (Sesi.me.konteks || ''); return '<label class="kartu" style="display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer;' + (aktif ? 'border-color:var(--hijau);background:var(--hijau-muda)' : '') + '"><input type="radio" name="pr" value="' + i + '"' + (aktif ? ' checked' : '') + '><div><b>' + esc(r.label) + '</b>' + (App.HAL_ALAT[r.peran] ? '<div style="font-size:13px;color:var(--teks-2)">Buka layar ' + (r.peran === 'POS' ? 'pos gerbang' : 'kasir') + '</div>' : '') + '</div></label>'; }).join('') +
        '<button class="btn hantu" id="klrSemua" type="button">' + ikon('gembok', 'k') + ' Keluar dari semua perangkat lain</button>',
      siap: function (el, tutup) { $('#klrSemua', el).addEventListener('click', function () { T('auth.keluarSemua', {}).then(function (h) { UI.toast(h.pesan); tutup(); Sesi.hapus(); location.reload(); }).catch(UI.galat); }); },
      saatOk: function (el) { var r = daftar[Number(($('input[name=pr]:checked', el) || {}).value)]; if (!r) return; return App.gantiPeran(r); } });
  },
  pasangNiat: function () {
    var niat = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
        var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
        if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
        niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
      }, { passive: true });
    });
  },
  polling: function () {
    var aktif = Date.now();
    ['click', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, function () { aktif = Date.now(); }, { passive: true }); });
    var tik = function () {
      var jeda = Date.now() - aktif > 120000 ? 180000 : 60000;
      setTimeout(function () {
        if (document.visibilityState === 'visible' && Sesi.me) API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b.badge) !== hashData(Sesi.boot.badge) || hashData(b.menu) !== hashData(Sesi.boot.menu)) { Sesi.terapkanBoot(b); App.gambarMenu(); } }).catch(function () { });
        tik();
      }, jeda);
    };
    tik();
  }
};

if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
document.addEventListener('DOMContentLoaded', App.mulai);
