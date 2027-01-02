/* SITARA — Portal Wali Santri (F10, F26, F27, F30).
 * Satu akun untuk semua anak. Beranda per anak · Tagihan & kuitansi · Uang saku, jajan, PIN, tabungan · Akun & surat bebas.
 * Bayar online menyusul (Tahap 3); pembayaran tunai tetap di loket pondok.
 */
function salamWaktu() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
var Wali = {
  tab: 'beranda', anak: '', d: null, subSaku: 'mutasi', subTagihan: 'belum',
  KUNCI_ANAK: 'sitara_wali_anak' + (window.SITARA_AKHIRAN || ''),
  /** v2.0.69–70: Portal Mahasiswa (mahasiswa.html, CONFIG.APP = 'mhs') memakai kode ini dengan peran MAHASISWA (satu "anak" = dirinya sendiri). Sesi terpisah dari Portal Wali. */
  PORTAL_MHS: (window.CONFIG || {}).APP === 'mhs',
  PERAN: (window.CONFIG || {}).APP === 'mhs' ? 'MAHASISWA' : 'WALI',
  mhs: function () { return this.PORTAL_MHS; },
  nmPortal: function () { return this.mhs() ? 'Portal Mahasiswa' : 'Portal Wali'; },

  mulai: function () {
    var q = location.search.match(/[?&](?:bayar|order_id)=([^&]+)/);
    if (q) { this._cekBayar = decodeURIComponent(q[1]); history.replaceState(null, '', location.pathname + '#/' + (/[?&]bayar=/.test(location.search) ? 'tagihan' : 'tagihan')); }
    if (!this.PORTAL_MHS && (/[?&]m=mhs/.test(location.search) || location.hash === '#mahasiswa')) return location.replace('./mahasiswa.html');   // tautan lama v2.0.69
    if (Sesi.muat() && Sesi.me && Sesi.me.peran === this.PERAN) return Sesi.me.wajibGanti ? this.layarGanti() : this.layarUtama();
    this.layarLogin();
  },

  /* ---------- Masuk: nomor HP + PIN ---------- */
  KUNCI_HP: 'sitara_wali_hp' + (window.SITARA_AKHIRAN || ''),
  layarLogin: function (pesan) {
    if (this.PORTAL_MHS) return this.layarLoginMhs(pesan);
    document.title = 'Portal Wali · SITARA';
    API.hangatkan('wali');
    var hpLalu = ''; try { hpLalu = localStorage.getItem(this.KUNCI_HP) || ''; } catch (e) { }
    var baru = '', kPesan = 'sitara_wali_pesan' + (window.SITARA_AKHIRAN || '');          // dari daftar-wali.html (v2.0.14)
    try { baru = sessionStorage.getItem(kPesan) || ''; sessionStorage.removeItem(kPesan); } catch (e) { }
    if (baru && !pesan) pesan = baru;
    document.body.innerHTML = '<div id="progres"></div><div class="wl-login"><div class="wl-hero"><img src="./img/logo-putih.png" alt=""><b>Portal Wali</b><small>SITARA · Pondok Pesantren An-Nur</small></div>' +
      '<div class="kartu wl-form"><h2>Masuk</h2><p class="sub">Gunakan nomor HP (WhatsApp) yang terdaftar di pondok.</p>' +
      (pesan ? '<div class="alert tunggu">' + ikon('info') + '<div>' + esc(pesan) + '</div></div>' : '') +
      '<form id="wlMasuk" class="grid"><div class="f"><label for="wlHp">Nomor HP</label><div class="input-ik">' + ikon('pesan') + '<input class="in" id="wlHp" name="hp" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xx xxxx xxxx" value="' + esc(hpLalu) + '" required></div></div>' +
      '<div class="f"><label for="wlPin">PIN</label><input class="in pin-masuk" id="wlPin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="••••" required></div>' +
      '<div class="wl-pin-awal">' + ikon('info', 'k') + '<span><b>Pertama kali masuk?</b> PIN awal Anda adalah <b>4 angka terakhir nomor HP</b>. Setelah masuk, Anda diminta membuat PIN baru 6 angka.</span></div>' +
      '<button class="btn penuh besar">Masuk</button></form>' +
      '<p class="wl-bantu">' + ikon('info', 'k') + ' Lupa PIN, nomor HP berganti, atau tidak bisa masuk? Hubungi bagian keuangan pondok untuk reset PIN.</p>' + Instal.tombol('Portal Wali', 'dua penuh') + '</div>' +
      '<a class="wl-tautan" href="./verifikasi.html">' + ikon('qr', 'k') + ' Cek keaslian kuitansi / surat</a><a class="wl-tautan" href="./mahasiswa.html">' + ikon('santri', 'k') + ' Mahasiswa STIQ? Buka Portal Mahasiswa</a></div>';
    var pin = $('#wlPin'); pin.addEventListener('input', function () { pin.value = pin.value.replace(/\D/g, '').slice(0, 6); });
    Q('auth.config', {}, { ttl: 600000 }).then(function (c) {         // v2.0.30: masuk cepat di mode latihan
      if (!c.latihan) return; Latihan.tampil();
      var lt = document.createElement('div'); $('#wlMasuk').parentNode.insertBefore(lt, $('#wlMasuk'));
      Latihan.kotak(lt, c.latihanAkun, 'wali', function () {
        return T('auth.latihan', { peran: 'WALI' }).then(function (r) { Data.hapusSemua(); Sesi.simpan(r.token, Object.assign({}, r.me, { wajibGanti: false })); Wali.layarUtama(); });
      });
    }).catch(function () { });
    if (hpLalu) setTimeout(function () { pin.focus(); }, 60);
    $('#wlMasuk').addEventListener('submit', function (e) {
      e.preventDefault(); var hp = $('#wlHp').value, b = $('button.btn', this);
      UI.tombolSibuk(b, T('auth.wali', { hp: hp, pin: pin.value }).then(function (r) {
        try { localStorage.setItem(Wali.KUNCI_HP, hp.trim()); } catch (x) { }
        Data.hapusSemua(); Sesi.simpan(r.token, Object.assign({}, r.me, { wajibGanti: !!r.wajibGanti }));
        if (r.wajibGanti) Wali.layarGanti(); else Wali.layarUtama();
      })).catch(function (er) { pin.value = ''; UI.galat(er); });
    });
  },

  /* ---------- v2.0.70: Portal Mahasiswa — halaman sendiri (mahasiswa.html) ---------- */
  KUNCI_NIS: 'sitara_mhs_nis' + (window.SITARA_AKHIRAN || ''),
  layarLoginMhs: function (pesan) {
    document.title = 'Portal Mahasiswa · SITARA';
    API.hangatkan('wali');
    var nisLalu = ''; try { nisLalu = localStorage.getItem(this.KUNCI_NIS) || ''; } catch (e) { }
    document.body.innerHTML = '<div id="progres"></div><div class="wl-login"><div class="wl-hero"><img src="./img/logo-putih.png" alt=""><b>Portal Mahasiswa</b><small>SITARA · Pondok Pesantren An-Nur</small></div>' +
      '<div class="kartu wl-form"><h2>Masuk</h2><p class="sub">Untuk mahasiswa STIQ. Gunakan NIS/NIM yang tercatat di pondok.</p>' +
      (pesan ? '<div class="alert tunggu">' + ikon('info') + '<div>' + esc(pesan) + '</div></div>' : '') +
      '<form id="mhMasuk" class="grid"><div class="f"><label for="mhNis">NIS / NIM</label><div class="input-ik">' + ikon('santri') + '<input class="in" id="mhNis" name="nis" autocomplete="username" autocapitalize="characters" placeholder="Nomor induk" value="' + esc(nisLalu) + '" required></div></div>' +
      '<div class="f"><label for="mhPin">PIN</label><input class="in pin-masuk" id="mhPin" name="pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="••••" required></div>' +
      '<div class="wl-pin-awal">' + ikon('info', 'k') + '<span><b>Pertama kali masuk?</b> PIN awal Anda adalah <b>4 angka terakhir NIS/NIM</b>. Setelah masuk, Anda diminta membuat PIN baru 6 angka.</span></div>' +
      '<button class="btn penuh besar">Masuk</button></form>' +
      '<p class="wl-bantu">' + ikon('info', 'k') + ' Lupa PIN atau tidak bisa masuk? Hubungi bagian keuangan pondok untuk reset PIN.</p>' + Instal.tombol('Portal Mahasiswa', 'dua penuh') + '</div>' +
      '<a class="wl-tautan" href="./verifikasi.html">' + ikon('qr', 'k') + ' Cek keaslian kuitansi / surat</a><a class="wl-tautan" href="./wali.html">' + ikon('akunwali', 'k') + ' Orang tua/wali? Buka Portal Wali</a></div>';
    var pin = $('#mhPin'); pin.addEventListener('input', function () { pin.value = pin.value.replace(/\D/g, '').slice(0, 6); });
    if (nisLalu) setTimeout(function () { pin.focus(); }, 60);
    $('#mhMasuk').addEventListener('submit', function (e) {
      e.preventDefault(); var nis = $('#mhNis').value.trim(), b = $('button.btn', this);
      UI.tombolSibuk(b, T('auth.mahasiswa', { nis: nis, pin: pin.value }).then(function (r) {
        try { localStorage.setItem(Wali.KUNCI_NIS, nis); } catch (x) { }
        Data.hapusSemua(); Sesi.simpan(r.token, Object.assign({}, r.me, { wajibGanti: !!r.wajibGanti }));
        if (r.wajibGanti) Wali.layarGanti(); else Wali.layarUtama();
      })).catch(function (er) { pin.value = ''; UI.galat(er); });
    });
  },

  /* ---------- Wajib buat PIN baru (setelah PIN awal / reset) ---------- */
  layarGanti: function () {
    document.body.innerHTML = '<div id="progres"></div><div class="wl-login"><div class="wl-hero"><img src="./img/logo-putih.png" alt=""><b>Buat PIN baru</b><small>Assalamu\'alaikum, ' + esc((Sesi.me && Sesi.me.nama) || '') + '</small></div>' +
      '<div class="kartu wl-form"><p class="sub">PIN awal (4 angka terakhir ' + (this.mhs() ? 'NIS/NIM' : 'nomor HP') + ') mudah ditebak orang lain. Buat PIN 6 angka yang hanya Anda yang tahu.</p>' +
      '<form id="wlGanti" class="grid"><div class="f"><label for="wlB1">PIN baru (6 angka)</label><input class="in pin-masuk" id="wlB1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" required></div>' +
      '<div class="f"><label for="wlB2">Ulangi PIN baru</label><input class="in pin-masuk" id="wlB2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="6" required></div>' +
      '<ul class="wl-syarat" id="wlSyarat"><li data-s="p">Tepat 6 angka</li><li data-s="m">Tidak kembar/berurutan</li><li data-s="h">' + (this.mhs() ? 'Bukan bagian NIS/NIM' : 'Bukan bagian nomor HP') + '</li><li data-s="s">Kedua isian sama</li></ul>' +
      '<button class="btn penuh besar">Simpan PIN</button></form><button type="button" class="btn hantu penuh" id="wlBatal">Keluar</button></div></div>';
    var f = $('#wlGanti'), hp = (Sesi.me && (Wali.mhs() ? Sesi.me.nis : Sesi.me.hp)) || '', cek = function () {
      var a = $('#wlB1').value, b = $('#wlB2').value;
      var ok = { p: /^\d{6}$/.test(a), m: /^\d{6}$/.test(a) && !/^(\d)\1{5}$/.test(a) && '01234567890'.indexOf(a) < 0 && '09876543210'.indexOf(a) < 0, h: /^\d{6}$/.test(a) && (!hp || hp.indexOf(a) < 0), s: !!a && a === b };
      $$('#wlSyarat li').forEach(function (li) { li.classList.toggle('ok', ok[li.dataset.s]); }); return ok.p && ok.m && ok.h && ok.s;
    };
    $$('.pin-masuk', f).forEach(function (i) { i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); cek(); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!cek()) return UI.toast('PIN belum memenuhi syarat.', 'tunggu');
      UI.tombolSibuk($('button.btn', f), T(Wali.mhs() ? 'auth.gantiPinMhs' : 'auth.gantiPin', { baru: $('#wlB1').value }).then(function (r) {
        UI.toast(r.pesan); Sesi.me.wajibGanti = false; Sesi.simpan(API.token, Sesi.me); Wali.layarUtama();
      })).catch(UI.galat);
    });
    $('#wlBatal').addEventListener('click', function () { Sesi.hapus(); location.reload(); });
    setTimeout(function () { $('#wlB1').focus(); }, 80);
  },

  /* ---------- Kerangka aplikasi ---------- */
  layarUtama: function () {
    document.body.innerHTML = '<div id="progres"></div><div class="wl-app"><header class="wl-atas"><img src="./img/logo-ikon.png" alt=""><div><small class="wl-salam">' + salamWaktu() + ',</small><b id="wlNama">' + esc(Sesi.me.nama || (this.mhs() ? 'Mahasiswa' : 'Wali santri')) + '</b></div><span class="wl-label">' + this.nmPortal() + '</span></header>' +
      '<div class="wl-anak" id="wlAnak"></div><main id="wlIsi" class="wl-isi">' + UI.sk(140) + UI.sk(90) + '</main>' +
      '<nav class="navbawah wl-nav">' + (this.mhs() ? [['beranda', 'rumah', 'Beranda'], ['tagihan', 'tagihan', 'Tagihan'], ['saku', 'kartu', 'Dompet'], ['akun', 'pengguna1', 'Akun']] : [['beranda', 'rumah', 'Beranda'], ['tagihan', 'tagihan', 'Tagihan'], ['saku', 'uangsaku', 'Saku anak'], ['dompet', 'kartu', 'Dompet'], ['izin', 'perizinan', 'Izin'], ['akun', 'pengguna1', 'Akun']]).map(function (t) {
        return '<a href="#" data-tab="' + t[0] + '">' + ikon(t[1]) + '<span>' + t[2] + '</span></a>'; }).join('') + '</nav></div>';
    $('.wl-nav').addEventListener('click', function (e) { var a = e.target.closest('[data-tab]'); if (!a) return; e.preventDefault(); Wali.ke(a.dataset.tab); });
    $('#wlAnak').addEventListener('click', function (e) { var b = e.target.closest('[data-anak]'); if (!b) return; Wali.anak = b.dataset.anak; try { localStorage.setItem(Wali.KUNCI_ANAK, Wali.anak); } catch (x) { } Wali.muat(); });
    $('#wlIsi').addEventListener('click', function (e) { Wali.klik(e); });
    window.addEventListener('popstate', function () { var t = (location.hash.match(/^#\/(\w+)/) || [])[1]; if (t && t !== Wali.tab) Wali.ke(t, true); });
    this.tab = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'beranda';
    document.title = this.nmPortal() + ' · SITARA';
    if (this.mhs() && ['dompet', 'izin'].indexOf(this.tab) > -1) this.tab = 'beranda';
    // F5 tanpa menunggu: tampilkan data terakhir (sessionStorage), segarkan di latar
    Data.pulihkanSesi();
    Data.sesudahOtomatis = function () { var id = Wali.anak; return [['wali.beranda', {}]].concat(id ? [['wali.anak', { id: id }]] : []); };
    this.muat();
  },
  ke: function (tab, tanpaRiwayat) {
    this.tab = tab; if (!tanpaRiwayat) history.pushState(null, '', '#/' + tab);
    $$('.wl-nav a').forEach(function (a) { a.classList.toggle('aktif', a.dataset.tab === tab); });
    this.gambar(); window.scrollTo(0, 0);
  },
  tangani: function (er) {
    if (er && er.code === 'WAJIB_GANTI') { Sesi.me.wajibGanti = true; Sesi.simpan(API.token, Sesi.me); return Wali.layarGanti(); }
    UI.galat(er);
  },
  muat: function () {
    var self = this, pb = Q('wali.beranda', {});
    // turbo2: data anak terakhir ikut tik yang sama → beranda + anak dalam 1 batch (bukan 2 panggilan berurutan)
    var simpan0 = ''; try { simpan0 = self.anak || localStorage.getItem(self.KUNCI_ANAK) || (Sesi.me && Sesi.me.anak1) || ''; } catch (e) { }
    if (simpan0) Q('wali.anak', { id: simpan0 }).catch(function () { });
    return pb.then(function (b) {
      self.b = b; Sesi.boot = { lembaga: b.lembaga, me: Sesi.me };
      if (!b.anak.length) { $('#wlIsi').innerHTML = UI.kosong('Belum ada data anak', 'Hubungi pondok untuk menghubungkan akun ini dengan data santri.', 'santri'); return; }
      var simpan = ''; try { simpan = localStorage.getItem(self.KUNCI_ANAK) || ''; } catch (e) { }
      if (!b.anak.some(function (a) { return a.id === self.anak; })) self.anak = b.anak.some(function (a) { return a.id === simpan; }) ? simpan : b.anak[0].id;
      $('#wlAnak').innerHTML = b.anak.length > 1 ? b.anak.map(function (a) { return '<button type="button" data-anak="' + esc(a.id) + '" class="' + (a.id === self.anak ? 'aktif' : '') + '"><span class="avatar">' + esc(inisial(a.nama)) + '</span>' + esc(a.nama.split(' ').slice(0, 2).join(' ')) + (a.tunggakan ? '<i class="titik"></i>' : '') + '</button>'; }).join('') : '';
      return Q('wali.anak', { id: self.anak }).then(function (d) { self.d = d; self.ke(self.tab, true); });
    }).catch(function (er) { self.tangani(er); });
  },
  segarkan: function () { return this.muat(); },   // aksi tulis sudah menandai cache basi & membawa data terbaru (_sesudah)

  /* ---------- Gambar halaman ---------- */
  gambar: function () {
    var el = $('#wlIsi'); if (!el || !this.d) return;
    if (this.tab === 'izin') return this.gambarIzin(el);
    if (this.tab === 'dompet') { if (this.gambarDompet) return this.gambarDompet(el); var self = this; el.innerHTML = UI.sk(190) + UI.sk(80); return setTimeout(function () { self.gambar(); }, 60); }   // wali-dompet.js dimuat setelah wali.js
    el.innerHTML = this['h_' + this.tab](this.d);
    if (this.tab === 'saku' && this.subSaku === 'tarik') this.isiTarik();
    if ((this.tab === 'tagihan' || this.tab === 'saku') && this.b.online) this.isiOnline();
    if (this._cekBayar) { var cb = this._cekBayar; this._cekBayar = null; this.tungguOnline(cb); }
  },
  /* ---------- Izin pulang (F23), sambangan (F25) ---------- */
  gambarIzin: function (el) {
    var self = this, d = this.d, idA = d.santri.id;
    el.innerHTML = this.kepalaAnak(d) + UI.sk(120) + UI.sk(80);
    Q('wali.izin', {}).then(function (z) {
      if (self.tab !== 'izin' || !$('#wlIsi')) return;
      self.z = z;
      var a = z.anak.filter(function (x) { return x.id === idA; })[0] || {}, izin = z.izin.filter(function (r) { return r.id_orang === idA; }), kunjung = z.sambangan.filter(function (k) { return k.id_orang === idA; });
      var aktif = izin.filter(function (r) { return ['menunggu_musyrif', 'menunggu_acc', 'siap', 'keluar', 'terlambat'].indexOf(r.status) > -1; });
      var lama = izin.filter(function (r) { return aktif.indexOf(r) === -1; });
      var kartuAktif = function (r) {
        var langkah = [['menunggu_musyrif', 'Musyrif'], ['menunggu_acc', 'Perizinan'], ['siap', 'Siap keluar'], ['keluar', 'Di luar']], idx = { menunggu_musyrif: 0, menunggu_acc: 1, siap: 2, keluar: 3, terlambat: 3 }[r.status];
        return '<section class="kartu wl-izin"><div class="wl-blok-kepala p"><b>' + (r.jenis === 'pulang' ? 'Izin pulang' : 'Izin keluar') + '</b>' + pilIzin(r) + '</div>' +
          '<div class="wl-izin-isi"><div class="wl-langkah">' + langkah.map(function (l, i) { return '<span class="' + (i < idx ? 'ok' : i === idx ? 'kini' : '') + '">' + (i < idx ? ikon('centang', 'k') : '') + l[1] + '</span>'; }).join('') + '</div>' +
          '<div class="iz-detail"><div class="iz-baris"><span>Waktu</span><b>' + esc(rentangIzin(r)) + '</b></div><div class="iz-baris"><span>Alasan</span><b>' + esc(r.alasan) + '</b></div>' + (r.penjemput ? '<div class="iz-baris"><span>Penjemput</span><b>' + esc(r.penjemput) + '</b></div>' : '') + '</div>' +
          (r.status === 'siap' ? '<div class="bantu info">' + ikon('info', 'k') + '<span>Saat menjemput, santri cukup menempelkan kartu RFID atau QR NISN-nya di pos gerbang.</span></div>' : '') +
          (['menunggu_musyrif', 'menunggu_acc', 'siap'].indexOf(r.status) > -1 ? '<button type="button" class="btn hantu kecil mt" data-batal-izin="' + esc(r.id) + '">Batalkan izin</button>' : '') + '</div></section>';
      };
      el.innerHTML = self.kepalaAnak(d) +
        (!a.mukim ? '<div class="alert info">' + ikon('info') + '<div>Perizinan pulang hanya untuk santri MUKIM (tinggal di asrama).</div></div>'
          : (aktif.length ? aktif.map(kartuAktif).join('') : '<section class="kartu wl-blok wl-izin-kosong"><span class="ik-hp">' + ikon('perizinan') + '</span><div><b>Tidak ada izin aktif</b><small>Ajukan izin pulang; musyrif memeriksa, lalu petugas perizinan memberi ACC.</small></div></section>') +
            (!aktif.length ? '<button type="button" class="btn penuh wl-tombol" data-aksi="izin">' + ikon('tambah', 'k') + ' Ajukan izin pulang</button>' : '')) +
        (lama.length ? '<section class="kartu"><div class="wl-blok-kepala p"><b>Riwayat izin</b></div><div class="daftar-hp">' + lama.slice(0, 10).map(function (r) {
          return '<div class="item-hp">' + UI.itemHp({ ikon: r.jenis === 'pulang' ? 'rumah' : 'perizinan', ikonWarna: r.status === 'ditolak' || r.terlambat ? 'merah' : '', judul: (r.jenis === 'pulang' ? 'Pulang · ' : 'Keluar · ') + tgl(r.tgl_keluar), pil: pilIzin(r) + (r.terlambat && r.status === 'kembali' ? ' <span class="pil gagal">Terlambat</span>' : ''), sub: r.alasan + (r.catatan_musyrif || r.catatan_acc ? ' — ' + (r.catatan_acc || r.catatan_musyrif) : '') }) + '</div>'; }).join('') + '</div></section>' : '') +
        '<section class="kartu"><div class="wl-blok-kepala p"><b>Riwayat sambangan</b>' + (z.jadwal ? '<span class="wl-abu">Jadwal: ' + esc(z.jadwal) + '</span>' : '') + '</div>' +
          (kunjung.length ? '<div class="daftar-hp">' + kunjung.slice(0, 10).map(function (k) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'sambangan', judul: k.nama_pengunjung + (k.hubungan ? ' (' + k.hubungan + ')' : ''), sub: tgl(k.jam_datang, true) + (k.jam_pulang ? '–' + jamSaja(k.jam_pulang) : '') + (k.catatan ? ' · ' + k.catatan : ''), pil: k.di_luar_jadwal ? '<span class="pil tunggu">Di luar jadwal</span>' : '' }) + '</div>'; }).join('') + '</div>' : '<p class="wl-abu p">Belum ada kunjungan tercatat.</p>') + '</section>';
      el.insertAdjacentHTML('beforeend', '<div id="wlMahram">' + UI.sk(90) + '</div>');
      self.isiMahram();
    }).catch(function (er) { self.tangani(er); });
  },
  /* ---------- Kartu mahram (v2.0.24): keluarga yang boleh menjenguk & menjemput ---------- */
  isiMahram: function () {
    var self = this, idA = this.d.santri.id;
    return Q('mahram.saya', {}).then(function (m) {
      var box = $('#wlMahram'); if (!box || self.tab !== 'izin') return;
      self.mh = m;
      if (!m.siap) { box.innerHTML = ''; return; }
      var rows = m.rows.filter(function (r) { return r.santri.some(function (s) { return s.id === idA; }) && r.status !== 'dibatalkan'; });
      var pil = function (r) { var c = { menunggu: 'tunggu', aktif: 'ok', ditolak: 'gagal', dicabut: 'gagal' }[r.status] || 'abu'; return '<span class="pil ' + c + '">' + esc(r.status === 'aktif' && !r.berlaku ? 'Kedaluwarsa' : r.label) + '</span>'; };
      box.innerHTML = '<section class="kartu"><div class="wl-blok-kepala p"><b>Kartu mahram</b><span class="wl-abu">Untuk menjenguk & menjemput</span></div>' +
        (rows.length ? '<div class="daftar-hp">' + rows.map(function (r) {
          return '<div class="item-hp klik" role="button" tabindex="0" data-mh="' + esc(r.id) + '">' + UI.itemHp({ av: inisial(r.nama), judul: r.nama, pil: pil(r), sub: r.hubungan + (r.status === 'aktif' && r.berlaku_sampai ? ' · s.d. ' + tgl(r.berlaku_sampai) : '') + (r.berlaku && r.bayar && r.bayar.aktif ? ' · bisa bayar' : '') + (r.status === 'ditolak' && r.catatan ? ' · ' + r.catatan : '') }) + '</div>';
        }).join('') + '</div>'
          : '<div class="p wl-catatan">Daftarkan ayah, ibu, atau keluarga lain yang biasa menjenguk dan menjemput. Setelah disetujui, petugas mencetak kartu ber-foto & QR yang dipindai di pos gerbang.</div>') +
        '<div class="p"><button type="button" class="btn dua penuh" data-aksi="mahramAjukan">' + ikon('tambah', 'k') + ' Daftarkan mahram</button></div></section>';
    }).catch(function () { var box = $('#wlMahram'); if (box) box.innerHTML = ''; });
  },
  lihatMahram: function (id) {
    var self = this, m = this.mh, r = m && m.rows.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    KartuMahram.pasangCss();
    var bisaBayar = r.status === 'aktif' && r.berlaku && m.dompet && m.dompet.aktif && m.dompet.siap;
    var kaki = '<button class="btn dua" data-tutup>Tutup</button>' + (r.status === 'menunggu' ? '<button class="btn bahaya" data-mh-batal>Batalkan pengajuan</button>' : '') + (bisaBayar ? '<button class="btn" data-mh-bayar>' + ikon('kartu', 'k') + (r.bayar && r.bayar.aktif ? ' Kartu bayar: aktif' : ' Aktifkan kartu bayar') + '</button>' : '');
    var info = { menunggu: 'Menunggu pemeriksaan petugas perizinan. Anda akan menerima WhatsApp setelah diputuskan.', aktif: r.berlaku ? 'Kartu aktif. Kartu fisik diambil di kantor perizinan; tunjukkan kartu (atau layar ini) di pos gerbang.' : 'Masa berlaku kartu habis. Hubungi bagian perizinan untuk memperpanjang.', ditolak: 'Pengajuan ditolak' + (r.catatan ? ': ' + r.catatan : '.') + ' Silakan ajukan ulang dengan data yang benar.', dicabut: 'Kartu dicabut' + (r.catatan ? ': ' + r.catatan : '.') }[r.status] || '';
    var md = UI.modal({ judul: r.nama, sub: r.hubungan + ' · ' + r.kode, kaki: kaki, lebar: true,
      isi: '<div class="mh-kartu-wali"><div id="wlKm">' + UI.sk(200) + '</div><div class="bantu ' + (r.status === 'aktif' && r.berlaku ? 'ok' : r.status === 'menunggu' ? 'info' : 'gagal') + '">' + ikon('info', 'k') + '<span>' + esc(info) + '</span></div></div>' });
    T('mahram.fotoWali', { id: r.id }, { diam: true }).then(function (x) { return x.foto; }).catch(function () { return ''; }).then(function (f) {
      var el = $('#wlKm', md.el); if (!el) return;
      KartuMahram.tampil(el, Object.assign({}, r, { foto: f }), { lembaga: m.lembaga, jadwal: m.jadwal });
    });
    var kb = $('[data-mh-bayar]', md.el);
    if (kb) kb.addEventListener('click', function () { md.tutup(); self.mhDompet = m; self.wdKartuAtur(r); });
    var bb = $('[data-mh-batal]', md.el);
    if (bb) bb.addEventListener('click', function () { md.tutup(); UI.konfirmasi('Batalkan pengajuan', 'Batalkan pengajuan kartu mahram untuk ' + r.nama + '?', 'Batalkan', true).then(function (y) { if (y) return T('mahram.batalWali', { id: r.id }).then(function (x) { UI.toast(x.pesan); self.isiMahram(); }); }).catch(self.tangani); });
  },
  a_mahramAjukan: function () {
    var self = this, m = this.mh; if (!m) return;
    var foto = '', idA = this.d.santri.id;
    var md = UI.modal({ judul: 'Daftarkan mahram', sub: 'Satu kartu untuk satu orang', ok: 'Kirim pengajuan',
      isi: '<div class="f"><label>Foto wajah <span class="wajib">*</span></label><div class="mh-foto-in"><div class="mh-foto-pv" id="wmPv">' + ikon('kamera') + '</div><div><input type="file" id="wmF" accept="image/*" capture="user" hidden><button type="button" class="btn dua" id="wmFb">' + ikon('kamera', 'k') + ' Ambil / pilih foto</button><p class="sub">Wajah jelas menghadap depan, tanpa masker & kacamata gelap. Foto ini dicetak di kartu.</p></div></div></div>' +
        '<div class="f"><label for="wmN">Nama lengkap <span class="wajib">*</span></label><input class="in" id="wmN" maxlength="80" placeholder="Sesuai KTP"></div>' +
        '<div class="f"><label for="wmH">Hubungan dengan santri <span class="wajib">*</span></label><select class="in" id="wmH">' + UI.pilihan(m.hubungan.map(function (h) { return { v: h, l: h }; }), 'Ayah') + '</select></div>' +
        '<div class="f"><label for="wmP">No. HP / WA <span class="wajib">*</span></label><input class="in" id="wmP" inputmode="tel" maxlength="20" placeholder="08…"></div>' +
        '<div class="f"><label for="wmK">Keterangan</label><input class="in" id="wmK" maxlength="200" placeholder="Wajib bila bukan keluarga inti"></div>' +
        (m.anak.length > 1 ? '<div class="f"><label>Mahram dari anak</label><div class="wl-pilih wl-pilih-ok">' + m.anak.map(function (a) { return '<label><input type="checkbox" name="wmA" value="' + esc(a.id) + '"' + (a.id === idA ? ' checked' : '') + '><span>' + esc(a.nama) + '</span></label>'; }).join('') + '</div></div>' : ''),
      saatOk: function (el) {
        var anak = m.anak.length > 1 ? $$('[name=wmA]:checked', el).map(function (c) { return c.value; }) : [idA];
        if (!foto) { UI.toast('Ambil foto wajah mahram dulu.', 'gagal'); return false; }
        if (!anak.length) { UI.toast('Pilih minimal satu anak.', 'gagal'); return false; }
        return T('mahram.ajukan', { nama: $('#wmN', el).value, hubungan: $('#wmH', el).value, no_hp: $('#wmP', el).value, keterangan: $('#wmK', el).value, santri: anak, foto: foto })
          .then(function (x) { UI.toast(x.pesan); self.isiMahram(); });
      } });
    var el = md.el;
    $('#wmFb', el).addEventListener('click', function () { $('#wmF', el).click(); });
    $('#wmF', el).addEventListener('change', function () { var f = this.files[0]; if (!f) return; KartuMahram.kompresFoto(f).then(function (u) { foto = u; $('#wmPv', el).innerHTML = '<img src="' + u + '" alt="">'; }).catch(UI.galat); });
  },
  a_mahram: function () { this.ke('izin'); var t = setInterval(function () { var b = $('#wlMahram .kartu'); if (b) { clearInterval(t); b.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 120); setTimeout(function () { clearInterval(t); }, 4000); },
  a_izin: function () {
    var d = this.d, besok = (function () { var t = new Date(Date.now() + 864e5); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); })();
    UI.modal({ judul: 'Ajukan izin pulang', sub: d.santri.nama, ok: 'Kirim pengajuan',
      isi: '<div class="grid g2 iz-g2"><div class="f"><label for="wiTgl">Tanggal keluar</label><input class="in" type="date" id="wiTgl" name="tgl_keluar" min="' + hariIniLokal() + '" value="' + besok + '"></div>' +
        '<div class="f"><label for="wiKembali">Kembali ke pondok</label><input class="in" type="datetime-local" id="wiKembali" name="rencana_kembali"></div></div>' +
        '<div class="f"><label for="wiAlasan">Alasan</label><input class="in" id="wiAlasan" name="alasan" maxlength="200" placeholder="mis. Acara pernikahan kakak"></div>' +
        '<div class="grid g2 iz-g2"><div class="f"><label for="wiJemput">Penjemput</label><input class="in" id="wiJemput" name="penjemput" maxlength="80" placeholder="Nama penjemput"></div><div class="f"><label for="wiTujuan">Tujuan</label><input class="in" id="wiTujuan" name="tujuan" maxlength="120" placeholder="opsional"></div></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Musyrif memeriksa dulu, lalu petugas perizinan memberi ACC. Setelah ACC, santri keluar di pos dengan kartu RFID atau QR NISN-nya.</span></div>',
      saatOk: function (el) {
        var f = UI.form(el);
        if (!f.rencana_kembali) { UI.toast('Isi tanggal dan jam kembali.', 'gagal'); return false; }
        return T('wali.izinAjukan', { id_orang: d.santri.id, tgl_keluar: f.tgl_keluar, rencana_kembali: f.rencana_kembali, alasan: f.alasan, penjemput: f.penjemput, tujuan: f.tujuan }).then(function (r) { UI.toast(r.pesan); Wali.gambar(); });
      } });
  },
  kepalaAnak: function (d) {
    var s = d.santri, info = [s.unit ? ikon('santri', 'k') + esc(s.unit) : '', s.kelas ? 'Kelas ' + esc(s.kelas) : '', s.kamar ? ikon('rumah', 'k') + esc(s.kamar) : ''].filter(Boolean);
    return '<section class="wl-kartu-anak"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div class="wl-anak-teks"><b>' + esc(s.nama) + '</b><small>NIS ' + esc(s.nis) + '</small>' +
      '<div class="wl-anak-chip">' + info.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div></div>' +
      '<span class="wl-status ' + (d.tunggakan ? 'merah' : 'hijau') + '">' + (d.tunggakan ? 'Ada tagihan' : 'Lunas') + '</span></section>';
  },
  h_beranda: function (d) {
    var b = (this.b.anak.filter(function (a) { return a.id === d.santri.id; })[0]) || {}, batas = b.batas || 0, pakai = d.belanja_hari_ini || 0, pr = batas ? Math.min(100, Math.round(pakai / batas * 100)) : 0;
    var belum = d.tagihan.filter(function (t) { return t.status !== 'lunas'; });
    var tempo = belum.filter(function (t) { return t.jatuh_tempo && String(t.jatuh_tempo) <= hariIniLokal(); }).length;
    var M = this.mhs(), anakMhs = !M && d.santri.mahasiswa;   // v2.0.69
    return this.kepalaAnak(d) + (UI.hp() ? Instal.ajakan(this.nmPortal(), this.PORTAL_MHS ? 'mhs' : 'wali') : '') +
      '<section class="wl-dompet"><div class="wl-dompet-atas"><span>' + ikon('uangsaku', 'k') + (M ? ' Dompet saya' : anakMhs ? ' Dompet mahasiswa' : ' Dompet santri') + '</span><span class="wl-dompet-aksi">' + (this.b.online ? '<button type="button" data-aksi="topup">' + ikon('tambah', 'k') + ' Isi</button>' : '') + '<button type="button" data-ke="saku">Riwayat ' + ikon('kanan', 'k') + '</button></span></div>' +
        '<div class="wl-dompet-isi"><button type="button" data-ke="saku"><small>' + (M || anakMhs ? 'Saldo dompet' : 'Uang saku') + '</small><b>' + rp(d.saldo) + '</b><span>' + (M ? 'Untuk belanja di koperasi' : 'Untuk jajan di kantin') + '</span></button>' +
        '<button type="button" data-ke="saku" data-sub="tabungan"><small>Tabungan</small><b>' + rp(d.tabungan) + '</b><span>Simpanan, tidak untuk jajan</span></button></div></section>' +
      '<button type="button" data-ke="tagihan" class="wl-tagihan ' + (d.tunggakan ? 'merah' : 'hijau') + '"><span class="ik-hp">' + ikon(d.tunggakan ? 'tagihan' : 'centang') + '</span>' +
        '<span class="wl-tagihan-teks"><small>' + (d.tunggakan ? 'Tagihan belum lunas' : 'Tagihan') + '</small><b>' + (d.tunggakan ? rp(d.tunggakan) : 'Semua lunas') + '</b>' +
        '<em>' + (d.tunggakan ? belum.length + ' tagihan' + (tempo ? ' · ' + tempo + ' sudah jatuh tempo' : '') : 'Alhamdulillah, tidak ada tunggakan') + '</em></span>' + ikon('kanan', 'k panah-hp') + '</button>' +
      '<section class="kartu wl-blok"><div class="wl-blok-kepala"><b>' + ikon('usaha', 'k') + (M ? ' Belanja hari ini' : ' Jajan hari ini') + '</b><span>' + rp(pakai) + (batas ? ' dari ' + rp(batas) : '') + '</span></div>' +
        (batas ? '<div class="wl-bar"><i style="width:' + pr + '%" class="' + (pr >= 90 ? 'merah' : pr >= 60 ? 'emas' : '') + '"></i></div>' : '<small class="wl-abu">' + (M || anakMhs ? 'Tanpa batas harian.' : 'Belum ada batas jajan harian.') + '</small>') +
        (d.santri.status_kartu === 'ditahan' ? '<div class="alert gagal mt">' + ikon('blokir') + '<div>Kartu jajan ditahan karena saldo minus. Isi saldo di loket pondok.</div></div>' : '') + '</section>' +
      '<section class="kartu wl-menu-kartu"><div class="wl-blok-kepala"><b>Layanan</b></div><div class="wl-menu">' + (M ? [['pin', 'gembok', 'PIN dompet'], ['topup', 'tambah', 'Isi saldo'], ['keTabungan', 'tabungan', 'Pindah ke tabungan'], ['surat', 'suratbebas', 'Surat bebas']].filter(function (m) { return m[0] !== 'topup' || Wali.b.online; })
        : [['jajan', 'saring', 'Atur jajan'], ['pin', 'gembok', 'PIN jajan'], ['keTabungan', 'tabungan', 'Pindah ke tabungan'], ['surat', 'suratbebas', 'Surat bebas'], ['mahram', 'kartu', 'Kartu mahram']].filter(function (m) { return !anakMhs || (m[0] !== 'jajan' && m[0] !== 'pin'); })).map(function (m) {
        return '<button type="button" data-aksi="' + m[0] + '"><span class="ik-hp">' + ikon(m[1]) + '</span><span>' + m[2] + '</span></button>'; }).join('') + '</div></section>' +
      '<div class="wl-info">' + ikon('info', 'k') + '<span>' + (M ? (this.b.online ? 'Bayar tagihan online lewat <b>VA, QRIS, GoPay, atau ShopeePay</b> di menu Tagihan, atau tunai di loket pondok. Isi saldo dompet online atau di loket.' : 'Pembayaran tagihan dan isi saldo dilayani di <b>loket keuangan pondok</b>.')
        : anakMhs ? 'Mahasiswa mengatur PIN dompetnya sendiri di Portal Mahasiswa. Anda tetap bisa melihat dan membayar tagihan serta mengisi saldonya.'
        : this.b.online ? 'Bayar tagihan online lewat <b>VA, QRIS, GoPay, atau ShopeePay</b> di menu Tagihan. Titip uang saku tetap di loket pondok.' : 'Pembayaran tunai dan titip uang saku dilayani di <b>loket keuangan pondok</b>. Pembayaran online akan segera tersedia.') + '</span></div>' +
      (d.kuitansi.length ? '<section class="kartu"><div class="wl-blok-kepala p"><b>Pembayaran terakhir</b><button type="button" class="btn hantu kecil" data-ke="tagihan">Semua</button></div><div class="daftar-hp">' + d.kuitansi.slice(0, 3).map(this.barisKw).join('') + '</div></section>' : '');
  },
  barisKw: function (k) {
    return '<button type="button" class="item-hp klik wl-baris" data-kw="' + esc(k.no) + '">' + UI.itemHp({ ikon: 'tagihan', ikonWarna: 'hijau', judul: k.no, sub: tgl(k.waktu, true) + ' · ' + ({ tunai: 'Tunai', va: 'Virtual Account', qris: 'QRIS', ewallet: 'E-wallet', dompet_wali: 'Dompet Wali' }[k.metode] || k.metode), kanan: rp(k.total), kananSub: k.status === 'sah' ? 'Lunas' : 'Dibatalkan', panah: true }) + '</button>';
  },
  h_tagihan: function (d) {
    var st = this.subTagihan, list = d.tagihan.filter(function (t) { return st === 'semua' || t.status !== 'lunas'; }), grup = {};
    list.forEach(function (t) { (grup[t.unit] = grup[t.unit] || []).push(t); });
    return this.kepalaAnak(d) +
      '<div class="wl-ringkas ' + (d.tunggakan ? 'merah' : 'hijau') + '"><small>Total belum lunas</small><b>' + rp(d.tunggakan) + '</b></div>' +
      (this.b.online ? '<div id="wlOnline"></div>' + (d.tunggakan ? '<button type="button" class="btn penuh wl-bayar" data-aksi="bayarOnline">' + ikon('bank', 'k') + ' Bayar online · ' + (this.b.online_label || 'VA, QRIS, e-wallet') + '</button>' : '') : '') +
      (d.tunggakan && this.b.dompet && this.b.dompet.aktif ? '<button type="button" class="btn dua penuh wl-bayar wl-bayar-dompet" data-aksi="bayarDompet">' + ikon('kartu', 'k') + ' Bayar dari Dompet Wali · saldo ' + rp(this.b.dompet.saldo) + '</button>' : '') +
      '<div class="seg penuh mb"><button type="button" data-subt="belum" class="' + (st === 'belum' ? 'aktif' : '') + '">Belum lunas</button><button type="button" data-subt="semua" class="' + (st === 'semua' ? 'aktif' : '') + '">Semua</button><button type="button" data-subt="kuitansi" class="' + (st === 'kuitansi' ? 'aktif' : '') + '">Kuitansi</button></div>' +
      (st === 'kuitansi' ? (d.kuitansi.length ? '<section class="kartu daftar-hp">' + d.kuitansi.map(this.barisKw).join('') + '</section>' : UI.kosong('Belum ada pembayaran', '', 'tagihan'))
        : !list.length ? UI.kosong(st === 'belum' ? 'Semua tagihan lunas' : 'Belum ada tagihan', st === 'belum' ? 'Alhamdulillah, tidak ada tagihan yang menunggu.' : '', 'centang')
        : Object.keys(grup).map(function (u) {
            var g = grup[u], sisa = g.reduce(function (a, t) { return a + Math.max(0, t.total - t.terbayar); }, 0);
            return '<section class="kartu wl-unit"><div class="wl-blok-kepala p"><b>' + esc(u) + '</b><span>' + (sisa ? 'Sisa ' + rp(sisa) : 'Lunas') + '</span></div><div class="daftar-hp">' + g.map(function (t) {
              var s = Math.max(0, t.total - t.terbayar);
              return '<div class="item-hp">' + UI.itemHp({ judul: t.jenis, sub: (t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + (t.potongan ? ' · potongan ' + rp(t.potongan) : '') + (t.terbayar && s ? ' · dibayar ' + rp(t.terbayar) : ''),
                kanan: rp(s || t.total), kananSub: s && Wali.online && (Wali.online.tertunda || {})[t.id] ? '<span class="pil tunggu">Sedang dibayar</span>' : UI.pilStatus(t.status) }) + '</div>';
            }).join('') + '</div></section>';
          }).join('')) +
      '<p class="wl-catatan">' + ikon('info', 'k') + (this.b.online ? ' Bayar online di atas' + (this.b.dompet && this.b.dompet.aktif ? ', dari Dompet Wali,' : '') + ' atau tunai di loket pondok.' : (this.b.dompet && this.b.dompet.aktif ? ' Bayar dari Dompet Wali atau tunai di loket pondok.' : ' Bayar tunai di loket pondok.')) + ' Setelah dibayar, kuitansi muncul di sini dan bisa dicek keasliannya lewat QR.</p>';
  },
  h_saku: function (d) {
    var sub = this.subSaku, j = d.jajan, M = this.mhs(), anakMhs = !M && d.santri.mahasiswa;   // v2.0.69
    var isiSub = sub === 'belanja' ? (d.belanja.length ? d.belanja.map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'usaha', judul: r.usaha || 'Unit usaha', sub: tgl(r.waktu, true) + ' · ' + r.kategori + (r.status === 'batal' ? ' · dibatalkan' : ''), kanan: '−' + rp(r.nominal), warna: r.status === 'batal' ? '#9CA3AF' : '' }) + '</div>'; }).join('') : UI.kosong('Belum ada belanja', '', 'usaha'))
      : sub === 'tabungan' ? (d.tabungan_mutasi.length ? d.tabungan_mutasi.map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'tabungan', judul: { setor_tunai: 'Setoran tunai', setor_online: 'Setor online', pindah_dari_saku: 'Pindah dari uang saku', tarik: 'Penarikan', batal_setor: 'Pembatalan setoran' }[r.jenis] || r.jenis, sub: tgl(r.waktu, true) + ' · saldo ' + rp(r.saldo), kanan: (r.masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar)), warna: r.masuk ? '#166534' : '#B91C1C' }) + '</div>'; }).join('') : UI.kosong('Tabungan masih kosong', 'Setor di loket pondok atau pindahkan dari uang saku.', 'tabungan'))
      : (d.mutasi.length ? d.mutasi.map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: r.masuk ? 'naik' : 'uangsaku', judul: labelMutasiWali(r.jenis), sub: tgl(r.waktu, true) + ' · saldo ' + rp(r.saldo), kanan: (r.masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar)), warna: r.masuk ? '#166534' : '' }) + '</div>'; }).join('') : UI.kosong('Belum ada mutasi', '', 'uangsaku'));
    return this.kepalaAnak(d) +
      '<section class="wl-dompet"><div class="wl-dompet-isi"><div class="wl-dompet-kotak"><small>' + (M || anakMhs ? 'Saldo dompet' : 'Uang saku') + '</small><b>' + rp(d.saldo) + '</b><span>' + (M || anakMhs ? 'Batas belanja ' : 'Batas jajan ') + (j.batas_efektif ? rp(j.batas_efektif) + '/hari' : 'tidak dibatasi') + '</span></div>' +
        '<div class="wl-dompet-kotak"><small>Tabungan</small><b>' + rp(d.tabungan) + '</b><span>Tidak untuk jajan</span></div></div>' +
        (this.b.online ? '<button type="button" class="wl-isi-saldo" data-aksi="topup">' + ikon('tambah', 'k') + (M || anakMhs ? ' Isi saldo dompet / tabungan' : ' Isi uang saku / tabungan') + '</button>' : '') + '</section>' +
      (this.b.online ? '<div id="wlOnline" data-jenis="topup"></div>' : '') +
      '<div class="wl-tombol">' + (M || anakMhs ? '' : '<button type="button" class="btn dua" data-aksi="jajan">' + ikon('saring', 'k') + ' Atur jajan</button>') + (anakMhs ? '' : '<button type="button" class="btn dua" data-aksi="pin">' + ikon('gembok', 'k') + (M ? ' PIN dompet' : ' PIN jajan') + '</button>') + '<button type="button" class="btn dua" data-aksi="keTabungan">' + ikon('tabungan', 'k') + ' Ke tabungan</button></div>' +
      ((j.kategori_diblokir.length || j.usaha_diblokir.length) ? '<p class="wl-catatan">' + ikon('blokir', 'k') + ' Diblokir: ' + esc(j.kategori_diblokir.concat(j.usaha.filter(function (u) { return j.usaha_diblokir.indexOf(u.id) > -1; }).map(function (u) { return u.nama; })).join(', ')) + '</p>' : '') +
      '<div class="seg penuh mb"><button type="button" data-subs="mutasi" class="' + (sub === 'mutasi' ? 'aktif' : '') + '">Mutasi</button><button type="button" data-subs="belanja" class="' + (sub === 'belanja' ? 'aktif' : '') + '">Belanja</button><button type="button" data-subs="tabungan" class="' + (sub === 'tabungan' ? 'aktif' : '') + '">Tabungan</button><button type="button" data-subs="tarik" class="' + (sub === 'tarik' ? 'aktif' : '') + '">Tarik tunai</button></div>' +
      (sub === 'tarik' ? '<div id="wlTarik">' + UI.sk(90) + UI.sk(60) + '</div>' : '<section class="kartu daftar-hp">' + isiSub + '</section>');
  },
  /* ---------- Pembayaran online Midtrans (F5 + F34) ---------- */
  isiOnline: function () {
    var self = this;
    return Q('wali.bayarInfo', {}, { paksa: true }).then(function (z) {
      self.online = z; var el = $('#wlOnline'); if (!el) return;
      var tunda = z.rows.filter(function (r) { return (r.status === 'pending' || r.status === 'cek') && (el.dataset.jenis === 'topup' ? r.jenis !== 'tagihan' : r.jenis === 'tagihan'); });
      el.innerHTML = tunda.map(function (r) { var cek = r.status === 'cek';   // v2.0.84: QRIS Pondok yang sudah dilaporkan menunggu konfirmasi petugas
        return '<section class="wl-tunda' + (cek ? ' cek' : '') + '"><div><small>' + (cek ? 'Menunggu konfirmasi pondok' : 'Menunggu pembayaran') + ' · ' + esc(r.metode_label) + '</small><b>' + rp(r.total) + '</b><span>' + esc(r.santri) + (cek ? ' · kuitansi terbit setelah dicocokkan petugas' : ' · bayar sebelum ' + tgl(r.kedaluwarsa, true)) + '</span></div>' +
        '<div class="wl-tunda-aksi">' + (cek ? '<button type="button" class="btn dua kecil" data-lanjut="' + esc(r.id) + '">Lihat rincian</button><button type="button" class="btn hantu kecil" data-cek-online="' + esc(r.id) + '">Cek status</button>'
          : '<button type="button" class="btn kecil" data-lanjut="' + esc(r.id) + '">' + (r.qris ? 'Tampilkan QRIS' : 'Lanjutkan bayar') + '</button><button type="button" class="btn dua kecil" data-cek-online="' + esc(r.id) + '">Cek status</button><button type="button" class="btn hantu kecil" data-batal-online="' + esc(r.id) + '">Batalkan</button>') + '</div></section>'; }).join('');
    }).catch(function (er) { self.tangani(er); });
  },
  a_bayarOnline: function () {
    var self = this, z = this.online, d = this.d;
    if (!z) return this.isiOnline().then(function () { if (self.online) self.a_bayarOnline(); });
    var tunda = z.tertunda || {}, belum = d.tagihan.filter(function (t) { return t.status !== 'lunas' && t.total - t.terbayar > 0; });
    if (!belum.length) return UI.toast('Tidak ada tagihan yang perlu dibayar.', 'info');
    var biaya = function (m, n) { return !m ? 0 : m.tipe === 'rp' ? Math.round(m.nilai) : Math.ceil(n * m.nilai / 100); };
    UI.modal({ judul: 'Bayar online', sub: d.santri.nama + (z.sandbox && z.midtrans ? ' · MODE UJI COBA' : ''), ok: 'Lanjut bayar',
      isi: '<div class="f"><label>Tagihan yang dibayar</label><div class="wl-pil-tg">' + belum.map(function (t) { var sisa = t.total - t.terbayar, kunci = tunda[t.id];
          return '<label class="' + (kunci ? 'mati' : '') + '"><input type="checkbox" name="tg" value="' + esc(t.id) + '" data-n="' + sisa + '"' + (kunci ? ' disabled' : ' checked') + '><span><b>' + esc(t.jenis) + '</b><small>' + esc(t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + (kunci ? ' · sedang menunggu pembayaran' : '') + '</small></span><em>' + rp(sisa) + '</em></label>'; }).join('') + '</div></div>' +
        '<div class="f"><label>Metode pembayaran</label><div class="wl-metode">' + z.metode.map(function (m, i) { return '<label><input type="radio" name="metode" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(m.label) + '</b><small>' + esc(m.sub) + ' · ' + QrisPondok.biayaTeks(m) + '</small></span></label>'; }).join('') + '</div></div>' +
        '<div class="wl-rincian" id="wlRinci"></div>' +
        '<p class="bantu">' + ikon('info', 'k') + '<span>' + (z.midtrans ? 'Pembayaran aman lewat Midtrans. Biaya layanan dibayar terpisah dan tidak mengurangi tagihan. ' : '') + (z.metode.some(function (m) { return m.manual; }) ? '<b>QRIS Pondok</b>: tanpa biaya layanan, ditambah kode unik Rp1–499 yang masuk ke uang saku, lunas setelah dicocokkan petugas. ' : '') + 'Batas waktu bayar 24 jam.</span></p>',
      siap: function (el) {
        var hitung = function () {
          var n = $$('[name=tg]:checked', el).reduce(function (a, x) { return a + Number(x.dataset.n); }, 0), mid = ($('[name=metode]:checked', el) || {}).value, m = z.metode.filter(function (x) { return x.id === mid; })[0], b = n ? biaya(m, n) : 0;
          var qp = m && m.manual;   // v2.0.84: QRIS Pondok → kode unik, bukan biaya layanan
          $('#wlRinci', el).innerHTML = '<div><span>Tagihan</span><b>' + rp(n) + '</b></div>' + (qp ? '<div><span>Kode unik (masuk uang saku)</span><b>Rp1–499</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n) + ' + kode unik</b></div>' : '<div><span>Biaya layanan</span><b>' + rp(b) + '</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n + b) + '</b></div>');
          var ok = $('[data-ok]', el); if (ok) ok.textContent = n ? (qp ? 'Tampilkan QRIS' : 'Bayar ' + rp(n + b)) : 'Pilih tagihan';
        };
        el.addEventListener('change', hitung); hitung();
      },
      saatOk: function (el) {
        var ids = $$('[name=tg]:checked', el).map(function (x) { return x.value; }), metode = $('[name=metode]:checked', el).value;
        if (!ids.length) { UI.toast('Pilih minimal satu tagihan.', 'tunggu'); return false; }
        self.bayarMidtrans('wali.bayarBuat', { items: ids, metode: metode }); return true;
      } });
  },
  /** Layar memuat penuh (pengganti tab about:blank). */
  muatBayar: function (teks) {
    var o = $('#wlMuatBayar');
    if (teks === false) { if (o) { o.classList.add('hilang'); setTimeout(function () { o.remove(); }, 250); } return; }
    if (!o) { o = document.createElement('div'); o.id = 'wlMuatBayar'; o.className = 'wl-muat-bayar'; document.body.appendChild(o); }
    o.innerHTML = '<div class="wl-muat-kartu"><div class="wl-muat-ik"><span class="cincin"></span>' + ikon('gembok') + '</div><b>' + esc(teks || 'Menyiapkan pembayaran…') + '</b><small>Koneksi aman ke Midtrans. Jangan tutup halaman ini.</small><div class="wl-muat-bar"><i></i></div></div>';
  },
  /** Buat transaksi lalu buka pembayaran Midtrans di dalam aplikasi (Snap), atau di halaman yang sama bila Snap tidak tersedia. */
  bayarMidtrans: function (rute, data) {
    var self = this; this.muatBayar('Menyiapkan pembayaran…');
    data.kembali = location.origin + location.pathname;
    T(rute, data).then(function (r) { self.bukaSnap(r); }).catch(function (er) { self.muatBayar(false); self.tangani(er); });
  },
  _snapJs: null,
  muatSnap: function (r) {
    if (window.snap && window.snap.pay) return Promise.resolve();
    if (!r.client_key) return Promise.reject(new Error('tanpa client key'));
    if (!this._snapJs) this._snapJs = new Promise(function (ok, gagal) {
      var sc = document.createElement('script'); sc.src = r.sandbox ? 'https://app.sandbox.midtrans.com/snap/snap.js' : 'https://app.midtrans.com/snap/snap.js';
      sc.setAttribute('data-client-key', r.client_key); sc.onload = ok; sc.onerror = function () { Wali._snapJs = null; gagal(new Error('snap.js gagal dimuat')); };
      document.head.appendChild(sc); setTimeout(function () { gagal(new Error('snap.js lambat')); }, 12000);
    });
    return this._snapJs;
  },
  bukaSnap: function (r) {
    var self = this;
    if (r.qris) { this.muatBayar(false); return QrisPondok.tampil(r, { selesai: function () { self.segarkan(); }, batal: function (id) { T('wali.bayarBatal', { id: id }).then(function (x) { UI.toast(x.pesan || 'Dibatalkan.'); self.segarkan(); }).catch(self.tangani); } }); }   // v2.0.84: QRIS Pondok
    this.muatBayar('Membuka halaman pembayaran…');
    this.muatSnap(r).then(function () {
      self.muatBayar(false);
      window.snap.pay(r.token, {
        onSuccess: function () { self.tungguOnline(r.id); },
        onPending: function () { self.tungguOnline(r.id); },
        onError: function () { UI.toast('Pembayaran gagal. Silakan coba lagi.', 'gagal'); self.segarkan(); },
        onClose: function () { T('wali.bayarCek', { id: r.id }, { diam: true }).then(function (c) { if (c.status === 'lunas') self.tungguOnline(r.id); else { UI.toast('Pembayaran belum selesai. Anda bisa melanjutkannya dari kartu kuning.', 'info'); self.segarkan(); } }).catch(function () { self.segarkan(); }); }
      });
    }).catch(function () {
      // Cadangan: pindah ke halaman Midtrans di tab yang sama. Setelah bayar, Midtrans mengembalikan ke Portal Wali (?bayar=ID).
      self.muatBayar('Mengalihkan ke halaman pembayaran…');
      location.href = r.url;
    });
  },
  a_topup: function () {
    var self = this, z = this.online, d = this.d;
    if (!z) return this.isiOnline().then(function () { if (self.online) self.a_topup(); });
    if (!z.topup) return UI.toast('Isi saldo online belum dibuka pondok. Silakan titip di loket.', 'info');
    var biaya = function (m, n) { return !m ? 0 : m.tipe === 'rp' ? Math.round(m.nilai) : Math.ceil(n * m.nilai / 100); };
    UI.modal({ judul: 'Isi saldo dari rumah', sub: d.santri.nama + (z.sandbox && z.midtrans ? ' · MODE UJI COBA' : ''), ok: 'Lanjut bayar',
      isi: '<div class="f"><label>Isi ke</label><div class="tr-sumber"><label class="tr-src saku"><input type="radio" name="jenis" value="saku" checked><span><b>Uang saku</b><small>Saldo sekarang ' + rp(d.saldo) + ' · untuk jajan</small></span></label>' +
          '<label class="tr-src tabung"><input type="radio" name="jenis" value="tabungan"><span><b>Tabungan</b><small>Saldo sekarang ' + rp(d.tabungan) + ' · tidak untuk jajan</small></span></label></div></div>' +
        '<div class="f"><label for="wlTopN">Nominal</label><div class="chip-hp wl-chip-nom">' + [50000, 100000, 200000, 500000].map(function (n) { return '<button type="button" class="chip" data-nom="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div>' +
          '<div class="rp-in"><input class="in besar" id="wlTopN" name="nominal" inputmode="numeric" placeholder="0"></div><small class="sub">Minimal Rp10.000' + (z.maks_topup ? ', maksimal ' + rp(z.maks_topup) : '') + '.</small></div>' +
        '<div class="f"><label>Metode pembayaran</label><div class="wl-metode">' + z.metode.map(function (m, i) { return '<label><input type="radio" name="metode" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(m.label) + '</b><small>' + esc(m.sub) + ' · ' + QrisPondok.biayaTeks(m) + '</small></span></label>'; }).join('') + '</div></div>' +
        '<div class="wl-rincian" id="wlRinciT"></div>' +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Saldo bertambah otomatis begitu pembayaran diterima. Biaya layanan tidak mengurangi saldo yang diisi.</span></p>',
      siap: function (el) {
        var nom = $('#wlTopN', el); UI.rpInput(nom);
        var hitung = function () {
          var n = angka(nom.value), mid = ($('[name=metode]:checked', el) || {}).value, m = z.metode.filter(function (x) { return x.id === mid; })[0], b = n ? biaya(m, n) : 0, ke = ($('[name=jenis]:checked', el) || {}).value === 'tabungan' ? 'Tabungan' : 'Uang saku';
          var qp = m && m.manual;
          $('#wlRinciT', el).innerHTML = '<div><span>' + ke + '</span><b>' + rp(n) + '</b></div>' + (qp ? '<div><span>Kode unik (ikut masuk saldo)</span><b>Rp1–499</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n) + ' + kode unik</b></div>' : '<div><span>Biaya layanan</span><b>' + rp(b) + '</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n + b) + '</b></div>');
          $$('[data-nom]', el).forEach(function (c) { c.classList.toggle('aktif', Number(c.dataset.nom) === n); });
          var ok = $('[data-ok]', el); if (ok) ok.textContent = n ? (qp ? 'Tampilkan QRIS' : 'Bayar ' + rp(n + b)) : 'Isi nominal';
        };
        $$('[data-nom]', el).forEach(function (c) { c.addEventListener('click', function () { nom.value = Number(c.dataset.nom).toLocaleString('id-ID'); hitung(); }); });
        el.addEventListener('input', hitung); el.addEventListener('change', hitung); hitung();
      },
      saatOk: function (el) {
        var f = UI.form(el), n = angka(f.nominal);
        if (n < 10000) { UI.toast('Nominal minimal Rp10.000.', 'tunggu'); return false; }
        if (z.maks_topup && n > z.maks_topup) { UI.toast('Nominal maksimal ' + rp(z.maks_topup) + '.', 'tunggu'); return false; }
        if (n % 1000) { UI.toast('Bulatkan nominal ke ribuan.', 'tunggu'); return false; }
        self.bayarMidtrans('wali.topupBuat', { id_orang: d.santri.id, jenis: f.jenis, nominal: n, metode: f.metode }); return true;
      } });
  },
  tungguOnline: function (id, url) {
    var self = this, selesai = false, n = 0;
    var m = UI.modal({ judul: 'Menunggu pembayaran', kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn" id="wlCekB">Saya sudah bayar</button>',
      isi: '<div class="wl-tunggu"><span class="wl-putar">' + ikon('segar', 'k putar') + '</span><p>Selesaikan pembayaran di halaman Midtrans. Status lunas muncul otomatis di sini.</p><small id="wlTungguS">Memeriksa status…</small></div>',
      saatTutup: function () { selesai = true; self.segarkan(); } });
    var cek = function (manual) {
      if (selesai) return;
      T('wali.bayarCek', { id: id }, { diam: true }).then(function (r) {
        if (selesai) return;
        var s = $('#wlTungguS', m.el); if (s) s.textContent = r.pesan || r.status;
        if (r.status === 'lunas') { selesai = true; var topup = /^TO-/.test(r.no_kuitansi || ''); m.el.querySelector('.modal-isi').innerHTML = '<div class="wl-tunggu ok"><span class="wl-centang">' + ikon('centang') + '</span><p><b>' + (topup ? 'Saldo berhasil diisi' : 'Pembayaran diterima') + '</b></p><small>' + (topup ? 'No. ' + esc(r.no_kuitansi) + '. Saldo sudah bisa dipakai.' : 'Kuitansi ' + esc(r.no_kuitansi || '') + ' tersedia di menu Tagihan → Kuitansi.') + '</small>' + (r.no_kuitansi ? '<button type="button" class="btn dua mt" data-kw="' + esc(r.no_kuitansi) + '">Lihat kuitansi</button>' : '') + '</div>'; var kb = m.el.querySelector('[data-kw]'); if (kb) kb.addEventListener('click', function (ev) { ev.stopPropagation(); T('wali.kuitansi', { no: kb.dataset.kw }).then(function (k) { Struk.pratinjau(k, 'KUITANSI PEMBAYARAN'); }).catch(UI.galat); }); UI.toast('Pembayaran diterima. Terima kasih!'); return; }
        if (r.status !== 'pending') { selesai = true; UI.toast(r.pesan || 'Pembayaran tidak selesai.', 'tunggu'); m.tutup(); return; }
        if (manual) UI.toast('Belum ada pembayaran masuk. Coba lagi sebentar.', 'info');
      }).catch(function () { });
    };
    $('#wlCekB', m.el).addEventListener('click', function () { cek(true); });
    var putar = function () { if (selesai || ++n > 75) return; if (!document.hidden) cek(false); setTimeout(putar, 8000); };
    setTimeout(putar, 6000);
  },
  /* ---------- Tarik tunai (F29) ---------- */
  isiTarik: function () {
    var self = this, idA = this.d.santri.id;
    Q('wali.tarik', {}, { paksa: true }).then(function (z) {
      var el = $('#wlTarik'); if (!el) return;
      var a = z.anak.filter(function (x) { return x.id === idA; })[0] || {}, rows = z.rows.filter(function (r) { return r.id_orang === idA; });
      var lbl = { menunggu: ['Menunggu persetujuan', 'tunggu'], disetujui: ['Siap diambil', 'info'], dicairkan: ['Sudah diambil', 'ok'], ditolak: ['Ditolak', 'gagal'], batal: ['Dibatalkan', 'abu'], kedaluwarsa: ['Kedaluwarsa', 'abu'] };
      var siap = rows.filter(function (r) { return r.status === 'disetujui'; });
      el.innerHTML = siap.map(function (r) { return '<section class="wl-kode"><small>Kode pengambilan · ' + esc(r.sumber_label) + ' ' + rp(r.nominal) + '</small><b>' + esc(r.kode.slice(0, 3) + ' ' + r.kode.slice(3)) + '</b><span>Tunjukkan ke petugas loket. Berlaku s.d. ' + tgl(r.kode_sampai, true) + ', sekali pakai.</span></section>'; }).join('') +
        '<section class="kartu wl-blok"><div class="wl-blok-kepala"><b>' + ikon('penarikan', 'k') + ' Tarik tunai</b></div>' +
          '<p class="wl-abu">Bisa ditarik: uang saku <b>' + rp(Math.max(0, a.saku_bebas || 0)) + '</b> · tabungan <b>' + rp(Math.max(0, a.tabungan_bebas || 0)) + '</b>. Disetujui Manajer Kopontren, lalu kode muncul di sini.</p>' +
          '<button type="button" class="btn penuh" data-aksi="tarik">' + ikon('tambah', 'k') + ' Ajukan tarik tunai</button></section>' +
        (rows.length ? '<section class="kartu daftar-hp">' + rows.map(function (r) { var l = lbl[r.status] || [r.status, 'abu'];
          return '<div class="item-hp">' + UI.itemHp({ ikon: 'penarikan', ikonWarna: r.status === 'ditolak' ? 'merah' : '', judul: r.sumber_label + ' · ' + rp(r.nominal), sub: tgl(r.waktu, true) + ' · ' + r.alasan + (r.catatan ? ' — ' + r.catatan : ''), kananSub: '<span class="pil ' + l[1] + '">' + l[0] + '</span>' + (r.status === 'menunggu' || r.status === 'disetujui' ? '<button type="button" class="btn hantu kecil" data-batal-tarik="' + esc(r.id) + '">Batalkan</button>' : ''), kanan: '' }) + '</div>'; }).join('') + '</section>' : '');
      self.tarikData = a;
    }).catch(function (er) { self.tangani(er); });
  },
  a_tarik: function () {
    var self = this, d = this.d, a = this.tarikData || {};
    UI.modal({ judul: 'Ajukan tarik tunai', sub: d.santri.nama, ok: 'Kirim pengajuan',
      isi: '<div class="f"><label>Ambil dari</label><div class="wl-pilih wl-pilih-ok"><label><input type="radio" name="sumber" value="saku" checked><span>Uang saku · ' + rp(Math.max(0, a.saku_bebas || 0)) + '</span></label><label><input type="radio" name="sumber" value="tabungan"><span>Tabungan · ' + rp(Math.max(0, a.tabungan_bebas || 0)) + '</span></label></div></div>' +
        '<div class="f"><label>Nominal</label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div></div>' +
        '<div class="f"><label>Alasan</label><input class="in" name="alasan" maxlength="200" placeholder="mis. Ongkos pulang liburan"></div>' +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Saldo langsung ditahan. Setelah Kabag Keuangan menyetujui, kode 6 angka muncul di sini. Ambil uangnya di loket pondok dalam 3 hari.</span></p>',
      siap: function (el) { UI.rpInput($('[name=nominal]', el)); },
      saatOk: function (el) { var f = UI.form(el); if (!angka(f.nominal)) { UI.toast('Isi nominal.', 'tunggu'); return false; }
        return T('wali.tarikAjukan', { id_orang: d.santri.id, sumber: f.sumber, nominal: angka(f.nominal), alasan: f.alasan }).then(function (r) { UI.toast(r.pesan); self.segarkan(); }); } });
  },
  h_akun: function (d) {
    var s = d.surat;
    var M = this.mhs();
    return '<section class="kartu wl-profil"><div class="avatar">' + esc(inisial(Sesi.me.nama || 'W')) + '</div><div><b>' + esc(Sesi.me.nama || '') + '</b><small>' + (M ? 'Mahasiswa · NIS ' + esc(d.santri.nis || '') + (d.santri.kelas ? ' · ' + esc(d.santri.kelas) : '') : 'Wali dari ' + esc(this.b.anak.map(function (a) { return a.nama.split(' ')[0]; }).join(', '))) + '</small></div></section>' +
      (M ? '<section class="kartu daftar-hp"><button type="button" class="item-hp klik wl-baris" data-aksi="pin">' + UI.itemHp({ ikon: 'gembok', ikonWarna: d.santri.punya_pin && d.santri.pin_sendiri ? 'hijau' : 'emas', judul: d.santri.punya_pin && d.santri.pin_sendiri ? 'Ganti PIN dompet' : 'Buat PIN dompet', sub: d.santri.pin_terkunci ? 'Terkunci 15 menit karena 3 kali salah' : 'PIN 6 angka yang Anda ketik di kasir saat belanja', panah: true }) + '</button></section>' : '') +
      '<section class="kartu wl-blok"><div class="wl-blok-kepala"><b>' + ikon('suratbebas', 'k') + ' Surat bebas administrasi</b></div>' +
        '<p class="wl-abu">' + esc(d.santri.nama) + ': ' + (s.boleh ? (s.dispensasi ? 'boleh terbit dengan dispensasi sampai ' + tgl(s.dispensasi.sampai) + '.' : 'semua tagihan jatuh tempo sudah lunas.') : 'masih ada tagihan jatuh tempo ' + rp(s.sisa) + '.') + '</p>' +
        (s.boleh ? '<button type="button" class="btn penuh" data-aksi="surat">' + ikon('tambah', 'k') + ' Buat surat bebas</button>' : '<button type="button" class="btn dua penuh" data-ke="tagihan">Lihat tagihan</button>') +
        (s.daftar.length ? '<div class="daftar-hp mt">' + s.daftar.map(function (x) { var habis = String(x.sampai) < hariIniLokal(); return '<button type="button" class="item-hp klik wl-baris" data-surat="' + esc(x.no) + '">' + UI.itemHp({ ikon: 'suratbebas', judul: x.keperluan, sub: x.no + ' · berlaku s.d. ' + tgl(x.sampai), kananSub: habis ? '<span class="pil abu">Kedaluwarsa</span>' : '<span class="pil ok">Berlaku</span>', kanan: '', panah: true }) + '</button>'; }).join('') + '</div>' : '') + '</section>' +
      '<section class="kartu daftar-hp">' +
        (Instal.terpasang() ? '' : '<button type="button" class="item-hp klik wl-baris" data-instal="' + this.nmPortal() + '">' + UI.itemHp({ ikon: 'unduh', ikonWarna: 'hijau', judul: 'Pasang aplikasi di HP', sub: 'Buka ' + this.nmPortal() + ' langsung dari layar utama', panah: true }) + '</button>') +
        '<button type="button" class="item-hp klik wl-baris" data-aksi="sandi">' + UI.itemHp({ ikon: 'gembok', judul: 'Ganti PIN masuk', sub: 'PIN 6 angka untuk masuk ' + this.nmPortal(), panah: true }) + '</button>' +
        '<button type="button" class="item-hp klik wl-baris" data-aksi="semua">' + UI.itemHp({ ikon: 'keluar', judul: 'Keluar dari perangkat lain', sub: 'Bila akun pernah dipakai di HP lain', panah: true }) + '</button>' +
        '<button type="button" class="item-hp klik wl-baris" data-aksi="keluar">' + UI.itemHp({ ikon: 'keluar', ikonWarna: 'merah', judul: 'Keluar' }) + '</button></section>' +
      '<a class="wl-tautan" href="./verifikasi.html">' + ikon('qr', 'k') + ' Cek keaslian kuitansi / surat</a>';
  },

  /* ---------- Aksi ---------- */
  klik: function (e) {
    var b;
    if (this.tab === 'dompet' && this.wdKlik && this.wdKlik(e)) return;
    if ((b = e.target.closest('[data-ke]'))) { if (b.dataset.sub) this.subSaku = b.dataset.sub; return this.ke(b.dataset.ke); }
    if ((b = e.target.closest('[data-subt]'))) { this.subTagihan = b.dataset.subt; return this.gambar(); }
    if ((b = e.target.closest('[data-subs]'))) { this.subSaku = b.dataset.subs; return this.gambar(); }
    if ((b = e.target.closest('[data-kw]'))) return T('wali.kuitansi', { no: b.dataset.kw }).then(function (k) { Struk.pratinjau(k, 'KUITANSI PEMBAYARAN'); }).catch(this.tangani);
    if ((b = e.target.closest('[data-surat]'))) return T('wali.suratLihat', { no: b.dataset.surat }).then(function (x) { Wali.tampilSurat(x); }).catch(this.tangani);
    if ((b = e.target.closest('[data-cek-online]'))) { return UI.tombolSibuk(b, T('wali.bayarCek', { id: b.dataset.cekOnline }).then(function (r) { UI.toast(r.pesan || r.status, r.status === 'lunas' ? 'ok' : 'info'); Wali.segarkan(); })).catch(Wali.tangani); }
    if ((b = e.target.closest('[data-lanjut]'))) { var rl = ((Wali.online || {}).rows || []).filter(function (x) { return x.id === b.dataset.lanjut; })[0]; if (rl) Wali.bukaSnap(Object.assign({ id: rl.id, token: rl.token, url: rl.url, client_key: Wali.online.client_key, sandbox: Wali.online.sandbox }, rl.qris || {})); return; }
    if ((b = e.target.closest('[data-batal-online]'))) { var ido = b.dataset.batalOnline; return UI.konfirmasi('Batalkan pembayaran online', 'Batalkan transaksi ini? Jangan batalkan bila Anda sudah membayar.', 'Batalkan', true).then(function (y) { if (y) T('wali.bayarBatal', { id: ido }).then(function (r) { UI.toast(r.pesan || r.status); Wali.segarkan(); }).catch(Wali.tangani); }); }
    if ((b = e.target.closest('[data-batal-tarik]'))) { var idt = b.dataset.batalTarik; return UI.konfirmasi('Batalkan tarik tunai', 'Batalkan pengajuan ini? Saldo dilepas kembali.', 'Batalkan', true).then(function (y) { if (y) T('wali.tarikBatal', { id: idt }).then(function (r) { UI.toast(r.pesan); Wali.segarkan(); }).catch(Wali.tangani); }); }
    if ((b = e.target.closest('[data-batal-izin]'))) { var id = b.dataset.batalIzin; return UI.konfirmasi('Batalkan izin', 'Batalkan pengajuan izin ini? Pos akan menolak santri ini.', 'Batalkan', true).then(function (y) { if (y) T('wali.izinBatal', { id: id }).then(function (r) { UI.toast(r.pesan); Wali.gambar(); }).catch(Wali.tangani); }); }
    if ((b = e.target.closest('[data-mh]'))) return this.lihatMahram(b.dataset.mh);
    if ((b = e.target.closest('[data-aksi]'))) { var f = this['a_' + b.dataset.aksi]; if (f) f.call(this, b); }
  },
  a_jajan: function () {
    var self = this, d = this.d, j = d.jajan;
    UI.modal({ judul: 'Atur jajan', sub: d.santri.nama, ok: 'Simpan',
      isi: '<div class="f"><label>Batas jajan per hari</label><div class="rp-in"><input class="in besar" name="batas" inputmode="numeric" value="' + (j.batas_wali ? Number(j.batas_wali).toLocaleString('id-ID') : '') + '" placeholder="' + (j.bawaan ? Number(j.bawaan).toLocaleString('id-ID') : 'Bawaan pondok') + '"></div>' +
          '<small class="wl-abu">' + (j.batas_wali ? 'Kosongkan untuk memakai batas bawaan pondok' + (j.bawaan ? ' (' + rp(j.bawaan) + ')' : '') + '.' : 'Saat ini memakai batas bawaan pondok' + (j.bawaan ? ' ' + rp(j.bawaan) : '') + '.') + (j.batas_maks ? ' Maksimal ' + rp(j.batas_maks) + '.' : '') + ' Berlaku untuk total belanja di semua unit usaha.</small></div>' +
        (false ? '<div class="f"><label>Blokir kategori</label><div class="wl-pilih">' + j.kategori.map(function (k) { return '<label><input type="checkbox" name="kat" value="' + esc(k) + '"' + (j.kategori_diblokir.indexOf(k) > -1 ? ' checked' : '') + '><span>' + esc(k) + '</span></label>'; }).join('') + '</div></div>' : '') +
        (j.usaha.length ? '<div class="f"><label>Blokir unit usaha</label><div class="wl-pilih">' + j.usaha.map(function (u) { return '<label><input type="checkbox" name="usaha" value="' + esc(u.id) + '"' + (j.usaha_diblokir.indexOf(u.id) > -1 ? ' checked' : '') + '><span>' + esc(u.nama) + '</span></label>'; }).join('') + '</div></div>' : '') +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Kasir menolak belanja di kategori/unit yang diblokir sebelum PIN diminta.</span></p>',
      siap: function (el) { UI.rpInput($('[name=batas]', el)); },
      saatOk: function (el) {
        var kat = $$('[name=kat]:checked', el).map(function (x) { return x.value; }), us = $$('[name=usaha]:checked', el).map(function (x) { return x.value; });
        return T('wali.jajan', { id: d.santri.id, batas: angka($('[name=batas]', el).value), kategori_diblokir: kat, usaha_diblokir: us }).then(function (r) { UI.toast(r.pesan); self.segarkan(); });
      } });
  },
  a_pin: function () {
    var self = this, d = this.d, M = this.mhs(), perluLama = M && d.santri.punya_pin && d.santri.pin_sendiri;   // v2.0.69
    if (!M && d.santri.mahasiswa) return UI.toast('Mahasiswa membuat PIN dompetnya sendiri di Portal Mahasiswa.', 'info');
    UI.modal({ judul: (M ? (perluLama ? 'Ganti' : 'Buat') + ' PIN dompet' : (d.santri.punya_pin ? 'Ganti' : 'Buat') + ' PIN jajan'), sub: M ? 'Diketik di kasir saat belanja' : d.santri.nama, ok: 'Simpan PIN',
      isi: '<p class="bantu">' + ikon('info', 'k') + '<span>' + (M ? 'PIN 6 angka ini Anda ketik di kasir setiap belanja. Harus berbeda dengan PIN masuk. Jangan beri tahu siapa pun.' + (d.santri.punya_pin && !d.santri.pin_sendiri ? ' PIN jajan lama (dari wali) langsung diganti.' : '') : 'PIN 6 angka diketik anak di kasir setiap belanja. Hindari tanggal lahir, NIS, atau angka berurutan.') + '</span></p>' +
        (perluLama ? '<div class="f"><label>PIN dompet lama</label><input class="in besar pin-in" name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div>' : '') +
        '<div class="f"><label>PIN baru</label><input class="in besar pin-in" name="pin" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="off" placeholder="••••••"></div>' +
        '<div class="f"><label>Ulangi PIN</label><input class="in besar pin-in" name="ulang" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div>',
      siap: function (el) { $$('.pin-in', el).forEach(function (i) { i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); }); }); setTimeout(function () { $(perluLama ? '[name=lama]' : '[name=pin]', el).focus(); }, 80); },
      saatOk: function (el) {
        var p = $('[name=pin]', el).value, u = $('[name=ulang]', el).value;
        if (!/^\d{6}$/.test(p)) { UI.toast('PIN harus 6 angka.', 'tunggu'); return false; }
        if (p !== u) { UI.toast('Kedua PIN tidak sama.', 'tunggu'); return false; }
        return T('wali.pin', { id: d.santri.id, pin: p, lama: perluLama ? $('[name=lama]', el).value : '' }).then(function (r) { UI.toast(r.pesan); self.segarkan(); });
      } });
  },
  a_keTabungan: function () {
    var self = this, d = this.d;
    if (d.saldo < 1000) return UI.toast('Saldo uang saku belum cukup untuk dipindahkan.', 'tunggu');
    UI.modal({ judul: 'Pindah ke tabungan', sub: d.santri.nama, ok: 'Pindahkan',
      isi: '<div class="wl-angka dua kecil"><div><small>Uang saku</small><b>' + rp(d.saldo) + '</b></div><div class="ungu"><small>Tabungan</small><b>' + rp(d.tabungan) + '</b></div></div>' +
        '<div class="f"><label>Nominal dipindah</label><div class="rp-in"><input class="in besar" name="n" inputmode="numeric" placeholder="0"></div></div>' +
        '<div class="chip-hp">' + [20000, 50000, 100000].filter(function (v) { return v <= d.saldo; }).map(function (v) { return '<button type="button" data-n="' + v + '">' + rp(v) + '</button>'; }).join('') + '<button type="button" data-n="' + d.saldo + '">Semua</button></div>' +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Tabungan tidak bisa dipakai jajan. Pengambilan tabungan lewat Kabag Keuangan.</span></p>',
      siap: function (el) { var i = $('[name=n]', el); UI.rpInput(i); el.addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) i.value = Number(b.dataset.n).toLocaleString('id-ID'); }); },
      saatOk: function (el) { var n = angka($('[name=n]', el).value); if (n < 1000) { UI.toast('Nominal minimal Rp1.000.', 'tunggu'); return false; }
        return T('wali.keTabungan', { id: d.santri.id, nominal: n }).then(function (r) { UI.toast(r.pesan); self.segarkan(); }); } });
  },
  a_surat: function () {
    var self = this, d = this.d;
    if (!d.surat.boleh) { this.ke('akun'); return UI.toast('Masih ada tagihan jatuh tempo ' + rp(d.surat.sisa) + '.', 'tunggu'); }
    UI.modal({ judul: 'Surat bebas administrasi', sub: d.santri.nama, ok: 'Terbitkan',
      isi: '<div class="f"><label>Keperluan</label><input class="in" name="kep" list="dlKep" placeholder="mis. Ujian Akhir Semester Ganjil" maxlength="80"><datalist id="dlKep"><option value="Ujian Akhir Semester"><option value="Ujian Tengah Semester"><option value="Pengambilan ijazah"><option value="Pengambilan raport"><option value="Pindah sekolah"></datalist></div>' +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Surat berlaku 30 hari dan memuat QR untuk cek keaslian.' + (d.surat.dispensasi ? ' Diterbitkan atas dispensasi Kabag Keuangan.' : '') + '</span></p>',
      saatOk: function (el) { var k = $('[name=kep]', el).value.trim(); if (!k) { UI.toast('Isi keperluan surat.', 'tunggu'); return false; }
        return T('wali.surat', { id: d.santri.id, keperluan: k }).then(function (r) { UI.toast(r.pesan); self.segarkan(); Wali.tampilSurat(r.surat); }); } });
  },
  a_sandi: function () {
    UI.modal({ judul: 'Ganti PIN masuk', ok: 'Simpan',
      isi: '<div class="f"><label>PIN lama</label><input class="in pin-masuk" name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div>' +
        '<div class="f"><label>PIN baru (6 angka)</label><input class="in pin-masuk" name="baru" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>' +
        '<small class="wl-abu">' + (this.mhs() ? 'Hindari angka kembar, berurutan, atau potongan NIS/NIM. PIN ini berbeda dengan PIN dompet di kasir.' : 'Hindari angka kembar, berurutan, atau potongan nomor HP. PIN ini berbeda dengan PIN jajan anak di kasir.') + '</small>',
      siap: function (el) { $$('.pin-masuk', el).forEach(function (i) { i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); }); }); },
      saatOk: function (el) { var f = UI.form(el); return T(Wali.mhs() ? 'auth.gantiPinMhs' : 'auth.gantiPin', { lama: f.lama, baru: f.baru }).then(function (r) { UI.toast(r.pesan); }); } });
  },
  a_semua: function () { UI.konfirmasi('Keluar dari perangkat lain', 'Semua sesi akun ini di perangkat lain akan diakhiri. Di HP ini Anda juga perlu masuk lagi.', 'Lanjutkan').then(function (y) { if (y) T('auth.keluarSemua', {}).then(function (r) { UI.toast(r.pesan); Sesi.hapus(); setTimeout(function () { location.reload(); }, 600); }).catch(UI.galat); }); },
  a_keluar: function () { UI.konfirmasi('Keluar', 'Keluar dari ' + this.nmPortal() + ' di HP ini?', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); location.hash = ''; location.reload(); } }); },

  /* ---------- Surat bebas: tampilan & cetak A4 ---------- */
  htmlSurat: function (x) {
    var verif = (CFG.VERIFIKASI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'verifikasi.html')) + '#' + encodeURIComponent(x.qr);
    return '<div class="surat-bebas"><div class="sb-kop"><img src="./img/logo-lengkap.png" alt="SITARA"><div><b>' + esc(x.lembaga) + '</b><small>' + esc(x.sub) + '</small></div></div>' +
      '<h2>SURAT KETERANGAN BEBAS ADMINISTRASI</h2><p class="sb-no">Nomor: ' + esc(x.no) + '</p>' +
      '<p>Bagian Keuangan ' + esc(x.lembaga) + ' menerangkan bahwa santri berikut:</p>' +
      '<table><tr><td>Nama</td><td>' + esc(x.nama) + '</td></tr><tr><td>NIS / NISN</td><td>' + esc(x.nis) + ' / ' + esc(x.nisn || '-') + '</td></tr><tr><td>Unit / Kelas</td><td>' + esc(x.unit) + ' / ' + esc(x.kelas) + '</td></tr><tr><td>Keperluan</td><td>' + esc(x.keperluan) + '</td></tr></table>' +
      '<p>' + (x.dasar === 'dispensasi' ? 'telah memperoleh <b>dispensasi administrasi</b> dari Kabag Keuangan sehingga dapat mengikuti kegiatan di atas.' : 'telah <b>menyelesaikan seluruh kewajiban administrasi</b> yang jatuh tempo hingga tanggal surat ini diterbitkan.') + '</p>' +
      '<p>Surat ini berlaku sampai <b>' + tgl(x.sampai) + '</b>.</p>' +
      '<div class="sb-kaki"><div class="sb-qr">' + Struk.qrSvg(verif, 110) + '<small>Pindai untuk cek keaslian</small></div><div class="sb-ttd"><small>Diterbitkan ' + tgl(String(x.dibuat).slice(0, 10)) + '</small><b>' + esc(x.penandatangan) + '</b><small>Dokumen elektronik sah tanpa tanda tangan basah</small></div></div></div>';
  },
  tampilSurat: function (x) {
    var self = this;
    Struk.muatQr().catch(function () { }).then(function () {
      UI.modal({ judul: 'Surat bebas administrasi', sub: x.no, lebar: true, kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn" data-cetak>' + ikon('cetak', 'k') + ' Cetak / simpan PDF</button>',
        isi: '<div class="sb-bungkus">' + self.htmlSurat(x) + '</div>',
        siap: function (el) { $('[data-cetak]', el).addEventListener('click', function () { Struk.cetakA4(self.htmlSurat(x)); }); } });
    });
  }
};
function labelMutasiWali(j) { return { topup_tunai: 'Titip tunai di loket', batal_topup: 'Pembatalan titip di loket', batal_setor: 'Pembatalan setoran tabungan', topup_online: 'Isi saldo online', belanja: 'Belanja', batal_belanja: 'Pembatalan belanja', saldo_awal: 'Saldo awal', pindah_ke_tabungan: 'Pindah ke tabungan', tarik_tunai: 'Tarik tunai', kelebihan_online: 'Kelebihan bayar online' }[j] || j; }
function hariIniLokal() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2); }

Wali.mulai();
if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
