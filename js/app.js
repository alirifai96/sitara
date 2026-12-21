/* SITARA — app.js: login pengurus, kerangka panel, menu per peran, ganti peran, boot instan. */
var MENU_DEF = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard', grup: 'Utama' },
  { id: 'tindakan', label: 'Perlu Tindakan', ikon: 'tindakan', grup: 'Utama', badge: 'tindakan' },
  { id: 'santri', label: 'Data Santri', ikon: 'santri', grup: 'Keuangan' },
  { id: 'tagihan', label: 'Tarif & Tagihan', ikon: 'tagihan', grup: 'Keuangan' },
  { id: 'pembayaran', label: 'Pembayaran', ikon: 'pembayaran', grup: 'Keuangan' },
  { id: 'uangsaku', label: 'Uang Saku', ikon: 'uangsaku', grup: 'Keuangan' },
  { id: 'kas', label: 'Kas Harian', ikon: 'kas', grup: 'Keuangan' },
  { id: 'bukukas', label: 'Buku Kas', ikon: 'bukukas', grup: 'Keuangan' },
  { id: 'usaha', label: 'Unit Usaha', ikon: 'usaha', grup: 'Usaha' },
  { id: 'pengguna', label: 'Pengguna & Peran', ikon: 'pengguna', grup: 'Sistem' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan', grup: 'Sistem' },
  { id: 'log', label: 'Log Aktivitas', ikon: 'log', grup: 'Sistem' }
];

var App = {
  menu: [],
  boleh: function (id) { return !!Halaman[id] && App.menu.indexOf(id) > -1; },
  awal: function () { return App.menu.indexOf('dashboard') > -1 ? 'dashboard' : (App.menu[0] || 'dashboard'); },
  judul: function (j, r) { if (j === 'Dashboard' && UI.hp()) j = 'Beranda'; var el = $('#judul'); if (el) el.innerHTML = r && r.arg && r.arg.length && Halaman[r.id] && Halaman[r.id].judulAnak ? '<span class="remah">SITARA / ' + esc(j) + ' /</span> ' + esc(Halaman[r.id].judulAnak) : esc(j); document.title = j + ' · SITARA'; },
  tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); }); $('.sisi') && $('.sisi').classList.remove('buka'); },

  /* ---------- Mulai ---------- */
  mulai: function () {
    if (location.hash === '#darurat') return App.layarLogin(true);
    var ada = Sesi.muat(), bootLama = ada ? Sesi.bootTersimpan() : null;
    if (ada && bootLama) {                     // F5 tanpa menunggu (turbo2 §4.3)
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); App.shell(); Router.tampilkan();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); App.gambarMenu(); } }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    } else if (ada) {
      document.body.innerHTML = '<div id="progres"></div><div style="display:grid;place-items:center;height:100vh;color:var(--teks-2)">' + ikon('segar', 'b putar') + '</div>';
      API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); App.shell(); Router.tampilkan(); }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); App.layarLogin(); } else { App.layarLogin(); UI.galat(er); } });
    } else App.layarLogin();
  },

  /* ---------- Layar login ---------- */
  layarLogin: function (darurat) {
    API.hangatkan('panel');
    document.body.innerHTML = '<div id="progres"></div><div class="login"><div class="login-kiri"><div class="logo-blok"><div class="logo">' + ikon('masjid', 'b') + '</div><div><b id="lgNama">Pondok Pesantren An-Nur</b><div style="opacity:.75;font-size:13px" id="lgSub">Tebing Suluh · Terintegrasi</div></div></div>' +
      '<div><span class="chip-emas">Portal Pengurus & Staf</span><h1>SITARA</h1><p>Administrasi keuangan & kesantrian dalam satu sistem</p></div><div style="opacity:.6;font-size:13px">© ' + new Date().getFullYear() + ' SITARA · Pondok Pesantren An-Nur</div></div>' +
      '<div class="login-kanan"><div class="kartu-login">' + (darurat ?
        '<h2>Akses Darurat</h2><p class="sub">Hanya untuk keadaan darurat. Setiap percobaan tercatat.</p><form id="fDar" class="grid"><div class="f"><label>Nama pengguna</label><input class="in" name="username" autocomplete="off" required></div><div class="f"><label>Kata sandi</label><input class="in" name="sandi" type="password" autocomplete="off" required></div><button class="btn penuh">Masuk</button></form>'
        : '<h2>Masuk Pengurus</h2><p class="sub">Gunakan akun Google resmi yang terdaftar di lingkungan Pondok Pesantren An-Nur.</p><div id="gbtn">' + UI.sk(44) + '</div><p style="text-align:center;color:var(--teks-2);font-size:13px;margin-top:12px">Hanya akun Google yang terdaftar</p><div id="lgPesan"></div>' +
          '<div class="atau">atau</div><a class="btn dua penuh" href="kasir.html">' + ikon('pembayaran', 'k') + ' Masuk sebagai Kasir Unit Usaha</a>') +
      '</div></div></div>';
    if (darurat) {
      $('#fDar').addEventListener('submit', function (e) {
        e.preventDefault(); var f = UI.form(e.target), b = $('button', e.target);
        UI.tombolSibuk(b, T('auth.darurat', f).then(function (d) { Sesi.simpan(d.token, d.me); location.hash = ''; return App.setelahLogin(); })).catch(UI.galat);
      });
      return;
    }
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {
      $('#lgNama').textContent = c.nama; $('#lgSub').textContent = c.sub + ' · Terintegrasi';
      if (!c.googleClientId) { $('#gbtn').innerHTML = '<div class="alert tunggu">' + ikon('peringatan') + '<div>Login Google belum dikonfigurasi. Admin perlu mengisi <b>GOOGLE_CLIENT_ID</b> lewat akses darurat (tambahkan <code>#darurat</code> di alamat).</div></div>'; return; }
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        google.accounts.id.initialize({ client_id: c.googleClientId, callback: App.saatGoogle, ux_mode: 'popup' });
        $('#gbtn').innerHTML = ''; google.accounts.id.renderButton($('#gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', width: 360, locale: 'id' });
      };
      document.head.appendChild(s);
    }).catch(function (er) { $('#gbtn').innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message) + '</div></div>'; });
  },
  saatGoogle: function (resp) {
    var p = $('#lgPesan'); if (p) p.innerHTML = '<div class="alert info mt">' + ikon('segar', 'putar') + '<div>Memeriksa akun…</div></div>';
    T('auth.google', { idToken: resp.credential }, { lengkap: true, sesudah: [['auth.boot', {}], ['dash.data', {}]] }).then(function (res) {
      var d = res.data;
      Sesi.simpan(d.token, d.me);
      if (d.pilihPeran) return App.pilihPeranAwal(d);
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); if (res.sesudah[1] && res.sesudah[1].ok) Data.c[Data.kunci('dash.data', {})] = { d: res.sesudah[1].data, t: Date.now(), h: 0 }; App.shell(); Router.ke('#/dashboard'); }
      else App.setelahLogin();
    }).catch(function (er) {
      if (p) p.innerHTML = '<div class="alert gagal mt">' + ikon('peringatan') + '<div><b>' + esc(er.message) + '</b></div></div>';
    });
  },
  pilihPeranAwal: function (d) {
    UI.modal({ judul: 'Masuk Sebagai', sub: 'Akun Anda memiliki lebih dari satu akses peran.', ok: 'Lanjutkan',
      isi: d.peranList.map(function (r, i) { return '<label class="kartu" style="display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer"><input type="radio" name="pr" value="' + i + '"' + (i === 0 ? ' checked' : '') + '><div><b>' + esc(r.label) + '</b></div></label>'; }).join(''),
      saatOk: function (el) { var r = d.peranList[Number($('input[name=pr]:checked', el).value)]; return App.gantiPeran(r, true); } });
  },
  gantiPeran: function (r, awal) {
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
  shell: function () {
    var b = Sesi.boot; App.menu = b.menu;
    document.body.innerHTML = '<div id="progres"></div><div class="shell"><aside class="sisi" id="sisi"></aside><div class="utama"><header class="atas"><button class="btn ikon burger" id="burger" aria-label="Menu">' + ikon('menu') + '</button>' +
      '<div class="judul" id="judul">SITARA</div><div class="kanan"><button class="peran-btn" id="peranBtn">' + ikon('pengguna1', 'k') + '<span>Peran aktif: ' + esc(b.me.labelPeran) + (Sesi.me.konteks ? ' · ' + esc(String(Sesi.me.konteks).split(',')[0]) : '') + '</span> ' + ikon('bawah', 'k') + '</button>' +
      '<button class="sinkron-chip' + (b.sinkron.gagal ? ' gagal' : '') + '" id="sinkChip" title="Sinkron Buku Induk">' + (b.sinkron.gagal ? 'Sinkron gagal' : 'Sinkron ' + (b.sinkron.terakhir ? jamSaja(b.sinkron.terakhir) : '–')) + '</button>' +
      '<div class="avatar" title="' + esc(b.me.nama) + '">' + esc(inisial(b.me.nama)) + '</div><span class="nama-user" style="font-weight:600">' + esc(b.me.nama) + '</span></div></header><main id="isi"></main></div></div><nav class="navbawah" id="navbawah"></nav>';
    App.gambarMenu();
    $('#burger').addEventListener('click', function () { $('#sisi').classList.toggle('buka'); });
    $('#peranBtn').addEventListener('click', App.menuPeran);
    $('#sinkChip').addEventListener('click', function () {
      if (!Sesi.is('ADMIN')) return UI.toast(b.sinkron.gagal || 'Sinkron Buku Induk terakhir: ' + tgl(b.sinkron.terakhir, true), 'info');
      UI.konfirmasi('Sinkron sekarang', 'Tarik perubahan data santri, kamar, dan wali dari Buku Induk sekarang?', 'Sinkron').then(function (ya) {
        if (ya) T('sinkron.sekarang', {}).then(function (h) { UI.toast(h.pesan, h.ok ? 'ok' : 'gagal'); Data.setelahTulis(); Router.muatUlang(); }).catch(UI.galat);
      });
    });
    window.onhashchange = function () { Router.tampilkan(); };
    App.pasangNiat(); App.polling();
    Data.prefetch(App.menu.slice(0, 5).reduce(function (a, m) { var d = Halaman[m]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
    if (b.me.darurat) setTimeout(function () { UI.toast('Anda masuk dengan akses darurat. Segera isi GOOGLE_CLIENT_ID dan ganti sandi darurat di Pengaturan.', 'tunggu'); }, 600);
  },
  gambarMenu: function () {
    var b = Sesi.boot, grup = '', html = '<div class="merek"><div class="logo">' + ikon('masjid') + '</div><div><b>SITARA</b><small>' + esc(b.lembaga.nama) + '</small></div></div>';
    App.menu = b.menu;
    MENU_DEF.forEach(function (m) {
      if (!App.boleh(m.id)) return;
      if (m.grup !== grup) { grup = m.grup; html += '<div class="grup">' + esc(grup) + '</div>'; }
      var bd = m.badge && b.badge[m.badge];
      html += '<a href="#/' + m.id + '" data-menu="' + m.id + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span>' + (bd ? '<span class="badge">' + bd + '</span>' : '') + '</a>';
    });
    html += '<div class="bawah"><a href="#" id="keluar">' + ikon('keluar') + '<span>Keluar</span></a></div>';
    $('#sisi').innerHTML = html;
    var LBL = { dashboard: 'Beranda', pembayaran: 'Bayar', santri: 'Santri', kas: 'Kas', tindakan: 'Tindakan', tagihan: 'Tagihan', usaha: 'Usaha', bukukas: 'Buku kas', uangsaku: 'Saku' };
    var IK = { dashboard: 'rumah' }, pilih = ['dashboard', 'pembayaran', 'santri', 'kas', 'usaha', 'tindakan', 'tagihan', 'bukukas'].filter(function (id) { return App.boleh(id); }).slice(0, 3);
    $('#navbawah').innerHTML = pilih.map(function (id) { var m = MENU_DEF.filter(function (x) { return x.id === id; })[0]; var bd = m.badge && b.badge[m.badge];
        return '<a href="#/' + id + '" data-menu="' + id + '">' + ikon(IK[id] || m.ikon) + (bd ? '<span class="bd-nav">' + bd + '</span>' : '') + '<span>' + esc(LBL[id] || m.label) + '</span></a>'; }).join('') +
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
        '<button type="button" class="item-hp klik" data-ak="semua" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--garis-2)">' + UI.itemHp({ ikon: 'gembok', judul: 'Keluar dari perangkat lain', sub: 'Akhiri sesi di HP/laptop lain', panah: true }) + '</button>' +
        '<button type="button" class="item-hp klik" data-ak="keluar" style="width:100%;text-align:left;background:none;border:0">' + UI.itemHp({ ikon: 'keluar', ikonWarna: 'merah', judul: 'Keluar', sub: 'Keluar dari SITARA di HP ini' }) + '</button></div>' +
        '<p style="color:var(--teks-2);font-size:12px;text-align:center;margin:4px 0 0">SITARA v' + esc(Sesi.boot.versi || '') + ' · ' + esc(Sesi.boot.lembaga.nama) + '</p>',
      siap: function (el, tutup) {
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-ak]'); if (!b) return; var k = b.dataset.ak; tutup();
          if (k === 'peran') App.menuPeran();
          else if (k === 'menu') $('#sisi').classList.add('buka');
          else if (k === 'semua') T('auth.keluarSemua', {}).then(function (h) { UI.toast(h.pesan); Sesi.hapus(); location.reload(); }).catch(UI.galat);
          else UI.konfirmasi('Keluar', 'Keluar dari SITARA di perangkat ini?', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); location.hash = ''; location.reload(); } });
        });
      } });
    return m;
  },
  menuPeran: function () {
    var daftar = Sesi.boot.me.peranList;
    UI.modal({ judul: 'Ganti Peran Aktif', sub: daftar.length > 1 ? 'Menu dan data mengikuti peran yang dipilih.' : 'Akun Anda hanya memiliki satu peran.', ok: 'Ganti',
      isi: daftar.map(function (r, i) { var aktif = r.peran === Sesi.boot.me.peran && (r.konteks || '') === (Sesi.me.konteks || ''); return '<label class="kartu" style="display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer;' + (aktif ? 'border-color:var(--hijau);background:var(--hijau-muda)' : '') + '"><input type="radio" name="pr" value="' + i + '"' + (aktif ? ' checked' : '') + '><b>' + esc(r.label) + '</b></label>'; }).join('') +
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
