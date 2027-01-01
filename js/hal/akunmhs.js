/* SITARA — Akun Mahasiswa (v2.0.69): mahasiswa (santri unit STIQ) masuk Portal Mahasiswa dengan NIS/NIM + PIN.
   PIN awal = 4 angka terakhir NIS; saat pertama masuk mahasiswa wajib membuat PIN 6 angka.
   Admin mengumumkan cara masuk, me-reset PIN yang lupa, membuka kunci, atau menonaktifkan akun. */
var AkunMhs = {
  STATUS: { belum: ['tunggu', 'Belum pernah masuk'], aktif: ['ok', 'Aktif'], terkunci: ['gagal', 'Terkunci'], nonaktif: ['abu', 'Nonaktif'] },
  pil: function (s) { var m = this.STATUS[s] || ['abu', s]; return '<span class="pil ' + m[0] + '">' + m[1] + '</span>'; },
  urlPortal: function () { return (CFG.PORTAL_WALI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'wali.html')).replace(/[?#].*$/, '') + '?m=mhs'; },
  samar: function (n) { n = String(n || ''); return n.length > 4 ? n.slice(0, n.length - 4).replace(/./g, '•') + n.slice(-4) : n; },
  /** Lembar A4 cara masuk (tanpa rahasia): nama, NIS tersamar, PIN awal = 4 angka terakhir NIS, QR alamat portal. */
  cetakKartu: function (list) {
    var self = this, lb = (Sesi.boot && Sesi.boot.lembaga) || {};
    Struk.muatQr().catch(function () { }).then(function () {
      Struk.cetakA4('<div class="kartu-akun-lembar"><h2>Cara masuk Portal Mahasiswa SITARA</h2><div class="kartu-akun-grid">' + list.map(function (a) {
        return '<div class="kartu-akun"><div class="ka-kepala"><img src="./img/logo-ikon.png" alt=""><div><b>Portal Mahasiswa SITARA</b><small>' + esc(lb.nama || 'Pondok Pesantren An-Nur') + '</small></div></div>' +
          '<div class="ka-isi"><div><small>Nama</small><b>' + esc(a.nama) + '</b></div><div><small>Unit / kelas</small>' + esc([a.unit, a.kelas].filter(Boolean).join(' · ')) + '</div>' +
          '<div><small>NIS/NIM</small><code>' + esc(self.samar(a.nis)) + '</code></div><div><small>PIN awal</small><b>4 angka terakhir NIS/NIM</b></div></div>' +
          '<div class="ka-kaki"><div>' + Struk.qrSvg(self.urlPortal(), 76) + '</div><small>Pindai atau buka:<br><b>' + esc(self.urlPortal().replace(/^https?:\/\//, '')) + '</b><br>Setelah masuk, buat PIN baru 6 angka.</small></div></div>';
      }).join('') + '</div></div>');
    });
  },
  menu: function (m) {
    UI.modal({ judul: m.nama, sub: [m.nis ? 'NIS ' + m.nis : '', m.kelas].filter(Boolean).join(' · '), kaki: false,
      isi: '<div class="kartu daftar-hp">' +
        '<button type="button" class="item-hp klik aw-tombol" data-am="reset">' + UI.itemHp({ ikon: 'segar', judul: 'Reset PIN masuk', sub: 'Kembali ke 4 angka terakhir NIS/NIM; sesi lama diakhiri' }) + '</button>' +
        (m.pinDompet ? '<button type="button" class="item-hp klik aw-tombol" data-am="pindompet">' + UI.itemHp({ ikon: 'gembok', judul: 'Atur ulang PIN dompet', sub: (m.dompetTerkunci ? 'Terkunci karena 3 kali salah. ' : '') + 'Lupa PIN belanja di kasir. Saldo tidak berubah.' }) + '</button>' : '') +
        (m.status === 'terkunci' ? '<button type="button" class="item-hp klik aw-tombol" data-am="buka">' + UI.itemHp({ ikon: 'gembok', judul: 'Buka kunci saja', sub: 'Terkunci karena 5 kali PIN masuk salah' }) + '</button>' : '') +
        (m.status === 'nonaktif' ? '<button type="button" class="item-hp klik aw-tombol" data-am="aktif">' + UI.itemHp({ ikon: 'centang', judul: 'Aktifkan kembali' }) + '</button>'
          : '<button type="button" class="item-hp klik aw-tombol" data-am="nonaktif">' + UI.itemHp({ ikon: 'blokir', ikonWarna: 'merah', judul: 'Nonaktifkan akun', sub: 'Tidak bisa masuk Portal Mahasiswa sampai diaktifkan lagi' }) + '</button>') +
        '<button type="button" class="item-hp klik aw-tombol" data-am="cetak">' + UI.itemHp({ ikon: 'cetak', judul: 'Cetak kartu cara masuk' }) + '</button></div>',
      siap: function (el, tutup) {
        el.addEventListener('click', function (ev) {
          var a = ev.target.closest('[data-am]'); if (!a) return; tutup(); var k = a.dataset.am;
          if (k === 'cetak') return AkunMhs.cetakKartu([m]);
          if (k === 'reset') return AkunMhs.reset([m]);
          if (k === 'pindompet') return UI.konfirmasi('Atur ulang PIN dompet', 'PIN dompet <b>' + esc(m.nama) + '</b> akan dihapus. Saldo tidak berubah. Sampai mahasiswa membuat PIN baru di Portal Mahasiswa → Akun, dompetnya belum bisa dipakai belanja. Pastikan yang meminta benar-benar mahasiswa ini.', 'Hapus PIN dompet').then(function (y) {
            if (y) T('mhsakun.resetPinDompet', { id: m.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
          });
          T('mhsakun.status', { id: m.id, aksi: k }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
        });
      } });
  },
  reset: function (list) {
    return UI.konfirmasi('Reset PIN masuk', 'PIN masuk <b>' + list.length + ' mahasiswa</b> kembali ke <b>4 angka terakhir NIS/NIM</b>, kunci dibuka, dan sesi lama diakhiri. Mahasiswa diminta membuat PIN baru saat masuk.', 'Reset PIN').then(function (y) {
      if (y) T('mhsakun.reset', { ids: list.map(function (m) { return m.id; }) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
    });
  }
};

Router.daftar('akunmhs', {
  judul: 'Akun Mahasiswa',
  muat: function () { return [['mhsakun.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua';
    return Q('mhsakun.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var rows = d.rows, hit = { semua: rows.length, belum: 0, aktif: 0, masalah: 0 };
      rows.forEach(function (m) { if (m.status === 'belum' || m.status === 'aktif') hit[m.status]++; else hit.masalah++; });
      var F = { semua: 'Semua', belum: 'Belum pernah masuk', aktif: 'Sudah aktif', masalah: 'Terkunci / nonaktif' };
      var cocok = function (m) {
        var q = (st.q || '').toLowerCase();
        if (q && (m.nama + ' ' + m.nis + ' ' + m.kelas).toLowerCase().indexOf(q) < 0) return false;
        return st.f === 'semua' || (st.f === 'masalah' ? ['terkunci', 'nonaktif'].indexOf(m.status) > -1 : m.status === st.f);
      };
      var list = rows.filter(cocok), kurang = rows.filter(function (m) { return m.nisKurang; }).length;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Akun Mahasiswa</h1><p>Mahasiswa unit <b>' + esc(d.unit.join(', ')) + '</b> masuk Portal Mahasiswa dengan <b>NIS/NIM</b> dan <b>PIN awal 4 angka terakhir NIS/NIM</b>, lalu wajib membuat PIN baru 6 angka. Tagihan, saldo (uang saku), dan tabungan sama dengan yang dilihat walinya.</p></div>' +
          '<div class="aksi"><button type="button" class="btn dua" id="amCetak">' + ikon('cetak', 'k') + ' Cetak kartu cara masuk</button></div></div>' +
        (!d.siap ? '<div class="alert gagal mb">' + ikon('peringatan') + '<div><b>Kolom akun mahasiswa belum ada di sheet Santri.</b> Jalankan <code>setupAppEnvironment</code> sekali lagi di Apps Script SITARA.</div></div>' : '') +
        (!d.aktif ? '<div class="alert tunggu mb">' + ikon('info') + '<div>Portal Mahasiswa sedang <b>dimatikan</b>. Nyalakan di Pengaturan → <code>PORTAL_MAHASISWA_AKTIF</code> = ya.</div></div>' : '') +
        (kurang ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>' + kurang + ' mahasiswa belum punya NIS lengkap di SINAYA, sehingga belum bisa masuk dengan PIN awal.</div></div>' : '') +
        '<div class="alert info mb">' + ikon('info') + '<div>Alamat Portal Mahasiswa: <b>' + esc(AkunMhs.urlPortal()) + '</b> (halaman yang sama dengan Portal Wali, tab Mahasiswa).</div></div>' +
        '<div class="chips mb">' + Object.keys(F).map(function (k) { return '<button type="button" class="chip' + (st.f === k ? ' aktif' : '') + '" data-f="' + k + '">' + F[k] + ' <b>' + hit[k] + '</b></button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><div class="input-ik cari" style="flex:1">' + ikon('cari') + '<input class="in" id="amCari" placeholder="Cari nama, NIS, kelas…" value="' + esc(st.q || '') + '"></div></div>' +
          (list.length ? '<div class="daftar-hp">' + list.map(function (m) {
            return '<div class="item-hp klik" role="button" tabindex="0" data-m="' + esc(m.id) + '">' + UI.itemHp({ av: inisial(m.nama), judul: m.nama, pil: AkunMhs.pil(m.status),
              sub: [m.nis ? 'NIS ' + m.nis : 'NIS kosong', m.unit, m.kelas, m.kategori === 'MUKIM' ? 'mukim' : m.kategori ? 'nonmukim' : ''].filter(Boolean).join(' · ') + (m.masuk ? ' · masuk ' + tgl(m.masuk, true) : ''),
              kanan: m.pinDompet ? '<span class="pil ' + (m.dompetTerkunci ? 'gagal' : 'ok') + '">PIN dompet</span>' : '<span class="pil tunggu">Belum PIN dompet</span>', panah: true }) + '</div>';
          }).join('') + '</div>' : UI.kosong(rows.length ? 'Tidak ada yang cocok' : 'Belum ada mahasiswa', rows.length ? 'Ubah kata kunci atau saringan.' : 'Mahasiswa diambil dari santri unit ' + d.unit.join(', ') + ' yang aktif.', 'santri')) + '</div>';
      ctx.el.addEventListener('click', function (e) {
        var f = e.target.closest('[data-f]'); if (f) { st.f = f.dataset.f; return Router.tampilkan({ diam: true }); }
        if (e.target.closest('#amCetak')) return AkunMhs.cetakKartu(list.filter(function (m) { return m.nis && !m.nisKurang; }));
        var b = e.target.closest('[data-m]'); if (b) AkunMhs.menu(rows.filter(function (m) { return m.id === b.dataset.m; })[0]);
      });
      ctx.el.addEventListener('keydown', function (e) { var b = e.target.closest('[data-m]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
      var c = $('#amCari', ctx.el); c.addEventListener('input', debounce(function () { st.q = c.value; Router.tampilkan({ diam: true }); var c2 = $('#amCari'); if (c2) { c2.focus(); c2.setSelectionRange(c2.value.length, c2.value.length); } }, 300));
    });
  }
});
