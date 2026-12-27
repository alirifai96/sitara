/* SITARA — pencairan.js: pencairan penjualan unit usaha (F37).
 * Pengelola usaha / Kabag / Admin mengajukan s.d. tanggal tertentu → Kabag/Admin (bukan pengaju) menyetujui →
 * uang diserahkan langsung dari Buku Kas atau (v2.0.37) oleh Manajer Kopontren dari kas Kopontren → masuk Kas Unit Usaha → bukti ber-QR. */
var Pencairan = (function () {
  var ST = { menunggu: ['Menunggu dicairkan', 'tunggu'], disetujui: ['Menunggu diserahkan', 'info'], dicairkan: ['Dicairkan', 'ok'], batal: ['Dibatalkan', 'abu'] };
  function pil(s) { var l = ST[s] || [s, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function rentang(r) { return (r.dari && r.dari !== r.sampai ? tgl(r.dari) + ' – ' : 's.d. ') + tgl(r.sampai); }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }

  function cetak(id) {
    Q('pencairan.detail', { id: id }, { paksa: true }).then(function (d) { return Struk.muatQr().then(function () { return d; }); }).then(function (d) {
      var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak.', 'tunggu'); return; }
      var qr = d.qr ? Struk.qrSvg((CFG.VERIFIKASI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'verifikasi.html')) + '#' + encodeURIComponent(d.qr), 110) : '';
      var rpT = function (n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); };
      w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Bukti Pencairan ' + esc(d.id) + '</title><style>@page{size:A4;margin:18mm}body{font:12px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111}' +
        'h1{font-size:16px;text-align:center;margin:6px 0 2px}.c{text-align:center}.kop{text-align:center;border-bottom:2px solid #1B4332;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #ccc;padding:5px 8px}th{background:#F1F5F3;text-align:left}.n{text-align:right;font-variant-numeric:tabular-nums}' +
        '.ring td{font-weight:700}.ttd{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:28px;text-align:center}.ttd div{min-height:90px}.qr{display:flex;gap:12px;align-items:center;margin-top:20px;font-size:10px;color:#555}' +
        '.cap{display:inline-block;border:2px solid ' + (d.status === 'dicairkan' ? '#166534' : '#B45309') + ';color:' + (d.status === 'dicairkan' ? '#166534' : '#B45309') + ';padding:2px 10px;border-radius:6px;font-weight:700;letter-spacing:.06em}</style></head><body>' +
        '<div class="kop"><b style="font-size:15px">' + esc(d.lembaga.nama) + '</b><br>' + esc(d.lembaga.sub) + '</div><h1>BUKTI PENCAIRAN HASIL PENJUALAN</h1><div class="c">Nomor ' + esc(d.id) + ' · ' + esc(d.usaha) + '</div>' +
        '<p>Hasil penjualan <b>' + esc(d.usaha) + '</b> kepada santri (dibayar dari uang saku) periode ' + esc(rentang(d)) + ', ' + d.jumlah + ' transaksi:</p>' +
        '<table><thead><tr><th>Kategori</th><th class="n">Penjualan</th></tr></thead><tbody>' + d.kategori.map(function (k) { return '<tr><td>' + esc(k.nama) + '</td><td class="n">' + rpT(k.total) + '</td></tr>'; }).join('') + '</tbody>' +
        '<tfoot><tr><td>Total penjualan</td><td class="n">' + rpT(d.total) + '</td></tr><tr><td>Bagi hasil Kopontren (' + d.persen + '%)</td><td class="n">−' + rpT(d.bagi) + '</td></tr>' +
        '<tr class="ring"><td>Dibayarkan ke unit usaha</td><td class="n">' + rpT(d.dibayar) + '</td></tr></tfoot></table>' +
        '<p>Status: <span class="cap">' + (ST[d.status] || [d.status])[0].toUpperCase() + '</span>' + (d.catatan ? ' — ' + esc(d.catatan) : '') + '</p>' +
        '<div class="ttd"><div>Yang menyerahkan,<br>' + esc(d.peran_pencair || 'Kabag Keuangan') + '<br><br><br><b>' + esc(d.pencair || '..............................') + '</b>' + (d.waktu_cair && d.status === 'dicairkan' ? '<br><small>' + tgl(d.waktu_cair, true) + '</small>' : '') + '</div>' +
        '<div>Yang menerima,<br>' + esc(d.usaha) + '<br><br><br><b>' + esc(d.penerima || '..............................') + '</b></div></div>' +
        '<p style="margin-top:14px;color:#555">Diajukan oleh ' + esc(d.pengaju) + ' (' + esc(d.peran_pengaju) + ') · ' + tgl(d.waktu, true) + '</p>' +
        (qr ? '<div class="qr">' + qr + '<div>Pindai QR untuk memeriksa keaslian bukti ini.<br>' + esc(d.id) + '</div></div>' : '') +
        '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
      w.document.close();
    }).catch(UI.galat);
  }

  function ajukan(u, hari) {
    var m = UI.modal({ judul: 'Ajukan pencairan', sub: u.nama, ok: 'Ajukan',
      isi: '<div class="f"><label for="puSampai">Penjualan s.d. tanggal</label><input class="in" type="date" id="puSampai" value="' + esc(hari) + '" max="' + esc(hari) + '"></div>' +
        '<div id="puPrev" class="mt"><div class="sk" style="height:120px"></div></div>' +
        '<div class="f mt"><label for="puCat">Catatan (opsional)</label><input class="in" id="puCat" maxlength="200" placeholder="mis. Pencairan pekan ke-3"></div>',
      siap: function (el) {
        var muat = function () {
          var box = $('#puPrev', el); box.innerHTML = '<div class="sk" style="height:120px"></div>';
          Q('pencairan.hitung', { id_usaha: u.id, sampai: $('#puSampai', el).value }, { paksa: true }).then(function (h) {
            el._h = h;
            box.innerHTML = !h.jumlah ? UI.kosong('Tidak ada penjualan yang belum dicairkan s.d. tanggal ini.') :
              '<div class="op-angka"><div><small>Penjualan</small><b>' + rp(h.total) + '</b></div><div><small>Bagi hasil ' + h.persen + '%</small><b>−' + rp(h.bagi) + '</b></div><div class="hijau"><small>Dibayarkan</small><b>' + rp(h.dibayar) + '</b></div></div>' +
              '<p class="sub mt">' + h.jumlah + ' transaksi · ' + tgl(h.dari) + ' – ' + tgl(h.sampai) + '</p>' +
              (h.kategori.length ? '<div class="op-rinci">' + h.kategori.map(function (k) { return '<span>' + esc(k.nama) + ' ' + rp(k.total) + '</span>'; }).join('') + '</div>' : '') +
              '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Setelah diajukan, transaksi ini tidak bisa dibatalkan kasir. Uang dicairkan oleh ' + (Sesi.is('PENGELOLA_USAHA') ? 'Kabag Keuangan / Bendahara' : 'Kabag Keuangan / Bendahara lain (bukan Anda)') + '.</span></div>';
          }).catch(function (e) { box.innerHTML = ''; UI.galat(e); });
        };
        $('#puSampai', el).addEventListener('change', muat); muat();
      },
      saatOk: function (el) {
        var h = el._h; if (!h || !h.jumlah) { UI.toast('Tidak ada yang bisa diajukan.', 'gagal'); return false; }
        return T('pencairan.ajukan', { id_usaha: u.id, sampai: h.sampai, total: h.total, catatan: $('#puCat', el).value.trim() }).then(selesai);
      } });
    return m;
  }

  /** v2.0.41: Manajer Kopontren melayani tarik tunai unit usaha langsung (tanpa permintaan dari aplikasi). */
  function langsung(u, hari) {
    UI.modal({ judul: 'Tarik tunai unit usaha', sub: u.nama, ok: 'Bayar & serahkan uang',
      isi: '<div class="f"><label for="plSampai">Penjualan s.d. tanggal</label><input class="in" type="date" id="plSampai" value="' + esc(hari) + '" max="' + esc(hari) + '"></div>' +
        '<div id="plPrev" class="mt"><div class="sk" style="height:120px"></div></div>' +
        '<div class="f mt"><label for="plPen">Nama penerima uang <span class="wajib">*</span></label><input class="in" id="plPen" maxlength="60" value="' + esc(u.mitra === 'luar' ? (u.pemilik || '') : '') + '" placeholder="mis. Ust. Ahmad (pengelola)"></div>',
      siap: function (el) {
        var muat = function () {
          var box = $('#plPrev', el); box.innerHTML = '<div class="sk" style="height:120px"></div>';
          Q('pencairan.hitung', { id_usaha: u.id, sampai: $('#plSampai', el).value }, { paksa: true }).then(function (h) {
            el._h = h;
            box.innerHTML = !h.jumlah ? UI.kosong('Tidak ada penjualan yang belum dicairkan s.d. tanggal ini.') :
              '<div class="op-angka"><div><small>Penjualan</small><b>' + rp(h.total) + '</b></div><div><small>Bagi hasil ' + h.persen + '%</small><b>−' + rp(h.bagi) + '</b></div><div class="hijau"><small>Diserahkan</small><b>' + rp(h.dibayar) + '</b></div></div>' +
              '<p class="sub mt">' + h.jumlah + ' transaksi · ' + tgl(h.dari) + ' – ' + tgl(h.sampai) + ' · uang keluar dari kas Kopontren</p>';
          }).catch(function (e) { box.innerHTML = ''; UI.galat(e); });
        };
        $('#plSampai', el).addEventListener('change', muat); muat();
      },
      saatOk: function (el) {
        var h = el._h, n = $('#plPen', el).value.trim();
        if (!h || !h.jumlah) { UI.toast('Tidak ada yang bisa dibayarkan.', 'gagal'); return false; }
        if (n.length < 3) { UI.toast('Tulis nama penerima.', 'gagal'); return false; }
        return T('pencairan.langsung', { id_usaha: u.id, sampai: h.sampai, total: h.total, penerima: n }).then(function (x) { selesai(x); UI.konfirmasi('Cetak bukti', 'Cetak bukti untuk ditandatangani penerima?', 'Cetak').then(function (y) { if (y) cetak(x.id); }); });
      } });
  }
  function buka(r) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-pu="cetak">' + ikon('cetak', 'k') + ' Cetak / PDF</button>';
    if (r.boleh_batal) kaki += '<button class="btn dua" data-pu="batal">Batalkan</button>';
    if (r.boleh_cair) kaki += '<button class="btn" data-pu="cair">' + ikon('pencairan', 'k') + (Sesi.is('MANAJER_KOPONTREN') ? ' Layani' : ' Cairkan') + '</button>';
    if (r.boleh_serah_loket) kaki += '<button class="btn" data-pu="serah">' + ikon('pencairan', 'k') + ' Serahkan di loket</button>';
    else if (r.boleh_serah_kas) kaki += '<button class="btn" data-pu="serahkas">' + ikon('pencairan', 'k') + ' Serahkan dari Buku Kas</button>';
    else if (r.boleh_serah_kp) kaki += '<button class="btn" data-pu="serahkp">' + ikon('pencairan', 'k') + ' Serahkan dari kas Kopontren</button>';
    var baris = function (a, b) { return '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var m = UI.modal({ judul: 'Pencairan ' + r.usaha, sub: r.id + (r.mitra === 'luar' ? ' · mitra luar pondok' : ''), kaki: kaki,
      isi: '<div class="op-angka"><div><small>Penjualan</small><b>' + rp(r.total) + '</b></div><div><small>Bagi hasil ' + r.persen + '%</small><b>−' + rp(r.bagi) + '</b></div><div class="hijau"><small>Dibayarkan</small><b>' + rp(r.dibayar) + '</b></div></div>' +
        '<div class="iz-detail">' + baris('Periode', esc(rentang(r)) + ' · ' + r.jumlah + ' transaksi') + baris('Diajukan', esc(r.pengaju) + ' (' + esc(r.peran_pengaju) + ') · ' + tgl(r.waktu, true)) +
        baris('Status', pil(r.status) + (r.status === 'menunggu' ? '' : r.pencair ? ' · ' + esc(r.pencair) + ' · ' + tgl(r.waktu_cair, true) : '')) +
        (r.penerima ? baris('Diterima oleh', esc(r.penerima) + (r.penyerah ? ' · diserahkan ' + esc(r.penyerah) + (r.cara_serah === 'loket' ? ' di loket' : r.cara_serah === 'kopontren' ? ' dari kas Kopontren' : ' dari Buku Kas') : '')) : '') + (r.catatan ? baris('Catatan', esc(r.catatan)) : '') + '</div>' +
        (r.status === 'disetujui' ? '<div class="bantu info">' + ikon('info', 'k') + '<span>' + (r.mitra === 'luar' ? 'Sudah disetujui. Pemilik mitra (' + esc(r.pemilik) + ') mengambil uangnya tunai di Kopontren dan menandatangani bukti.' : 'Sudah disetujui. Pengelola mengambil uangnya di Kopontren; Manajer Kopontren mencatat nama penerima saat menyerahkan. Uang lalu masuk Kas Unit Usaha.') + '</span></div>' : '') +
        (r.status === 'menunggu' && !r.boleh_cair && Sesi.is('MANAJER_KOPONTREN', 'BENDAHARA') ? '<div class="bantu info">' + ikon('info', 'k') + '<span>Anda pengaju, jadi pencairan disetujui ' + (Sesi.is('MANAJER_KOPONTREN') ? 'Bendahara' : 'Manajer Kopontren') + '.</span></div>' : '') });
    $('.modal-kaki', m.el).classList.add('kw-kaki');
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-pu]'); if (!b) return; var a = b.dataset.pu;
      if (a === 'cetak') return cetak(r.id);
      m.tutup();
      if (a === 'cair') UI.modal({ judul: 'Cairkan ' + rp(r.dibayar), sub: r.usaha + ' · ' + r.id, ok: 'Setujui',
        isi: (r.mitra === 'luar' ? '<div class="bantu info">' + ikon('info', 'k') + '<span><b>Mitra luar pondok:</b> uang selalu diambil tunai oleh pemilik (' + esc(r.pemilik) + ') di Kopontren.</span></div><input type="radio" name="puCara" value="loket" checked hidden>' :
          '<div class="f"><label>Cara menyerahkan uang</label><div class="rk-radio"><label><input type="radio" name="puCara" value="loket" checked> Diserahkan nanti (Manajer Kopontren)</label><label><input type="radio" name="puCara" value="bukukas"> Saya serahkan sekarang dari ' + (Sesi.is('MANAJER_KOPONTREN') ? 'kas Kopontren' : 'Buku Kas') + '</label></div></div>') +
          '<div class="f" id="puPenF" hidden><label for="puPen">Nama penerima uang</label><input class="in" id="puPen" maxlength="60" placeholder="mis. Ust. Ahmad (penanggung jawab)"></div>' +
          '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Rp' + Number(r.dibayar).toLocaleString('id-ID') + (r.mitra === 'luar' ? ' diserahkan ke pemilik mitra dan keluar dari pondok (tidak masuk Kas Unit Usaha).' : ' menjadi saldo Kas Unit Usaha ' + esc(r.usaha) + ' setelah diserahkan.') + ' Uang ini titipan santri sehingga tidak dikirim ke SIDAYA; bagi hasil Kopontren ' + rp(r.bagi) + ' dicatat sebagai pendapatan.</span></div>',
        siap: function (el) { $$('[name=puCara]', el).forEach(function (x) { x.addEventListener('change', function () { var kas = $('[name=puCara]:checked', el).value === 'bukukas'; $('#puPenF', el).hidden = !kas; if (kas) $('#puPen', el).focus(); }); }); },
        saatOk: function (el) { var cara = $('[name=puCara]:checked', el).value, n = $('#puPen', el).value.trim();
          if (cara === 'bukukas' && n.length < 3) { UI.toast('Tulis nama penerima.', 'gagal'); return false; }
          return T('pencairan.cairkan', { id: r.id, cara: cara, penerima: n }).then(function (x) { selesai(x); if (cara === 'bukukas') UI.konfirmasi('Cetak bukti', 'Cetak bukti pencairan untuk ditandatangani penerima?', 'Cetak').then(function (y) { if (y) cetak(r.id); }); }); } });
      else if (a === 'serah' || a === 'serahkas' || a === 'serahkp') serahkan(r, a === 'serah' ? 'loket' : a === 'serahkp' ? 'kopontren' : 'bukukas');
      else if (a === 'batal') UI.modal({ judul: 'Batalkan pengajuan', ok: 'Batalkan', isi: '<div class="f"><label for="puAl">Alasan</label><input class="in" id="puAl" maxlength="200" placeholder="mis. Salah tanggal"></div>',
        saatOk: function (el) { return T('pencairan.batal', { id: r.id, alasan: $('#puAl', el).value.trim() }).then(selesai); } });
    });
  }
  function serahkan(r, cara) {
    UI.modal({ judul: 'Serahkan ' + rp(r.dibayar), sub: r.usaha + ' · ' + r.id, ok: 'Serahkan',
      isi: '<div class="f"><label for="puPen2">Nama penerima uang</label><input class="in" id="puPen2" maxlength="60" value="' + esc(r.mitra === 'luar' ? r.pemilik : '') + '" placeholder="mis. Ust. Ahmad (pengelola)"></div>' + (r.mitra === 'luar' ? '<div class="bantu tunggu">' + ikon('peringatan', 'k') + '<span>Mitra luar pondok: serahkan hanya kepada pemilik terdaftar atau orang yang membawa surat kuasa. Minta tanda tangan di bukti pencairan.</span></div>' : '') +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + (cara === 'loket' ? 'Uang keluar dari laci kas Anda dan tercatat di Kas Harian. Saat tutup kas, Kabag melihatnya sebagai pencairan usaha.' : cara === 'kopontren' ? 'Uang keluar dari kas Kopontren.' : 'Uang keluar dari Buku Kas.') + (r.mitra === 'luar' ? ' Uang keluar dari pondok ke pemilik mitra.' : ' Setelah diserahkan, uang menjadi saldo Kas Unit Usaha.') + '</span></div>',
      siap: function (el) { setTimeout(function () { $('#puPen2', el).focus(); }, 50); },
      saatOk: function (el) { var n = $('#puPen2', el).value.trim(); if (n.length < 3) { UI.toast('Tulis nama penerima.', 'gagal'); return false; }
        return T('pencairan.serahkan', { id: r.id, penerima: n, cara: cara }).then(function (x) { selesai(x); UI.konfirmasi('Cetak bukti', 'Cetak bukti pencairan untuk ditandatangani penerima?', 'Cetak').then(function (y) { if (y) cetak(r.id); }); }); } });
  }
  return { buka: buka, cetak: cetak, ajukan: ajukan, langsung: langsung, pil: pil, rentang: rentang, serahkan: serahkan };
})();

/** Tampilan teller (Staf Keuangan / Petugas Unit): pencairan yang siap diserahkan di loket. */
function tampilTeller(ctx, d) {
  var siap = d.rows.filter(function (r) { return r.status === 'disetujui'; }), sudah = d.rows.filter(function (r) { return r.status === 'dicairkan'; });
  ctx.el.innerHTML = '<div class="kepala"><div><h1>Pencairan Usaha</h1><p>Serahkan uang pencairan yang sudah disetujui Kabag kepada pengelola unit usaha. Uang keluar dari laci kas Anda.</p></div></div>' +
    '<div class="grid g3 mb">' + kpiKartu('Siap diserahkan', rp(siap.reduce(function (a, r) { return a + r.dibayar; }, 0)), siap.length + ' pencairan', 'loket', siap.length ? 'emas' : '') +
      kpiKartu('Uang di laci (sistem)', rp(d.laci || 0), 'Kas Harian sejak tutup kas terakhir', 'kas') +
      kpiKartu('Sudah Anda serahkan', rp(sudah.reduce(function (a, r) { return a + r.dibayar; }, 0)), sudah.length + ' pencairan', 'centang') + '</div>' +
    '<div class="kartu"><div class="kartu-kepala"><h3>Siap diserahkan</h3></div><div id="puSiap"></div></div>' +
    '<div class="kartu mt"><div class="kartu-kepala"><h3>Riwayat penyerahan saya</h3></div><div id="puRiw"></div></div>';
  var kol = [{ judul: 'Unit usaha', isi: function (r) { return '<b>' + esc(r.usaha) + '</b><div class="sub">' + esc(r.id) + '</div>'; } }, { judul: 'Periode', isi: function (r) { return esc(Pencairan.rentang(r)); } },
    { judul: 'Disetujui', isi: function (r) { return esc(r.pencair) + '<div class="sub">' + tgl(r.waktu_cair, true) + '</div>'; } }, { judul: 'Dibayarkan', n: 1, isi: function (r) { return '<b>' + rp(r.dibayar) + '</b>'; } }];
  new Tabel({ el: $('#puSiap', ctx.el), kosong: 'Tidak ada pencairan yang menunggu diserahkan', klik: function (r) { Pencairan.serahkan(r, 'loket'); },
    kartu: function (r) { return UI.itemHp({ ikon: 'pencairan', ikonWarna: 'emas', judul: r.usaha, sub: Pencairan.rentang(r) + ' · ' + r.id, kanan: rp(r.dibayar), kananSub: 'Serahkan', panah: true }); },
    kolom: kol.concat([{ judul: '', isi: function () { return '<span class="btn kecil">Serahkan</span>'; } }]) }).isi(siap);
  new Tabel({ el: $('#puRiw', ctx.el), kosong: 'Belum ada', klik: function (r) { Pencairan.buka(r); },
    kartu: function (r) { return UI.itemHp({ ikon: 'centang', judul: r.usaha, pil: Pencairan.pil(r.status), sub: (r.penerima || '') + ' · ' + tgl(r.waktu_serah, true), kanan: rp(r.dibayar), panah: true }); },
    kolom: kol.concat([{ judul: 'Penerima', isi: function (r) { return esc(r.penerima || '-') + '<div class="sub">' + tgl(r.waktu_serah, true) + '</div>'; } }]) }).isi(sudah);
}

Router.daftar('pencairan', {
  judul: 'Pencairan Usaha',
  muat: function () { return [['pencairan.list', {}]]; },
  render: function (ctx) {
    return Q('pencairan.list', {}).then(function (d) {
      if (ctx.basi()) return;
      if (d.teller) return tampilTeller(ctx, d);
      var totalBelum = d.unit.reduce(function (a, u) { return a + u.belum; }, 0), menunggu = d.rows.filter(function (r) { return r.status === 'menunggu'; }), siap = d.rows.filter(function (r) { return r.status === 'disetujui'; });
      var KPm = Sesi.is('MANAJER_KOPONTREN');
      if (KPm) App.judul('Tarik Tunai Unit Usaha');
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + (KPm ? 'Tarik Tunai Unit Usaha' : 'Pencairan Usaha') + '</h1><p>' + (KPm ? 'Bayarkan hasil penjualan kantin & koperasi ke pengelola unit usaha dari kas Kopontren, langsung atau dari permintaan pengelola.' : 'Hasil penjualan kantin & koperasi (dibayar santri dari uang saku) dicairkan ke unit usaha, lalu menjadi saldo Kas Unit Usaha.') + '</p></div></div>' +
        '<div class="grid g4 mb">' + kpiKartu('Belum dicairkan', rp(totalBelum), d.unit.length + ' unit usaha', 'usaha', 'emas') +
          kpiKartu('Menunggu dicairkan', rp(menunggu.reduce(function (a, r) { return a + r.dibayar; }, 0)), menunggu.length + ' pengajuan', 'jam', 'biru') +
          kpiKartu(KPm ? 'Menunggu diserahkan' : 'Siap diambil di loket', rp(siap.reduce(function (a, r) { return a + r.dibayar; }, 0)), siap.length + ' pencairan', 'loket', siap.length ? 'emas' : '') +
          (d.saldo !== null ? kpiKartu('Saldo Buku Kas', rp(d.saldo), 'Sumber uang pencairan', 'bank') : kpiKartu('Bagi hasil', (d.unit[0] ? d.unit[0].persen : 0) + '%', 'Untuk pondok', 'pencairan')) + '</div>' +
        '<div class="pu-unit">' + (d.unit.length ? d.unit.map(function (u) {
          return '<div class="kartu p pu-kartu"><div class="pu-atas"><span class="ik-l emas">' + ikon('usaha') + '</span><div><b>' + esc(u.nama) + '</b><div class="sub">' + esc(u.jenis || '') + ' · bagi hasil ' + u.persen + '%' + (u.aktif ? '' : ' · nonaktif') + '</div></div></div>' +
            '<div class="pu-angka"><small>Belum dicairkan</small><b>' + rp(u.belum) + '</b><span class="sub">' + (u.trx ? u.trx + ' transaksi sejak ' + tgl(u.dari) : 'Tidak ada') + '</span></div>' +
            (u.menunggu ? '<div class="pil tunggu">' + (KPm ? 'Ada permintaan pengelola' : 'Ada pengajuan menunggu') + '</div>' : KPm ? '<button class="btn penuh" data-langsung="' + esc(u.id) + '"' + (u.belum ? '' : ' disabled') + '>' + ikon('pencairan', 'k') + ' Bayar tarik tunai</button>' : '<button class="btn penuh" data-ajukan="' + esc(u.id) + '"' + (u.belum ? '' : ' disabled') + '>' + ikon('pencairan', 'k') + ' Ajukan pencairan</button>') + '</div>';
        }).join('') : UI.kosong('Belum ada unit usaha.')) + '</div>' +
        '<div class="kartu mt"><div class="kartu-kepala"><h3>Riwayat pencairan</h3></div><div id="puRiw"></div></div>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Uang titipan santri (setoran uang saku/tabungan dan pencairan usaha) tidak dikirim ke SIDAYA. Bagi hasil untuk pondok dikirim sebagai pendapatan.</span></div>';
      $$('[data-langsung]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { Pencairan.langsung(d.unit.filter(function (u) { return u.id === b.dataset.langsung; })[0], d.hari); }); });
      $$('[data-ajukan]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { Pencairan.ajukan(d.unit.filter(function (u) { return u.id === b.dataset.ajukan; })[0], d.hari); }); });
      var t = new Tabel({ el: $('#puRiw', ctx.el), kosong: 'Belum ada pencairan', klik: function (r) { Pencairan.buka(r); },
        kartu: function (r) { return UI.itemHp({ ikon: 'pencairan', ikonWarna: r.status === 'menunggu' || r.status === 'disetujui' ? 'emas' : '', judul: esc(r.usaha), pil: Pencairan.pil(r.status), sub: esc(Pencairan.rentang(r)) + ' · ' + r.id, kanan: rp(r.dibayar), kananSub: r.jumlah + ' trx', panah: true }); },
        kolom: [{ judul: 'Unit usaha', isi: function (r) { return '<b>' + esc(r.usaha) + '</b><div class="sub">' + esc(r.id) + '</div>'; } }, { judul: 'Periode', isi: function (r) { return esc(Pencairan.rentang(r)) + '<div class="sub">' + r.jumlah + ' transaksi</div>'; } },
          { judul: 'Penjualan', n: 1, isi: function (r) { return rp(r.total); } }, { judul: 'Dibayarkan', n: 1, isi: function (r) { return '<b>' + rp(r.dibayar) + '</b>'; } },
          { judul: 'Status', isi: function (r) { return Pencairan.pil(r.status) + (r.penerima ? '<div class="sub">' + esc(r.penerima) + '</div>' : ''); } }] });
      t.isi(d.rows);
    });
  }
});
