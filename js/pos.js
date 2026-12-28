/* SITARA — Layar Pos gerbang (F8, F24, F25).
 * Santri dikenali dari kartu RFID atau QR NISN miliknya (tanpa kartu izin) → Catat KELUAR / KEMBALI.
 * Ketik nama hanya cadangan bila kartu santri tertinggal atau rusak.
 * Tab: Pindai · Di luar (terlambat di atas) · Sambangan. Tombol besar, bisa satu tangan di tablet.
 * Catatan: layar pos membutuhkan internet (mode offline pos belum tersedia).
 */
var Pos = {
  DV: 'sitara_pos_dv' + (window.SITARA_AKHIRAN || ''), RIW: 'sitara_pos_riw' + (window.SITARA_AKHIRAN || ''), tab: 'pindai', hasil: null, boot: null, tunda: null,
  /* v2.0.47.3: riwayat pindai di perangkat ini (sesi tab), agar petugas bisa memeriksa ulang siapa yang baru dicatat */
  riw: function () { try { return JSON.parse(sessionStorage.getItem(this.RIW) || '[]'); } catch (e) { return []; } },
  catatRiw: function (nama, aksi, tanda) {
    var d = this.riw(); d.unshift({ jam: jamSaja(sekarangPos()), nama: nama || '-', aksi: aksi, tanda: tanda || '' });
    try { sessionStorage.setItem(this.RIW, JSON.stringify(d.slice(0, 12))); } catch (e) { } this.gambarRiw();
  },
  gambarRiw: function () {
    var el = $('#pRiw'); if (!el) return; var d = this.riw(), lbl = { keluar: 'Keluar', kembali: 'Kembali', sambangan: 'Sambangan' }, ik = { keluar: 'keluar', kembali: 'rumah', sambangan: 'sambangan' };
    el.innerHTML = '<div class="kartu-kepala"><h3>Baru dicatat di perangkat ini</h3></div>' + (d.length ? '<div class="pos-riw">' + d.slice(0, 8).map(function (x) {
      return '<div class="pos-riw-i ' + esc(x.aksi) + (x.tanda ? ' telat' : '') + '"><span class="ik-r">' + ikon(ik[x.aksi] || 'centang', 'k') + '</span><b>' + esc(x.nama) + '</b><small>' + esc(lbl[x.aksi] || x.aksi) + (x.tanda ? ' · ' + esc(x.tanda) : '') + '</small><time>' + esc(x.jam) + '</time></div>';
    }).join('') + '</div>' : '<p class="pos-riw-kosong">Belum ada catatan sejak layar ini dibuka.</p>');
  },
  htmlRingkas: function () {
    var h = (this.boot && this.boot.hitung) || {}, ub = function (t, lbl, n, kelas, ik) { return '<button type="button" class="pos-ub ' + kelas + '" data-t="' + t + '"><span class="pos-ub-ik">' + ikon(ik) + '</span><span><small>' + lbl + '</small><b>' + (n == null ? '–' : n) + '</b></span></button>'; };
    return ub('luar', 'Santri di luar', h.luar, '', 'perizinan') + ub('luar', 'Terlambat kembali', h.terlambat, h.terlambat ? 'merah' : '', 'jam') + ub('sambang', 'Sambangan hari ini', h.sambangan, 'emas', 'sambangan');
  },
  /* Selesai mencatat: kartu hijau besar, lalu kembali siap memindai otomatis dalam 5 detik */
  selesaiCatat: function (pesan, tunggu) {
    var el = $('#pHasil'), self = this; if (!el) return; clearInterval(this.tunda);
    var n = 5; el.innerHTML = '<div class="kartu pos-selesai ' + (tunggu ? 'tunggu' : 'ok') + '"><div class="pos-ikon">' + ikon(tunggu ? 'jam' : 'centang') + '</div><b>' + esc(pesan) + '</b><span>Siap memindai berikutnya dalam <i id="pHitung">' + n + '</i> detik</span><button class="btn hantu" type="button" data-aksi="ulang">Pindai sekarang</button></div>';
    el.onclick = function (e) { if (e.target.closest('[data-aksi="ulang"]')) { clearInterval(self.tunda); self.siap(); } };
    this.tunda = setInterval(function () { n--; var h = $('#pHitung'); if (!h) return clearInterval(self.tunda); if (n <= 0) { clearInterval(self.tunda); self.siap(); } else h.textContent = n; }, 1000);
    var i = $('#pKode'); if (i) i.focus();
  },
  siap: function () { this.hasil = null; var el = $('#pHasil'); if (el) { el.onclick = null; el.innerHTML = this.htmlKosong(); } var i = $('#pKode'); if (i) i.focus(); },
  dv: function () { try { return JSON.parse(localStorage.getItem(this.DV) || '{}'); } catch (e) { return {}; } },
  mulai: function () {
    window.addEventListener('online', function () { Pos.status(); });
    window.addEventListener('offline', function () { Pos.status(); });
    if (Sesi.muat() && Sesi.me && Sesi.me.peran === 'POS') return this.layarUtama();
    this.layarLogin();
  },

  /* ---------- Login + perangkat ---------- */
  layarLogin: function () {
    API.hangatkan('pos');
    var dv = this.dv();
    document.body.innerHTML = '<div id="progres"></div><div class="login login-kasir"><div class="login-kiri"><div class="logo-blok"><div class="logo">' + ikon('perizinan', 'b') + '</div><div><b>Pondok Pesantren An-Nur</b><div style="opacity:.75;font-size:13px">Tebing Suluh</div></div></div>' +
      '<div><span class="chip-emas">Pos Gerbang</span><h1>SITARA Pos</h1><p>Validasi izin keluar dan pulang santri dengan kartu RFID atau QR NISN santri, serta catat sambangan wali.</p></div><div class="hak-cipta" style="opacity:.6;font-size:13px">' + (dv.nama ? 'Perangkat: ' + esc(dv.nama) : 'Perangkat belum terdaftar') + '</div>' +
      '<div class="hero-login-hp"><div class="logo-hp">' + ikon('perizinan') + '</div><b>SITARA Pos</b><small>' + esc(dv.nama || 'Perangkat belum terdaftar') + '</small></div></div>' +
      '<div class="login-kanan"><div class="kartu-login"><h2>Masuk Petugas Pos</h2><p class="sub">Masuk dengan akun Google yang didaftarkan Admin sebagai petugas pos.</p>' +
      '<div class="grid"><div class="f" id="fDv"' + (dv.id ? ' hidden' : '') + '><label>Nama perangkat <span class="wajib">*</span></label><input class="in" name="nama_perangkat" placeholder="mis. Tablet Pos Gerbang Putra"><small style="color:var(--teks-2)">Perangkat ini didaftarkan sekali dan bisa dicabut Admin.</small></div>' +
      '<div id="gbtn" class="gbtn"></div><button type="button" class="btn penuh" id="dvLanjut" hidden>Lanjutkan</button><div id="lgPesan"></div></div>' +
      Instal.tombol('Pos', 'dua penuh mt') + '<div class="atau">atau</div><a class="btn hantu penuh" href="./">' + ikon('kiri', 'k') + ' Kembali ke portal pengurus</a></div></div></div>';
    GoogleMasuk.perangkat({ peran: 'POS', kunci: Pos.DV, dv: function () { return Pos.dv(); }, masuk: function () { Pos.layarUtama(); } });
  },

  /* ---------- Kerangka ---------- */
  layarUtama: function () {
    var dv = this.dv();
    document.body.innerHTML = '<div id="progres"></div><div class="kasir-app pos-app"><div class="kasir-atas"><div class="logo">' + ikon('perizinan') + '</div><div><b>Pos Gerbang</b><small>' + esc(Sesi.me.nama) + ' · ' + esc(dv.nama || 'Perangkat') + '</small></div>' +
      '<div class="kanan"><div class="status-koneksi" id="pStatus"></div>' + (Instal.terpasang() ? '' : '<button class="btn ikon instal-app" data-instal="Pos" title="Pasang aplikasi" aria-label="Pasang aplikasi">' + ikon('unduh') + '</button>') + '<button class="btn ikon" id="pKeluar" title="Keluar" aria-label="Keluar">' + ikon('keluar') + '</button></div></div>' +
      '<nav class="pos-tab" id="pTab" aria-label="Menu pos"><button data-t="pindai">' + ikon('rfid') + '<span>Pindai</span></button><button data-t="luar">' + ikon('perizinan') + '<span>Di luar</span><i id="bLuar"></i></button><button data-t="sambang">' + ikon('sambangan') + '<span>Sambangan</span><i id="bSb"></i></button></nav>' +
      '<main class="pos-isi" id="pIsi"></main></div>';
    $('#pKeluar').addEventListener('click', function () { UI.konfirmasi('Keluar', 'Keluar dari akun pos di perangkat ini?', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); Pos.layarLogin(); } }); });
    $('#pTab').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) Pos.ke(b.dataset.t); });
    var self = this;
    document.addEventListener('keydown', function (e) {                   // pembaca RFID USB mengetik ke kolom pindai walau fokus hilang
      if (self.tab !== 'pindai' || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
      if (document.querySelector('.latar')) return;
      var i = $('#pKode'); if (i) i.focus();
    }, true);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { self.segarkan(); if (self.tab !== 'pindai') self.ke(self.tab); } else Pindai.henti(); });
    setInterval(function () { self.segarkan(); }, 60000);
    this.status(); this.segarkan(); this.ke('pindai');
  },
  status: function () { var el = $('#pStatus'); if (!el) return; var on = navigator.onLine; el.className = 'status-koneksi' + (on ? '' : ' off'); el.innerHTML = '<span class="on">' + (on ? 'Online' : 'Offline') + '</span><span>' + (on ? jamSaja(sekarangPos()) : 'Butuh internet') + '</span>'; },
  segarkan: function () {
    var self = this;
    return API.panggil('pos.boot', {}, { diam: true }).then(function (b) {
      self.boot = b; self.status();
      var l = $('#bLuar'), s = $('#bSb');
      if (l) { l.textContent = b.hitung.luar || ''; l.className = b.hitung.terlambat ? 'merah' : ''; }
      if (s) s.textContent = b.hitung.sambangan || '';
      var rk = $('#pRingkas'); if (rk) rk.innerHTML = self.htmlRingkas();
    }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') return; self.status(); });
  },
  ke: function (t) {
    this.tab = t; Pindai.henti(); clearInterval(this.tunda);
    $$('#pTab [data-t]').forEach(function (b) { b.classList.toggle('aktif', b.dataset.t === t); b.setAttribute('aria-current', b.dataset.t === t ? 'page' : 'false'); });
    if (t === 'pindai') this.gambarPindai(); else if (t === 'luar') this.gambarLuar(); else this.gambarSambang();
  },

  /* ---------- Tab Pindai ---------- */
  gambarPindai: function () {
    var isi = $('#pIsi'), self = this;
    isi.innerHTML = '<div class="pos-ringkas" id="pRingkas">' + this.htmlRingkas() + '</div><div class="pos-grid"><div class="pos-kiri"><section class="kartu p pos-pindai"><h2>Kenali santri</h2><p class="sub">Tempel kartu RFID atau pindai QR NISN. Kartu tertinggal? Ketik namanya.</p>' +
      '<form id="fKode" class="pos-cari"><div class="input-ik">' + ikon('cari') + '<input class="in" id="pKode" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Tempel kartu RFID santri"></div><button class="btn">Cari</button></form>' +
      '<button class="btn dua penuh pos-kam-b" id="pKam" type="button">' + ikon('kamera', 'k') + ' Pindai QR NISN santri</button><div class="pos-kam" id="pKamBox" hidden><video id="pVid" playsinline muted></video><button class="btn dua kecil" type="button" id="pKamTutup">Tutup kamera</button></div></section><section class="kartu pos-riw-k" id="pRiw"></section></div>' +
      '<section id="pHasil" class="pos-hasil">' + this.htmlKosong() + '</section></div>';
    this.gambarRiw();
    $('#pRingkas').addEventListener('click', function (e) { var b = e.target.closest('[data-t]'); if (b) self.ke(b.dataset.t); });
    var inp = $('#pKode');
    if (UI.hp()) { inp.setAttribute('inputmode', 'none'); inp.addEventListener('pointerdown', function () { if (inp.getAttribute('inputmode') === 'none') { inp.setAttribute('inputmode', 'search'); inp.blur(); setTimeout(function () { inp.focus(); }, 0); } }); }
    setTimeout(function () { inp.focus({ preventScroll: true }); }, 60);
    $('#fKode').addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (v) self.cari(v); });
    $('#pKam').addEventListener('click', function () {
      $('#pKamBox').hidden = false; $('#pKam').hidden = true;
      Pindai.mulai($('#pVid'), function (teks) { $('#pKamBox').hidden = true; $('#pKam').hidden = false; self.cari(teks); }).catch(function (er) { $('#pKamBox').hidden = true; $('#pKam').hidden = false; UI.galat(er); });
    });
    $('#pKamTutup').addEventListener('click', function () { Pindai.henti(); $('#pKamBox').hidden = true; $('#pKam').hidden = false; inp.focus(); });
    if (this.hasil) this.tampilHasil(this.hasil);
  },
  htmlKosong: function () { return '<div class="kartu pos-tunggu"><div class="pos-siap">' + ikon('rfid') + '</div><b>Siap memindai</b><span>Tempel kartu santri di pembaca, atau pindai QR NISN dengan kamera. Hasil pemeriksaan izin tampil di sini.</span></div>'; },
  cari: function (kode) {
    var self = this, el = $('#pHasil'), inp = $('#pKode');
    if (el) el.innerHTML = '<div class="kartu p">' + UI.sk(28, '60%') + UI.sk(16, '40%') + UI.sk(90) + '</div>';
    API.panggil('pos.cari', { kode: kode }).then(function (r) {
      if (inp) inp.value = '';
      if (r.pilihan) return self.tampilPilihan(r.pilihan, kode);
      self.hasil = r;
      if (r.dari === 'mahram') self.tampilMahram(r); else self.tampilHasil(r);
      if (UI.hp() && el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (navigator.vibrate) navigator.vibrate(r.nada === 'ok' ? 40 : [80, 60, 80]);
    }).catch(function (er) {
      if (inp) { inp.value = ''; inp.focus(); }
      if (el) el.innerHTML = '<div class="kartu p pos-status gagal"><div class="pos-ikon">' + ikon('blokir') + '</div><b>' + esc(er.message) + '</b><span>Coba tempel ulang atau ketik nama.</span></div>';
    });
  },
  tampilPilihan: function (daftar, q) {
    var el = $('#pHasil'), self = this; if (!el) return;
    el.innerHTML = '<div class="kartu"><div class="kartu-kepala"><h3>' + (daftar.length ? 'Pilih santri' : 'Tidak ditemukan') + '</h3><small>“' + esc(q) + '”</small></div>' +
      (daftar.length ? '<div class="daftar-hp">' + daftar.map(function (s) { return '<button class="item-hp" data-id="' + esc(s.id) + '">' + UI.itemHp({ av: inisial(s.nama), judul: s.nama, sub: [s.kelas, s.kamar].filter(Boolean).join(' · '), pil: s.izin ? '<span class="pil info">' + esc(s.izin) + '</span>' : '', panah: true }) + '</button>'; }).join('') + '</div>'
        : UI.kosong('Tidak ada santri MUKIM dengan nama itu', 'Periksa ejaan, atau tempel kartu.', 'cari')) + '</div>';
    el.addEventListener('click', function h(e) {
      var b = e.target.closest('[data-id]'); if (!b) return; el.removeEventListener('click', h);
      API.panggil('pos.santri', { id: b.dataset.id }).then(function (r) { self.hasil = r; self.tampilHasil(r); }).catch(UI.galat);
    });
  },
  tampilHasil: function (r) {
    var el = $('#pHasil'), self = this; if (!el) return;
    var s = r.santri, iz = r.izin, ik = { ok: 'centang', gagal: 'blokir', tunggu: 'jam', info: 'info' }[r.nada] || 'info';
    var baris = function (l, v) { return v ? '<div><span>' + esc(l) + '</span><b>' + esc(v) + '</b></div>' : ''; };
    clearInterval(this.tunda);
    var sub = iz ? (r.aksi === 'keluar' ? 'Kembali paling lambat ' + waktuIzin(iz.rencana_kembali) : r.aksi === 'kembali' ? (iz.status === 'terlambat' ? 'Lewat batas ' + waktuIzin(iz.rencana_kembali) : 'Batas kembali ' + waktuIzin(iz.rencana_kembali)) : '') : '';
    el.innerHTML = '<div class="kartu pos-kartu"><div class="pos-status besar ' + esc(r.nada) + '"><div class="pos-ikon">' + ikon(ik) + '</div><div><b>' + esc(r.pesan) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>' +
      '<div class="pos-santri"><div class="avatar besar">' + esc(inisial(s.nama)) + '</div><div><b>' + esc(s.nama) + '</b><span>' + esc([s.kelas, s.unit, s.kamar].filter(Boolean).join(' · ')) + '</span></div></div>' +
      (iz ? '<div class="pos-izin">' + baris('Jenis', iz.jenis === 'pulang' ? 'Izin pulang' : 'Izin keluar') + baris('Keluar', iz.jenis === 'keluar' ? 'Hari ini' : tgl(iz.tgl_keluar)) +
        baris('Kembali paling lambat', waktuIzin(iz.rencana_kembali)) + baris('Penjemput', iz.penjemput) + baris('Tujuan', iz.tujuan) + baris('Alasan', iz.alasan) + (iz.keluar_pos ? baris('Keluar pos', waktuIzin(iz.keluar_pos)) : '') + '</div>' : '') +
      (r.mahram && r.mahram.length ? '<div class="pos-mh-daftar"><span>' + ikon('kartu', 'k') + ' Mahram terdaftar:</span> ' + r.mahram.map(function (m) { return '<b>' + esc(m.nama) + '</b> <small>(' + esc(m.hubungan) + ')</small>'; }).join(', ') + '</div>' : '') +
      '<div class="pos-aksi">' + (r.aksi === 'keluar' ? '<button class="btn pos-besar" data-aksi="keluar">' + ikon('keluar', 'k') + ' Catat KELUAR</button>' : r.aksi === 'kembali' ? '<button class="btn pos-besar ' + (iz && iz.status === 'terlambat' ? 'bahaya-isi' : '') + '" data-aksi="kembali">' + ikon('rumah', 'k') + ' Catat KEMBALI</button>' : '') +
      '<button class="btn dua" data-aksi="sambang">' + ikon('sambangan', 'k') + ' Catat sambangan</button><button class="btn hantu" data-aksi="ulang">Pindai santri lain</button></div></div>';
    el.onclick = function (e) {
      var b = e.target.closest('[data-aksi]'); if (!b) return; var a = b.dataset.aksi;
      if (a === 'ulang') { self.siap(); return; }
      if (a === 'sambang') { self.sambangUntuk = s; self.ke('sambang'); return; }
      UI.tombolSibuk(b, API.panggil(a === 'keluar' ? 'pos.keluar' : 'pos.kembali', { id: iz.id }).then(function (x) {
        self.hasil = null; self.segarkan(); if (!x.dup) self.catatRiw(s.nama, a, x.terlambat ? 'terlambat' : '');
        if (navigator.vibrate) navigator.vibrate(x.terlambat ? [80, 60, 80] : 40);
        self.selesaiCatat(x.pesan, x.terlambat);
      })).catch(UI.galat);
    };
  },

  /* ---------- Kartu mahram dipindai (v2.0.24): cocokkan wajah, lalu catat sambangan / penjemputan ---------- */
  tampilMahram: function (r) {
    var el = $('#pHasil'), self = this; if (!el) return;
    var m = r.mahram || {}, ik = r.nada === 'ok' ? 'centang' : 'blokir';
    var foto = m.foto ? '<img src="' + m.foto + '" alt="Foto ' + esc(m.nama) + '">' : '<span>' + esc(inisial(m.nama || '?')) + '</span>';
    el.innerHTML = '<div class="kartu pos-kartu pos-mh"><div class="pos-mh-kepala"><div class="pos-mh-foto">' + foto + '</div><div class="pos-mh-id"><small>KARTU MAHRAM</small><b>' + esc(m.nama || '-') + '</b><span class="pil emas">' + esc(m.hubungan || '') + '</span>' +
        (m.no_hp ? '<span class="sub">' + esc(m.no_hp) + '</span>' : '') + '<span class="sub mono">' + esc(m.kode || '') + (m.berlaku_sampai ? ' · s.d. ' + esc(tgl(m.berlaku_sampai)) : '') + '</span></div></div>' +
      '<div class="pos-status ' + esc(r.nada) + '"><div class="pos-ikon">' + ikon(ik) + '</div><b>' + esc(r.pesan) + '</b></div>' +
      (r.santri.length ? '<div class="pos-mh-santri">' + r.santri.map(function (s) {
        var iz = s.izin;
        return '<div class="pos-mh-s"><div class="pos-mh-s-atas"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div><b>' + esc(s.nama) + '</b><small>' + esc([s.kelas, s.unit, s.kamar].filter(Boolean).join(' · ')) + '</small></div></div>' +
          '<div class="pos-mh-s-st ' + esc(s.nada) + '">' + ikon(s.nada === 'ok' ? 'centang' : s.nada === 'tunggu' ? 'jam' : s.nada === 'gagal' ? 'blokir' : 'info', 'k') + ' ' + esc(s.pesan) + (iz && iz.penjemput ? ' · penjemput: ' + esc(iz.penjemput) : '') + '</div>' +
          '<div class="pos-mh-s-aksi">' + (s.aksi === 'keluar' ? '<button class="btn" data-mh-keluar="' + esc(iz.id) + '">' + ikon('keluar', 'k') + ' Dijemput · catat KELUAR</button>' : '') +
          '<button class="btn dua" data-mh-sambang="' + esc(s.id) + '">' + ikon('sambangan', 'k') + ' Catat sambangan</button></div></div>';
      }).join('') + '</div>' : '') +
      '<div class="pos-aksi"><button class="btn hantu" data-aksi="ulang">Pindai lagi</button></div></div>';
    var selesai = function (x, nama, aksi) {
      self.hasil = null; self.segarkan(); if (!x.dup) self.catatRiw(nama, aksi, x.di_luar_jadwal ? 'di luar jadwal' : '');
      self.selesaiCatat(x.pesan, x.terlambat || x.di_luar_jadwal);
    };
    var namaS = function (id) { var x = (r.santri || []).filter(function (s) { return s.id === id; })[0]; return x ? x.nama : ''; };
    var namaIz = function (idIz) { var x = (r.santri || []).filter(function (s) { return s.izin && s.izin.id === idIz; })[0]; return x ? x.nama : ''; };
    el.onclick = function (e) {
      var b;
      if ((b = e.target.closest('[data-aksi="ulang"]'))) { self.siap(); return; }
      if ((b = e.target.closest('[data-mh-keluar]'))) { var iz1 = b.dataset.mhKeluar; return UI.tombolSibuk(b, API.panggil('pos.keluar', { id: iz1, id_mahram: m.id }).then(function (x) { selesai(x, namaIz(iz1), 'keluar'); })).catch(UI.galat); }
      if ((b = e.target.closest('[data-mh-sambang]'))) { var id1 = b.dataset.mhSambang; return UI.tombolSibuk(b, API.panggil('pos.sambangan.catat', { id_orang: id1, id_mahram: m.id }).then(function (x) { selesai(x, namaS(id1), 'sambangan'); })).catch(UI.galat); }
    };
  },

  /* ---------- Tab Di luar ---------- */
  gambarLuar: function () {
    var isi = $('#pIsi'), self = this;
    isi.innerHTML = '<div class="kartu">' + UI.sk(60) + UI.sk(60) + '</div>';
    API.panggil('pos.diluar', {}).then(function (rows) {
      if (self.tab !== 'luar') return;
      var telat = rows.filter(function (r) { return r.status === 'terlambat'; }).length;
      var bl = $('#bLuar'); if (bl) { bl.textContent = rows.length || ''; bl.className = telat ? 'merah' : ''; }
      isi.innerHTML = '<div class="kepala-pos"><h2>Santri di luar <span class="pil info">' + rows.length + '</span>' + (telat ? ' <span class="pil gagal">' + telat + ' terlambat</span>' : '') + '</h2><button class="btn dua kecil" id="pSegar">' + ikon('segar', 'k') + ' Segarkan</button></div>' +
        (rows.length ? [['Terlambat kembali', rows.filter(function (r) { return r.status === 'terlambat'; }), 'merah'], ['Masih dalam waktu izin', rows.filter(function (r) { return r.status !== 'terlambat'; }), '']].map(function (g) {
          if (!g[1].length) return '';
          return '<div class="kartu mb pos-luar' + (g[2] ? ' telat' : '') + '"><div class="kartu-kepala"><h3>' + g[0] + ' <span class="pil ' + (g[2] ? 'gagal' : 'abu') + '">' + g[1].length + '</span></h3></div><div class="daftar-hp">' + g[1].map(function (r) {
            var d = sisaIzin(r.rencana_kembali);
            return '<button class="item-hp" data-id="' + esc(r.id_orang) + '">' + UI.itemHp({ ikon: r.jenis === 'pulang' ? 'rumah' : 'perizinan', ikonWarna: r.status === 'terlambat' ? 'merah' : '', judul: r.santri,
              pil: d ? '<span class="pil ' + (d.lewat ? 'gagal' : d.menit < 60 ? 'tunggu' : 'abu') + '">' + esc(d.teks) + '</span>' : '',
              sub: (r.jenis === 'pulang' ? 'Pulang' : 'Keluar') + ' · ' + r.kamar + ' · batas ' + waktuIzin(r.rencana_kembali), panah: true }) + '</button>';
          }).join('') + '</div></div>';
        }).join('') : '<div class="kartu">' + UI.kosong('Semua santri di dalam pondok', '', 'centang') + '</div>');
      $('#pSegar').addEventListener('click', function () { self.gambarLuar(); self.segarkan(); });
      isi.onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; API.panggil('pos.santri', { id: b.dataset.id }).then(function (r) { self.hasil = r; self.ke('pindai'); }).catch(UI.galat); };
    }).catch(UI.galat);
  },

  /* ---------- Tab Sambangan ---------- */
  gambarSambang: function () {
    var isi = $('#pIsi'), self = this, s = this.sambangUntuk, jadwal = this.boot && this.boot.jadwal;
    isi.onclick = null;
    isi.innerHTML = '<div class="pos-grid"><section class="kartu p"><h2>Catat kunjungan</h2>' + (jadwal ? '<p class="sub">Jadwal sambangan: <b>' + esc(jadwal) + '</b>. Di luar jadwal tetap bisa dicatat dan ditandai.</p>' : '') +
      '<form id="fSb" class="grid"><div class="f"><label>Santri yang dikunjungi</label><div id="sbSantri">' + (s ? this.htmlSantriSb(s) : '<div class="input-ik">' + ikon('cari') + '<input class="in" id="sbCari" placeholder="Ketik nama santri, lalu Enter" autocomplete="off"></div><div id="sbPilih"></div>') + '</div></div>' +
      '<div class="f"><label for="sbNama">Nama pengunjung</label><input class="in" id="sbNama" name="nama_pengunjung" maxlength="80" required></div>' +
      '<div class="f"><label>Hubungan</label><div class="kr-alasan">' + ['Ayah', 'Ibu', 'Kakak', 'Paman/Bibi', 'Kakek/Nenek', 'Lainnya'].map(function (h, i) { return '<label class="kr-pil"><input type="radio" name="hubungan" value="' + h + '"' + (i === 0 ? ' checked' : '') + '><span>' + h + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="grid g2 iz-g2"><div class="f"><label for="sbHp">No. HP</label><input class="in" id="sbHp" name="no_hp" inputmode="tel" maxlength="20" placeholder="opsional"></div><div class="f"><label for="sbCat">Catatan</label><input class="in" id="sbCat" name="catatan" maxlength="200" placeholder="mis. membawa makanan"></div></div>' +
      '<button class="btn pos-besar" id="sbSimpan">' + ikon('simpan', 'k') + ' Catat datang</button></form></section>' +
      '<section class="kartu"><div class="kartu-kepala"><h3>Kunjungan hari ini</h3><button class="btn dua kecil" id="sbSegar">' + ikon('segar', 'k') + '</button></div><div id="sbDaftar">' + UI.sk(56) + '</div></section></div>';
    var pilihSantri = function (x) { self.sambangUntuk = x; $('#sbSantri').innerHTML = self.htmlSantriSb(x); pasangGanti(); $('#sbNama').focus(); };
    var pasangGanti = function () { var g = $('#sbGanti'); if (g) g.addEventListener('click', function () { self.sambangUntuk = null; self.gambarSambang(); }); };
    pasangGanti();
    var c = $('#sbCari');
    if (c) { setTimeout(function () { c.focus(); }, 50); c.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return; e.preventDefault(); var q = c.value.trim(); if (!q) return;
      API.panggil('pos.cari', { kode: q }).then(function (r) {
        if (r.santri) return pilihSantri(r.santri);
        $('#sbPilih').innerHTML = r.pilihan.length ? '<div class="daftar-hp sb-pilih">' + r.pilihan.map(function (x) { return '<button type="button" class="item-hp" data-sid="' + esc(x.id) + '" data-n="' + esc(x.nama) + '" data-k="' + esc(x.kamar || '') + '">' + UI.itemHp({ av: inisial(x.nama), judul: x.nama, sub: [x.kelas, x.kamar].filter(Boolean).join(' · ') }) + '</button>'; }).join('') + '</div>' : '<p class="sub">Tidak ditemukan.</p>';
      }).catch(UI.galat);
    }); }
    $('#fSb').addEventListener('click', function (e) { var b = e.target.closest('[data-sid]'); if (b) pilihSantri({ id: b.dataset.sid, nama: b.dataset.n, kamar: b.dataset.k }); });
    $('#fSb').addEventListener('submit', function (e) {
      e.preventDefault(); var f = UI.form($('#fSb'));
      if (!self.sambangUntuk) return UI.toast('Pilih santri yang dikunjungi.', 'gagal');
      if (!String(f.nama_pengunjung || '').trim()) return UI.toast('Isi nama pengunjung.', 'gagal');
      UI.tombolSibuk($('#sbSimpan'), API.panggil('pos.sambangan.catat', { id_orang: self.sambangUntuk.id, nama_pengunjung: f.nama_pengunjung, hubungan: f.hubungan, no_hp: f.no_hp, catatan: f.catatan }).then(function (r) {
        UI.toast(r.pesan, r.di_luar_jadwal ? 'tunggu' : 'ok'); self.catatRiw(self.sambangUntuk.nama, 'sambangan', r.di_luar_jadwal ? 'di luar jadwal' : ''); self.sambangUntuk = null; self.segarkan(); self.gambarSambang();
      })).catch(UI.galat);
    });
    $('#sbSegar').addEventListener('click', function () { self.daftarSambang(); });
    this.daftarSambang();
  },
  htmlSantriSb: function (s) { return '<div class="sb-terpilih"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div><b>' + esc(s.nama) + '</b><small>' + esc(s.kamar || '') + '</small></div><button type="button" class="btn hantu kecil" id="sbGanti">Ganti</button></div>'; },
  daftarSambang: function () {
    var el = $('#sbDaftar'), self = this; if (!el) return;
    API.panggil('pos.sambangan.list', {}).then(function (rows) {
      if (!$('#sbDaftar')) return;
      el.innerHTML = rows.length ? '<div class="daftar-hp">' + rows.map(function (k) {
        return '<div class="item-hp">' + UI.itemHp({ ikon: 'sambangan', ikonWarna: k.di_luar_jadwal ? 'emas' : '', judul: k.santri, pil: k.di_luar_jadwal ? '<span class="pil tunggu">Di luar jadwal</span>' : '',
          sub: k.nama_pengunjung + (k.hubungan ? ' (' + k.hubungan + ')' : '') + ' · datang ' + jamSaja(k.jam_datang) + (k.jam_pulang ? ', pulang ' + jamSaja(k.jam_pulang) : '') }) +
          (k.jam_pulang ? '' : '<button class="btn dua kecil" data-pulang="' + esc(k.id) + '">Pulang</button>') + '</div>';
      }).join('') + '</div>' : UI.kosong('Belum ada kunjungan hari ini', '', 'sambangan');
      el.onclick = function (e) { var b = e.target.closest('[data-pulang]'); if (!b) return; UI.tombolSibuk(b, API.panggil('pos.sambangan.pulang', { id: b.dataset.pulang }).then(function (r) { UI.toast(r.pesan); self.daftarSambang(); })).catch(UI.galat); };
    }).catch(UI.galat);
  }
};
/** Sisa waktu / keterlambatan terhadap batas kembali ('YYYY-MM-DD HH:MM' atau dengan T). */
function sisaIzin(rk) {
  rk = String(rk || ''); if (rk.length < 16) return null;
  var t = new Date(rk.slice(0, 10) + 'T' + rk.slice(11, 16) + ':00'); if (isNaN(t)) return null;
  var m = Math.round((t - new Date()) / 60000), a = Math.abs(m), j = Math.floor(a / 60), d = Math.floor(j / 24);
  var teks = d >= 1 ? d + ' hari' + (j % 24 ? ' ' + (j % 24) + ' j' : '') : j ? j + ' j' + (a % 60 ? ' ' + (a % 60) + ' m' : '') : a + ' m';
  return { lewat: m < 0, menit: m, teks: (m < 0 ? 'Terlambat ' : 'Sisa ') + teks };
}
function sekarangPos() { var d = new Date(), p = function (n) { return ('0' + n).slice(-2); }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }

Pos.mulai();
if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
