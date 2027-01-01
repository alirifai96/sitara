/* Halaman: Pembayaran & Tagihan, Uang Saku, Kas Harian, Buku Kas. */
var Ekspor = {
  csv: function (nama, kolom, rows) {
    var sel = function (v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var isi = '\ufeff' + kolom.map(function (k) { return sel(k[0]); }).join(';') + '\n' + rows.map(function (r) { return kolom.map(function (k) { return sel(typeof k[1] === 'function' ? k[1](r) : r[k[1]]); }).join(';'); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: 'text/csv;charset=utf-8' })); a.download = nama + '-' + hariIni() + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
};

/* ---------- Pembayaran & Tagihan ---------- */
/** Ringkas isi kuitansi: tagihan / titip saku / tabungan. */
function isiKw(isi) { var l = { tagihan: 'Tagihan', saku: 'Titip saku', tabungan: 'Tabungan' }; return (isi || ['tagihan']).map(function (x) { return l[x] || x; }).join(' + '); }

Router.daftar('pembayaran', {
  judul: 'Pembayaran',
  muat: function () { return [['tagihan.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'tagihan';
    var boleh = Sesi.is('STAF', 'PETUGAS_UNIT');
    return Q(st.tab === 'tagihan' ? 'tagihan.list' : 'pembayaran.list', {}).then(function (data) {
      if (ctx.basi()) return;
      if (st.tab === 'tagihan' && UI.hp()) return pembayaranHp(ctx, data, boleh);
      var unit = {}, jenis = {}, periode = {};
      if (st.tab === 'tagihan') data.forEach(function (t) { unit[t.unit] = 1; jenis[t.jenis] = 1; periode[t.periode] = 1; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pembayaran & Tagihan</h1><p>Kelola tagihan santri, catat pembayaran tunai, dan cetak kuitansi resmi.</p></div><div class="aksi"><button class="btn dua" id="ekspor">' + ikon('unduh', 'k') + ' Unduh Excel</button>' + (boleh ? '<button class="btn" id="catat">' + ikon('loket', 'k') + ' Buka Loket</button>' : '') + '</div></div>' +
        '<div class="tab mb"><button data-tab="tagihan" class="' + (st.tab === 'tagihan' ? 'aktif' : '') + '">Daftar Tagihan</button><button data-tab="riwayat" class="' + (st.tab === 'riwayat' ? 'aktif' : '') + '">Riwayat Kuitansi</button></div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="pCari" placeholder="Cari nama santri, NIS, atau no. kuitansi…"></div>' +
        (st.tab === 'tagihan' ? '<select class="in" id="pUnit">' + UI.pilihan(Object.keys(unit).sort(), '', 'Semua Unit') + '</select><select class="in" id="pStatus">' + UI.pilihan([{ v: 'belum', l: 'Belum Lunas' }, { v: 'sebagian', l: 'Sebagian' }, { v: 'lunas', l: 'Lunas' }], st.status || '', 'Semua Status') + '</select>' +
          '<select class="in" id="pJenis">' + UI.pilihan(Object.keys(jenis).sort(), '', 'Semua Jenis') + '</select><select class="in" id="pPer">' + UI.pilihan(Object.keys(periode).sort().reverse().map(function (p) { return { v: p, l: periodeTeks(p) }; }), '', 'Semua Periode') + '</select>' : '') + '</div><div id="tblBayar"></div></div>';
      var t = st.tab === 'tagihan' ? new Tabel({ el: $('#tblBayar', ctx.el), cari: ['nama', 'nis', 'jenis'], klik: function (r) { location.hash = '#/santri/' + r.id_orang; },
        kolom: [{ judul: 'Nama Santri', urut: 'nama', isi: function (r) { return '<div class="nama-sel"><div class="avatar">' + esc(inisial(r.nama)) + '</div><div><b>' + esc(r.nama) + '</b> ' + UI.pilKategori(r.kategori) + '<div class="sub">NIS ' + esc(r.nis) + '</div></div></div>'; } },
          { judul: 'Unit & Kelas', isi: function (r) { return esc(r.unit) + ' · ' + esc(r.kelas); } }, { judul: 'Jenis Tagihan', isi: function (r) { return esc(r.jenis) + '<div class="sub">' + esc(periodeTeks(r.periode)) + '</div>'; } },
          { judul: 'Total', n: 1, urut: 'total', isi: function (r) { return rp(r.total); } }, { judul: 'Terbayar', n: 1, isi: function (r) { return rp(r.terbayar); } },
          { judul: 'Sisa', n: 1, urut: 'sisa', isi: function (r) { return r.sisa ? '<span style="color:#DC2626">' + rp(r.sisa) + '</span>' : rp(0); } }, { judul: 'Status', isi: function (r) { return UI.pilStatus(r.status); } },
          { judul: '', isi: function (r) { return boleh && r.sisa ? '<button class="btn kecil dua" data-bayar="' + esc(r.id_orang) + '">Bayar</button>' : ''; } }] })
        : new Tabel({ el: $('#tblBayar', ctx.el), cari: ['santri', 'no'], klik: function (r) { Kuitansi.buka(r.no); },
          kartu: function (r) { return UI.itemHp({ ikon: r.status === 'batal' ? 'mundur' : 'tagihan', ikonWarna: r.status === 'batal' ? 'merah' : '', judul: r.santri, pil: r.koreksi ? '<span class="pil tunggu">Menunggu batal</span>' : '',
            sub: r.no + ' · ' + tgl(r.waktu, true) + ' · ' + isiKw(r.isi), kanan: r.status === 'batal' ? '<s>' + rp(r.total) + '</s>' : rp(r.total), kananSub: r.status === 'sah' ? esc(r.petugas) : UI.pilStatus(r.status), panah: true }); },
          kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'No. Kuitansi', isi: function (r) { return '<span class="tbl">' + esc(r.no) + '</span>'; } },
            { judul: 'Santri', isi: function (r) { return '<b>' + esc(r.santri) + '</b>'; } }, { judul: 'Unit', isi: function (r) { return '<span class="tbl">' + esc(r.unit) + '</span>'; } },
            { judul: 'Isi', isi: function (r) { return '<span class="sub">' + esc(isiKw(r.isi)) + '</span>'; } }, { judul: 'Nominal', n: 1, isi: function (r) { return '<b>' + rp(r.total) + '</b>'; } },
            { judul: 'Status', isi: function (r) { return UI.pilStatus(r.status) + (r.koreksi ? ' <span class="pil tunggu">Menunggu batal</span>' : ''); } }, { judul: 'Petugas', isi: function (r) { return esc(r.petugas); } }] });
      t.pasangCari($('#pCari', ctx.el));
      [['#pUnit', 'unit'], ['#pStatus', 'status'], ['#pJenis', 'jenis'], ['#pPer', 'periode']].forEach(function (x) { var s = $(x[0], ctx.el); if (s) { t.saring[x[1]] = s.value; t.pasangSaring(s, x[1]); } });
      t.isi(data);
      ctx.el.addEventListener('click', function (e) {
        var tb = e.target.closest('[data-tab]'); if (tb) { st.tab = tb.dataset.tab; Router.tampilkan({ diam: true }); return; }
        var b = e.target.closest('[data-bayar]'); if (b) Loket.buka(b.dataset.bayar);
      });
      var c = $('#catat', ctx.el); if (c) c.addEventListener('click', function () { Loket.buka(); });
      $('#ekspor', ctx.el).addEventListener('click', function () {
        if (st.tab === 'tagihan') Ekspor.csv('tagihan', [['NIS', 'nis'], ['Nama', 'nama'], ['Kategori', 'kategori'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Jenis', 'jenis'], ['Periode', 'periode'], ['Total', 'total'], ['Terbayar', 'terbayar'], ['Sisa', 'sisa'], ['Status', 'status']], t.terakhir);
        else Ekspor.csv('kuitansi', [['Waktu', 'waktu'], ['No', 'no'], ['Santri', 'santri'], ['Unit', 'unit'], ['Metode', 'metode'], ['Nominal', 'total'], ['Status', 'status'], ['Petugas', 'petugas']], t.terakhir);
      });
    });
  }
});

/* ---------- Uang Saku ---------- */
Router.daftar('uangsaku', {
  judul: 'Uang Saku',
  muat: function () { return [['uangsaku.list', {}]]; },
  render: function (ctx) {
    return Q('uangsaku.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var boleh = Sesi.is('STAF', 'PETUGAS_UNIT');
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Uang Saku</h1><p>Saldo jajan santri untuk belanja di unit usaha dengan kartu RFID atau QR NISN.</p></div><div class="aksi">' + (boleh ? '<button class="btn" id="tu">' + ikon('loket', 'k') + ' Titip saku di loket</button>' : '') + '</div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Total saldo santri', rp(d.ringkas.totalSaldo), 'Dana titipan di kas pusat', 'uangsaku') + kpiKartu('Top up hari ini', rp(d.ringkas.topupHari), '', 'naik', 'biru') + kpiKartu('Belanja hari ini', rp(d.ringkas.belanjaHari), 'Semua unit usaha', 'usaha', 'emas') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="uCari" placeholder="Cari santri atau ref…"></div><select class="in" id="uJenis">' + UI.pilihan([{ v: 'topup_tunai', l: 'Top up tunai' }, { v: 'belanja', l: 'Belanja' }, { v: 'batal_belanja', l: 'Pembatalan' }], '', 'Semua mutasi') + '</select></div><div id="tblUs"></div></div>';
      var t = new Tabel({ el: $('#tblUs', ctx.el), cari: ['santri', 'ref'], klik: function (r) { location.hash = '#/santri/' + r.id_orang; },
        kartu: function (r) { return UI.itemHp({ ikon: r.masuk ? 'naik' : 'usaha', ikonWarna: r.masuk ? '' : 'emas', judul: r.santri, sub: labelMutasi(r.jenis) + ' · ' + tgl(r.waktu, true), kanan: r.masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar), warna: r.masuk ? '#166534' : '#B91C1C', kananSub: 'saldo ' + rp(r.saldo) }); },
        kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Santri', isi: function (r) { return '<b>' + esc(r.santri) + '</b>'; } }, { judul: 'Jenis', isi: function (r) { return esc(labelMutasi(r.jenis)); } },
          { judul: 'Masuk', n: 1, isi: function (r) { return r.masuk ? '<span style="color:#166534">+' + rp(r.masuk) + '</span>' : '–'; } }, { judul: 'Keluar', n: 1, isi: function (r) { return r.keluar ? '<span style="color:#DC2626">−' + rp(r.keluar) + '</span>' : '–'; } },
          { judul: 'Saldo', n: 1, isi: function (r) { return '<b>' + rp(r.saldo) + '</b>'; } }, { judul: 'Ref', isi: function (r) { return '<span class="tbl">' + esc(r.ref) + '</span>'; } }] });
      t.pasangCari($('#uCari', ctx.el)); t.pasangSaring($('#uJenis', ctx.el), 'jenis'); t.isi(d.mutasi);
      var b = $('#tu', ctx.el); if (b) b.addEventListener('click', function () { Loket.buka(); });
    });
  }
});

/* ---------- Kas Harian (F14) ---------- */
Router.daftar('kas', {
  judul: 'Kas Harian',
  muat: function () { return Sesi.is('KABAG', 'BENDAHARA', 'ADMIN') ? [['kas.setoran', {}], ['bukukas.list', {}]] : [['kas.saya', {}]]; },
  render: function (ctx) { return Sesi.is('KABAG', 'BENDAHARA', 'ADMIN') ? kasKabag(ctx) : kasStaf(ctx); }   // v2.0.64: Admin Pusat tidak memegang uang → pantau setoran, bukan tutup kas   // v2.0.22: Bendahara tidak memegang laci kas → tampilan setoran (lihat saja)
});
var PECAHAN = [{ v: 100000 }, { v: 50000 }, { v: 20000 }, { v: 10000 }, { v: 5000 }, { v: 2000 }, { v: 1000 }, { v: 1, koin: true }];
function kasStaf(ctx) {
  return Q('kas.saya', {}).then(function (k) {
    if (ctx.basi()) return;
    var titip = k.item.reduce(function (a, i) { return a + (i.jenis === 'Pembayaran' ? 0 : i.nominal); }, 0);   // v2.0.37: disetor ke Kopontren
    ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Harian Saya</h1><p>Uang pembayaran tagihan diserahkan ke Kabag Keuangan; uang titipan (titip uang saku, setor tabungan, isi saldo guru, isi Dompet Wali) diserahkan ke Manajer Kopontren.</p></div></div>' +
      '<div class="grid g-8-4 mb"><div class="kartu"><div class="kartu-kepala"><div><h3>Transaksi sejak tutup kas terakhir</h3><small>' + (k.dari ? 'Sejak ' + tgl(k.dari, true) : 'Belum pernah tutup kas') + '</small></div></div>' +
      (k.item.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Jenis</th><th>Santri</th><th>Ref</th><th class="n">Nominal</th></tr></thead><tbody>' + k.item.map(function (i) { return '<tr><td>' + tgl(i.waktu, true) + '</td><td>' + esc(i.jenis) + '</td><td>' + esc(i.santri) + '</td><td><span class="tbl">' + esc(i.ref) + '</span></td><td class="n"><b>' + rp(i.nominal) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada transaksi tunai', '', 'kas')) + '</div>' +
      '<div class="kartu p kas-tutup" style="align-self:start"><div style="color:var(--teks-2)">Total menurut sistem</div><div style="font-size:28px;font-weight:800;margin:4px 0 8px" class="angka">' + rp(k.total) + '</div>' +
      (titip > 0 ? '<div class="kas-pisah mb"><div><span>' + ikon('kas', 'k') + ' Ke Kabag Keuangan</span><b>' + rp(k.total - titip) + '</b><small>pembayaran tagihan</small></div><div><span>' + ikon('uangsaku', 'k') + ' Ke Manajer Kopontren</span><b>' + rp(titip) + '</b><small>titipan</small></div></div>' : '<div style="margin-bottom:12px"></div>') +
      '<details class="pecahan" id="kPecW"' + (UI.hp() ? '' : ' open') + '><summary>' + ikon('kas', 'k') + ' Hitung per pecahan</summary><div class="pecahan-isi">' + PECAHAN.map(function (p) { return '<div class="pch"><span>' + (p.koin ? 'Koin' : rp(p.v)) + '</span><div class="pch-alat"><button type="button" data-pk="' + p.v + '" data-d="-1" aria-label="Kurangi">−</button><input inputmode="numeric" data-pc="' + p.v + '" value="" placeholder="0" aria-label="Jumlah lembar ' + (p.koin ? 'koin (rupiah)' : rp(p.v)) + '"><button type="button" data-pk="' + p.v + '" data-d="1" aria-label="Tambah">+</button></div><b data-pt="' + p.v + '">Rp 0</b></div>'; }).join('') + '</div><small class="pecahan-ket">Koin diisi total rupiahnya. Total otomatis masuk ke jumlah uang fisik.</small></details>' +
      '<div class="f"><label>Jumlah uang fisik <span class="wajib">*</span></label><div class="rp-in"><input class="in" id="kFisik" inputmode="numeric"></div></div><div id="kSelisih" style="margin:10px 0"></div>' +
      '<div class="f" id="kKetW" hidden><label>Keterangan selisih <span class="wajib">*</span></label><textarea class="in" id="kKet"></textarea></div>' +
      '<button class="btn penuh mt" id="kTutup"' + (k.item.length ? '' : ' disabled') + '>' + ikon('kas', 'k') + ' Tutup Kas & Serahkan</button>' +
      (k.item.length ? '<button class="btn dua penuh mt" data-ckas="">' + ikon('cetak', 'k') + ' Cetak rincian sementara</button>' : '') + '</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat tutup kas</h3></div>' + (k.riwayat.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>No</th><th>Periode</th><th class="n">Sistem</th><th class="n">Fisik</th><th class="n">Selisih</th><th>Status</th><th class="n">Diterima</th><th></th></tr></thead><tbody>' +
        k.riwayat.map(function (r) { return '<tr><td><span class="tbl">' + esc(r.id) + '</span></td><td>' + (r.dari ? tgl(r.dari, true) : 'awal') + ' – ' + tgl(r.sampai, true) + '</td><td class="n">' + rp(r.sistem) + '</td><td class="n">' + rp(r.fisik) + '</td><td class="n" style="color:' + (r.selisih ? '#DC2626' : 'inherit') + '">' + rp(r.selisih) + '</td><td>' + UI.pilStatus(r.status) + '</td><td class="n">' + (r.status === 'diterima' ? rp(r.diterima) : '–') + '</td><td class="n"><button class="btn ikon" data-ckas="' + esc(r.id) + '" title="Cetak rincian" aria-label="Cetak rincian ' + esc(r.id) + '">' + ikon('cetak') + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada riwayat', '', 'log')) + '</div>';
    var fis = $('#kFisik', ctx.el); UI.rpInput(fis);
    ctx.el.addEventListener('click', function (e) { var c = e.target.closest('[data-ckas]'); if (c) KasCetak.cetak(c.dataset.ckas); });
    var cekSelisih = function () { var s = angka(fis.value) - k.total; $('#kSelisih', ctx.el).innerHTML = fis.value ? '<span class="pil ' + (s ? 'gagal' : 'ok') + '">' + (s ? 'Selisih ' + rp(s) : 'Pas, sesuai sistem') + '</span>' : ''; $('#kKetW', ctx.el).hidden = !s; };
    fis.addEventListener('input', cekSelisih);
    var pecW = $('#kPecW', ctx.el), hitungPecahan = function () {
      var t = 0, ada = false;
      PECAHAN.forEach(function (p) { var i = $('[data-pc="' + p.v + '"]', pecW), n = angka(i.value), sub = p.koin ? n : n * p.v; if (i.value !== '') ada = true; t += sub; $('[data-pt="' + p.v + '"]', pecW).textContent = rp(sub); });
      if (ada) { fis.value = t ? t.toLocaleString('id-ID') : '0'; cekSelisih(); }
    };
    pecW.addEventListener('input', hitungPecahan);
    pecW.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pk]'); if (!b) return;
      var p = PECAHAN.filter(function (x) { return String(x.v) === b.dataset.pk; })[0], i = $('[data-pc="' + b.dataset.pk + '"]', pecW);
      i.value = Math.max(0, angka(i.value) + Number(b.dataset.d) * (p.koin ? 500 : 1)) || ''; hitungPecahan();
    });
    var teksPecahan = function () { return PECAHAN.map(function (p) { var n = angka($('[data-pc="' + p.v + '"]', pecW).value); return n ? (p.koin ? 'koin ' + n : (p.v / 1000) + 'rb x' + n) : ''; }).filter(Boolean).join(', '); };
    $('#kTutup', ctx.el).addEventListener('click', function () {
      var b = this, f = angka(fis.value);
      if (!fis.value) return UI.toast('Isi jumlah uang fisik.', 'tunggu');
      UI.konfirmasi('Tutup kas', 'Tutup kas dengan uang fisik <b>' + rp(f) + '</b>? Transaksi sebelumnya tidak bisa diubah lagi.', 'Tutup kas').then(function (y) {
        if (y) UI.tombolSibuk(b, T('kas.tutup', { total_fisik: f, keterangan: $('#kKet', ctx.el).value, pecahan: teksPecahan() }).then(function (r) {
          UI.toast(r.pesan); Router.muatUlang();
          if (r.id) UI.konfirmasi('Cetak rincian setoran', esc(r.pesan) + '<br><br>Cetak rincian transaksi untuk diserahkan bersama uangnya?', 'Cetak').then(function (c) { if (c) KasCetak.cetak(r.id); });
        })).catch(UI.galat);
      });
    });
  });
}
/** v2.0.37: bagian setoran untuk Kabag (tagihan); titipan disetor staf ke Manajer Kopontren. */
function kabagDari(s) { return s.ke_kabag === undefined ? s.fisik : s.ke_kabag; }
function kasKabag(ctx) {
  return Promise.all([Q('kas.setoran', {}), Q('bukukas.list', {})]).then(function (h) {
    if (ctx.basi()) return;
    var setor = h[0], bk = h[1], tunggu = setor.filter(function (s) { return s.status === 'menunggu'; });
    ctx.el.innerHTML = '<div class="grid g3 mb">' + kpiKartu('Saldo Buku Kas Saat Ini', rp(bk.saldo), 'Saldo kas tunai & brankas utama', 'bank') +
      kpiKartu('Setoran Staf Menunggu', rp(tunggu.reduce(function (a, s) { return a + kabagDari(s); }, 0)), '<span class="pil tunggu">' + tunggu.length + ' menunggu</span> Bagian tagihan · titipan ke Kopontren', 'jam', 'emas') +
      kpiKartu('Kirim ke SIDAYA', bk.kirimAdaya ? 'Terakhir ' + jamSaja(bk.kirimAdaya) : 'Belum pernah', 'Setoran tagihan per unit, tiap malam 23.00', 'kirim', 'biru') + '</div>' +
      (Sesi.is('KABAG') ? '<div class="chips mb"><a class="btn" href="#/bukukas">' + ikon('bukukas', 'k') + ' Catat Pengeluaran / Setor Bank</a></div>' : '<div class="alert info mb">' + ikon('info') + '<div>Tampilan pantau. Setoran tutup kas diterima <b>Kabag Keuangan</b>; tarik tunai (santri, saldo guru, dompet wali, unit usaha) dilayani <b>Manajer Kopontren</b> di Loket Kopontren.</div></div>') +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Setoran Tutup Kas Staf</h3><small>Hitung ulang uang fisik, lalu terima dengan jumlah yang benar-benar diterima.</small></div><div class="kanan"><select class="in" id="ksUnit" style="width:160px">' + UI.pilihan(['PUSAT'].concat(Sesi.boot.unit), ctx.st.unit || '', 'Semua unit') + '</select></div></div><div id="tblSetor"></div></div>';
    var t = new Tabel({ el: $('#tblSetor', ctx.el), cari: ['staf'],
      kartu: function (s) { return UI.itemHp({ av: inisial(s.staf), judul: s.staf, pil: s.lewat ? '<span class="pil gagal">> 1 hari</span>' : '', sub: s.trx + ' trx · ' + (s.dari ? tgl(s.dari, true) : 'awal') + ' – ' + tgl(s.sampai, true) + (s.selisih ? ' · selisih ' + rp(s.selisih) : ''), kanan: rp(kabagDari(s)), kananSub: s.status === 'menunggu' ? '<button class="btn kecil" data-terima="' + esc(s.id) + '">Terima</button>' : UI.pilStatus(s.status) }); },
      kolom: [
      { judul: 'Staf / Petugas', isi: function (s) { return '<b>' + esc(s.staf) + '</b><div class="sub">' + esc(s.peran) + (s.unit !== 'PUSAT' ? ' · ' + esc(s.unit) : '') + '</div>'; } },
      { judul: 'Periode', isi: function (s) { return (s.dari ? tgl(s.dari, true) : 'awal') + '<div class="sub">s.d. ' + tgl(s.sampai, true) + ' · ' + s.trx + ' trx</div>'; } },
      { judul: 'Total Sistem', n: 1, isi: function (s) { return rp(s.sistem); } }, { judul: 'Untuk Kabag', n: 1, isi: function (s) { return '<b>' + rp(kabagDari(s)) + '</b>' + (s.ke_kopontren ? '<div class="sub">+ titipan ' + rp(s.ke_kopontren) + ' ke Kopontren</div>' : ''); } },
      { judul: 'Selisih', n: 1, isi: function (s) { return s.selisih ? '<span class="pil gagal" title="' + esc(s.keterangan) + '">' + rp(s.selisih) + '</span>' : rp(0); } },
      { judul: 'Status', isi: function (s) { return UI.pilStatus(s.status) + (s.lewat ? ' <span class="pil gagal">> 1 hari</span>' : ''); } },
      { judul: 'Aksi', n: 1, isi: function (s) { return '<button class="btn ikon" data-ckas="' + esc(s.id) + '" title="Cetak rincian" aria-label="Cetak rincian">' + ikon('cetak') + '</button> ' + (s.status === 'menunggu' && Sesi.is('KABAG') ? '<button class="btn kecil" data-terima="' + esc(s.id) + '">Terima Setoran</button>' : '<span style="color:var(--teks-2)">' + rp(s.diterima) + '</span>'); } }] });
    var u = $('#ksUnit', ctx.el); t.saring.unit = u.value; u.addEventListener('change', function () { ctx.st.unit = u.value; }); t.pasangSaring(u, 'unit'); t.isi(setor);
    ctx.el.addEventListener('click', function (e) {
      var ck = e.target.closest('[data-ckas]'); if (ck) return KasCetak.cetak(ck.dataset.ckas);
      var b = e.target.closest('[data-terima]'); if (!b) return;
      var s = setor.filter(function (x) { return x.id === b.dataset.terima; })[0];
      UI.modal({ judul: 'Terima Setoran', sub: s.staf + ' · ' + s.id, ok: 'Terima & Catat ke Buku Kas',
        isi: '<div class="grid g2"><div class="kartu kpi"><div class="lbl">Total sistem</div><div class="nil">' + rp(s.sistem) + '</div></div><div class="kartu kpi"><div class="lbl">Untuk Kabag (tagihan)</div><div class="nil">' + rp(kabagDari(s)) + '</div></div></div>' + (s.ke_kopontren ? '<div class="bantu info">' + ikon('info', 'k') + '<span>Uang fisik ' + rp(s.fisik) + ': titipan ' + rp(s.ke_kopontren) + ' diserahkan staf langsung ke Manajer Kopontren, bukan ke Anda.</span></div>' : '') + (s.keterangan ? '<div class="alert tunggu">' + ikon('info') + '<div>' + esc(s.keterangan) + '</div></div>' : '') +
          '<div class="f"><label>Jumlah yang benar-benar diterima</label><div class="rp-in"><input class="in" id="jt" inputmode="numeric" value="' + kabagDari(s).toLocaleString('id-ID') + '"></div></div>',
        siap: function (el) { UI.rpInput($('#jt', el)); },
        saatOk: function (el) { return T('kas.terima', { id: s.id, jumlah: angka($('#jt', el).value) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
    });
  });
}

/* ---------- Buku Kas ---------- */
Router.daftar('bukukas', {
  judul: 'Buku Kas',
  muat: function () { return [['bukukas.list', {}]]; },
  render: function (ctx) {
    return Q('bukukas.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var label = { setoran_staf: 'Setoran staf', setor_bank: 'Setor bank', pengeluaran: 'Pengeluaran', koreksi: 'Koreksi', koreksi_batal: 'Pengembalian (kuitansi batal)', dana_gaji: 'Dana gaji guru', setoran_dompet: 'Setoran Dompet Wali (tagihan)', alih_dompet: 'Alih titipan Dompet Wali', pencairan_usaha: 'Pencairan usaha', setoran_titipan: 'Setoran titipan (uang saku/tabungan)', bagi_hasil_usaha: 'Bagi hasil unit usaha', alih_titipan: 'Alih titipan ke bagi hasil', koreksi_opname: 'Koreksi opname', tarik_bank: 'Tarik tunai dari rekening', setoran_usaha: 'Setoran hasil unit usaha', kembali_usaha: 'Pengembalian kas unit usaha' };
      ctx.el.innerHTML = '<div class="kepala"><div style="display:flex;gap:10px;align-items:center"><h1>Buku Kas Umum</h1><span class="pil info desk">Hanya tambah baris</span></div><div class="aksi"><button class="btn dua desk" id="bkEks">' + ikon('unduh', 'k') + ' Unduh Excel</button>' + (Sesi.is('KABAG') ? '<button class="btn" id="bkCatat">' + ikon('tambah', 'k') + ' Catat Pengeluaran / Setor Bank</button>' : '') + '</div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Saldo kas', rp(d.saldo), 'Tidak boleh minus', 'bank') + kpiKartu('Masuk bulan ini', rp(d.masukBulan), '', 'naik', 'biru') + kpiKartu('Keluar bulan ini', rp(d.keluarBulan), '', 'pencairan', 'merah') + '</div>' +
        kartuPosisiKas(d.posisiKas, Sesi.is('KABAG') ? 'pondok' : 'semua') +
        kartuKomposisiKas(d) +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="bkCari" placeholder="Cari ref atau keterangan…"></div><select class="in" id="bkJenis">' + UI.pilihan(Object.keys(label).map(function (k) { return { v: k, l: label[k] }; }), '', 'Semua jenis') + '</select></div><div id="tblBk"></div></div>';
      var t = new Tabel({ el: $('#tblBk', ctx.el), cari: ['id', 'keterangan', 'ref'],
        kartu: function (r) { return UI.itemHp({ ikon: r.masuk ? 'naik' : 'pencairan', ikonWarna: r.masuk ? '' : 'merah', judul: r.keterangan || label[r.jenis] || r.jenis, sub: tgl(r.waktu, true) + ' · ' + r.id + (r.bukti ? ' · ada bukti' : ''), kanan: r.masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar), warna: r.masuk ? '#166534' : '#B91C1C', kananSub: 'saldo ' + rp(r.saldo) }); },
        klik: function (r) { if (r.bukti) window.open(r.bukti, '_blank', 'noopener'); },
        kolom: [
        { judul: 'Tanggal', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Ref ID', isi: function (r) { return '<span class="tbl">' + esc(r.id) + '</span>'; } },
        { judul: 'Keterangan', isi: function (r) { return esc(r.keterangan) + '<div class="sub">' + esc(label[r.jenis] || r.jenis) + ' · ' + esc(r.oleh) + '</div>'; } },
        { judul: 'Debit', n: 1, isi: function (r) { return r.masuk ? '<span style="color:#166534">' + rp(r.masuk) + '</span>' : '—'; } }, { judul: 'Kredit', n: 1, isi: function (r) { return r.keluar ? '<span style="color:#DC2626">' + rp(r.keluar) + '</span>' : '—'; } },
        { judul: 'Saldo Setelah', n: 1, isi: function (r) { return '<b>' + rp(r.saldo) + '</b>'; } }, { judul: 'Bukti', isi: function (r) { return r.bukti ? '<a class="btn ikon" target="_blank" rel="noopener" href="' + esc(r.bukti) + '">' + ikon('lihat', 'k') + '</a>' : ''; } }] });
      t.pasangCari($('#bkCari', ctx.el)); t.pasangSaring($('#bkJenis', ctx.el), 'jenis'); t.isi(d.rows);
      $('#bkEks', ctx.el).addEventListener('click', function () { Ekspor.csv('buku-kas', [['Waktu', 'waktu'], ['Ref', 'id'], ['Jenis', 'jenis'], ['Keterangan', 'keterangan'], ['Debit', 'masuk'], ['Kredit', 'keluar'], ['Saldo', 'saldo'], ['Oleh', 'oleh']], t.terakhir); });
      var c = $('#bkCatat', ctx.el); if (c) c.addEventListener('click', function () {
        UI.modal({ judul: 'Catat Kas Keluar', sub: 'Saldo saat ini ' + rp(d.saldo),
          isi: '<div class="f"><label>Jenis</label><div class="seg"><button type="button" class="aktif" data-j="pengeluaran">Pengeluaran</button><button type="button" data-j="setor_bank">Setor ke bank / yayasan</button></div></div>' +
            '<div class="f" id="bkUnitF"><label>Dibebankan ke unit <span class="wajib">*</span></label><select class="in" id="bkU"><option value="">Pilih unit…</option>' + UI.pilihan((Sesi.boot.unitTagihan || Sesi.boot.unit).map(function (u) { return { v: u, l: u === 'PONDOK' ? 'PONDOK (mis. kos makan)' : u }; }), '') + '</select><small>Ikut dikirim ke SIDAYA dan mengurangi saldo unit ini.</small></div>' +
            '<div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in" id="bkN" inputmode="numeric"></div></div><div class="f"><label>Keterangan <span class="wajib">*</span></label><input class="in" id="bkK" placeholder="mis. Belanja bahan makanan santri"></div>' +
            '<div class="f"><label>Foto bukti (opsional, maks 4 MB)</label><input class="in" type="file" id="bkF" accept="image/*,application/pdf" style="padding-top:8px"></div>',
          siap: function (el) { var j = 'pengeluaran'; UI.rpInput($('#bkN', el)); el.addEventListener('click', function (e) { var b = e.target.closest('[data-j]'); if (b) { j = b.dataset.j; $$('[data-j]', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#bkUnitF', el).hidden = j !== 'pengeluaran'; } }); el._j = function () { return j; }; },
          saatOk: function (el) {
            var f = $('#bkF', el).files[0], kirim = function (bukti) { return T('bukukas.catat', { jenis: el._j(), unit: el._j() === 'pengeluaran' ? $('#bkU', el).value : '', nominal: angka($('#bkN', el).value), keterangan: $('#bkK', el).value, bukti: bukti || '', bukti_nama: f ? f.name : '' }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); };
            if (!f) return kirim();
            if (f.size > 4 * 1024 * 1024) { UI.toast('Ukuran bukti maksimal 4 MB.', 'gagal'); return false; }
            return new Promise(function (ok, gagal) { var rd = new FileReader(); rd.onload = function () { kirim(rd.result).then(ok, gagal); }; rd.onerror = gagal; rd.readAsDataURL(f); });
          } });
      });
    });
  }
});

/* ---------- Pembayaran versi HP: satu kartu per santri, ringkasan di atas, chip status, ketuk → bayar ---------- */
function pembayaranHp(ctx, data, boleh) {
  var st = ctx.st; st.chip = st.chip || 'belum';
  var unit = {}, jenis = {}, periode = {};
  data.forEach(function (t) { unit[t.unit] = 1; jenis[t.jenis] = 1; periode[t.periode] = 1; });
  ctx.el.innerHTML = '<div class="kepala"><div><h1>Pembayaran</h1></div></div><div id="pRingkas"></div><div class="chip-hp" id="pChip"></div>' +
    '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="pCari" placeholder="Cari nama atau NIS…" value="' + esc(st.cari || '') + '"></div>' +
    '<select class="in" id="pUnit">' + UI.pilihan(Object.keys(unit).sort(), st.unit || '', 'Semua unit') + '</select><select class="in" id="pJenis">' + UI.pilihan(Object.keys(jenis).sort(), st.jenis || '', 'Semua jenis tagihan') + '</select>' +
    '<select class="in" id="pPer">' + UI.pilihan(Object.keys(periode).filter(Boolean).sort().reverse().map(function (p) { return { v: p, l: periodeTeks(p) }; }), st.periode || '', 'Semua periode') + '</select></div><div id="pDaftar"></div></div>' +
    '<div class="tab mt" style="margin-top:16px"><button data-tab="riwayat">' + ikon('tagihan', 'k') + ' Lihat riwayat kuitansi</button></div>' +
    (boleh ? '<button class="btn tombol-apung" id="pCatat">' + ikon('loket', 'k') + ' Buka Loket</button>' : '');
  var t = new Tabel({ el: $('#pDaftar', ctx.el), cari: ['nama', 'nis'], urut: 'urutan', kosong: 'Tidak ada santri pada filter ini',
    klik: function (r) { if (boleh && r.sisa) Loket.buka(r.id_orang); else location.hash = '#/santri/' + r.id_orang; },
    kartu: function (r) {
      var pil = r.st === 'lunas' ? '<span class="pil ok">Lunas</span>' : r.st === 'sebagian' ? '<span class="pil tunggu">Sebagian</span>' : '<span class="pil gagal">' + r.bulan + ' tagihan</span>';
      return UI.itemHp({ av: inisial(r.nama), judul: r.nama, sub: [r.unit, r.kelas, r.kategori === 'MUKIM' ? 'Mukim' : 'Non-mukim'].filter(Boolean).join(' · '), kanan: rp(r.st === 'lunas' ? r.total : r.sisa), kananSub: pil, warna: r.sisa ? '#B91C1C' : '', panah: true });
    },
    kolom: [] });
  var hitung = function () {
    var f = data.filter(function (x) { return (!st.unit || x.unit === st.unit) && (!st.jenis || x.jenis === st.jenis) && (!st.periode || x.periode === st.periode); });
    var per = {};
    f.forEach(function (x) {
      var a = per[x.id_orang] = per[x.id_orang] || { id_orang: x.id_orang, nama: x.nama, nis: x.nis, unit: x.unit, kelas: x.kelas, kategori: x.kategori, total: 0, terbayar: 0, sisa: 0, bulan: 0 };
      a.total += x.total; a.terbayar += x.terbayar; a.sisa += x.sisa; if (x.sisa) a.bulan++;
    });
    var rows = Object.keys(per).map(function (k) { var a = per[k]; a.st = !a.sisa ? 'lunas' : a.terbayar ? 'sebagian' : 'belum'; a.urutan = (a.sisa ? 1e12 - a.sisa : 2e12) ; return a; });
    var tot = rows.reduce(function (s, a) { return s + a.total; }, 0), bayar = rows.reduce(function (s, a) { return s + a.terbayar; }, 0), sisa = tot - bayar;
    var n = { belum: 0, sebagian: 0, lunas: 0 }; rows.forEach(function (a) { n[a.st]++; });
    $('#pRingkas', ctx.el).innerHTML = '<div class="ringkas-hp"><small>Total tunggakan' + (st.periode ? ' · ' + esc(periodeTeks(st.periode)) : '') + '</small><div class="besar">' + rp(sisa) + '</div>' +
      '<div class="baris"><span>' + (n.belum + n.sebagian) + ' santri belum lunas</span><span class="emas">Terkumpul ' + (tot ? Math.round(bayar / tot * 100) : 0) + '%</span></div><div class="bar"><i style="width:' + (tot ? Math.round(bayar / tot * 100) : 0) + '%"></i></div></div>';
    $('#pChip', ctx.el).innerHTML = [['belum', 'Belum lunas', n.belum + n.sebagian], ['sebagian', 'Sebagian', n.sebagian], ['lunas', 'Lunas', n.lunas], ['semua', 'Semua', rows.length]].map(function (c) { return '<button data-chip="' + c[0] + '" class="' + (st.chip === c[0] ? 'aktif' : '') + '">' + c[1] + '<b>' + c[2] + '</b></button>'; }).join('');
    t.saring.st = st.chip === 'semua' ? '' : st.chip === 'belum' ? function (a) { return a.sisa > 0; } : st.chip;
    t.hal = 1; t.tampil = 30; t.isi(rows);
  };
  var ci = $('#pCari', ctx.el); t.cari = st.cari || ''; t.pasangCari(ci); ci.addEventListener('input', function () { st.cari = ci.value; });
  [['#pUnit', 'unit'], ['#pJenis', 'jenis'], ['#pPer', 'periode']].forEach(function (x) { var s = $(x[0], ctx.el); s.addEventListener('change', function () { st[x[1]] = s.value; hitung(); }); });
  ctx.el.addEventListener('click', function (e) {
    var c = e.target.closest('[data-chip]'); if (c) { st.chip = c.dataset.chip; hitung(); return; }
    var tb = e.target.closest('[data-tab]'); if (tb) { st.tab = tb.dataset.tab; Router.tampilkan({ diam: true }); return; }
    if (e.target.closest('#pCatat')) Loket.buka();
  });
  hitung();
}

/* v2.0.62: dari mana saldo Buku Kas berasal — uang pondok vs dana titipan (gaji guru, titipan, unit usaha) */
function kartuKomposisiKas(d) {
  var k = d.komposisi; if (!k) return '';
  var baris = function (l, n, sub) { return '<tr><td>' + l + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</td><td class="kanan"><b' + (n < 0 ? ' style="color:#DC2626"' : '') + '>' + rp(n) + '</b></td></tr>'; };
  var bisa = k.bisa_serah || 0, tanpaUang = Math.max(0, (k.di_pondok || 0) - bisa);
  return '<div class="kartu mb"><div class="kartu-kepala"><div><h3>Asal saldo kas</h3><small>Dihitung dari seluruh baris Buku Kas</small></div></div><div style="padding:4px 16px 14px"><table class="tbl-ringkas" style="width:100%"><tbody>' +
    baris('Uang pondok', k.pondok, 'Masuk ' + rp(k.pondok_masuk) + ' (tagihan/kos makan, setoran usaha, tarik bank) − keluar ' + rp(k.pondok_keluar) + ' (pengeluaran, setor bank)') +
    (k.gaji ? baris('Dana gaji guru (cara lama)', k.gaji, 'Masuk Buku Kas sebelum v2.0.62') : '') +
    (k.titipan ? baris('Titipan dari loket (cara lama)', k.titipan, 'Isi saldo guru, uang saku, tabungan, Dompet Wali, dikurangi tarik tunai & yang sudah dialihkan untuk tagihan') : '') +
    (k.usaha ? baris('Pencairan unit usaha (cara lama)', k.usaha, 'Beban Kopontren: diperhitungkan saat menyerahkan titipan, atau dikembalikan Kopontren ke kas pondok') : '') +
    (k.kopontren ? baris('Serah terima dengan Kopontren', k.kopontren) : '') +
    '<tr><td><b>Saldo kas</b></td><td class="kanan"><b>' + rp(d.saldo) + '</b></td></tr></tbody></table>' +
    (k.kewajiban !== undefined ? '<div class="alert ' + (bisa ? 'tunggu' : 'info') + ' mt">' + ikon('info') + '<div>Dana titipan yang masih harus dipegang sekarang ' + rp(k.kewajiban) + ' (saldo guru ' + rp(k.saldo_guru) + '). ' +
      (bisa ? 'Sebesar <b>' + rp(bisa) + '</b> masih ada di Buku Kas: <a href="#/kopontren">serahkan ke Kopontren</a>.' : 'Tidak ada dana titipan yang perlu diserahkan dari Buku Kas; sisa saldo kas adalah uang pondok.') + (tanpaUang ? ' <b>Perhatian:</b> ' + rp(tanpaUang) + ' saldo titipan tidak tercatat uangnya di kas mana pun (mis. saldo awal yang diimpor). Cocokkan lewat Kopontren → Rekonsiliasi.' : '') + '</div></div>' : '') +
    '</div></div>';
}

/* v2.0.62: cetak rincian transaksi tutup kas (diserahkan staf ke Kabag bersama uangnya) */
var KasCetak = {
  cetak: function (id) {
    var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak.', 'tunggu'); return; }
    w.document.write('<p style="font:14px system-ui;padding:20px">Menyiapkan rincian…</p>');
    T('kas.rincian', id ? { id: id } : {}).then(function (d) {
      var R = function (n) { return (n < 0 ? '−' : '') + 'Rp' + Math.abs(n).toLocaleString('id-ID'); };
      var baris = d.rows.map(function (r, i) {
        return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(tgl(r.waktu, true)) + '</td><td>' + esc(r.jenis) + (r.ket ? '<div class="s">' + esc(r.ket) + (r.unit ? ' · ' + esc(r.unit) : '') + '</div>' : '') + '</td><td>' + esc(r.nama) + (r.kelas ? '<div class="s">' + esc(r.kelas) + '</div>' : '') + '</td><td class="ref">' + esc(r.ref) + '</td><td class="n">' + R(r.nominal) + '</td></tr>';
      }).join('');
      var g = d.ringkas, perUnit = Object.keys(g.perUnit).sort().map(function (u) { return '<tr><td>&nbsp;&nbsp;Tagihan ' + esc(u) + '</td><td class="n">' + R(g.perUnit[u]) + '</td></tr>'; }).join('');
      var perJenis = Object.keys(g.perJenis).map(function (j) { return '<tr><td>' + esc(j) + ' (' + g.perJenis[j].n + ' trx)</td><td class="n">' + R(g.perJenis[j].total) + '</td></tr>'; }).join('');
      var sementara = !d.id;
      w.document.open();
      w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rincian Setoran Kas ' + esc(d.id || 'sementara') + '</title><style>@page{size:A4;margin:14mm}body{font:11.5px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111;margin:0}' +
        'h1{font-size:15px;text-align:center;margin:8px 0 2px;letter-spacing:.04em}.c{text-align:center;color:#444}.kop{text-align:center;border-bottom:2px solid #1B4332;padding-bottom:6px}.info{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin:10px 0}' +
        'table{width:100%;border-collapse:collapse;margin-top:6px}td,th{border:1px solid #ccc;padding:4px 6px;vertical-align:top}th{background:#F1F5F2;text-align:left}.n{text-align:right;white-space:nowrap}.s{color:#555;font-size:10.5px}.ref{font-family:ui-monospace,Consolas,monospace;font-size:10.5px}' +
        '.grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:10px}.tot td{font-weight:700}.cap{display:inline-block;border:2px solid #B45309;color:#B45309;padding:1px 8px;border-radius:6px;font-weight:700}' +
        '.ttd{display:grid;grid-template-columns:repeat(' + (d.ke_kopontren > 0 ? 3 : 2) + ',1fr);gap:16px;margin-top:26px;text-align:center}.ttd div{min-height:86px}.kaki{margin-top:14px;color:#666;font-size:10px}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body>' +
        '<div class="kop"><b style="font-size:14px">' + esc(d.lembaga.nama) + '</b><br>' + esc(d.lembaga.sub) + '</div>' +
        '<h1>RINCIAN TRANSAKSI SETORAN KAS</h1><div class="c">' + (sementara ? '<span class="cap">SEMENTARA · KAS BELUM DITUTUP</span>' : 'Nomor ' + esc(d.id)) + '</div>' +
        '<div class="info"><div>Petugas: <b>' + esc(d.staf) + '</b>' + (d.unit && d.unit !== 'PUSAT' ? ' (' + esc(d.unit) + ')' : '') + '</div><div>Periode: ' + (d.dari ? esc(tgl(d.dari, true)) : 'awal') + ' s.d. ' + esc(tgl(d.sampai, true)) + '</div>' +
        '<div>Jumlah transaksi: <b>' + d.rows.length + '</b></div><div>Status: ' + esc(sementara ? 'belum ditutup' : d.status) + (d.penerima ? ' · diterima ' + esc(d.penerima) + ' ' + esc(tgl(d.waktu_terima, true)) : '') + '</div></div>' +
        '<table><thead><tr><th class="n">No</th><th>Waktu</th><th>Jenis</th><th>Santri / Pemilik</th><th>Ref</th><th class="n">Nominal</th></tr></thead><tbody>' + (baris || '<tr><td colspan="6">Tidak ada transaksi</td></tr>') + '</tbody>' +
        '<tfoot><tr class="tot"><td colspan="5">Total menurut sistem</td><td class="n">' + R(d.sistem) + '</td></tr></tfoot></table>' +
        ((d.non_tunai || []).length ? '<h3 style="font-size:12.5px;margin:14px 0 0">Pembayaran non-tunai ' + (d.non_tunai_dari === String(d.sampai).slice(0, 10) ? 'hari ini' : 'periode ini') + ' (online & Dompet Wali)</h3><div class="s">Sebagai informasi: uangnya tidak melalui laci kas, tidak termasuk uang yang diserahkan.</div>' +
          '<table><thead><tr><th class="n">No</th><th>Waktu</th><th>Tagihan</th><th>Santri</th><th>Metode / Ref</th><th class="n">Nominal</th></tr></thead><tbody>' + d.non_tunai.map(function (x, i) {
            return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(tgl(x.waktu, true)) + '</td><td>' + esc(x.ket.join(', ')) + (x.unit ? '<div class="s">' + esc(x.unit) + '</div>' : '') + '</td><td>' + esc(x.nama) + (x.kelas ? '<div class="s">' + esc(x.kelas) + '</div>' : '') + '</td><td>' + esc(x.metode || '') + '<div class="ref">' + esc(x.no) + '</div></td><td class="n">' + R(x.nominal) + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr class="tot"><td colspan="5">Total non-tunai</td><td class="n">' + R(d.non_tunai_total) + '</td></tr></tfoot></table>' : '') +
        '<div class="grid2"><table><thead><tr><th>Ringkasan per jenis</th><th class="n">Jumlah</th></tr></thead><tbody>' + perJenis + '<tr><td><b>Pembayaran tagihan tunai</b></td><td class="n"><b>' + R(g.tagihan) + '</b></td></tr>' + perUnit + ((d.non_tunai || []).length ? '<tr><td>Pembayaran non-tunai (' + d.non_tunai.length + ' kuitansi)</td><td class="n">' + R(d.non_tunai_total) + '</td></tr><tr><td><b>Total penerimaan tagihan</b></td><td class="n"><b>' + R(g.tagihan + d.non_tunai_total) + '</b></td></tr>' : '') + '</tbody></table>' +
        '<table><thead><tr><th>Uang diserahkan</th><th class="n">Jumlah</th></tr></thead><tbody>' +
        '<tr><td>Total sistem</td><td class="n">' + R(d.sistem) + '</td></tr>' + (d.fisik !== null ? '<tr><td>Uang fisik</td><td class="n">' + R(d.fisik) + '</td></tr><tr><td>Selisih (fisik − sistem)</td><td class="n">' + R(d.selisih) + '</td></tr>' : '') +
        '<tr class="tot"><td>Ke Kabag Keuangan (tagihan)</td><td class="n">' + R(d.ke_kabag) + '</td></tr>' + (d.ke_kopontren > 0 ? '<tr class="tot"><td>Ke Manajer ' + esc(d.kopontren) + ' (titipan)</td><td class="n">' + R(d.ke_kopontren) + '</td></tr>' : '') +
        (d.keterangan ? '<tr><td colspan="2">Keterangan: ' + esc(d.keterangan) + '</td></tr>' : '') + '</tbody></table></div>' +
        '<div class="ttd"><div>Yang menyerahkan,<br>Petugas loket<br><br><br><br><b>' + esc(d.staf) + '</b></div><div>Yang menerima,<br>Kabag Keuangan<br><br><br><br><b>' + esc(d.penerima || '..............................') + '</b></div>' +
        (d.ke_kopontren > 0 ? '<div>Yang menerima titipan,<br>Manajer ' + esc(d.kopontren) + '<br><br><br><br><b>..............................</b></div>' : '') + '</div>' +
        '<div class="kaki">Dicetak dari SITARA ' + esc(tgl(d.dicetak, true)) + (d.pencetak ? ' oleh ' + esc(d.pencetak) : '') + '.</div>' +
        '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
      w.document.close();
    }).catch(function (er) { w.close(); UI.galat(er); });
  }
};
