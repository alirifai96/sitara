/* Halaman: Dashboard (F1) — tampilan mengikuti peran aktif. */
Router.daftar('dashboard', {
  judul: 'Beranda',
  muat: function () { return Sesi.is('MUSYRIF') ? [['dash.data', {}], ['izin.ringkas', {}], ['kas.saya', {}]] : Sesi.is('PERIZINAN', 'PENGASUH') ? [['dash.data', {}], ['izin.ringkas', {}]] : [['dash.data', {}]]; },
  render: function (ctx) {
    var kes = Sesi.is('PERIZINAN', 'PENGASUH', 'MUSYRIF');
    var ms = Sesi.is('MUSYRIF');
    return Promise.all([Q('dash.data', {}), kes ? Q('izin.ringkas', {}) : null, ms ? Q('kas.saya', {}).catch(function () { return null; }) : null]).then(function (hs) {
      var d = hs[0], z = hs[1];
      if (ctx.basi()) return;
      if (ms && z) { ctx.el.innerHTML = berandaMusyrif(d, z, hs[2], Sesi.boot.me); return; }   // v2.0.62: beranda musyrif yang ringkas (HP & laptop)
      var me = Sesi.boot.me, h = '';
      (d.peringatan || []).length && (h += '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>' + d.peringatan.map(esc).join(' &nbsp;·&nbsp; ') + '</div></div>');
      if (d.peran === 'ADMIN' || d.peran === 'BENDAHARA' || d.peran === 'KABAG') h += dashKeuangan(d);
      if (d.peran === 'ADMIN' || d.peran === 'BENDAHARA' || d.peran === 'KABAG') { if (d.peran === 'KABAG' && App.boleh('laporan')) h += '<div class="kartu mt"><div class="kartu-kepala"><h3>Laporan keuangan</h3><div class="kanan"><a href="#/laporan" class="btn hantu kecil">Buka laporan ' + ikon('kanan', 'k') + '</a></div></div><p class="bantu">Rekap penerimaan, tunggakan, kas, dan unit usaha per periode.</p></div>'; }   // v2.0.86: beranda keuangan tidak lagi diberi kartu cadangan "Santri dalam wewenang"
      else if (d.peran === 'STAF' || d.peran === 'PETUGAS_UNIT') h += dashKas(d);
      else if (d.peran === 'ADMIN_UNIT') h += dashUnit(d);
      else if (d.peran === 'PENGELOLA_USAHA') h += berandaUsaha(d, me);
      else if (d.peran === 'MANAJER_KOPONTREN') h += dashKopontren(d, me);
      else if (z) h += dashKesantrian(d, z, me);
      else h += '<div class="kepala"><div><h1>Assalamu\'alaikum, ' + esc(namaSapa(me.nama)) + '</h1><p>Peran aktif: ' + esc(me.labelPeran) + '</p></div></div><div class="grid g3"><div class="kartu kpi"><div class="lbl">Santri dalam wewenang<span class="ikb">' + ikon('santri') + '</span></div><div class="nil">' + ((d.kpi && d.kpi.santri) || 0) + '</div><div class="ket">Santri yang datanya bisa Anda lihat</div></div></div>';
      if (d.tindakan && d.tindakan.length) h += '<div class="kartu mt"><div class="kartu-kepala"><h3>Perlu Tindakan</h3><div class="kanan"><a href="#/tindakan" class="btn hantu kecil">Lihat semua ' + ikon('kanan', 'k') + '</a></div></div>' + daftarTindakan(d.tindakan) + '</div>';
      if (UI.hp()) h = berandaHp(d, z) + '<div class="ringkasan-hp"><h3 class="judul-bagian-hp">Ringkasan</h3>' + h + '</div>';
      ctx.el.innerHTML = h;
      if (UI.hp()) pasangBerandaHp(ctx.el);
    });
  }
});

/* ---------- Beranda HP: kepala hijau + kartu angka + grid ikon per peran (gaya aplikasi) ---------- */
var IKON_HP = {
  loket:      { label: 'Loket', ikon: 'loket', w: 'g' },
  tutupkas:   { label: 'Tutup kas', ikon: 'kas', w: 'p', aksi: function () { location.hash = '#/kas'; }, peran: ['STAF', 'PETUGAS_UNIT', 'MUSYRIF'] },
  riwayat:    { label: 'Riwayat kuitansi', ikon: 'tagihan', w: 'b', aksi: function () { HST.pembayaran = Object.assign(HST.pembayaran || {}, { tab: 'riwayat' }); location.hash = '#/pembayaran'; }, peran: ['ADMIN', 'STAF', 'PETUGAS_UNIT'] },
  pembayaran: { label: 'Pembayaran', ikon: 'pembayaran', w: 'g' },
  tagihan:    { label: 'Tarif & tagihan', ikon: 'tagihan', w: 'a' },
  uangsaku:   { label: 'Uang saku', ikon: 'uangsaku', w: 't' },
  kas:        { label: 'Kas harian', ikon: 'kas', w: 'p' },
  bukukas:    { label: 'Buku kas', ikon: 'bukukas', w: 'p' },
  santri:     { label: 'Data santri', ikon: 'santri', w: 'b' },
  usaha:      { label: 'Unit usaha', ikon: 'usaha', w: 'a' },
  tindakan:   { label: 'Perlu tindakan', ikon: 'tindakan', w: 'r', badge: 'tindakan' },
  pengguna:   { label: 'Pengguna', ikon: 'pengguna', w: 'b' },
  akunwali:   { label: 'Akun wali', ikon: 'akunwali', w: 'g' },
  daftarwali: { label: 'Nomor wali', ikon: 'pengguna1', w: 'b' },
  pengaturan: { label: 'Pengaturan', ikon: 'pengaturan', w: 'p' },
  notifikasi: { label: 'Notifikasi', ikon: 'pesan', w: 'g' },
  log:        { label: 'Log aktivitas', ikon: 'log', w: 't' },
  izin:       { label: 'Perizinan', ikon: 'perizinan', w: 'b' },
  izinbaru:   { label: 'Catat izin', ikon: 'tambah', w: 'g', peran: ['MUSYRIF', 'ADMIN'], aksi: function () { Izin.form(); } },
  absensi:    { label: 'Absensi malam', ikon: 'absensi', w: 'a' },
  sambangan:  { label: 'Sambangan', ikon: 'sambangan', w: 't' },
  mahram:     { label: 'Kartu mahram', ikon: 'kartu', w: 'p' },
  guru:       { label: 'Data guru', ikon: 'guru', w: 'b' },
  kartu:      { label: 'Kartu', ikon: 'kartu', w: 'p' },
  penarikan:  { label: 'Tarik tunai', ikon: 'penarikan', w: 'a' },
  opname:     { label: 'Hitung kas', ikon: 'centang', w: 'b' },
  pencairan:  { label: 'Pencairan usaha', ikon: 'pencairan', w: 'a' },
  laporan:    { label: 'Laporan', ikon: 'laporan', w: 't' },
  online:     { label: 'Bayar online', ikon: 'bank', w: 'g' },
  rekening:   { label: 'Rekening', ikon: 'kas', w: 'b' },
  sinkron:    { label: 'Sinkron data', ikon: 'segar', w: 'g', peran: ['ADMIN'], aksi: function (b) { UI.tombolSibuk(b, T('sinkron.sekarang', {}).then(function (h) { UI.toast(h.pesan || 'Sinkron selesai'); })).catch(UI.galat); } }
};
/* v2.0.36.1 — label menu inti per peran (lihat MENU_INTI di app.js) + ikon untuk menu yang dilipat di "Lainnya". */
var LABEL_HP_PERAN = { KABAG: { kas: 'Terima setoran', tindakan: 'Persetujuan' }, MANAJER_KOPONTREN: { loket: 'Loket Kopontren', kopontren: 'Kas Kopontren', penarikan: 'Tarik santri', pencairan: 'Tarik usaha', guru: 'Tarik guru' } };
if (!IKON_HP.kopontren) IKON_HP.kopontren = { label: 'Kopontren', ikon: 'uangsaku', w: 'g' };
if (!IKON_HP.kasusaha) IKON_HP.kasusaha = { label: 'Kas usaha', ikon: 'bukukas', w: 'b' };
var GRUP_HP = {
  STAF:         [{ isi: ['loket', 'tutupkas', 'riwayat', 'tindakan'] }],
  PETUGAS_UNIT: [{ isi: ['loket', 'tutupkas', 'riwayat', 'tindakan', 'guru'] }],
  ADMIN: [{ isi: ['tindakan', 'santri', 'sinkron', 'laporan'] },
          { judul: 'Lainnya', isi: ['pembayaran', 'tagihan', 'uangsaku', 'kas', 'bukukas', 'penarikan', 'opname', 'online', 'rekening', 'kopontren', 'guru', 'usaha', 'pencairan', 'kasusaha', 'izin', 'absensi', 'sambangan', 'mahram', 'kartu'] },
          { judul: 'Sistem', isi: ['pengguna', 'akunwali', 'daftarwali', 'notifikasi', 'pengaturan', 'log'] }],
  BENDAHARA: [{ isi: ['tagihan', 'rekening', 'tindakan', 'laporan'] },
          { judul: 'Lainnya', isi: ['pembayaran', 'uangsaku', 'kas', 'bukukas', 'penarikan', 'opname', 'online', 'kopontren', 'guru', 'usaha', 'pencairan', 'kasusaha', 'santri', 'notifikasi', 'log'] }],
  KABAG: [{ isi: ['kas', 'bukukas', 'tindakan', 'laporan'] },
          { judul: 'Keuangan', isi: ['tagihan', 'santri', 'penarikan', 'opname', 'rekening', 'kopontren', 'pencairan', 'kasusaha', 'notifikasi'] }],
  ADMIN_UNIT: [{ isi: ['tagihan', 'santri', 'tindakan', 'laporan', 'pembayaran', 'kartu'] }],
  MUSYRIF: [{ isi: ['absensi', 'izinbaru', 'izin', 'tindakan', 'loket', 'tutupkas'] }, { judul: 'Lainnya', isi: ['sambangan', 'santri'] }],
  PERIZINAN: [{ isi: ['izin', 'sambangan', 'mahram', 'tindakan'] }, { judul: 'Lainnya', isi: ['absensi', 'santri'] }],
  PENGASUH: [{ isi: ['izin', 'absensi', 'laporan'] }, { judul: 'Lainnya', isi: ['sambangan', 'mahram', 'santri'] }],
  PENGELOLA_USAHA: [{ isi: ['kasusaha', 'pencairan', 'laporan'] }, { judul: 'Lainnya', isi: ['usaha'] }],
  MANAJER_KOPONTREN: [{ isi: ['loket', 'kopontren', 'tindakan'] }, { judul: 'Riwayat & persetujuan', isi: ['penarikan', 'pencairan', 'opname', 'rekening'] }],
  _: [{ isi: ['tindakan', 'santri', 'pembayaran', 'tagihan', 'uangsaku', 'kas', 'bukukas', 'penarikan', 'opname', 'laporan', 'online', 'usaha', 'pencairan'] }]
};
function berandaHp(d, z) {
  var b = Sesi.boot, me = b.me, k = d.kpi || {}, kiri = null, kanan = null, peran = me.peran;
  if (peran === 'ADMIN' || peran === 'BENDAHARA' || peran === 'KABAG') { kiri = ['Tunggakan aktif', rp(k.tunggakan)]; kanan = ['Diterima bulan ini', 'Rp ' + rpSingkat(k.penerimaanBulan)]; }
  else if ((peran === 'STAF' || peran === 'PETUGAS_UNIT') && d.kas) { kiri = ['Kas saya (belum disetor)', rp(d.kas.total)]; kanan = ['Transaksi', String(d.kas.jumlah)]; }
  else if (peran === 'MANAJER_KOPONTREN' && d.kopontren) { var kk = d.kopontren, nTg = (kk.setoran ? kk.setoran.jumlah : 0) + (kk.tarik || 0) + (kk.cair || 0) + (kk.menunggu || 0); kiri = ['Kas ' + (kk.nama || 'Kopontren'), rp((kk.posisi || {}).di_kopontren || 0)]; kanan = ['Perlu dikerjakan', String(nTg)]; }   // v2.0.68
  else if (peran === 'ADMIN_UNIT') { var pr = k.tagihanBulan ? Math.round(k.terbayarBulan / k.tagihanBulan * 100) : 0; kiri = ['Tunggakan unit ' + (d.unit || ''), rp(k.tunggakan)]; kanan = ['Terbayar', pr + '%']; }
  else if (peran === 'PENGELOLA_USAHA' && d.usaha) { var jum = function (f) { return d.usaha.reduce(function (a, u) { return a + f(u); }, 0); }; kiri = ['Penjualan hari ini', rp(jum(function (u) { return u.hari; }))]; kanan = ['Belum dicairkan', 'Rp ' + rpSingkat(jum(function (u) { return u.belum.dibayar; }))]; }
  else if (z) { kiri = ['Sedang di luar pondok', String(z.hitung.luar)]; kanan = ['Terlambat kembali', String(z.hitung.terlambat)]; }
  else if (k.santri != null) { kiri = ['Santri dalam wewenang', String(k.santri)]; }
  var jam = new Date().getHours(), salam = 'Assalamu\'alaikum,';
  var animasi = !window.__ikonSudahMuncul; window.__ikonSudahMuncul = true;   // v2.0.23: animasi muncul hanya sekali per sesi
  var grup = (GRUP_HP[peran] || GRUP_HP._).map(function (g) {
    var isi = g.isi.filter(function (id) { var x = IKON_HP[id]; return x && (x.aksi ? (!x.peran || x.peran.indexOf(peran) > -1) : App.boleh(id)); });
    if (!isi.length || g.judul === 'Sistem') return '';
    return (g.judul ? '<div class="grup-hp">' + esc(g.judul) + '</div>' : '') + '<div class="grid-ikon' + (animasi ? ' muncul' : '') + '">' + isi.map(function (id) {
      var x = IKON_HP[id], bd = x.badge && b.badge && b.badge[x.badge];
      var lbl = ((LABEL_HP_PERAN[peran] || {})[id]) || x.label;
      var dalam = '<span class="ik-hp ' + x.w + '">' + ikon(x.ikon) + (bd ? '<span class="bd-hp">' + (bd > 99 ? '99+' : bd) + '</span>' : '') + '</span><span class="lb-hp">' + esc(lbl) + '</span>';
      return x.aksi ? '<button type="button" class="it-hp" data-aksi-hp="' + id + '">' + dalam + '</button>' : '<a class="it-hp" href="#/' + id + '">' + dalam + '</a>';
    }).join('') + '</div>';
  }).join('');
  return '<section class="beranda-hp"><div class="hero-hp"><div class="hero-teks"><small>' + salam + '</small><b>' + esc(me.nama) + '</b>' +
      '<button type="button" class="chip-peran-hp" data-ganti-peran>' + esc(me.labelPeran) + (me.peranList && me.peranList.length > 1 ? ' ' + ikon('bawah', 'k') : '') + '</button></div>' +
      '<div class="avatar">' + esc(inisial(me.nama)) + '</div></div>' +
    (kiri ? '<div class="angka-hp"><div><small>' + esc(kiri[0]) + '</small><b>' + kiri[1] + '</b></div>' + (kanan ? '<div class="kanan"><small>' + esc(kanan[0]) + '</small><b>' + kanan[1] + '</b></div>' : '') + '</div>' : '<div style="height:8px"></div>') +
    '<div class="menu-hp">' + grup + '</div></section>';
}
function pasangBerandaHp(el) {
  el.addEventListener('click', function (e) {
    var a = e.target.closest('[data-aksi-hp]'); if (a) { IKON_HP[a.dataset.aksiHp].aksi(a); return; }
    if (e.target.closest('[data-ganti-peran]')) App.menuPeran();
  });
}
function kpiKartu(lbl, nil, ket, ik, warna, kelas) { return '<div class="kartu kpi' + (kelas ? ' ' + kelas : '') + '"><div class="lbl">' + esc(lbl) + '<span class="ikb ' + (warna || '') + '">' + ikon(ik) + '</span></div><div class="nil">' + nil + '</div><div class="ket">' + (ket || '') + '</div></div>'; }
/* Posisi dana (v2.0.11): uang pondok vs uang titipan milik santri, guru & wali. */
function kartuDana(t) {
  var ubin = function (lbl, n, sub, ik, kelas, href) { return '<a class="dana-ubin ' + (kelas || '') + '" href="' + href + '"><span class="dana-ik">' + ikon(ik) + '</span><div><small>' + esc(lbl) + '</small><b>' + rp(n) + '</b>' + (sub ? '<em>' + sub + '</em>' : '') + '</div></a>'; };
  var cukup = t.pondok >= t.titipan, sumber = t.midtrans ? 'Tunai + rekening + Midtrans' : 'Tunai + rekening';
  return '<div class="kartu mb dana"><div class="kartu-kepala"><div><h3>Posisi Dana</h3><small>Keadaan saat ini · uang pondok dan uang titipan</small></div>' +
    '<div class="kanan"><a class="btn kecil" href="#/laporan?jenis=saldo_semua">Rincian saldo</a></div></div>' +
    '<div class="dana-isi"><div class="dana-grup"><div class="dana-judul"><span>Uang pondok</span><b>' + rp(t.pondok) + '</b></div><div class="dana-ubin-wrap dua">' +
      ubin('Saldo tunai', t.tunai, 'Buku Kas & brankas', 'pembayaran', '', '#/bukukas') +
      ubin('Saldo rekening', t.rekening, t.midtrans ? '+ ' + rp(t.midtrans) + ' masih di Midtrans' : 'Rekening yayasan', 'bank', '', '#/rekening') + '</div></div>' +
    '<div class="dana-grup"><div class="dana-judul"><span>Uang titipan</span><b>' + rp(t.titipan) + '</b></div><div class="dana-ubin-wrap">' +
      ubin('Uang saku santri', t.saku, t.nSaku + ' santri', 'uangsaku', '', '#/uangsaku') +
      ubin('Tabungan santri', t.tabungan, t.nTabungan + ' santri', 'tabungan', 'emas', '#/laporan?jenis=saldo_semua') +
      ubin('Dompet guru', t.guru, t.nGuru + ' guru', 'guru', 'biru', '#/guru') +
      ubin('Dompet wali', t.wali, t.nWali + ' wali', 'pengguna1', 'coklat', '#/laporan?jenis=saldo_semua') + '</div></div></div>' +
    '<div class="dana-catatan ' + (cukup ? 'ok' : 'kurang') + '">' + ikon(cukup ? 'centang' : 'peringatan', 'k') + '<span>' + (cukup ? 'Uang pondok cukup untuk menutup seluruh uang titipan.' : 'Uang tunai + rekening <b>kurang ' + rp(t.titipan - t.pondok) + '</b> dari uang titipan. Biasanya karena uang masih dipegang petugas (belum tutup kas) atau belum dicatat.') + '</span>' + '</div></div>';
}
function dashKeuangan(d) {
  var k = d.kpi, tren = k.tren == null ? '' : '<span class="pil ' + (k.tren >= 0 ? 'ok' : 'gagal') + '">' + (k.tren >= 0 ? '+' : '') + String(k.tren).replace('.', ',') + '%</span> vs bulan lalu';
  var met = d.metode || {}, totalMet = Object.keys(met).reduce(function (a, x) { return a + met[x]; }, 0), nm = { tunai: 'Tunai', va: 'VA (Virtual Account)', qris: 'QRIS', ewallet: 'E-Wallet', saldo: 'Saldo' };
  var stack = totalMet ? '<div class="stack">' + Object.keys(met).map(function (x, i) { return '<i style="width:' + (met[x] / totalMet * 100) + '%;background:' + WARNA[i % WARNA.length] + '" title="' + esc(nm[x] || x) + '"></i>'; }).join('') + '</div>' +
    '<div class="batang-h mt">' + Object.keys(met).map(function (x, i) { return '<div class="baris"><span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:' + WARNA[i % WARNA.length] + ';margin-right:10px"></i>' + esc(nm[x] || x) + '</span><b>' + rp(met[x]) + ' <span style="color:var(--teks-2);font-weight:500;margin-left:10px">' + Math.round(met[x] / totalMet * 100) + '%</span></b></div>'; }).join('') + '</div>'
    : UI.kosong('Belum ada penerimaan bulan ini', '', 'pembayaran');
  return (d.dana && !Sesi.is('KABAG') ? '' : kartuPosisiKas(d.posisiKas, Sesi.is('KABAG') ? 'pondok' : 'semua')) + '<div class="grid g4 mb">' +   // v2.0.86: Bendahara/Admin cukup kartu Posisi Dana (isi sama)
    kpiKartu('Penerimaan Bulan Ini', rp(k.penerimaanBulan), tren || 'Hari ini ' + rp(k.penerimaanHari), 'naik', '', 'desk') +
    kpiKartu('Tunggakan Aktif', rp(k.tunggakan), '<span class="pil gagal">' + k.santriTunggak + ' santri</span> perlu penagihan', 'peringatan', 'merah', 'desk') +
    kpiKartu('Saldo Buku Kas', rp(k.saldoKas), k.kpSiap === false ? '<b>Tabel Kopontren belum dibuat:</b> titipan masih masuk Buku Kas. Jalankan setupAppEnvironment sekali.' : k.titipanDiKas > 0 ? '<a href="#/kopontren">Termasuk titipan ' + rp(k.titipanDiKas) + ', serahkan ke Kopontren</a>' : k.titipanDiKas < 0 ? 'Menalangi titipan ' + rp(-k.titipanDiKas) + ', menunggu Kopontren' : 'Uang pondok, tanpa dana titipan', 'bank', k.titipanDiKas || k.kpSiap === false ? 'emas' : '') +
    kpiKartu('Setoran Menunggu', k.setoranMenunggu + ' setoran', rp(k.setoranNominal) + (k.setoranMenunggu ? ' <span class="pil tunggu">Perlu diterima</span>' : ''), 'jam', 'emas') + '</div>' +
    (d.dana ? kartuDana(d.dana) : '') +
    '<div class="grid g-7-5 mb"><div class="kartu"><div class="kartu-kepala"><div><h3>Penerimaan 12 Bulan Terakhir</h3><small>Seluruh unit, semua metode bayar</small></div></div><div style="padding:8px 16px 12px">' +
    Grafik.garis(d.seri.map(function (s) { return { l: BULAN[Number(s.bulan.slice(5, 7)) - 1], v: s.total }; }), { label: 'Penerimaan per bulan' }) + '</div></div>' +
    '<div class="kartu desk"><div class="kartu-kepala"><div><h3>Komposisi Metode Bayar</h3><small>Bulan berjalan</small></div></div><div style="padding:18px 20px">' + stack + '</div></div></div>' +
    '<div class="grid g-7-5 mb desk"><div class="kartu"><div class="kartu-kepala"><div><h3>Penerimaan per Unit</h3><small>Bulan ini</small></div></div><div style="padding:8px 16px 12px">' + Grafik.batang(d.perUnit.map(function (u) { return { l: u.unit, v: u.total }; }), { label: 'Penerimaan per unit' }) + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Perangkat dengan Antrean Offline</h3><small>Kasir yang belum mengirim transaksi</small></div></div>' +
    (d.perangkatOffline.length ? '<table class="t"><thead><tr><th>Perangkat</th><th class="n">Antrean</th><th class="n">Terakhir online</th></tr></thead><tbody>' + d.perangkatOffline.map(function (p) { return '<tr><td>' + esc(p.nama) + '</td><td class="n">' + p.antrean + ' transaksi</td><td class="n">' + tgl(p.terakhir, true) + '</td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Semua perangkat tersinkron', '', 'centang')) + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Transaksi Terbaru</h3><small>Pembayaran santri yang baru tercatat</small></div><div class="kanan"><a class="btn kecil" href="#/pembayaran">Lihat semua</a></div></div>' +
    (d.terbaru.length ? '<div class="daftar-hp hp-saja">' + d.terbaru.slice(0, 5).map(function (t) { return '<a class="item-hp" href="#/santri/' + esc(t.id_orang) + '">' + UI.itemHp({ av: inisial(t.santri), judul: t.santri, sub: [t.unit, t.metode, tgl(t.waktu, true)].filter(Boolean).join(' · '), kanan: rp(t.nominal) }) + '</a>'; }).join('') + '</div>' +
      '<div class="tabel-bungkus desk"><table class="t"><thead><tr><th>Waktu</th><th>Santri</th><th>Unit</th><th>Metode</th><th class="n">Nominal</th><th>Petugas</th></tr></thead><tbody>' +
      d.terbaru.map(function (t) { return '<tr class="klik" onclick="location.hash=\'#/santri/' + esc(t.id_orang) + '\'"><td style="color:var(--teks-2)">' + tgl(t.waktu, true) + '</td><td><b>' + esc(t.santri) + '</b></td><td><span class="tbl">' + esc(t.unit) + '</span></td><td style="text-transform:capitalize">' + esc(t.metode) + '</td><td class="n"><b>' + rp(t.nominal) + '</b></td><td>' + esc(t.petugas) + '</td></tr>'; }).join('') + '</tbody></table></div>'
      : UI.kosong('Belum ada transaksi', 'Pembayaran yang dicatat akan tampil di sini.', 'pembayaran')) + '</div>';
}
function dashKas(d) {
  return '<div class="kepala"><div><h1>Kas Saya Hari Ini</h1><p>Uang tunai yang Anda terima sejak tutup kas terakhir' + (d.kas.dari ? ' (' + tgl(d.kas.dari, true) + ')' : '') + '.</p></div><div class="aksi"><a class="btn dua" href="#/kas">' + ikon('kas', 'k') + ' Tutup kas</a><a class="btn" href="#/loket">' + ikon('loket', 'k') + ' Buka loket</a></div></div>' +
    '<div class="grid g4 mb">' + kpiKartu('Total tunai di tangan', rp(d.kas.total), d.kas.jumlah + ' transaksi', 'pembayaran') + kpiKartu('Pembayaran tagihan', rp(d.kas.bayar), '', 'tagihan') + kpiKartu('Top up uang saku', rp(d.kas.topup), '', 'uangsaku', 'emas') +
    kpiKartu('Setoran menunggu diterima', d.menunggu, d.menunggu ? '<span class="pil tunggu">Menunggu Kabag</span>' : 'Tidak ada', 'jam', 'biru') + '</div>' +
    '<div class="kartu"><div class="kartu-kepala"><h3>Transaksi tunai terakhir</h3><div class="kanan"><a class="btn kecil" href="#/kas">Tutup kas</a></div></div>' +
    (d.terbaru.length ? '<table class="t"><thead><tr><th>Waktu</th><th>Jenis</th><th>Santri</th><th>Ref</th><th class="n">Nominal</th></tr></thead><tbody>' + d.terbaru.map(function (i) { return '<tr><td>' + jamSaja(i.waktu) + '</td><td>' + esc(i.jenis) + '</td><td>' + esc(i.santri) + '</td><td><span class="tbl">' + esc(i.ref) + '</span></td><td class="n"><b>' + rp(i.nominal) + '</b></td></tr>'; }).join('') + '</tbody></table>' : UI.kosong('Belum ada transaksi tunai', 'Transaksi yang Anda catat akan tampil di sini.', 'pembayaran')) + '</div>';
}
/* Nama untuk sapaan: lewati gelar/panggilan di depan (Bu, Pak, Ust., H., dst.). */
function namaSapa(nama) {
  var k = String(nama || '').trim().split(/\s+/), gelar = /^(bu|ibu|pak|bapak|bpk\.?|ust\.?|ustadz|ustadzah|ustaz|ustazah|kh\.?|h\.|hj\.?|dr\.?|drs\.?|ir\.?|gus|ning|mbak|mas)$/i;
  while (k.length > 1 && gelar.test(k[0])) k.shift();
  return k[0] || '';
}
/* Beranda Pengelola Unit Usaha (v1.7.1) */
function berandaUsaha(d, me) {
  var us = d.usaha || [], jum = function (f) { return us.reduce(function (a, u) { return a + f(u); }, 0); };
  if (!us.length) return '<div class="kepala"><div><h1>Assalamu\'alaikum, ' + esc(namaSapa(me.nama)) + '</h1><p>Peran aktif: ' + esc(me.labelPeran) + '</p></div></div><div class="kartu">' + UI.kosong('Belum terhubung ke unit usaha', 'Minta Admin memilihkan unit usaha untuk akun Anda di menu Pengguna.', 'usaha') + '</div>';
  var satu = us.length === 1 ? us[0] : null;
  var sub = satu ? esc(satu.nama) + ' · ' + esc(satu.jenis || 'Unit usaha') + (satu.lokasi ? ' · ' + esc(satu.lokasi) : '') + (satu.jam_buka ? ' · buka ' + esc(satu.jam_buka) : '') + (satu.aktif ? '' : ' <span class="pil gagal">Nonaktif</span>') : us.length + ' unit usaha yang Anda kelola';
  var hari = jum(function (u) { return u.hari; }), trx = jum(function (u) { return u.trx; }), kemarin = jum(function (u) { return u.kemarin; });
  var tren = kemarin ? Math.round((hari - kemarin) / kemarin * 1000) / 10 : null;
  var trenTeks = tren == null ? (trx ? 'Rata-rata ' + rp(Math.round(hari / trx)) + ' per transaksi' : 'Belum ada penjualan hari ini') : '<span class="pil ' + (tren >= 0 ? 'ok' : 'gagal') + '">' + (tren >= 0 ? '+' : '') + String(tren).replace('.', ',') + '%</span> vs kemarin';
  var belum = jum(function (u) { return u.belum.dibayar; }), belumTotal = jum(function (u) { return u.belum.total; }), bagi = jum(function (u) { return u.belum.bagi; });
  var dvAktif = jum(function (u) { return u.perangkat.aktif; }), dvHari = jum(function (u) { return u.perangkat.hariIni; }), antre = jum(function (u) { return u.perangkat.antrean; });
  var h = '<div class="kepala"><div><h1>Assalamu\'alaikum, ' + esc(namaSapa(me.nama)) + '</h1><p>' + sub + '</p></div><div class="aksi"><a class="btn dua" href="#/usaha">' + ikon('usaha', 'k') + ' Detail penjualan</a><a class="btn dua" href="#/kasusaha">' + ikon('bukukas', 'k') + ' Kas usaha</a><a class="btn" href="#/pencairan">' + ikon('pencairan', 'k') + ' Pencairan</a></div></div>';
  var adaKas = us.some(function (u) { return u.kas !== null && u.kas !== undefined; }), kas = jum(function (u) { return u.kas || 0; });
  h += '<div class="grid g4 mb">' +
    kpiKartu('Penjualan hari ini', rp(hari), trx + ' transaksi · ' + trenTeks, 'naik') +
    kpiKartu('Penjualan bulan ini', rp(jum(function (u) { return u.bulan; })), jum(function (u) { return u.trxBulan; }) + ' transaksi · ' + periodeTeks(hariIni().slice(0, 7)), 'laporan', 'biru') +
    kpiKartu('Belum dicairkan', rp(belum), belumTotal ? 'Penjualan ' + rp(belumTotal) + (bagi ? ' − bagi hasil Kopontren ' + rp(bagi) : '') : 'Semua penjualan sudah dicairkan', 'pencairan', 'emas') +
    (adaKas && !antre ? kpiKartu('Saldo kas usaha', rp(kas), 'Uang tunai dari pencairan · ' + dvHari + '/' + dvAktif + ' perangkat aktif', 'bukukas') :
    kpiKartu('Perangkat kasir', dvHari + ' / ' + dvAktif, antre ? '<span class="pil tunggu">' + antre + ' belum terkirim</span> dari perangkat offline' : dvAktif ? 'Aktif hari ini dari yang terdaftar' : 'Belum ada perangkat terdaftar', 'kartu', antre ? 'merah' : '')) + '</div>';
  // status pencairan per usaha
  h += '<div class="kartu mb"><div class="kartu-kepala"><div><h3>Status pencairan</h3><small>Hasil penjualan dicairkan oleh Kabag Keuangan setelah Anda mengajukan.</small></div><div class="kanan"><a class="btn hantu kecil" href="#/pencairan">Riwayat ' + ikon('kanan', 'k') + '</a></div></div><div class="pu-status">' + us.map(function (u) {
    var b = u.belum, st;
    if (u.menunggu && u.menunggu.siap) st = '<span class="pil info">Siap diambil</span><p><b>' + rp(u.menunggu.dibayar) + '</b> sudah disetujui. Ambil uangnya di loket teller; setelah diserahkan masuk Kas Unit Usaha.</p>';
    else if (u.menunggu) st = '<span class="pil tunggu">Diajukan</span><p><b>' + rp(u.menunggu.dibayar) + '</b> penjualan s.d. ' + tgl(u.menunggu.sampai) + ' menunggu dicairkan Kabag Keuangan.</p>';
    else if (b.total) st = (b.hari >= 7 ? '<span class="pil gagal">' + b.hari + ' hari belum diajukan</span>' : '<span class="pil garis">Belum diajukan</span>') + '<p><b>' + rp(b.dibayar) + '</b> dari ' + b.trx + ' transaksi sejak ' + tgl(b.dari) + ' siap diajukan.</p><a class="btn kecil" href="#/pencairan">' + ikon('pencairan', 'k') + ' Ajukan pencairan</a>';
    else st = '<span class="pil ok">Beres</span><p>Tidak ada penjualan yang menunggu pencairan.</p>';
    return '<div class="pu-st-item">' + (satu ? '' : '<b class="pu-st-nama">' + esc(u.nama) + '</b>') + st +
      (u.terakhir ? '<small>Terakhir dicairkan ' + tgl(u.terakhir.waktu, true) + ': ' + rp(u.terakhir.dibayar) + (u.terakhir.penerima ? ' diterima ' + esc(u.terakhir.penerima) : '') + '</small>' : '<small>Belum pernah ada pencairan.</small>') + '</div>';
  }).join('') + '</div></div>';
  var adaSeri = d.seri.some(function (x) { return x.total; });
  h += '<div class="grid g-7-5 mb"><div class="kartu"><div class="kartu-kepala"><div><h3>Penjualan 14 hari terakhir</h3><small>' + (satu ? esc(satu.nama) : 'Semua unit Anda') + '</small></div></div><div style="padding:8px 16px 12px">' +
    (adaSeri ? Grafik.batang(d.seri.map(function (x) { return { l: String(Number(x.tanggal.slice(8))), v: x.total }; }), { label: 'Penjualan per hari' }) : UI.kosong('Belum ada penjualan', 'Penjualan dari kasir akan tampil di sini.', 'usaha')) + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Kategori terlaris hari ini</h3><small>Berdasarkan nominal</small></div></div><div style="padding:18px 20px">' +
    (d.kategori.length ? Grafik.batangH(d.kategori.slice(0, 6).map(function (x) { return { l: x.nama, v: x.total }; })) : UI.kosong('Belum ada penjualan hari ini', '', 'usaha')) + '</div></div></div>';
  h += '<div class="kartu"><div class="kartu-kepala"><div><h3>Transaksi terbaru</h3><small>Belanja santri di kasir</small></div><div class="kanan"><a class="btn kecil" href="#/usaha">Lihat semua</a></div></div>' +
    (d.terbaru.length ? (UI.hp() ? '<div class="daftar-hp">' + d.terbaru.map(function (t) { return '<div class="item-hp">' + UI.itemHp({ judul: t.santri || 'Santri', sub: (t.kategori ? t.kategori + ' · ' : '') + tgl(t.waktu, true), kanan: rp(t.nominal) }) + '</div>'; }).join('') + '</div>'
      : '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Santri</th><th>Kategori</th><th>Cara</th><th class="n">Nominal</th></tr></thead><tbody>' +
      d.terbaru.map(function (t) { return '<tr><td style="color:var(--teks-2)">' + tgl(t.waktu, true) + '</td><td><b>' + esc(t.santri) + '</b></td><td>' + esc(t.kategori) + '</td><td>' + (t.cara === 'rfid' ? 'Kartu' : t.cara === 'qr' ? 'QR' : esc(t.cara || '-')) + '</td><td class="n"><b>' + rp(t.nominal) + '</b></td></tr>'; }).join('') + '</tbody></table></div>')
      : UI.kosong('Belum ada transaksi', 'Belanja santri di kasir akan tampil di sini.', 'usaha')) + '</div>';
  return h;
}
function dashUnit(d) {
  var k = d.kpi, persen = k.tagihanBulan ? Math.round(k.terbayarBulan / k.tagihanBulan * 1000) / 10 : 0;
  return '<div class="grid g4 mb">' + kpiKartu('Santri aktif unit', k.santri, 'Unit ' + esc(d.unit), 'santri') + kpiKartu('Tagihan bulan ini', rp(k.tagihanBulan), periodeTeks(hariIni().slice(0, 7)), 'tagihan') +
    kpiKartu('Terbayar', rp(k.terbayarBulan), String(persen).replace('.', ',') + '% dari total tagihan', 'pembayaran', 'biru') + kpiKartu('Tunggakan', rp(k.tunggakan), 'Semua periode', 'peringatan', 'merah') + '</div>' +
    '<div class="grid g2"><div class="kartu"><div class="kartu-kepala"><h3>Tingkat pelunasan per kelas</h3><div class="kanan"><span class="pil garis">Persentase (%)</span></div></div><div style="padding:18px 20px">' +
    (d.pelunasan.length ? Grafik.batangH(d.pelunasan.map(function (p) { return { l: p.kelas, v: p.persen, w: p.persen >= 80 ? '#1B4332' : p.persen >= 50 ? '#D4A017' : '#F87171' }; }), { persen: true }) : UI.kosong('Belum ada tagihan', '', 'tagihan')) + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><h3>Tunggakan per bulan</h3><div class="kanan"><span class="pil garis">Nominal (Rp)</span></div></div><div style="padding:8px 16px">' +
    Grafik.batang(d.tunggakanBulan.map(function (t) { return { l: BULAN[Number(t.bulan.slice(5, 7)) - 1] || t.bulan, v: t.total }; }), { seri: [{ k: 'v', w: '#F87171', l: 'Tunggakan' }] }) + '</div></div></div>';
}
function daftarTindakan(items) {
  var ik = { qris: ['bank', 'emas'], izin: ['perizinan', 'biru'], terlambat: ['jam', 'merah'], setoran: ['kas', 'merah'], tagihan: ['tagihan', 'biru'], sinkron: ['segar', 'merah'], kartu: ['kartu', 'emas'], mahram: ['kartu', 'hijau'], kas: ['jam', 'emas'], koreksi: ['mundur', 'merah'], tarik: ['penarikan', 'emas'], opname: ['kas', 'biru'], pencairan: ['pencairan', 'emas'], rekening: ['bank', 'emas'], daftarwali: ['pengguna1', 'biru'], ubahtagihan: ['tagihan', 'emas'], gaji: ['gaji', 'emas'], wa: ['pesan', 'emas'], kasusaha: ['bukukas', 'emas'], kopontren: ['uangsaku', 'hijau'] };
  return '<div class="daftar-t">' + items.map(function (t) {
    var x = ik[t.jenis] || ['info', ''];
    return '<div class="it"><div class="ikb ' + (t.lewat ? 'merah' : x[1]) + '">' + ikon(x[0]) + '</div><div class="teks"><b>' + esc(t.judul) + (t.nominal ? ' — ' + rp(t.nominal) : '') + (t.jenis === 'qris' ? ' <span class="qt-nom">' + QrisPondok.nominalHtml(t.total, t.kode_unik) + '</span>' : '') + '</b> ' + (t.label ? '<span class="tbl">' + esc(t.label) + '</span> ' : '') +
(t.ingat ? '<span class="pil info">Pengingat</span>' : t.info ? (t.lewat ? '<span class="pil gagal">Tidak ada penyetuju</span>' : '<span class="pil tunggu">Menunggu orang lain</span>') : t.lewat ? '<span class="pil gagal">Lewat ' + (t.jam >= 24 ? '24 jam' : 'batas') + '</span>' : '') + '<div class="sub">' + esc(t.sub || t.oleh || '') + (t.jam ? ' · ' + t.jam + ' jam lalu' : '') + '</div></div>' +
      '<div class="aksi">' + (t.jenis === 'izin' || t.jenis === 'terlambat' ? '<button class="btn ' + (t.lewat ? '' : 'dua') + ' kecil" data-izin="' + esc(t.ref) + '">Tinjau</button>' : t.jenis === 'tarik' ? '<button class="btn ' + (t.lewat && !t.info ? '' : 'dua') + ' kecil" data-tarik="' + esc(t.ref) + '">' + (t.info ? 'Lihat' : 'Tinjau') + '</button>' : t.jenis === 'qris' ? '<button class="btn kecil" data-qcocok="' + esc(t.ref) + '" data-n="' + t.total + '">' + ikon('centang', 'k') + ' Cocok</button><button class="btn hantu kecil" data-qtolak="' + esc(t.ref) + '" data-n="' + t.total + '">Tolak</button>' : t.jenis === 'koreksi' ? '<button class="btn ' + (t.lewat && !t.info ? '' : 'dua') + ' kecil" data-kuitansi="' + esc(t.ref) + '">' + (t.info ? 'Lihat' : 'Tinjau') + '</button>' : '<a class="btn ' + (t.lewat ? '' : 'dua') + ' kecil" href="#/' + esc(t.link) + (t.ref && t.jenis === 'tagihan' ? '?batch=' + esc(t.ref) : t.ref && t.jenis === 'ubahtagihan' ? '&ref=' + esc(t.ref) : '') + '">Buka</a>') + '</div></div>';
  }).join('') + '</div>';
}

/* Halaman: Perlu Tindakan (F32) */
Router.daftar('tindakan', {
  judul: 'Perlu Tindakan',
  muat: function () { return [['tindakan.list', {}]]; },
  render: function (ctx) {
    return Q('tindakan.list', {}).then(function (items) {
      if (ctx.basi()) return;
      var f = ctx.st.f || 'semua', jenis = {}; items.forEach(function (i) { jenis[i.jenis] = (jenis[i.jenis] || 0) + 1; });
      var nm = { setoran: 'Setoran Tutup Kas', tagihan: 'Tagihan Unit', sinkron: 'Data SINAYA', kartu: 'Kartu Ditahan', kas: 'Kas Belum Ditutup', koreksi: 'Pembatalan Kuitansi', izin: 'Perizinan', terlambat: 'Terlambat Kembali', tarik: 'Tarik Tunai', opname: 'Hitung Kas', pencairan: 'Pencairan Usaha', rekening: 'Rekening Yayasan', qris: 'QRIS Pondok', daftarwali: 'Nomor Wali', ubahtagihan: 'Perubahan Tagihan', gaji: 'Gaji Guru', wa: 'WhatsApp Manual', kasusaha: 'Kas Unit Usaha', kopontren: 'Kopontren', mahram: 'Kartu Mahram' };
      var tampil = items.filter(function (i) { return f === 'semua' || i.jenis === f; }), info = tampil.filter(function (i) { return i.info; }), tugas = tampil.filter(function (i) { return !i.info; }), lewat = tugas.filter(function (i) { return i.lewat; }), biasa = tugas.filter(function (i) { return !i.lewat; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Perlu Tindakan</h1><p>Semua pekerjaan yang menunggu Anda sebagai ' + esc(Sesi.boot.me.labelPeran) + '.</p></div></div>' +
        '<div class="chips mb"><button class="chip ' + (f === 'semua' ? 'aktif' : '') + '" data-f="semua">Semua (' + items.length + ')</button>' + Object.keys(jenis).map(function (j) { return '<button class="chip ' + (f === j ? 'aktif' : '') + '" data-f="' + j + '">' + esc(nm[j] || j) + ' (' + jenis[j] + ')</button>'; }).join('') + '</div>' +
        (lewat.length ? '<h3 style="margin:8px 0 10px">Lewat Batas Waktu <span class="pil gagal">' + lewat.length + '</span></h3><div class="kartu mb">' + daftarTindakan(lewat) + '</div>' : '') +
        (biasa.length ? '<h3 style="margin:8px 0 10px">Menunggu <span class="pil tunggu">' + biasa.length + '</span></h3><div class="kartu mb">' + daftarTindakan(biasa) + '</div>' : '') +
        (info.length ? '<h3 style="margin:8px 0 10px">Pengajuan Saya <span class="pil garis">' + info.length + '</span></h3><p class="sub" style="margin:-4px 0 10px">Menunggu persetujuan orang lain. Anda tidak bisa menyetujui pengajuan atau kuitansi Anda sendiri.</p><div class="kartu mb">' + daftarTindakan(info) + '</div>' : '') +
        (!tugas.length && !info.length ? '<div class="kartu">' + UI.kosong('Semua beres! Tidak ada yang menunggu Anda.', 'Seluruh setoran, tagihan unit, dan persetujuan telah diselesaikan.', 'centang') + '</div>' : '');
      ctx.el.addEventListener('click', function (e) {
        var c = e.target.closest('[data-f]'); if (c) { ctx.st.f = c.dataset.f; Router.tampilkan({ diam: true }); return; }
        var q = e.target.closest('[data-qcocok],[data-qtolak]'); if (!q) return;   // v2.0.86: Bendahara mengonfirmasi QRIS langsung di sini
        if (q.dataset.qcocok) QrisKonfirmasi.cocok(q.dataset.qcocok, Number(q.dataset.n), q); else QrisKonfirmasi.tolak(q.dataset.qtolak, Number(q.dataset.n));
      });
    });
  }
});

/* v2.0.19: beranda Manajer Kopontren — posisi dana titipan & pekerjaan yang menunggu. v2.0.68: daftar tugas, kas hari ini, transaksi terbaru, pintasan. */
function dashKopontren(d, me) {
  var k = d.kopontren || { posisi: { kewajiban: {} } }, p = k.posisi, w = p.kewajiban, hk = k.hari || { masuk: 0, keluar: 0, trx: 0, tarik: 0, tarik_n: 0 }, st = k.setoran || { jumlah: 0, total: 0 };
  var tugas = function (href, ik, judul, n, ket, tombol) {
    return '<a class="item-hp klik" href="' + href + '">' + UI.itemHp({ ikon: ik, ikonWarna: n ? 'emas' : 'hijau', judul: judul, sub: ket,
      kanan: n ? '<span class="pil tunggu">' + n + '</span>' : '<span class="pil ok">Beres</span>', panah: true }) + '</a>';
  };
  var daftar = tugas('#/kopontren', 'kas', 'Setoran titipan dari loket', st.jumlah, st.jumlah ? rp(st.total) + ' menunggu Anda hitung & terima' : 'Tidak ada setoran yang menunggu') +
    tugas('#/penarikan', 'penarikan', 'Tarik tunai santri perlu disetujui', k.tarik || 0, k.tarik ? 'Pengajuan uang saku / tabungan dari wali' : 'Tidak ada pengajuan') +
    tugas('#/pencairan', 'pencairan', 'Pencairan unit usaha', k.cair || 0, k.cair ? 'Perlu dicairkan atau diserahkan dari kas Kopontren' : 'Tidak ada pengajuan') +
    tugas('#/kopontren', 'uangsaku', 'Serah terima dengan kas pondok', k.menunggu || 0, k.menunggu ? 'Menunggu konfirmasi' : 'Tidak ada yang menunggu');
  var pintas = [['#/loket', 'penarikan', 'Loket tarik tunai'], ['#/kopontren', 'bukukas', 'Kas Kopontren'], ['#/opname', 'kas', 'Hitung kas'], ['#/rekening', 'bank', 'Rekening yayasan']];
  var terbaru = (k.terbaru || []);
  return '<div class="kepala"><div><h1>Assalamu\'alaikum, ' + esc(namaSapa(me.nama)) + '</h1><p>' + esc(k.nama || 'Kopontren') + ' · pengelola dana titipan santri, guru & wali</p></div><div class="aksi"><a class="btn" href="#/loket">' + ikon('penarikan', 'k') + ' Buka loket</a></div></div>' +
    (k.tunai ? '<div class="alert ' + (k.tunai.status === 'aman' ? 'ok' : 'tunggu') + ' mb">' + ikon(k.tunai.status === 'aman' ? 'centang' : 'peringatan') + '<div>' + (k.tunai.status === 'aman' ? 'Uang tunai titipan aman: tersedia ' + rp(k.tunai.tersedia) + ', batas bawah ' + rp(k.tunai.batas_bawah) + '.' : esc(k.tunai.saran || 'Periksa uang tunai titipan.')) + '</div></div>' : '') +
    '<div class="grid g4 mb">' + (UI.hp() ? '' : kpiKartu('Kas ' + esc(k.nama || 'Kopontren'), rp(p.di_kopontren || 0), 'Uang tunai yang Anda pegang', 'bukukas', 'hijau')) +   // v2.0.76: di HP kas sudah tampil di kartu atas
    kpiKartu('Masuk hari ini', rp(hk.masuk), hk.trx + ' transaksi kas hari ini', 'naik', 'biru') +
    kpiKartu('Keluar hari ini', rp(hk.keluar), hk.tarik_n ? hk.tarik_n + ' tarik tunai / pencairan · ' + rp(hk.tarik) : 'Belum ada tarik tunai', 'penarikan', hk.keluar ? 'emas' : '') +
    kpiKartu('Total dana dikelola', rp(w.total || 0), 'Saku ' + rp(w.saku || 0, true) + ' · tabungan ' + rp(w.tabungan || 0, true) + ' · guru ' + rp(w.guru || 0, true) + ' · wali ' + rp(w.wali || 0, true), 'uangsaku') + '</div>' +
    '<div class="grid g2 tumpuk-hp mb" style="align-items:start"><div class="kartu"><div class="kartu-kepala"><h3>Perlu dikerjakan</h3></div><div class="daftar-hp">' + daftar + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><h3>Transaksi kas terbaru</h3><div class="kanan"><a class="btn hantu kecil" href="#/kopontren">Semua</a></div></div>' +
      (terbaru.length ? '<div class="daftar-hp">' + terbaru.slice(0, UI.hp() ? 5 : 10).map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: r.masuk ? 'naik' : 'penarikan', ikonWarna: r.masuk ? 'hijau' : 'emas', judul: r.label, sub: (r.ket ? r.ket + ' · ' : '') + tgl(r.waktu, true), kanan: (r.masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar)), warna: r.masuk ? 'var(--hijau, #15803D)' : '' }) + '</div>'; }).join('') + '</div>'
        : UI.kosong('Belum ada transaksi kas', 'Setoran loket, tarik tunai, dan pencairan akan tampil di sini.', 'bukukas')) + '</div></div>' +
    '<div class="grid g4 mb desk">' + pintas.map(function (x) { return '<a class="kartu p pintas-kp" href="' + x[0] + '" style="display:flex;gap:10px;align-items:center;text-decoration:none;color:inherit">' + ikon(x[1]) + '<b>' + x[2] + '</b></a>'; }).join('') + '</div>' +
    kartuPosisiKas(d.posisiKas, 'titipan') +
    '<div class="grid g3 mb">' + kpiKartu('Di rekening yayasan', rp(p.di_bank || 0), 'Bisa diminta tarik tunai lewat menu Rekening Yayasan', 'bank', 'biru') +
    kpiKartu('Masih di kas pondok', rp(p.di_pondok || 0), k.menunggu ? k.menunggu + ' serah terima menunggu' : 'Diserahkan Kabag Keuangan', 'kas', p.di_pondok ? 'emas' : '') +
    kpiKartu('Belum dibayar ke unit usaha', rp(w.usaha || 0), 'Penjualan dengan saldo yang belum dicairkan', 'usaha') + '</div>';
}

/* ---------- v2.0.62: Beranda Musyrif — daftar tugas hari ini + 4 pintasan, tanpa grafik dan angka ganda ---------- */
function berandaMusyrif(d, z, kas, me) {
  var h = z.hitung || {}, ab = z.absen || [], sudah = ab.filter(function (k) { return k.terkirim; }), alpa = sudah.reduce(function (a, k) { return a + ((k.info && k.info.alpa) || 0); }, 0);
  var periksa = (Sesi.boot.badge && Sesi.boot.badge.tindakan) || 0, uang = kas ? kas.total || 0 : 0, trx = kas && kas.item ? kas.item.length : 0;
  var kamar = ab.map(function (k) { return k.nama; }).join(', ');
  var tugas = function (o) {
    return '<a class="ms-tugas-i' + (o.selesai ? ' selesai' : '') + (o.awas ? ' awas' : '') + '" href="' + o.href + '"' + (o.tab ? ' data-ms-tab="' + o.tab + '"' : '') + '><span class="ms-tg-ik">' + ikon(o.selesai ? 'centang' : o.ikon) + '</span>' +
      '<span class="ms-tg-teks"><b>' + esc(o.judul) + '</b><small>' + o.ket + '</small></span>' + (o.tombol && !o.selesai ? '<span class="btn kecil ms-tb">' + esc(o.tombol) + '</span>' : '') + ikon('kanan', 'k') + '</a>';
  };
  var absenBeres = ab.length && sudah.length === ab.length;
  var daftar = [
    tugas({ href: '#/absensi', ikon: 'absensi', judul: 'Absensi malam', selesai: absenBeres, tombol: 'Absen sekarang',
      ket: absenBeres ? 'Sudah dikirim' + (alpa ? ' · ' + alpa + ' alpa' : ' · semua hadir') : ab.length > 1 ? sudah.length + ' dari ' + ab.length + ' kamar sudah mengirim' : 'Belum dikirim malam ini' }),
    tugas({ href: '#/tindakan', ikon: 'tindakan', judul: 'Izin perlu diperiksa', selesai: !periksa, awas: periksa > 0, tombol: 'Periksa',
      ket: periksa ? periksa + ' pengajuan menunggu pemeriksaan Anda' : 'Tidak ada pengajuan yang menunggu' }),
    tugas({ href: '#/izin', tab: 'luar', ikon: 'perizinan', judul: 'Santri di luar pondok', selesai: !h.luar, awas: h.terlambat > 0,
      ket: !h.luar ? 'Semua santri ada di pondok' : h.luar + ' santri di luar' + (h.terlambat ? ' · <b class="merah">' + h.terlambat + ' terlambat kembali</b>' : '') }),
    tugas({ href: '#/kas', ikon: 'kas', judul: 'Uang titipan di tangan', selesai: !uang, tombol: 'Tutup kas',
      ket: uang ? rp(uang) + ' dari ' + trx + ' transaksi · setor ke Kopontren' : 'Tidak ada uang titipan yang belum disetor' })
  ].join('');
  var pintas = [['#/absensi', 'absensi', 'Absensi malam', 'b'], ['', 'tambah', 'Catat izin', 'g'], ['#/loket', 'loket', 'Titip saku & tabungan', 'p'], ['#/kas', 'kas', 'Tutup kas', 'a']].map(function (x) {
    var isi = '<span class="ik-hp ' + x[3] + '">' + ikon(x[1]) + '</span><span class="lb-hp">' + esc(x[2]) + '</span>';
    return x[0] ? '<a class="it-hp" href="' + x[0] + '">' + isi + '</a>' : '<button type="button" class="it-hp" data-izin-baru>' + isi + '</button>';
  }).join('');
  var lain = [['izin', 'Perizinan', 'perizinan'], ['sambangan', 'Sambangan', 'sambangan'], ['santri', 'Data santri', 'santri']].filter(function (x) { return App.boleh(x[0]); }).map(function (x) {
    return '<a class="chip" href="#/' + x[0] + '">' + ikon(x[2], 'k') + ' ' + esc(x[1]) + '</a>';
  }).join('');
  return '<section class="ms-beranda"><div class="ms-hero"><div><small>Assalamu\'alaikum,</small><b>' + esc(namaSapa(me.nama)) + '</b><span>' + esc(kamar ? 'Musyrif kamar ' + kamar : me.labelPeran) + ' · ' + (z.santri || 0) + ' santri</span></div><div class="avatar">' + esc(inisial(me.nama)) + '</div></div>' +
    '<div class="ms-kolom"><div><h3 class="ms-judul">Tugas hari ini</h3><div class="ms-tugas">' + daftar + '</div></div>' +
    '<div><h3 class="ms-judul">Pintasan</h3><div class="grid-ikon ms-pintas">' + pintas + '</div>' + (lain ? '<div class="ms-lain"><small>Lainnya</small>' + lain + '</div>' : '') + '</div></div></section>';
}
document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ms-tab]'); if (a) HST.izin = Object.assign(HST.izin || {}, { tab: a.dataset.msTab }); }, true);

/* ---------- v2.0.62: Kas tunai & kas bank berdampingan. fokus: 'pondok' (Kabag), 'titipan' (Manajer Kopontren), 'semua' (Bendahara/Admin) */
function kartuPosisiKas(p, fokus) {
  if (!p) return '';
  var nmKp = p.titipan.nama || 'Kopontren', utama = fokus === 'titipan' ? p.titipan : fokus === 'semua' ? { tunai: p.total.tunai, bank: p.total.bank, total: p.total.tunai + p.total.bank } : p.pondok;
  var ketTunai = fokus === 'titipan' ? 'Kas ' + nmKp + ' (dipegang Manajer)' : fokus === 'semua' ? 'Buku Kas Kabag + kas ' + nmKp : 'Buku Kas Kabag (brankas)';
  var ketBank = fokus === 'titipan' ? 'Rekening yayasan · pos titipan' : fokus === 'semua' ? 'Saldo rekening yayasan (buku)' : 'Rekening yayasan · pos pendapatan & layanan';
  var linkT = fokus === 'titipan' ? '#/kopontren?tab=kas' : '#/bukukas', boleh = function (m) { return App.boleh(m); };
  var tile = function (lbl, nil, ket, ik, href) { return '<' + (href ? 'a href="' + href + '"' : 'div') + ' class="pk-tile"><span class="pk-ik">' + ikon(ik) + '</span><div><div class="pk-lbl">' + lbl + '</div><div class="pk-nil angka">' + rp(nil) + '</div><div class="pk-ket">' + esc(ket) + '</div></div></' + (href ? 'a' : 'div') + '>'; };
  var baris = function (l, x, cls) { return '<tr class="' + (cls || '') + '"><td>' + l + '</td><td class="n">' + rp(x.tunai) + '</td><td class="n">' + rp(x.bank) + '</td><td class="n"><b>' + rp(x.tunai + x.bank) + '</b></td></tr>'; };
  var cek = p.cek_bank ? 'Cek saldo bank terakhir ' + tgl(p.cek_bank.tanggal) + (p.cek_bank.selisih ? ' · selisih ' + rp(p.cek_bank.selisih) : ' · cocok') : 'Saldo bank belum pernah dicocokkan';
  return '<div class="kartu mb pk"><div class="kartu-kepala"><div><h3>Kas tunai & kas bank</h3><small>' + (fokus === 'titipan' ? 'Dana titipan santri, guru & wali' : fokus === 'semua' ? 'Seluruh uang pondok & dana titipan' : 'Uang pondok (tanpa dana titipan)') + '</small></div></div>' +
    '<div class="pk-utama">' + tile('Kas tunai', utama.tunai, ketTunai, 'kas', boleh(fokus === 'titipan' ? 'kopontren' : 'bukukas') ? linkT : '') + tile('Kas bank', utama.bank, ketBank, 'bank', boleh('rekening') ? '#/rekening' : '') + '</div>' +
    '<div class="pk-total"><span>Jumlah</span><b class="angka">' + rp(utama.tunai + utama.bank) + '</b></div>' +
    '<details class="pk-rinci"' + (fokus === 'semua' ? ' open' : '') + '><summary>Rincian semua kas</summary><div class="tabel-bungkus"><table class="t"><thead><tr><th></th><th class="n">Tunai</th><th class="n">Bank</th><th class="n">Jumlah</th></tr></thead><tbody>' +
      baris('Uang pondok', p.pondok, fokus === 'pondok' ? 'pk-aktif' : '') + baris('Dana titipan (' + esc(nmKp) + ')', p.titipan, fokus === 'titipan' ? 'pk-aktif' : '') + baris('<b>Total</b>', { tunai: p.total.tunai, bank: p.total.bank }) + '</tbody></table></div>' +
      (p.titipan.kewajiban !== null ? '<p class="sub">Kewajiban titipan ' + rp(p.titipan.kewajiban) + (p.titipan.di_pondok > 0 ? ' · ' + rp(p.titipan.di_pondok) + ' masih tercatat di kas pondok' : p.titipan.di_pondok < 0 ? ' · kas pondok menalangi ' + rp(-p.titipan.di_pondok) : '') + '.</p>' : '') +
      '<p class="sub">' + esc(cek) + '.</p></details></div>';
}
