/* Halaman: Unit Usaha (F37), Pengguna & Peran (F28), Pengaturan, Log Aktivitas. */
Router.daftar('usaha', {
  judul: 'Unit Usaha',
  muat: function () { return [['usaha.list', {}]]; },
  render: function (ctx) {
    return Q('usaha.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var st = ctx.st, u = d.usaha.filter(function (x) { return x.id === st.pilih; })[0] || d.usaha[0];
      if (Sesi.is('PENGELOLA_USAHA') || st.tab === 'dash') return dashUsaha(ctx, d, u);
      var ikUsaha = function (j) { return /kantin/i.test(j) ? 'makanan' : /laundry/i.test(j) ? 'laundry' : 'kebutuhan'; };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Unit Usaha</h1><p>Kelola unit usaha pondok, mitra luar pondok, penanggung jawab, kasir, dan perangkat kasir.</p></div><div class="aksi"><button class="btn dua" data-dash>' + ikon('laporan', 'k') + ' Dashboard penjualan</button>' + (d.boleh.ubah ? '<button class="btn" data-usaha="">' + ikon('tambah', 'k') + ' Tambah Unit Usaha</button>' : '') + '</div></div>' +
        (d.float ? (function () { var pr = Math.min(100, d.float.total / d.float.batas * 100), luar = d.usaha.filter(function (x) { return x.mitra === 'luar'; }).length; return '<div class="kartu p mb float-kartu"><div class="float-atas"><div><small>Total saldo belanja pengguna (dana float)</small><b>' + rp(d.float.total) + '</b></div><div class="float-kanan"><span class="pil ' + (pr >= 80 ? 'gagal' : pr >= 50 ? 'tunggu' : 'ok') + '">' + pr.toFixed(pr < 1 ? 2 : 0) + '% dari Rp1 miliar</span>' + (luar ? '<span class="pil ' + (d.mitraAktif ? 'emas' : 'abu') + '">' + luar + ' mitra luar · ' + (d.mitraAktif ? 'dibuka' : 'DITUTUP') + '</span>' : '') + '</div></div><div class="float-bar"><i style="width:' + Math.max(0.5, pr) + '%"></i></div><small class="float-ket">Uang elektronik closed loop dengan dana float di bawah Rp1 miliar tidak wajib izin Bank Indonesia (cukup lapor). Saldo uang saku santri, dompet guru, dan dompet wali dihitung di sini. Mitra luar bisa ditutup sekaligus lewat Pengaturan <code>MITRA_LUAR_AKTIF</code>.</small></div>'; })() : '') +
        (d.usaha.length ? '<div class="grid g3 mb daftar-usaha">' + d.usaha.map(function (x) { return '<button class="kartu" data-pilih="' + esc(x.id) + '" style="text-align:left;padding:20px;cursor:pointer;' + (u && u.id === x.id ? 'border:2px solid var(--hijau)' : '') + '"><div style="display:flex;gap:12px;align-items:center"><span class="avatar" style="border-radius:10px">' + ikon(ikUsaha(x.jenis)) + '</span><div style="flex:1"><b style="font-size:16px">' + esc(x.nama) + '</b>' + (x.mitra === 'luar' ? ' <span class="pil emas">Mitra luar</span>' : '') + '<div style="color:var(--teks-2);font-size:13px">' + esc(x.mitra === 'luar' ? x.pemilik + ' · ' + (x.jam_buka || '-') : x.jam_buka || '-') + '</div></div>' + UI.pilStatus(x.aktif ? 'aktif' : 'nonaktif') + '</div><div style="border-top:1px solid var(--garis);margin-top:16px;padding-top:12px;color:var(--teks-2);font-size:13px">Penjualan hari ini</div><div style="font-size:24px;font-weight:700" class="angka">' + rp(x.jualHari) + '</div></button>'; }).join('') + '</div>' : '<div class="kartu mb">' + UI.kosong('Belum ada unit usaha', 'Tambahkan kantin, koperasi, laundry, dll.', 'usaha') + '</div>') +
        (u ? '<div class="kartu desk"><div class="kartu-kepala"><h3>Detail Unit: ' + esc(u.nama) + '</h3><div class="kanan">' + (Sesi.is('ADMIN', 'PENGELOLA_USAHA') ? '<button class="btn dua kecil" data-qrtoko="' + esc(u.id) + '">' + ikon('qr', 'k') + ' QR bayar toko</button>' : '') + (d.boleh.ubah ? '<button class="btn dua kecil" data-usaha="' + esc(u.id) + '">' + ikon('ubah', 'k') + ' Ubah profil</button>' : '') + '</div></div>' +
          '<div style="padding:18px 20px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px">' + [['Kepemilikan', u.mitra === 'luar' ? 'Mitra luar pondok' : 'Unit usaha pondok'], ['Jenis', u.jenis], ['Penanggung jawab', u.penanggung_jawab], ['Lokasi', u.lokasi], ['Jam buka', u.jam_buka], ['Bagi hasil ke Kopontren', u.persen + '%'], ['Kategori', u.kategori.join(', ') || 'Semua kategori']].concat(u.mitra === 'luar' ? [['Pemilik', u.pemilik], ['WA pemilik', u.no_wa_pemilik], ['Alamat', u.alamat], ['Mulai kerja sama', u.mulai_kerjasama ? tgl(u.mulai_kerjasama) : '-']] : []).map(function (x) { return '<div><div style="color:var(--teks-2);font-size:12px">' + x[0] + '</div><b>' + esc(x[1] || '-') + '</b></div>'; }).join('') + '</div>' +
          '<div class="grid g2 satu-hp" style="padding:0 20px 20px"><div><h3 style="font-size:15px;margin-bottom:8px">Kasir <span style="color:var(--teks-2);font-weight:400">' + u.kasir.length + ' terdaftar</span></h3><div class="kartu">' + (u.kasir.length ? '<table class="t"><thead><tr><th>Email Google</th><th>Nama</th><th>Status</th></tr></thead><tbody>' + u.kasir.map(function (k) { return '<tr><td>' + (k.email ? esc(k.email) : '<span class="pil tunggu">Belum ada email</span>') + '</td><td>' + esc(k.nama) + '</td><td>' + UI.pilStatus(k.status) + '</td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Belum ada kasir', 'Buat di menu Pengguna & Peran.', 'pengguna')) + '</div></div>' +
          '<div><h3 style="font-size:15px;margin-bottom:8px">Perangkat <span style="color:var(--teks-2);font-weight:400">' + u.perangkat.filter(function (p) { return p.status === 'aktif'; }).length + ' aktif</span></h3><div class="kartu">' + (u.perangkat.length ? '<table class="t"><thead><tr><th>Nama perangkat</th><th>Kasir terakhir</th><th>Terakhir aktif</th><th>Status</th><th></th></tr></thead><tbody>' + u.perangkat.map(function (p) { return '<tr><td><b>' + esc(p.nama) + '</b>' + (p.antrean ? ' <span class="pil tunggu">' + p.antrean + ' antre</span>' : '') + '</td><td>' + esc(p.kasir) + '</td><td>' + tgl(p.terakhir, true) + '</td><td>' + UI.pilStatus(p.status) + '</td><td>' + (p.status === 'aktif' ? '<button class="btn bahaya kecil" data-cabut="' + esc(p.id) + '">Cabut</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Belum ada perangkat', 'Perangkat terdaftar saat kasir login pertama.', 'kas')) + '</div></div></div></div>' : '') +
        (d.boleh.ubah ? '<div class="kartu mt"><div class="kartu-kepala"><h3>Kategori Belanja</h3><div class="kanan"><button class="btn dua kecil" data-kat="">' + ikon('tambah', 'k') + ' Kategori</button></div></div><div class="chips" style="padding:16px 20px">' + d.kategori.map(function (k) { return '<button class="chip" data-kat="' + esc(k.id) + '">' + esc(k.nama) + (k.aktif ? '' : ' (nonaktif)') + '</button>'; }).join('') + '</div></div>' : '');
      ctx.el.addEventListener('click', function (e) {
        var p = e.target.closest('[data-pilih]'); if (p) { st.pilih = p.dataset.pilih; return Router.tampilkan({ diam: true }); }
        if (e.target.closest('[data-dash]')) { st.tab = 'dash'; return Router.tampilkan({ diam: true }); }
        var qt = e.target.closest('[data-qrtoko]'); if (qt) return QrToko.buka(qt.dataset.qrtoko);
        var us = e.target.closest('[data-usaha]'); if (us) return formUsaha(d, us.dataset.usaha);
        var c = e.target.closest('[data-cabut]'); if (c) return UI.konfirmasi('Cabut perangkat', 'Sesi kasir di perangkat ini langsung berakhir. Lanjutkan?', 'Cabut', true).then(function (y) { if (y) T('perangkat.cabut', { id: c.dataset.cabut }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
        var k = e.target.closest('[data-kat]'); if (k) { var kk = d.kategori.filter(function (x) { return x.id === k.dataset.kat; })[0] || { aktif: true };
          UI.modal({ judul: kk.id ? 'Ubah Kategori' : 'Kategori Baru', isi: '<div class="f"><label>Nama</label><input class="in" name="nama" value="' + esc(kk.nama || '') + '"></div><label style="display:flex;gap:8px"><input type="checkbox" name="aktif"' + (kk.aktif ? ' checked' : '') + '> Aktif</label>',
            saatOk: function (el) { var f = UI.form(el); f.id = kk.id || ''; return T('kategori.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } }); }
      });
    });
  }
});
function formUsaha(d, id) {
  var u = d.usaha.filter(function (x) { return x.id === id; })[0] || { aktif: true, kategori: [], persen: 0, jenis: 'Kantin', mitra: 'pondok' };
  UI.modal({ judul: id ? 'Ubah Unit Usaha' : 'Unit Usaha Baru', lebar: true,
    isi: '<div class="f"><label>Kepemilikan</label><div class="rk-radio mitra-pilih"><label><input type="radio" name="mitra" value="pondok"' + (u.mitra !== 'luar' ? ' checked' : '') + '> <b>Unit usaha pondok</b><small>Milik pondok. Uang pencairan masuk Kas Unit Usaha.</small></label><label><input type="radio" name="mitra" value="luar"' + (u.mitra === 'luar' ? ' checked' : '') + '> <b>Mitra luar pondok</b><small>Toko/warung milik orang luar. Dicairkan tunai di loket ke pemilik; bagi hasil ke Kopontren.</small></label></div></div>' +
      '<div id="uMitra" class="kartu p mb mitra-isi"' + (u.mitra === 'luar' ? '' : ' hidden') + '><div class="grid g3"><div class="f"><label>Nama pemilik <span class="wajib">*</span></label><input class="in" name="pemilik" value="' + esc(u.pemilik || '') + '"></div><div class="f"><label>No. WA pemilik <span class="wajib">*</span></label><input class="in" name="no_wa_pemilik" inputmode="tel" value="' + esc(u.no_wa_pemilik || '') + '"></div><div class="f"><label>Mulai kerja sama</label><input class="in" type="date" name="mulai_kerjasama" value="' + esc(u.mulai_kerjasama || '') + '"></div></div>' +
        '<div class="f"><label>Alamat usaha <span class="wajib">*</span></label><input class="in" name="alamat" value="' + esc(u.alamat || '') + '" placeholder="mis. Jl. Raya Tebing Suluh No. 12, depan gerbang pondok"></div>' +
        '<div class="bantu tunggu">' + ikon('peringatan', 'k') + '<span>Bagi hasil dipotong dari penjualan mitra saat pencairan. Mitra <b>tidak boleh menambah biaya</b> ke pembeli yang membayar dengan SITARA. Sebelum membuka mitra luar, pastikan sudah ada kejelasan aturan uang elektronik (Bank Indonesia) bagi pondok.</span></div></div>' +
      '<div class="grid g3"><div class="f"><label>Nama usaha <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(u.nama || '') + '"></div><div class="f"><label>Jenis</label><select class="in" name="jenis">' + UI.pilihan(['Kantin', 'Koperasi', 'Laundry', 'Fotokopi', 'Lainnya'], u.jenis) + '</select></div><div class="f"><label>Penanggung jawab</label><input class="in" name="penanggung_jawab" value="' + esc(u.penanggung_jawab || '') + '"></div>' +
      '<div class="f"><label>Lokasi</label><input class="in" name="lokasi" value="' + esc(u.lokasi || '') + '"></div><div class="f"><label>Jam buka</label><input class="in" name="jam_buka" value="' + esc(u.jam_buka || '') + '" placeholder="06:00–21:00"></div><div class="f"><label>Bagi hasil ke Kopontren (%)</label><input class="in" name="persen" type="number" min="0" max="100" value="' + esc(u.persen) + '"></div></div>' +
      '<div class="f"><label>Kategori belanja dipakai (kosong = semua)</label><div class="chips">' + d.kategori.filter(function (k) { return k.aktif; }).map(function (k) { return '<label class="chip"><input type="checkbox" data-k="' + esc(k.nama) + '"' + (u.kategori.indexOf(k.nama) > -1 ? ' checked' : '') + '> ' + esc(k.nama) + '</label>'; }).join('') + '</div></div><label style="display:flex;gap:8px"><input type="checkbox" name="aktif"' + (u.aktif ? ' checked' : '') + '> Aktif menerima transaksi</label>',
    siap: function (el) { $$('[name=mitra]', el).forEach(function (x) { x.addEventListener('change', function () { $('#uMitra', el).hidden = $('[name=mitra]:checked', el).value !== 'luar'; }); }); },
    saatOk: function (el) { var f = UI.form(el); f.id = id || ''; f.persen = Number(f.persen) || 0; f.mitra = ($('[name=mitra]:checked', el) || {}).value || 'pondok'; f.kategori = $$('[data-k]', el).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.k; }); return T('usaha.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
function dashUsaha(ctx, d, u) {
  if (!u) { ctx.el.innerHTML = '<div class="kartu">' + UI.kosong('Belum ada unit usaha', '', 'usaha') + '</div>'; return; }
  return Q('usaha.dash', { id_usaha: u.id }).then(function (x) {
    if (ctx.basi()) return;
    var k = x.kpi;
    ctx.el.innerHTML = '<div class="kepala"><div><h1>Ringkasan Penjualan ' + esc(x.usaha.nama) + '</h1><p>Pantau transaksi harian, kategori terlaris, dan aktivitas perangkat kasir.</p></div><div class="aksi">' +
      (d.usaha.length > 1 ? '<select class="in" id="pilU" style="width:200px">' + UI.pilihan(d.usaha.map(function (z) { return { v: z.id, l: z.nama }; }), u.id) + '</select>' : '') + (Sesi.is('ADMIN', 'PENGELOLA_USAHA') ? '<button class="btn dua" data-qrtoko="' + esc(u.id) + '">' + ikon('qr', 'k') + ' QR bayar toko</button>' : '') + (Sesi.is('PENGELOLA_USAHA') ? '' : '<button class="btn dua" data-kembali>' + ikon('kiri', 'k') + ' Kelola unit</button>') + '</div></div>' +
      '<div class="grid g4 mb">' + kpiKartu('Penjualan Hari Ini', rp(k.hari), k.tren == null ? '' : '<span class="pil ' + (k.tren >= 0 ? 'ok' : 'gagal') + '">' + (k.tren >= 0 ? '+' : '') + String(k.tren).replace('.', ',') + '%</span> vs kemarin', 'pembayaran') +
      kpiKartu('Transaksi Hari Ini', k.trx, 'RFID ' + k.rfidPersen + '% · QR ' + (k.trx ? 100 - k.rfidPersen : 0) + '%', 'tagihan', 'biru') + kpiKartu('Rata-rata Belanja', rp(k.rata), 'per transaksi santri', 'kebutuhan', 'emas') + kpiKartu('Perangkat Aktif', k.perangkatAktif + ' online', 'hari ini', 'kas') + '</div>' +
      '<div class="kartu mb"><div class="kartu-kepala"><div><h3>Penjualan per Hari</h3><small>14 hari terakhir</small></div></div><div style="padding:8px 16px 12px">' + Grafik.garis(x.seri.map(function (s, i) { return { l: i === x.seri.length - 1 ? 'Hari ini' : s.tanggal.slice(8), v: s.total }; }), { label: 'Penjualan harian', lebar: 1100, tinggi: 230 }) + '</div></div>' +
      '<div class="grid g2 mb"><div class="kartu p"><h3 style="margin-bottom:14px">Penjualan per Kategori</h3>' + (x.kategori.length ? Grafik.batangH(x.kategori.map(function (c) { return { l: c.nama, v: c.total }; })) : UI.kosong('Belum ada penjualan hari ini', '', 'usaha')) + '</div>' +
      '<div class="kartu p"><h3 style="margin-bottom:14px">Penjualan per Kasir / Perangkat</h3>' + (x.kasir.length ? Grafik.batangH(x.kasir.map(function (c) { return { l: c.nama, v: c.total, ket: '(' + c.trx + ' trx)' }; })) : UI.kosong('Belum ada transaksi', '', 'kas')) + '</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Transaksi Terbaru</h3></div>' + (x.terbaru.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Santri</th><th>Kategori</th><th>Kasir / Perangkat</th><th>Metode</th><th class="n">Nominal</th></tr></thead><tbody>' + x.terbaru.map(function (r) { return '<tr><td>' + jamSaja(r.waktu) + '</td><td>' + esc(r.santri) + '</td><td>' + esc(r.kategori) + '</td><td>' + esc(r.kasir) + '</td><td><span class="pil garis">' + esc(String(r.cara).toUpperCase()) + '</span></td><td class="n"><b>' + rp(r.nominal) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada transaksi', '', 'usaha')) + '</div>';
    var p = $('#pilU', ctx.el); if (p) p.addEventListener('change', function () { ctx.st.pilih = p.value; Router.tampilkan({ diam: true }); });
    var kb = $('[data-kembali]', ctx.el); if (kb) kb.addEventListener('click', function () { ctx.st.tab = ''; Router.tampilkan({ diam: true }); });
    var qtb = $('[data-qrtoko]', ctx.el); if (qtb) qtb.addEventListener('click', function () { QrToko.buka(qtb.dataset.qrtoko); });
  });
}

/* ---------- Pengguna & Peran ---------- */
Router.daftar('pengguna', {
  judul: 'Pengguna & Peran',
  muat: function () { return [['pengguna.list', {}]]; },
  render: function (ctx) {
    return Q('pengguna.list', {}).then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengguna & Peran</h1><p>Semua pengguna, termasuk kasir, petugas pos, dan guru, masuk dengan akun Google. Satu orang bisa memegang beberapa peran.</p></div><div class="aksi"><button class="btn" data-ubah="">' + ikon('tambah', 'k') + ' Pengguna baru</button></div></div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="pgCari" placeholder="Cari nama, email, atau username…"></div></div><div id="tblPg"></div></div>' +
        '<div class="alert info mt desk">' + ikon('info') + '<div>Musyrif diambil otomatis dari email pengurus asrama di Buku Induk — tidak perlu dibuat di sini.</div></div>';
      var t = new Tabel({ el: $('#tblPg', ctx.el), cari: ['nama', 'email', 'username'], urut: 'nama',
        klik: function (u) { formPengguna(d, u.id); },
        kartu: function (u) { return UI.itemHp({ av: inisial(u.nama), judul: u.nama, pil: u.status === 'nonaktif' ? '<span class="pil abu">Nonaktif</span>' : '', sub: u.email || u.username, subHtml: '<div class="sb">' + u.peran.map(function (r) { return esc(r.label); }).concat(u.musyrif.map(function (m) { return 'Musyrif ' + esc(m); })).join(' · ') + '</div>', panah: true }); }, kolom: [
        { judul: 'Nama', urut: 'nama', isi: function (u) { return '<div class="nama-sel"><div class="avatar">' + esc(inisial(u.nama)) + '</div><b>' + esc(u.nama) + '</b></div>'; } },
        { judul: 'Login', isi: function (u) { return (u.email ? ikon('pesan', 'k') + ' ' + esc(u.email) : '') + (u.username ? '<div><span class="tbl">' + esc(u.username) + '</span></div>' : ''); } },
        { judul: 'Peran', isi: function (u) { return u.peran.map(function (r) { return '<span class="pil nonmukim" style="margin:2px">' + esc(r.label) + '</span>'; }).join('') + u.musyrif.map(function (m) { return '<span class="pil abu" style="margin:2px">Musyrif · ' + esc(m) + '</span>'; }).join(''); } },
        { judul: 'Status', isi: function (u) { return UI.pilStatus(u.status); } },
        { judul: '', n: 1, isi: function (u) { return '<div class="aksi-sel">' + '' + '<button class="btn ikon" data-ubah="' + esc(u.id) + '">' + ikon('ubah', 'k') + '</button></div>'; } }] });
      t.pasangCari($('#pgCari', ctx.el)); t.isi(d.pengguna);
      ctx.el.addEventListener('click', function (e) {
        var u = e.target.closest('[data-ubah]'); if (u) return formPengguna(d, u.dataset.ubah);
        var s = e.target.closest('[data-sandi]'); if (s) return UI.konfirmasi('Reset sandi', 'Buat sandi baru? Sesi lama pengguna ini langsung berakhir.', 'Reset').then(function (y) { if (y) T('pengguna.setSandi', { id: s.dataset.sandi }).then(function (r) { tampilSandi(r.sandi); }).catch(UI.galat); });
      });
    });
  }
});
function tampilSandi(s) { UI.modal({ judul: 'Sandi Baru', isi: '<p>Catat dan serahkan sandi ini. Sandi tidak ditampilkan lagi.</p><div style="font-size:28px;font-weight:800;letter-spacing:.12em;text-align:center;color:var(--hijau)" class="angka">' + esc(s) + '</div>', kaki: '<button class="btn" data-tutup>Sudah dicatat</button>' }); }
function formPengguna(d, id) {
  var u = d.pengguna.filter(function (x) { return x.id === id; })[0] || { status: 'aktif', peran: [] }, peran = u.peran.slice();
  var barisPeran = function (r, i) {
    var p = d.peran.filter(function (x) { return x.id === r.peran; })[0] || {};
    return '<div class="grid g3" style="align-items:end" data-i="' + i + '"><div class="f"><label>Peran</label><select class="in" data-f="peran">' + UI.pilihan(d.peran.map(function (x) { return { v: x.id, l: x.label + (x.google ? '' : ' (username)') }; }), r.peran) + '</select></div>' +
      '<div class="f"><label>' + (/UNIT/.test(r.peran) ? 'Unit' : /KASIR|PENGELOLA/.test(r.peran) ? 'Unit usaha' : 'Konteks') + '</label>' +
      (/UNIT/.test(r.peran) ? '<select class="in" data-f="unit">' + UI.pilihan(d.unit, r.unit, 'Pilih unit') + '</select>' : /KASIR|PENGELOLA/.test(r.peran) ? '<select class="in" data-f="id_usaha">' + UI.pilihan(d.usaha.map(function (x) { return { v: x.id, l: x.nama }; }), r.id_usaha, 'Pilih usaha') + '</select>' : '<input class="in" disabled value="Seluruh pondok">') + '</div>' +
      '<button type="button" class="btn bahaya kecil" data-hps="' + i + '" style="height:40px">' + ikon('hapus', 'k') + ' Hapus</button></div>';
  };
  UI.modal({ judul: id ? 'Ubah Pengguna' : 'Pengguna Baru', lebar: true,
    isi: '<div class="grid g3"><div class="f"><label>Nama <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(u.nama || '') + '"></div><div class="f" style="grid-column:span 2"><label>Email Google <span class="wajib">*</span></label><input class="in" name="email" type="email" value="' + esc(u.email || '') + '" placeholder="nama@gmail.com atau email lembaga"><small style="color:var(--teks-2)">Semua peran, termasuk kasir, petugas pos, dan guru, masuk dengan akun Google ini.</small></div></div>' +
      '<div><b>Peran</b><div id="daftarPeran" class="grid mt"></div><button type="button" class="btn dua kecil mt" id="tbhPeran">' + ikon('tambah', 'k') + ' Tambah peran</button></div>' +
      '<label style="display:flex;gap:8px"><input type="checkbox" name="aktif"' + (u.status !== 'nonaktif' ? ' checked' : '') + '> Akun aktif</label>' + (id && u.username && !u.email ? '<div class="alert tunggu">' + ikon('info') + '<div>Akun ini masih memakai username lama (<b>' + esc(u.username) + '</b>). Isi email Google agar bisa masuk lagi.</div></div>' : ''),
    siap: function (el) {
      var gambar = function () { $('#daftarPeran', el).innerHTML = peran.map(barisPeran).join('') || '<div style="color:var(--teks-2)">Belum ada peran.</div>'; };
      if (!peran.length) peran.push({ peran: 'STAF' }); gambar();
      $('#tbhPeran', el).addEventListener('click', function () { peran.push({ peran: 'STAF' }); gambar(); });
      el.addEventListener('change', function (e) { var b = e.target.closest('[data-i]'), f = e.target.dataset.f; if (b && f) { peran[Number(b.dataset.i)][f] = e.target.value; if (f === 'peran') gambar(); } });
      el.addEventListener('click', function (e) { var h = e.target.closest('[data-hps]'); if (h) { peran.splice(Number(h.dataset.hps), 1); gambar(); } });
      var rs = $('#pgReset', el); if (rs) rs.addEventListener('click', function () { UI.konfirmasi('Reset sandi', 'Buat sandi baru? Sesi lama pengguna ini langsung berakhir.', 'Reset').then(function (y) { if (y) T('pengguna.setSandi', { id: id }).then(function (r) { tampilSandi(r.sandi); }).catch(UI.galat); }); });
    },
    saatOk: function (el) { var f = UI.form(el); return T('pengguna.simpan', { id: id || '', nama: f.nama, email: f.email, username: '', status: f.aktif ? 'aktif' : 'nonaktif', peran: peran }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); if (r.sandi) tampilSandi(r.sandi); }); } });
}

/* ---------- Pengaturan ---------- */
Router.daftar('pengaturan', {
  judul: 'Pengaturan',
  muat: function () { return [['pengaturan.get', {}]]; },
  render: function (ctx) {
    return Q('pengaturan.get', {}).then(function (d) {
      if (ctx.basi()) return;
      var tab = ctx.st.tab || 'umum';
      var grup = { umum: ['NAMA_LEMBAGA', 'SUB_LEMBAGA', 'KOPONTREN_NAMA', 'JATUH_TEMPO_TGL', 'URL_PORTAL_WALI', 'TTD_SURAT_BEBAS', 'JADWAL_SAMBANGAN'], batas: ['BATAS_JAJAN_BAWAAN', 'BATAS_JAJAN_MAKS', 'BATAS_JAJAN_SMP', 'BATAS_JAJAN_MA', 'BATAS_JAJAN_SMK', 'BATAS_JAJAN_STIQ', 'BATAS_JAJAN_RA', 'BATAS_OFFLINE_TRX', 'BATAS_OFFLINE_HARIAN', 'AMBANG_KOREKSI', 'KP_BATAS_ATAS', 'KP_HARI_CADANGAN', 'AMBANG_SALDO_WA', 'MAKS_KIRIM_GURU', 'BIAYA_KARTU_PENGGANTI'], struk: ['STRUK_HEADER', 'STRUK_FOOTER', 'STRUK_LEBAR'], laporan: ['NAMA_LEMBAGA', 'SUB_LEMBAGA', 'ALAMAT_LEMBAGA', 'KONTAK_LEMBAGA', 'KOTA_LEMBAGA', 'TTD_KIRI_JABATAN', 'TTD_KIRI_NAMA', 'TTD_KANAN_JABATAN', 'TTD_KANAN_NAMA'] };
      var nav = { umum: 'Umum', batas: 'Batas & Ambang', struk: 'Struk', laporan: 'Kop & tanda tangan laporan', integrasi: 'Integrasi & Keamanan' };
      if (d.latihan) nav.latihan = 'Mode Latihan';
      var isi = tab === 'latihan' && d.latihan ?
        '<div class="grid"><div class="kartu p lat-set"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>Mode Latihan aktif</b><span class="pil emas">Latihan</span></div>' +
          '<p class="bantu-teks">SITARA ini khusus pelatihan. WhatsApp tidak dikirim, pembayaran online dimatikan, dan integrasi ADAYA, Kedisiplinan, serta Buku Induk tidak dihubungi. Saklar ini hanya bisa dimatikan dari editor Apps Script (fungsi <code>matikanModeLatihan</code>).</p></div>' +
          '<div class="kartu p"><b>Atur ulang data latihan</b><p class="bantu-teks">Menghapus semua transaksi, tagihan, pembayaran, izin, dan data yang dibuat peserta, lalu mengisi ulang data contoh awal (16 santri, 8 wali, 3 guru, kantin, akun latihan per peran). Pengaturan dan akun pengurus asli tetap ada.' +
          (d.latihan.reset ? '<br>Terakhir diatur ulang: <b>' + tgl(d.latihan.reset, true) + '</b>.' : '') + '</p><button class="btn bahaya" id="latReset">' + ikon('segar', 'k') + ' Atur ulang data latihan</button></div></div>'
        : tab === 'integrasi' ?
        '<div class="grid">' + [['GOOGLE_CLIENT_ID', 'Google OAuth Client ID', 'Dari Google Cloud Console → Credentials. Bukan rahasia, tetapi disimpan di Script Properties.'], ['BUKU_INDUK_API_URL', 'URL /exec API Buku Induk', 'Web App Buku Induk yang menyediakan aksi ekspor.sitara.'], ['BUKU_INDUK_API_KEY', 'Kunci API Buku Induk', 'Rahasia — hanya ditampilkan tersamar. Isi nilai yang sama di Script Properties Buku Induk.']].map(function (x) {
          var r = d.rahasia[x[0]]; return '<div class="kartu p"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b>' + x[1] + '</b>' + (r.ada ? '<span class="pil ok">Terisi</span>' : '<span class="pil tunggu">Belum diisi</span>') + '<span class="tbl">' + x[0] + '</span></div><p style="color:var(--teks-2);font-size:13px;margin:4px 0 10px">' + x[2] + '</p>' +
            '<div style="display:flex;gap:8px"><input class="in" type="' + (x[0].indexOf('KEY') > -1 ? 'password' : 'text') + '" autocomplete="off" data-rh="' + x[0] + '" placeholder="' + esc(r.samar || 'Belum diisi') + '"><button class="btn" data-simpan-rh="' + x[0] + '">Simpan</button></div></div>';
        }).join('') +
        '<div class="kartu p"><b>Sinkron Buku Induk</b><p style="color:var(--teks-2);font-size:13px;margin:4px 0">' + (d.sinkron.gagal ? '<span style="color:#DC2626">Gagal: ' + esc(d.sinkron.gagal) + '</span>' : 'Terakhir berhasil: ' + (d.sinkron.terakhir ? tgl(d.sinkron.terakhir, true) : 'belum pernah')) + '</p></div>' +
        '<div class="kartu p"><b>Sandi Akses Darurat</b><p style="color:var(--teks-2);font-size:13px;margin:4px 0 10px">Minimal 12 karakter berisi huruf dan angka. Sesi darurat lama langsung dicabut.</p><div style="display:flex;gap:8px"><input class="in" type="password" id="drSandi" autocomplete="new-password"><button class="btn" id="drSimpan">Ganti</button></div></div>' +
        '<div class="kartu p"><b>Potongan Tagihan</b><table class="t mt"><thead><tr><th>Kategori</th><th class="n">Persen</th><th class="n">Nominal</th></tr></thead><tbody>' + d.potongan.map(function (x) { return '<tr><td>' + esc(x.nama) + '</td><td class="n">' + x.persen + '%</td><td class="n">' + rp(x.nominal) + '</td></tr>'; }).join('') + '</tbody></table></div></div>'
        : '<div class="kartu p"><div class="grid g2">' + grup[tab].map(function (k) { var rpK = /(^|_)(BATAS|AMBANG|BIAYA)(_|$)/.test(k); return '<div class="f"><label>' + esc(d.label[k]) + '</label>' + (rpK ? '<div class="rp-in"><input class="in" data-k="' + k + '" inputmode="numeric" value="' + (d.nilai[k] ? Number(d.nilai[k]).toLocaleString('id-ID') : '') + '"></div>' : '<input class="in" data-k="' + k + '" value="' + esc(d.nilai[k]) + '">') + '</div>'; }).join('') + '</div><div style="margin-top:18px;display:flex;justify-content:flex-end"><button class="btn" id="pgSimpan">' + ikon('simpan', 'k') + ' Simpan perubahan</button></div></div>';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengaturan</h1><p>Versi ' + esc(d.versi) + ' · Rahasia disimpan di Script Properties dan hanya ditampilkan tersamar.</p></div></div>' +
        '<div class="set-tata"><div class="kartu set-nav">' + Object.keys(nav).map(function (k) { return '<button class="btn hantu penuh" style="justify-content:flex-start;' + (tab === k ? 'background:var(--hijau-muda)' : '') + '" data-tab="' + k + '">' + nav[k] + '</button>'; }).join('') + '</div><div>' + isi + '</div></div>';
      $$('.rp-in input', ctx.el).forEach(UI.rpInput);
      ctx.el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { ctx.st.tab = t.dataset.tab; return Router.tampilkan({ diam: true }); }
        var rh = e.target.closest('[data-simpan-rh]'); if (rh) { var k = rh.dataset.simpanRh, inp = $('[data-rh="' + k + '"]', ctx.el); return UI.tombolSibuk(rh, T('rahasia.simpan', { kunci: k, nilai: inp.value }).then(function (r) { inp.value = ''; UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat); }
        if (e.target.closest('#pgSimpan')) { var nilai = {}; $$('[data-k]', ctx.el).forEach(function (i) { nilai[i.dataset.k] = /(^|_)(BATAS|AMBANG|BIAYA)(_|$)/.test(i.dataset.k) ? (angka(i.value) || '') : i.value; }); return UI.tombolSibuk(e.target.closest('#pgSimpan'), T('pengaturan.simpan', { nilai: nilai }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat); }
        if (e.target.closest('#latReset')) return UI.modal({ judul: 'Atur ulang data latihan?', sub: 'Semua data yang dibuat peserta akan dihapus dan diganti data contoh awal.', ok: 'Atur ulang',
          isi: '<div class="f"><label>Ketik <b>ATUR ULANG</b> untuk melanjutkan</label><input class="in" id="latKonf" autocomplete="off"></div>',
          saatOk: function (el) { return T('latihan.reset', { konfirmasi: $('#latKonf', el).value }).then(function (r) { Data.hapusSemua(); UI.toast(r.pesan); Router.muatUlang(); }); } });
        var dr = e.target.closest('#drSimpan'); if (dr) return UI.tombolSibuk(dr, T('darurat.ganti', { sandi: $('#drSandi', ctx.el).value }).then(function (r) { $('#drSandi', ctx.el).value = ''; UI.toast(r.pesan); })).catch(UI.galat);
      });
    });
  }
});

/* ---------- Log Aktivitas ---------- */
Router.daftar('log', {
  judul: 'Log Aktivitas',
  muat: function () { return [['log.list', {}]]; },
  render: function (ctx) {
    return Q('log.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Log Aktivitas</h1><p>' + (Sesi.is('KABAG') ? 'Aksi keuangan' : 'Seluruh aksi') + ' tercatat dengan peran yang dipakai. Rahasia tidak pernah dicatat.</p></div></div><div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="lgCari" placeholder="Cari aksi, pengguna, atau ref…"></div></div><div id="tblLog"></div></div>';
      var t = new Tabel({ el: $('#tblLog', ctx.el), cari: ['aksi', 'oleh', 'ref', 'detail'], per: 30,
        kartu: function (r) { return UI.itemHp({ ikon: 'log', judul: r.aksi, sub: r.oleh + ' (' + r.peran + ') · ' + tgl(r.waktu, true), subHtml: r.detail || r.ref ? '<div class="sb">' + esc([r.ref, r.detail].filter(Boolean).join(' — ')) + '</div>' : '' }); }, kolom: [
        { judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Oleh', isi: function (r) { return '<b>' + esc(r.oleh) + '</b><div class="sub">' + esc(r.peran) + '</div>'; } },
        { judul: 'Aksi', isi: function (r) { return '<span class="tbl">' + esc(r.aksi) + '</span>'; } }, { judul: 'Ref', isi: function (r) { return esc(r.ref); } }, { judul: 'Detail', isi: function (r) { return '<span style="color:var(--teks-2)">' + esc(r.detail) + '</span>'; } }] });
      t.pasangCari($('#lgCari', ctx.el)); t.isi(rows);
    });
  }
});
