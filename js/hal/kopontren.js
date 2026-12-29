/* SITARA — kopontren.js (v2.0.19, v2.0.20: tab Kas & batas dan Rekonsiliasi): unit KOPONTREN pengelola dana titipan
 * (uang saku & tabungan santri, saldo guru, Dompet Wali).
 * Menampilkan posisi dana titipan (di rekening, di kas Kopontren, masih di kas pondok), serah terima kas pondok ↔ kas Kopontren,
 * dan mutasi kas Kopontren. Kabag menyerahkan dana titipan; Manajer Kopontren menerima atau mengembalikan ke kas pondok. */
var Kopontren = (function () {
  var ST = { menunggu: ['Menunggu konfirmasi', 'tunggu'], diterima: ['Diterima', 'ok'], ditolak: ['Ditolak', 'gagal'], dibatalkan: ['Dibatalkan', 'abu'] };
  function pil(st) { var l = ST[st]; return l ? '<span class="pil ' + l[1] + '">' + l[0] + '</span>' : esc(st); }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }

  function ajukan(d, keKp) {
    var pos = d.posisi, saran = keKp ? (d.bisa_serah !== undefined ? d.bisa_serah : Math.max(0, Math.min(pos.di_pondok, d.kas_pondok))) : 0;
    UI.modal({ judul: keKp ? 'Serahkan dana titipan ke ' + d.nama : 'Kembalikan dana ke kas pondok', sub: keKp ? 'Dari kas pondok (Buku Kas)' : 'Dari kas ' + d.nama, ok: 'Ajukan',
      isi: '<div class="f"><label for="kpN">Nominal <span class="wajib">*</span></label><input class="in" id="kpN" inputmode="numeric" value="' + (saran > 0 ? saran : '') + '"></div>' +
        '<div class="f"><label for="kpK">Keterangan</label><input class="in" id="kpK" maxlength="200" placeholder="' + (keKp ? 'mis. Setoran titipan loket 23–25 Des' : 'mis. Kas loket menipis karena tarik tunai') + '"></div>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + (keKp ? 'Dana titipan yang masih di kas pondok: <b>' + rp(saran) + '</b>. Uang dicatat pindah setelah Manajer ' + esc(d.nama) + ' menghitung dan menekan <b>Terima</b>.'
          : 'Saldo kas ' + esc(d.nama) + ': <b>' + rp(pos.di_kopontren) + '</b>. Uang dicatat pindah setelah Kabag Keuangan menghitung dan menekan <b>Terima</b>.') + '</span></div>',
      siap: function (el) { UI.rpInput($('#kpN', el)); },
      saatOk: function (el) { return T('kopontren.serahAjukan', { nominal: angka($('#kpN', el).value), keterangan: $('#kpK', el).value.trim() }).then(selesai); } });
  }
  function buka(s) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button>';
    if (s.boleh_batal) kaki += '<button class="btn dua" data-kp="batal">Batalkan</button>';
    if (s.boleh_putus) kaki += '<button class="btn dua" data-kp="tolak">Tolak</button><button class="btn" data-kp="terima">' + ikon('centang', 'k') + ' Terima ' + rp(s.nominal) + '</button>';
    var baris = function (a, b) { return '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var m = UI.modal({ judul: s.label, sub: s.id, kaki: kaki,
      isi: '<div class="op-angka"><div class="hijau"><small>Nominal</small><b>' + rp(s.nominal) + '</b></div></div><div class="iz-detail">' +
        baris('Diajukan', esc(s.pengaju) + ' · ' + tgl(s.waktu, true)) + baris('Status', pil(s.status) + (s.pemutus ? ' · ' + esc(s.pemutus) + ' · ' + tgl(s.waktu_putus, true) : '')) +
        (s.keterangan ? baris('Keterangan', esc(s.keterangan)) : '') + (s.catatan ? baris('Catatan', esc(s.catatan)) : '') + '</div>' +
        (s.boleh_putus ? '<div class="bantu info">' + ikon('info', 'k') + '<span>Hitung uangnya dulu. Tekan <b>Terima</b> hanya bila jumlah fisik sama dengan nominal.</span></div>' : '') });
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-kp]'); if (!b) return; var a = b.dataset.kp; m.tutup();
      if (a === 'terima') T('kopontren.serahPutus', { id: s.id, terima: true }).then(selesai).catch(UI.galat);
      else if (a === 'batal') T('kopontren.serahBatal', { id: s.id }).then(selesai).catch(UI.galat);
      else if (a === 'tolak') UI.modal({ judul: 'Tolak serah terima', ok: 'Tolak', isi: '<div class="f"><label for="kpAl">Alasan</label><input class="in" id="kpAl" maxlength="200" placeholder="mis. Uang fisik kurang Rp50.000"></div>',
        saatOk: function (el) { return T('kopontren.serahPutus', { id: s.id, terima: false, catatan: $('#kpAl', el).value.trim() }).then(selesai); } });
    });
  }
  return { ajukan: ajukan, buka: buka, pil: pil };
})();

/* v2.0.20 — pengendalian dana titipan: batas tunai & perkiraan, setor ke rekening, rekonsiliasi bulanan. */
function selesaiKp(x) { UI.toast(x.pesan); Router.muatUlang(); }
var KendaliKp = (function () {
  var STS = { menunggu: ['Menunggu Bendahara', 'tunggu'], diterima: ['Masuk rekening', 'ok'], ditolak: ['Ditolak', 'gagal'], dibatalkan: ['Dibatalkan', 'abu'] };
  var STR = { menunggu: ['Menunggu pengesahan', 'tunggu'], sah: ['Sah', 'ok'], ditolak: ['Ditolak', 'gagal'], dibatalkan: ['Dibatalkan', 'abu'] };
  var HASIL = { baik: ['Baik', 'ok'], peringatan: ['Ada peringatan', 'tunggu'], masalah: ['Ada masalah', 'gagal'] };
  var LEVEL = { ok: ['centang', '#166534', 'Sesuai'], info: ['info', '#1D4ED8', 'Info'], peringatan: ['peringatan', '#B45309', 'Perhatian'], masalah: ['peringatan', '#DC2626', 'Masalah'] };
  function pilDari(m, s) { var l = m[s] || [s, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }
  var baris = function (a, b) { return '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>'; };

  /* ---------- setor ke rekening ---------- */
  function ajukanSetor(k) {
    var t = k.tunai, saran = t.status === 'lebih' ? t.saran_nominal : 0;
    UI.modal({ judul: 'Setor kas ' + k.nama + ' ke rekening', sub: 'Uang tunai disetor ke rekening yayasan', ok: 'Ajukan',
      isi: '<div class="f"><label for="stN">Nominal <span class="wajib">*</span></label><input class="in" id="stN" inputmode="numeric" value="' + (saran || '') + '"></div>' +
        '<div class="f"><label for="stP">Masuk ke pos titipan</label><select class="in" id="stP">' + k.pos_setor.map(function (x) { return '<option value="' + x.kode + '">' + esc(x.label) + '</option>'; }).join('') + '</select></div>' +
        '<div class="f"><label for="stK">Keterangan</label><input class="in" id="stK" maxlength="200" placeholder="mis. Kelebihan kas pekan ini"></div>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Saldo kas ' + esc(k.nama) + ': <b>' + rp(t.kas_kp) + '</b>. Setor uangnya di bank, lalu Bendahara mengonfirmasi dengan nomor slip setelah dana terlihat di mutasi rekening. Kas baru berkurang saat dikonfirmasi.</span></div>',
      siap: function (el) { UI.rpInput($('#stN', el)); },
      saatOk: function (el) { return T('kopontren.setorAjukan', { nominal: angka($('#stN', el).value), pos: $('#stP', el).value, keterangan: $('#stK', el).value.trim() }).then(selesai); } });
  }
  function bukaSetor(s) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button>';
    if (s.boleh_batal) kaki += '<button class="btn dua" data-st="batal">Batalkan</button>';
    if (s.boleh_putus) kaki += '<button class="btn dua" data-st="tolak">Tolak</button><button class="btn" data-st="terima">' + ikon('centang', 'k') + ' Sudah masuk rekening</button>';
    var m = UI.modal({ judul: 'Setor ke rekening ' + rp(s.nominal), sub: s.id, kaki: kaki,
      isi: '<div class="iz-detail">' + baris('Pos titipan', esc(s.label_pos)) + baris('Diajukan', esc(s.pengaju) + ' · ' + tgl(s.waktu, true)) +
        baris('Status', pilDari(STS, s.status) + (s.pemutus ? ' · ' + esc(s.pemutus) + ' · ' + tgl(s.waktu_putus, true) : '')) + (s.no_slip ? baris('Nomor slip', esc(s.no_slip)) : '') +
        (s.keterangan ? baris('Keterangan', esc(s.keterangan)) : '') + (s.catatan ? baris('Catatan', esc(s.catatan)) : '') + '</div>' +
        (s.boleh_putus ? '<div class="f mt"><label for="stSlip">Nomor slip setoran / referensi mutasi <span class="wajib">*</span></label><input class="in" id="stSlip" maxlength="60" placeholder="mis. BSI-778812"></div><div class="bantu info">' + ikon('info', 'k') + '<span>Konfirmasi hanya bila dana sudah terlihat di mutasi rekening yayasan.</span></div>' : '') });
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-st]'); if (!b) return; var a = b.dataset.st;
      if (a === 'terima') { var slip = $('#stSlip', m.el).value.trim(); if (slip.length < 3) { UI.toast('Isi nomor slip / referensi.', 'gagal'); return; } m.tutup(); T('kopontren.setorPutus', { id: s.id, terima: true, no_slip: slip }).then(selesai).catch(UI.galat); return; }
      m.tutup();
      if (a === 'batal') T('kopontren.setorBatal', { id: s.id }).then(selesai).catch(UI.galat);
      else if (a === 'tolak') UI.modal({ judul: 'Tolak setoran', ok: 'Tolak', isi: '<div class="f"><label for="stAl">Alasan</label><input class="in" id="stAl" maxlength="200" placeholder="mis. Belum ada di mutasi rekening"></div>',
        saatOk: function (el) { return T('kopontren.setorPutus', { id: s.id, terima: false, catatan: $('#stAl', el).value.trim() }).then(selesai); } });
    });
  }

  /* ---------- tab Kas & batas ---------- */
  function tabKas(el, k) {
    var t = k.tunai, op = k.opname, maks = Math.max(t.batas_atas || 0, t.tersedia, t.batas_bawah) * 1.15 || 1;
    var pct = function (n) { return Math.max(0, Math.min(100, n / maks * 100)).toFixed(1) + '%'; };
    var warnaSt = t.status === 'aman' ? 'ok' : 'tunggu';
    el.innerHTML = '<div class="alert ' + warnaSt + ' mb">' + ikon(t.status === 'aman' ? 'centang' : 'peringatan') + '<div>' + (t.saran ? '<b>' + esc(t.saran) + '</b>' : '<b>Uang tunai titipan dalam batas aman.</b> Tersedia ' + rp(t.tersedia) + ', cukup untuk kebutuhan ' + t.hari_cadangan + ' hari.') +
        (t.status === 'lebih' && k.boleh.setor ? ' <a href="#" id="kdSetor2">Ajukan setor</a>' : '') + (t.status === 'kurang' && Sesi.is('MANAJER_KOPONTREN') ? ' <a href="#/rekening">Minta tarik tunai pos titipan</a>' : '') + '</div></div>' +
      '<div class="grid g4 mb">' + kpiKartu('Uang tunai tersedia', rp(t.tersedia), 'Kas ' + esc(k.nama) + ' ' + rp(t.kas_kp) + ' + titipan di kas pondok ' + rp(t.di_pondok_tunai), 'kas', t.status === 'kurang' ? 'emas' : 'hijau') +
        kpiKartu('Batas bawah', rp(t.batas_bawah), 'Rata-rata keluar ' + rp(t.rata_keluar) + '/hari × ' + t.hari_cadangan + ' hari + sudah pasti ' + rp(t.pasti.total), 'bawah') +
        kpiKartu('Batas atas kas ' + esc(k.nama), t.batas_atas ? rp(t.batas_atas) : 'Tanpa batas', 'Lebih dari ini disarankan setor ke rekening', 'naik', 'biru') +
        kpiKartu('Perkiraan kebutuhan 7 hari', rp(t.butuh_7), 'Bersih (keluar − masuk tunai) + yang sudah pasti', 'laporan') + '</div>' +
      '<div class="kartu p mb"><h3>Posisi uang tunai</h3><div class="kd-meter mt" role="img" aria-label="Tersedia ' + rp(t.tersedia) + ', batas bawah ' + rp(t.batas_bawah) + ', batas atas ' + rp(t.batas_atas) + '">' +
          '<div class="kd-isi ' + (t.status === 'kurang' ? 'kurang' : t.status === 'lebih' ? 'lebih' : '') + '" style="width:' + pct(t.tersedia) + '"></div>' +
          '<span class="kd-tanda kd-bw" style="left:' + pct(t.batas_bawah) + '" title="Batas bawah"></span>' + (t.batas_atas ? '<span class="kd-tanda kd-at" style="left:' + pct(t.batas_atas) + '" title="Batas atas"></span>' : '') + '</div>' +
        '<div class="kd-legenda"><span><i class="kd-li"></i>Tersedia ' + rp(t.tersedia) + '</span><span><i class="kd-bw"></i>Batas bawah ' + rp(t.batas_bawah) + '</span>' + (t.batas_atas ? '<span><i class="kd-at"></i>Batas atas ' + rp(t.batas_atas) + '</span>' : '') + '</div>' +
        '<p class="sub mt">Rata-rata uang masuk tunai ' + rp(t.rata_masuk) + '/hari (isi saldo & tabungan di loket). Uang keluar terbesar dalam sehari selama 90 hari terakhir: ' + rp(t.puncak_90) + '. Batas atas dan jumlah hari cadangan diatur Admin di Pengaturan → Batas & Ambang.</p></div>' +
      '<div class="grid g2 mb kd-dua"><div class="kartu"><div class="kartu-kepala"><h3>Perkiraan 7 hari ke depan</h3></div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Hari</th><th class="n">Keluar</th><th class="n">Masuk</th><th class="n">Bersih</th></tr></thead><tbody>' +
          t.hari.map(function (h) { return '<tr><td>' + esc(h.hari) + '<div class="sub">' + tgl(h.tgl) + '</div></td><td class="n">' + rp(h.keluar) + '</td><td class="n">' + rp(h.masuk) + '</td><td class="n"><b' + (h.bersih > 0 ? ' style="color:#B45309"' : '') + '>' + rp(h.bersih) + '</b></td></tr>'; }).join('') +
          '<tr><td>Sudah pasti keluar<div class="sub">Tarik tunai menunggu/disetujui ' + rp(t.pasti.tarik) + ' · pencairan usaha ' + rp(t.pasti.pencairan) + '</div></td><td class="n">' + rp(t.pasti.total) + '</td><td></td><td class="n"><b>' + rp(t.pasti.total) + '</b></td></tr></tbody></table></div>' +
          '<p class="sub p">Dihitung dari rata-rata hari yang sama selama 4 pekan terakhir. Menjelang libur atau kepulangan santri, siapkan lebih dari perkiraan ini.</p></div>' +
        '<div class="kartu p"><h3>Opname kas ' + esc(k.nama) + '</h3>' + (op ? '<div class="iz-detail mt">' + baris('Terakhir disahkan', esc(op.id) + ' · ' + tgl(op.waktu_sah, true)) + baris('Uang fisik', rp(op.fisik)) + baris('Selisih', op.selisih ? '<span style="color:#DC2626">' + rp(op.selisih) + '</span>' : 'Cocok') + baris('Umur', op.umur_hari + ' hari lalu') + '</div>' : '<p class="sub mt">Belum ada opname yang disahkan.</p>') +
          '<p class="sub mt">Manajer menghitung uang fisik per pecahan, lalu Bendahara mengesahkan. Bendahara juga boleh melakukan opname mendadak, yang disahkan Manajer.</p>' +
          '<a class="btn dua mt" href="#/opname?kas=kopontren">' + ikon('centang', 'k') + ' ' + (k.boleh.opname ? 'Buka opname kas Kopontren' : 'Lihat riwayat opname') + '</a></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Setor ke rekening yayasan</h3>' + (k.boleh.setor ? '<div class="kanan"><button class="btn" id="kdSetor">' + ikon('bank', 'k') + ' Ajukan setor</button></div>' : '') + '</div><div id="kdSetorTbl"></div></div>';
    new Tabel({ el: $('#kdSetorTbl', el), kosong: 'Belum ada setoran ke rekening', klik: bukaSetor,
      kartu: function (s) { return UI.itemHp({ ikon: 'bank', ikonWarna: s.status === 'menunggu' ? 'emas' : '', judul: 'Pos ' + s.label_pos, pil: pilDari(STS, s.status), sub: tgl(s.waktu, true) + ' · ' + esc(s.pengaju) + (s.no_slip ? ' · slip ' + esc(s.no_slip) : ''), kanan: rp(s.nominal) }); },
      kolom: [{ judul: 'Waktu', isi: function (s) { return tgl(s.waktu, true) + '<div class="sub">' + esc(s.id) + '</div>'; } }, { judul: 'Pos titipan', isi: function (s) { return esc(s.label_pos); } },
        { judul: 'Diajukan', isi: function (s) { return esc(s.pengaju) + (s.pemutus ? '<div class="sub">dikonfirmasi ' + esc(s.pemutus) + (s.no_slip ? ' · slip ' + esc(s.no_slip) : '') + '</div>' : ''); } },
        { judul: 'Status', isi: function (s) { return pilDari(STS, s.status); } }, { judul: 'Nominal', n: 1, isi: function (s) { return rp(s.nominal); } }] }).isi(k.setor);
    [$('#kdSetor', el), $('#kdSetor2', el)].forEach(function (b) { if (b) b.addEventListener('click', function (e) { e.preventDefault(); ajukanSetor(k); }); });
  }

  /* ---------- tab Rekonsiliasi ---------- */
  function isiRekon(d) {
    var w = d.kewajiban, a = d.aset;
    var tbl = function (judul, rows, total) { return '<div class="kartu p"><h3>' + judul + '</h3><table class="t mt"><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td class="n">' + rp(r[1]) + '</td></tr>'; }).join('') + '<tr><td><b>Jumlah</b></td><td class="n"><b>' + rp(total) + '</b></td></tr></tbody></table></div>'; };
    return '<div class="grid g2 mb kd-dua">' +
        tbl('Dana yang dikelola (milik siapa)', [['Uang saku santri', w.saku], ['Tabungan santri', w.tabungan], ['Saldo guru', w.guru], ['Dompet Wali', w.wali], ['Belum dibayar ke unit usaha', w.usaha]].concat(w.kopontren ? [['Dana milik ' + esc(d.nama) + ' (bagi hasil)', w.kopontren]] : []), w.total) +
        tbl('Uangnya ada di mana', [['Rekening yayasan (pos titipan)', a.bank]].concat(a.bank_pos.filter(function (x) { return x.saldo; }).map(function (x) { return ['<span class="sub">· ' + esc(x.pos) + '</span>', x.saldo]; })).concat([['Kas ' + esc(d.nama), a.kas_kp], ['Kas pondok (dihitung)<div class="sub">saldo kas pondok ' + rp(a.kas_pondok) + '</div>', a.di_pondok]]), a.total) + '</div>' +
      '<div class="kartu p mb"><h3>Hasil pemeriksaan</h3><div class="kd-cek mt">' + d.cek.map(function (c) { var l = LEVEL[c.level] || LEVEL.info; return '<div class="kd-cek-baris"><span class="kd-ik" style="color:' + l[1] + '">' + ikon(l[0]) + '</span><div><b>' + esc(c.judul) + '</b>' + (c.rinci ? '<div class="sub">' + esc(c.rinci) + '</div>' : '') + '</div><span class="pil ' + (c.level === 'ok' ? 'ok' : c.level === 'masalah' ? 'gagal' : c.level === 'info' ? 'info' : 'tunggu') + '">' + l[2] + '</span></div>'; }).join('') + '</div></div>' +
      (d.nonaktif && d.nonaktif.length ? '<div class="kartu mb"><div class="kartu-kepala"><h3>Santri tidak aktif yang masih punya saldo</h3><div class="kanan sub">' + rp(d.nonaktif_total) + '</div></div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Santri</th><th>Status</th><th>Gerak terakhir</th><th class="n">Saldo + tabungan</th></tr></thead><tbody>' +
        d.nonaktif.map(function (x) { return '<tr><td>' + esc(x.nama) + '<div class="sub">' + esc(x.unit) + '</div></td><td>' + esc(x.status) + '</td><td>' + (x.terakhir ? tgl(x.terakhir) : '-') + '</td><td class="n">' + rp(x.saldo) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' : '');
  }
  function cetakRekon(id) {
    T('kopontren.rekonDetail', { id: id }).then(function (r) { return Struk.muatQr().then(function () { return r; }); }).then(function (r) {
      var d = r.data, w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak.', 'tunggu'); return; }
      var qr = r.qr ? Struk.qrSvg((CFG.VERIFIKASI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'verifikasi.html')) + '#' + encodeURIComponent(r.qr), 110) : '';
      var rpT = function (n) { return (n < 0 ? '−' : '') + 'Rp' + Math.abs(n).toLocaleString('id-ID'); }, w2 = d.kewajiban, a = d.aset;
      var bar = function (x, n, b) { return '<tr' + (b ? ' class="ring"' : '') + '><td>' + x + '</td><td class="n">' + rpT(n) + '</td></tr>'; };
      w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rekonsiliasi Dana Titipan ' + esc(r.id) + '</title><style>@page{size:A4;margin:16mm}body{font:12px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111}' +
        'h1{font-size:16px;text-align:center;margin:6px 0 2px}.c{text-align:center}.kop{text-align:center;border-bottom:2px solid #1B4332;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:6px}td,th{border:1px solid #ccc;padding:5px 8px;vertical-align:top}th{background:#F1F5F3;text-align:left}.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.ring td{font-weight:700}' +
        '.dua{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ttd{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:26px;text-align:center}.ttd div{min-height:90px}.qr{display:flex;gap:12px;align-items:center;margin-top:18px;font-size:10px;color:#555}h3{font-size:13px;margin:14px 0 2px}</style></head><body>' +
        '<div class="kop"><b style="font-size:15px">' + esc(r.lembaga.nama) + '</b><br>' + esc(r.lembaga.sub) + '</div><h1>BERITA ACARA REKONSILIASI DANA TITIPAN</h1><div class="c">' + esc(d.nama) + ' · Nomor ' + esc(r.id) + ' · Periode ' + esc(periodeTeks(r.periode)) + '</div>' +
        '<p>Posisi dana titipan santri, guru, dan wali per ' + tgl(d.waktu, true) + ':</p><div class="dua"><div><h3>Kewajiban</h3><table><tbody>' + bar('Uang saku santri', w2.saku) + bar('Tabungan santri', w2.tabungan) + bar('Saldo guru', w2.guru) + bar('Dompet Wali', w2.wali) + bar('Belum dibayar ke unit usaha', w2.usaha) + (w2.kopontren ? bar('Dana milik ' + esc(d.nama) + ' (bagi hasil)', w2.kopontren) : '') + bar('Jumlah', w2.total, 1) + '</tbody></table></div>' +
        '<div><h3>Uangnya berada di</h3><table><tbody>' + bar('Rekening yayasan (pos titipan)', a.bank) + bar('Kas ' + esc(d.nama), a.kas_kp) + bar('Kas pondok (saldo kas pondok ' + rpT(a.kas_pondok) + ')', a.di_pondok) + bar('Jumlah', a.total, 1) + '</tbody></table></div></div>' +
        '<h3>Hasil pemeriksaan</h3><table><thead><tr><th style="width:90px">Status</th><th>Temuan</th></tr></thead><tbody>' + d.cek.map(function (c) { return '<tr><td>' + (LEVEL[c.level] || LEVEL.info)[2] + '</td><td><b>' + esc(c.judul) + '</b>' + (c.rinci ? '<br>' + esc(c.rinci) : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
        (d.opname ? '<p>Opname kas ' + esc(d.nama) + ' terakhir: ' + esc(d.opname.id) + ' (' + esc(d.opname.periode) + '), uang fisik ' + rpT(d.opname.fisik) + (d.opname.selisih ? ', selisih ' + rpT(d.opname.selisih) : ', tanpa selisih') + '.</p>' : '') +
        (r.keterangan ? '<p><b>Penjelasan & tindak lanjut:</b> ' + esc(r.keterangan) + '</p>' : '') + (r.catatan ? '<p><b>Catatan pengesah:</b> ' + esc(r.catatan) + '</p>' : '') +
        '<p>Kesimpulan: <b>' + (HASIL[r.hasil] || [r.hasil])[0] + '</b> · Status berita acara: <b>' + (STR[r.status] || [r.status])[0] + '</b></p>' +
        '<div class="ttd"><div>Dibuat oleh,<br>Manajer ' + esc(d.nama) + '<br><br><br><b>' + esc(r.pembuat) + '</b></div><div>Disahkan oleh,<br>Bendahara<br><br><br><b>' + esc(r.pengesah || '..............................') + '</b>' + (r.waktu_sah ? '<br><small>' + tgl(r.waktu_sah, true) + '</small>' : '') + '</div></div>' +
        (qr ? '<div class="qr">' + qr + '<div>Pindai QR untuk memeriksa keaslian berita acara ini.<br>' + esc(r.id) + '</div></div>' : '') +
        '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
      w.document.close();
    }).catch(UI.galat);
  }
  function bukaRekon(r) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-rk="cetak">' + ikon('cetak', 'k') + ' Cetak / PDF</button>';
    if (r.boleh_batal) kaki += '<button class="btn dua" data-rk="batal">Batalkan</button>';
    if (r.boleh_sahkan) kaki += '<button class="btn dua" data-rk="tolak">Tolak</button><button class="btn" data-rk="sah">' + ikon('centang', 'k') + ' Sahkan</button>';
    var m = UI.modal({ judul: 'Rekonsiliasi ' + periodeTeks(r.periode), sub: r.id + ' · ' + r.pembuat + ' · ' + tgl(r.waktu, true), kaki: kaki, lebar: true,
      isi: '<div class="mb">' + pilDari(HASIL, r.hasil) + ' ' + pilDari(STR, r.status) + (r.pengesah ? ' <span class="sub">disahkan ' + esc(r.pengesah) + '</span>' : '') + '</div>' +
        (r.keterangan ? '<div class="bantu info mb">' + ikon('info', 'k') + '<span><b>Penjelasan:</b> ' + esc(r.keterangan) + '</span></div>' : '') + isiRekon(r.data) +
        (r.catatan ? '<div class="iz-detail">' + baris('Catatan pengesah', esc(r.catatan)) + '</div>' : '') });
    $('.modal-kaki', m.el).classList.add('kw-kaki');
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-rk]'); if (!b) return; var a = b.dataset.rk;
      if (a === 'cetak') return cetakRekon(r.id);
      m.tutup();
      if (a === 'batal') T('kopontren.rekonBatal', { id: r.id }).then(selesai).catch(UI.galat);
      else if (a === 'sah') UI.modal({ judul: 'Sahkan rekonsiliasi ' + periodeTeks(r.periode), ok: 'Sahkan', isi: '<div class="f"><label for="rkC">Catatan (opsional)</label><input class="in" id="rkC" maxlength="300" placeholder="mis. Sudah dicocokkan dengan mutasi rekening"></div>',
        saatOk: function (el) { return T('kopontren.rekonPutus', { id: r.id, sah: true, catatan: $('#rkC', el).value.trim() }).then(selesai); } });
      else UI.modal({ judul: 'Tolak rekonsiliasi', ok: 'Tolak', isi: '<div class="f"><label for="rkT">Alasan</label><input class="in" id="rkT" maxlength="300" placeholder="mis. Lakukan opname dulu"></div>',
        saatOk: function (el) { return T('kopontren.rekonPutus', { id: r.id, sah: false, catatan: $('#rkT', el).value.trim() }).then(selesai); } });
    });
  }
  function buatRekon(k) {
    var d = k.langsung, masalah = d.hasil === 'masalah';
    UI.modal({ judul: 'Buat rekonsiliasi ' + periodeTeks(k.periode), sub: 'Angka saat ini disimpan sebagai berita acara', ok: 'Buat',
      isi: '<div class="mb">Hasil pemeriksaan: ' + pilDari(HASIL, d.hasil) + '</div><div class="f"><label for="rkK">Penjelasan & tindak lanjut' + (masalah ? ' <span class="wajib">*</span>' : '') + '</label><textarea class="in" id="rkK" rows="3" maxlength="300" placeholder="' + (masalah ? 'Wajib: jelaskan penyebab masalah dan rencana penyelesaiannya' : 'Opsional') + '"></textarea></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Sebaiknya dibuat setelah opname kas ' + esc(k.nama) + ' bulan ini disahkan. Bendahara akan mengesahkan rekonsiliasi ini.</span></div>',
      saatOk: function (el) { return T('kopontren.rekonBuat', { periode: k.periode, keterangan: $('#rkK', el).value.trim() }).then(selesai); } });
  }
  function tabRekon(el, k) {
    var d = k.langsung;
    el.innerHTML = '<div class="kartu-kepala kd-kepala"><div><h3>Posisi saat ini · ' + esc(periodeTeks(k.periode)) + '</h3><p class="sub">Kewajiban harus sama dengan jumlah uang di rekening, kas ' + esc(k.nama) + ', dan kas pondok.</p></div><div class="kanan">' + pilDari(HASIL, d.hasil) +
        (k.boleh.rekon ? ' <button class="btn" id="rkBuat">' + ikon('simpan', 'k') + ' Buat rekonsiliasi</button>' : '') + '</div></div>' + isiRekon(d) +
      '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat rekonsiliasi</h3></div><div id="rkRiw"></div></div>';
    new Tabel({ el: $('#rkRiw', el), kosong: 'Belum ada rekonsiliasi', klik: bukaRekon,
      kartu: function (r) { return UI.itemHp({ ikon: 'laporan', ikonWarna: r.hasil === 'masalah' ? 'merah' : r.hasil === 'peringatan' ? 'emas' : '', judul: periodeTeks(r.periode), pil: pilDari(STR, r.status), sub: r.id + ' · ' + esc(r.pembuat), kanan: (HASIL[r.hasil] || [r.hasil])[0], panah: true }); },
      kolom: [{ judul: 'Periode', isi: function (r) { return '<b>' + esc(periodeTeks(r.periode)) + '</b><div class="sub">' + esc(r.id) + '</div>'; } }, { judul: 'Hasil', isi: function (r) { return pilDari(HASIL, r.hasil); } },
        { judul: 'Kewajiban', n: 1, isi: function (r) { return r.data && r.data.kewajiban ? rp(r.data.kewajiban.total) : ''; } },
        { judul: 'Dibuat', isi: function (r) { return esc(r.pembuat) + '<div class="sub">' + tgl(r.waktu, true) + '</div>'; } },
        { judul: 'Status', isi: function (r) { return pilDari(STR, r.status) + (r.pengesah ? '<div class="sub">' + esc(r.pengesah) + '</div>' : ''); } }] }).isi(k.rekon);
    var b = $('#rkBuat', el); if (b) b.addEventListener('click', function () { buatRekon(k); });
  }
  /* ---------- tab Pendapatan (v2.0.21): bagi hasil unit usaha = dana milik Kopontren ---------- */
  function catatBelanja(pd) {
    UI.modal({ judul: 'Catat belanja ' + pd.nama, sub: 'Dana milik Kopontren ' + rp(pd.saldo), ok: 'Simpan',
      isi: '<div class="f"><label for="blKat">Kategori</label><select class="in" id="blKat">' + UI.pilihan(pd.kategori.map(function (k) { return { v: k, l: k }; }), 'Operasional') + '</select></div>' +
        '<div class="f"><label for="blN">Nominal <span class="wajib">*</span></label><input class="in" id="blN" inputmode="numeric"></div>' +
        '<div class="f"><label for="blK">Keperluan <span class="wajib">*</span></label><input class="in" id="blK" maxlength="200" placeholder="mis. Beli rak penyimpanan koperasi"></div>' +
        '<div class="f"><label for="blF">Foto nota (opsional, maks 4 MB)</label><input class="in" type="file" id="blF" accept="image/*,application/pdf" style="padding-top:8px"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Uang diambil dari kas ' + esc(pd.nama) + '. Hanya dana milik Kopontren (bagi hasil) yang boleh dibelanjakan, bukan dana titipan santri.</span></div>',
      siap: function (el) { UI.rpInput($('#blN', el)); },
      saatOk: function (el) {
        var f = $('#blF', el).files[0], kirim = function (bukti) { return T('kopontren.belanja', { kategori: $('#blKat', el).value, nominal: angka($('#blN', el).value), keterangan: $('#blK', el).value.trim(), bukti: bukti || '', bukti_nama: f ? f.name : '' }).then(selesai); };
        if (!f) return kirim();
        if (f.size > 4 * 1024 * 1024) { UI.toast('Ukuran bukti maksimal 4 MB.', 'gagal'); return false; }
        return new Promise(function (ok, gagal) { var rd = new FileReader(); rd.onload = function () { kirim(rd.result).then(ok, gagal); }; rd.onerror = gagal; rd.readAsDataURL(f); });
      } });
  }
  function bukaMutasi(r) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button>' + (r.bukti_url ? '<a class="btn dua" target="_blank" rel="noopener" href="' + esc(r.bukti_url) + '">Lihat bukti</a>' : '') + (r.boleh_batal ? '<button class="btn dua" data-pk="batal">Batalkan belanja</button>' : '');
    var m = UI.modal({ judul: r.label, sub: r.id + ' · ' + tgl(r.waktu, true), kaki: kaki,
      isi: '<div class="iz-detail">' + baris('Nominal', r.masuk ? rp(r.masuk) + ' masuk' : rp(r.keluar) + ' keluar') + (r.kategori ? baris('Kategori / unit', esc(r.kategori)) : '') + baris('Keterangan', esc(r.keterangan)) +
        baris('Dicatat', esc(r.oleh)) + baris('Saldo setelahnya', rp(r.saldo)) + (r.status === 'batal' ? baris('Status', '<span class="pil abu">Dibatalkan</span>') : '') + '</div>' });
    var b = $('[data-pk=batal]', m.el);
    if (b) b.addEventListener('click', function () { m.tutup(); UI.modal({ judul: 'Batalkan belanja ' + rp(r.keluar), ok: 'Batalkan', isi: '<div class="f"><label for="pkAl">Alasan</label><input class="in" id="pkAl" maxlength="200" placeholder="mis. Salah nominal"></div>',
      saatOk: function (el) { return T('kopontren.belanjaBatal', { id: r.id, alasan: $('#pkAl', el).value.trim() }).then(selesai); } }); });
  }
  function tabPendapatan(el, pd) {
    var l = pd.lama || {}, g = pd.ringkas;
    el.innerHTML = (pd.boleh.pindah_lama ? '<div class="alert info mb">' + ikon('info') + '<div><b>Ada bagi hasil lama ' + rp(l.total) + '</b> dari ' + l.n + ' pencairan (' + tgl(l.dari) + ' s.d. ' + tgl(l.sampai) + ') yang masih tercatat sebagai pendapatan pondok di Buku Kas. <a href="#" id="pkLama">Pindahkan ke ' + esc(pd.nama) + '</a></div></div>' :
        !l.sudah && l.total > 0 ? '<div class="alert tunggu mb">' + ikon('jam') + '<div>Bagi hasil lama ' + rp(l.total) + ' menunggu dipindahkan Bendahara ke ' + esc(pd.nama) + '.</div></div>' : '') +
      '<div class="grid g4 mb">' + kpiKartu('Dana milik ' + esc(pd.nama), rp(pd.saldo), 'Bagi hasil yang belum dibelanjakan', 'uangsaku', 'hijau') +
        kpiKartu('Bagi hasil bulan ini', rp(g.bagi_bulan), 'Total sejak awal ' + rp(g.bagi_total), 'naik', 'biru') +
        kpiKartu('Belanja bulan ini', rp(g.belanja_bulan), 'Total sejak awal ' + rp(g.belanja_total), 'keluar') +
        kpiKartu('Uang di kas ' + esc(pd.nama), rp(pd.kas_kp), 'Termasuk dana titipan santri', 'kas') + '</div>' +
      '<div class="bantu info mb">' + ikon('info', 'k') + '<span>Bagi hasil penjualan unit usaha otomatis masuk ke sini saat pencairan disetujui. Dana ini milik ' + esc(pd.nama) + ', tidak dikirim ke SIDAYA, dan hanya dana ini yang boleh dibelanjakan. Bila uangnya masih di kas pondok, Kabag menyerahkannya lewat serah terima.</span></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Mutasi dana milik ' + esc(pd.nama) + '</h3>' + (pd.boleh.belanja ? '<div class="kanan"><button class="btn" id="pkBelanja">' + ikon('keluar', 'k') + ' Catat belanja</button></div>' : '') + '</div><div id="pkTbl"></div></div>';
    new Tabel({ el: $('#pkTbl', el), kosong: 'Belum ada bagi hasil atau belanja', klik: bukaMutasi, cari: ['label', 'kategori', 'keterangan'],
      kartu: function (r) { return UI.itemHp({ ikon: r.masuk ? 'naik' : 'keluar', ikonWarna: r.masuk ? 'hijau' : '', judul: r.label + (r.kategori ? ' · ' + esc(r.kategori) : ''), pil: r.status === 'batal' ? '<span class="pil abu">Dibatalkan</span>' : '', sub: tgl(r.waktu, true) + ' · ' + esc(r.keterangan), kanan: (r.masuk ? '+' : '−') + rp(r.masuk || r.keluar), warna: r.masuk ? 'hijau' : '' }); },
      kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true) + '<div class="sub">' + esc(r.id) + '</div>'; } },
        { judul: 'Jenis', isi: function (r) { return esc(r.label) + (r.kategori ? '<div class="sub">' + esc(r.kategori) + '</div>' : '') + (r.status === 'batal' ? ' <span class="pil abu">Dibatalkan</span>' : ''); } },
        { judul: 'Keterangan', isi: function (r) { return esc(r.keterangan) + '<div class="sub">' + esc(r.oleh) + (r.bukti_url ? ' · ada bukti' : '') + '</div>'; } },
        { judul: 'Masuk', n: 1, isi: function (r) { return r.masuk ? '<span style="color:#166534">' + rp(r.masuk) + '</span>' : ''; } },
        { judul: 'Keluar', n: 1, isi: function (r) { return r.keluar ? rp(r.keluar) : ''; } }, { judul: 'Saldo', n: 1, isi: function (r) { return rp(r.saldo); } }] }).isi(pd.rows);
    var bb = $('#pkBelanja', el); if (bb) bb.addEventListener('click', function () { catatBelanja(pd); });
    var bl = $('#pkLama', el); if (bl) bl.addEventListener('click', function (e) { e.preventDefault();
      UI.konfirmasi('Pindahkan bagi hasil lama?', rp(l.total) + ' bagi hasil lama akan menjadi dana milik ' + esc(pd.nama) + '. Buku Kas pondok tidak diubah; uangnya diserahkan Kabag lewat serah terima. Langkah ini hanya sekali dan tidak bisa diulang.', 'Pindahkan')
        .then(function (y) { if (y) return T('kopontren.pindahBagiLama', {}).then(selesai); }).catch(UI.galat); });
  }
  return { tabKas: tabKas, tabRekon: tabRekon, tabPendapatan: tabPendapatan, bukaSetor: bukaSetor, bukaRekon: bukaRekon };
})();

Router.daftar('kopontren', {
  judul: 'Kopontren',
  muat: function () { return [['kopontren.data', {}], ['kopontren.kendali', {}], ['kopontren.pendapatan', {}]]; },
  render: function (ctx) {
    var st = ctx.st; if (ctx.q && ctx.q.tab) st.tab = ctx.q.tab; st.tab = ['ringkas', 'kas', 'pendapatan', 'rekon'].indexOf(st.tab) > -1 ? st.tab : 'ringkas';
    return Promise.all([Q('kopontren.data', {}), Q('kopontren.kendali', {}), Q('kopontren.pendapatan', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], k = h[1], pd = h[2];
      if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kopontren</h1></div></div>' + UI.kosong('Tabel Kopontren belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha'); return; }
      var p = d.posisi, w = p.kewajiban, menunggu = d.serah.filter(function (s) { return s.status === 'menunggu'; });
      var slTunggu = (d.setoranLoket || []).filter(function (r) { return r.status === 'menunggu'; });   // v2.0.37
      var tunaiTanda = k.siap && k.tunai.status !== 'aman' ? ' <span class="titik-tanda"></span>' : '';
      var tabs = '<div class="seg mb kd-tabs" role="tablist">' + [['ringkas', 'Ringkasan'], ['kas', 'Kas & batas' + tunaiTanda], ['pendapatan', 'Pendapatan' + (pd.boleh && pd.boleh.pindah_lama ? ' <span class="titik-tanda"></span>' : '')], ['rekon', 'Rekonsiliasi']].map(function (x) { return '<button type="button" role="tab" data-tab="' + x[0] + '" class="' + (st.tab === x[0] ? 'aktif' : '') + '" aria-selected="' + (st.tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
      var kepala = '<div class="kepala"><div><h1>' + esc(d.nama) + '</h1><p>Pengelola dana titipan: uang saku & tabungan santri, saldo guru, dan Dompet Wali. Loket Staf Keuangan menerima titipan (uang saku, tabungan, saldo guru, Dompet Wali) lalu menyetorkannya ke sini; tarik tunai dan pencairan usaha dilayani Manajer Kopontren.</p></div>' +
        '<div class="aksi">' + (d.boleh.serah_ke_kp ? '<button class="btn" id="kpSerah">' + ikon('kirim', 'k') + ' Serahkan ke ' + esc(d.nama) + '</button>' : '') +
        (d.boleh.serah_ke_pondok ? '<button class="btn dua" id="kpKembali">' + ikon('tukar', 'k') + ' Kembalikan ke kas pondok</button>' : '') + '</div></div>';
      var pasangAksi = function () {
        var b1 = $('#kpSerah', ctx.el); if (b1) b1.addEventListener('click', function () { Kopontren.ajukan(d, true); });
        var b2 = $('#kpKembali', ctx.el); if (b2) b2.addEventListener('click', function () { Kopontren.ajukan(d, false); });
        $$('[data-tab]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.tab === st.tab) return; st.tab = b.dataset.tab; location.hash = '#/kopontren' + (st.tab === 'ringkas' ? '' : '?tab=' + st.tab); }); });
      };
      if (st.tab !== 'ringkas') {
        ctx.el.innerHTML = kepala + tabs + '<div id="kdIsi"></div>';
        if (st.tab === 'pendapatan') { if (pd.siap) KendaliKp.tabPendapatan($('#kdIsi', ctx.el), pd); else $('#kdIsi', ctx.el).innerHTML = UI.kosong('Tabel pendapatan belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha'); }
        else if (!k.siap) $('#kdIsi', ctx.el).innerHTML = UI.kosong('Tabel pengendalian belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha');
        else if (st.tab === 'kas') KendaliKp.tabKas($('#kdIsi', ctx.el), k); else KendaliKp.tabRekon($('#kdIsi', ctx.el), k);
        pasangAksi(); return;
      }
      ctx.el.innerHTML = kepala + tabs +
        (k.siap && k.tunai.status !== 'aman' ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>' + esc(k.tunai.saran) + ' <a href="#/kopontren?tab=kas">Lihat Kas & batas</a></div></div>' : '') +
        (slTunggu.length ? '<div class="kartu mb sl-kp"><div class="kartu-kepala"><div><h3>Setoran titipan dari loket</h3><small>Hitung uangnya dulu, lalu terima.</small></div></div><div class="daftar-hp">' + slTunggu.map(function (r) {
          return '<div class="item-hp">' + UI.itemHp({ ikon: 'kas', ikonWarna: 'emas', judul: r.staf + (r.unit && r.unit !== 'PUSAT' ? ' (' + r.unit + ')' : ''), sub: 'Tutup kas ' + r.id + ' · ' + tgl(r.waktu, true), kanan: rp(r.nominal) }) + (r.boleh_terima ? '<button type="button" class="btn kecil" data-sl="' + esc(r.id) + '">Terima</button>' : '') + '</div>'; }).join('') + '</div></div>' : '') +
        (menunggu.length ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>' + menunggu.map(function (s) { return esc(s.label) + ' ' + rp(s.nominal) + (s.boleh_putus ? ' — <a href="#" data-buka="' + esc(s.id) + '">hitung lalu terima</a>' : ' — menunggu konfirmasi'); }).join('<br>') + '</div></div>' : '') +
        kartuPosisiKas(d.posisiKas, Sesi.is('MANAJER_KOPONTREN') ? 'titipan' : Sesi.is('KABAG') ? 'pondok' : 'semua') +
        '<div class="grid g4 mb">' + kpiKartu('Total dana dikelola', rp(w.total), 'Kewajiban kepada santri, guru, wali & unit usaha', 'uangsaku') +
          kpiKartu('Di kas ' + d.nama, rp(p.di_kopontren), 'Uang tunai yang dipegang Manajer', 'bukukas', 'hijau') +
          kpiKartu('Di rekening yayasan', rp(p.di_bank), 'Pos titipan (dari isi saldo online)', 'bank', 'biru') +
          kpiKartu('Masih di kas pondok', rp(p.di_pondok), p.di_pondok > 0 ? 'Perlu diserahkan ke ' + esc(d.nama) : p.di_pondok < 0 ? 'Kas pondok menalangi; kembalikan dari ' + esc(d.nama) : 'Sudah seimbang', 'kas', p.di_pondok ? 'emas' : '') + '</div>' +
        '<div class="kartu p mb"><h3>Rincian dana yang dikelola</h3><div class="op-rinci mt"><span>Uang saku santri ' + rp(w.saku) + '</span><span>Tabungan santri ' + rp(w.tabungan) + '</span><span>Saldo guru ' + rp(w.guru) + '</span><span>Dompet Wali ' + rp(w.wali) + '</span><span>Belum dibayar ke unit usaha ' + rp(w.usaha) + '</span><span>Dana milik Kopontren (bagi hasil) ' + rp(w.kopontren || 0) + '</span>' + (w.setor_dompet ? '<span>Tagihan via Dompet Wali belum disetor ' + rp(w.setor_dompet) + '</span>' : '') + '</div>' +
          '<p class="sub mt">Masih di kas pondok = total dana titipan − di rekening − di kas ' + esc(d.nama) + '. Angka ini bertambah saat Kabag menerima dana gaji guru atau setoran titipan lama, dan berkurang saat Kabag menyerahkannya ke ' + esc(d.nama) + '.</p></div>' +
        '<div id="kpDw"></div>' +
        '<div class="kartu mb"><div class="kartu-kepala"><h3>Serah terima</h3></div><div id="kpSerahTbl"></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Mutasi kas ' + esc(d.nama) + '</h3></div><div id="kpKasTbl"></div></div>';
      new Tabel({ el: $('#kpSerahTbl', ctx.el), kosong: 'Belum ada serah terima', klik: Kopontren.buka,
        kartu: function (s) { return UI.itemHp({ ikon: s.arah === 'ke_kopontren' ? 'kirim' : 'tukar', ikonWarna: s.status === 'menunggu' ? 'emas' : '', judul: s.label, pil: Kopontren.pil(s.status), sub: tgl(s.waktu, true) + ' · ' + esc(s.pengaju), kanan: rp(s.nominal) }); },
        kolom: [{ judul: 'Waktu', isi: function (s) { return tgl(s.waktu, true) + '<div class="sub">' + esc(s.id) + '</div>'; } }, { judul: 'Arah', isi: function (s) { return esc(s.label); } },
          { judul: 'Diajukan', isi: function (s) { return esc(s.pengaju) + (s.pemutus ? '<div class="sub">dikonfirmasi ' + esc(s.pemutus) + '</div>' : ''); } },
          { judul: 'Status', isi: function (s) { return Kopontren.pil(s.status); } }, { judul: 'Nominal', n: 1, isi: function (s) { return rp(s.nominal); } }] }).isi(d.serah);
      new Tabel({ el: $('#kpKasTbl', ctx.el), kosong: 'Kas ' + d.nama + ' belum punya mutasi', cari: ['keterangan', 'label', 'id', 'ref'],
        kartu: function (m) { return UI.itemHp({ ikon: m.masuk ? 'naik' : 'pencairan', ikonWarna: m.masuk ? '' : 'merah', judul: m.label, sub: tgl(m.waktu, true) + ' · ' + esc(m.keterangan), kanan: (m.masuk ? '+' : '−') + rp(m.masuk || m.keluar), warna: m.masuk ? '' : '#DC2626' }); },
        kolom: [{ judul: 'Waktu', isi: function (m) { return tgl(m.waktu, true) + '<div class="sub">' + esc(m.id) + '</div>'; } }, { judul: 'Jenis', isi: function (m) { return esc(m.label); } },
          { judul: 'Keterangan', isi: function (m) { return esc(m.keterangan) + '<div class="sub">' + esc(m.oleh) + '</div>'; } },
          { judul: 'Masuk', n: 1, isi: function (m) { return m.masuk ? rp(m.masuk) : ''; } }, { judul: 'Keluar', n: 1, isi: function (m) { return m.keluar ? rp(m.keluar) : ''; } },
          { judul: 'Saldo', n: 1, isi: function (m) { return '<b>' + rp(m.saldo) + '</b>'; } }] }).isi(d.kas);
      pasangAksi();
      SetorDompet.pasang($('#kpDw', ctx.el), ctx);
      $$('[data-sl]', ctx.el).forEach(function (b) { b.addEventListener('click', function () {
        var r = slTunggu.filter(function (x) { return x.id === b.dataset.sl; })[0]; if (!r) return;
        UI.modal({ judul: 'Terima setoran titipan', sub: r.staf + ' · ' + r.id, ok: 'Terima & catat ke kas Kopontren',
          isi: '<div class="kartu kpi"><div class="lbl">Seharusnya</div><div class="nil">' + rp(r.nominal) + '</div></div>' +
            '<div class="f"><label for="slJ">Jumlah yang benar-benar diterima</label><div class="rp-in"><input class="in" id="slJ" inputmode="numeric" value="' + r.nominal.toLocaleString('id-ID') + '"></div></div>' +
            '<div class="f"><label for="slK">Keterangan (wajib bila jumlah berbeda)</label><input class="in" id="slK" maxlength="200"></div>',
          siap: function (el) { UI.rpInput($('#slJ', el)); },
          saatOk: function (el) { return T('kopontren.terimaLoket', { id: r.id, jumlah: angka($('#slJ', el).value), catatan: $('#slK', el).value.trim() }).then(selesaiKp); } });
      }); });
      $$('[data-buka]', ctx.el).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); var s = d.serah.filter(function (x) { return x.id === b.dataset.buka; })[0]; if (s) Kopontren.buka(s); }); });
    });
  }
});

/* v2.0.51: pembayaran tagihan dari Dompet Wali → Kopontren menyetor ke pondok (tunai ke Kabag atau pindah pos di rekening) */
var SetorDompet = {
  pasang: function (box, ctx) {
    if (!box) return;
    Q('setorDompet.data', {}).then(function (d) {
      if (ctx.basi()) return;
      if (!d.siap) { box.innerHTML = '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Setoran Dompet Wali belum aktif.</b> Tabel Setor_Dompet belum dibuat: Admin menjalankan <b>setupAppEnvironment</b> sekali di Apps Script (backend v2.0.51).</div></div>'; return; }
      var tunggu = d.riwayat.filter(function (r) { return r.status === 'menunggu'; });
      if (!d.total && !tunggu.length && !d.riwayat.length) { box.innerHTML = '<div class="kartu p mb"><h3>Tagihan dibayar dari Dompet Wali</h3><p class="sub">Belum ada pembayaran tagihan dari Dompet Wali yang perlu disetor.</p></div>'; return; }
      var rinci = d.belum.map(function (x) { return '<span>' + esc(x.unit || '-') + ' · ' + esc(x.pos) + ' ' + rp(x.nominal) + '</span>'; }).join('');
      box.innerHTML = '<div class="kartu mb"><div class="kartu-kepala"><div><h3>Tagihan dibayar dari Dompet Wali</h3><small>Uangnya masih di dana titipan; wajib disetor ke pondok</small></div>' +
        (d.boleh.ajukan ? '<div class="kanan"><button class="btn kecil" id="sdAju">' + ikon('kirim', 'k') + ' Setor ke pondok</button></div>' : '') + '</div><div style="padding:4px 16px 14px">' +
        '<div class="op-rinci"><span><b>Belum disetor ' + rp(d.total) + '</b></span>' + rinci + '</div>' +
        (d.total && !d.boleh.ajukan && !tunggu.length && !Sesi.is('MANAJER_KOPONTREN') ? '<p class="sub mt">Yang menekan <b>Setor ke pondok</b> (tunai / pindah di rekening / sudah di kas pondok) adalah <b>Manajer Kopontren</b>. Anda mengonfirmasi setelah diajukan.</p>' : '') +
        (d.lebih.length ? '<p class="sub mt">Ada pembayaran yang dibatalkan setelah disetor (' + d.lebih.map(function (x) { return esc(x.unit) + ' ' + rp(-x.nominal); }).join(', ') + '); diperhitungkan pada setoran berikutnya.</p>' : '') +
        tunggu.map(function (r) {
          return '<div class="alert tunggu mt">' + ikon('jam') + '<div><b>' + esc(r.id) + '</b> · ' + esc(r.label) + ' · ' + rp(r.nominal) + '<div class="sub">Menunggu ' + esc(r.penerima) + ' · diajukan ' + esc(r.pengaju) + ', ' + tgl(r.waktu, true) + '</div>' +
            (r.boleh_putus ? '<div class="row mt" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn kecil" data-sd-terima="' + esc(r.id) + '">' + (r.cara === 'tunai' ? 'Uang sudah dihitung, terima' : r.cara === 'bukukas' ? 'Sudah di Buku Kas, konfirmasi' : 'Pos sudah dicek, konfirmasi') + '</button><button class="btn dua kecil" data-sd-tolak="' + esc(r.id) + '">Tolak</button></div>' : '') +
            (r.boleh_batal ? '<div class="mt"><button class="btn dua kecil" data-sd-batal="' + esc(r.id) + '">Batalkan</button></div>' : '') + '</div></div>';
        }).join('') +
        (d.riwayat.some(function (r) { return r.status !== 'menunggu'; }) ? '<details class="mt"><summary class="sub">Riwayat setoran Dompet Wali</summary><div class="daftar-hp">' + d.riwayat.filter(function (r) { return r.status !== 'menunggu'; }).slice(0, 20).map(function (r) {
          return '<div class="item-hp">' + UI.itemHp({ ikon: r.cara === 'rekening' ? 'bank' : 'kas', judul: r.id + ' · ' + (r.cara === 'tunai' ? 'Tunai ke Kabag' : r.cara === 'bukukas' ? 'Dari kas pondok' : 'Pindah di rekening'), sub: tgl(r.waktu_putus || r.waktu, true) + ' · ' + r.status + (r.catatan ? ' · ' + esc(r.catatan) : ''), kanan: rp(r.nominal) }) + '</div>';
        }).join('') + '</div></details>' : '') + '</div></div>';
      var aju = $('#sdAju', box); if (aju) aju.addEventListener('click', function () { SetorDompet.ajukan(d); });
      box.addEventListener('click', function (e) {
        var t = e.target.closest('[data-sd-terima]'), x = e.target.closest('[data-sd-tolak]'), b = e.target.closest('[data-sd-batal]');
        if (t) UI.konfirmasi('Konfirmasi setoran ' + t.dataset.sdTerima, 'Pastikan uang/pos sudah sesuai. Lanjutkan?', 'Konfirmasi').then(function (y) { if (y) T('setorDompet.putus', { id: t.dataset.sdTerima, terima: true }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
        if (x) UI.modal({ judul: 'Tolak setoran ' + x.dataset.sdTolak, isi: '<div class="f"><label>Alasan <span class="wajib">*</span></label><input class="in" name="catatan" placeholder="mis. uang fisik kurang"></div>', ok: 'Tolak',
          saatOk: function (el) { var c = UI.form(el).catatan || ''; if (c.trim().length < 5) { UI.toast('Tulis alasan penolakan.', 'tunggu'); return false; } return T('setorDompet.putus', { id: x.dataset.sdTolak, terima: false, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
        if (b) T('setorDompet.batal', { id: b.dataset.sdBatal }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
      });
    }).catch(function (er) { if (ctx.basi()) return; box.innerHTML = '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Setoran Dompet Wali belum bisa dimuat.</b> ' + esc((er && er.message) || '') + ' Pastikan backend sudah v2.0.51 (clasp push + deploy) dan setupAppEnvironment sudah dijalankan.</div></div>'; });
  },
  ajukan: function (d) {
    var cukupKas = d.kas_kp >= d.total, cukupPos = d.pos_dw >= d.total, bk = d.bisa_bk || 0;
    UI.modal({ judul: 'Setor pembayaran Dompet Wali', sub: 'Total ' + rp(d.total), ok: 'Ajukan',
      isi: '<div class="f"><label>Cara menyetor</label><div class="rk-radio">' +
        '<label><input type="radio" name="cara" value="tunai"' + (cukupKas || !cukupPos ? ' checked' : '') + '> Setor tunai ke Kabag Keuangan <span class="sub">(kas ' + esc(d.nama) + ' ' + rp(d.kas_kp) + ')</span></label>' +
        '<label><input type="radio" name="cara" value="rekening"' + (!cukupKas && cukupPos ? ' checked' : '') + '> Pindah di rekening: pos Dompet wali → pendapatan unit <span class="sub">(saldo pos ' + rp(d.pos_dw) + ')</span></label>' +
        (bk > 0 ? '<label><input type="radio" name="cara" value="bukukas"> Uangnya sudah di kas pondok (isi dompet lama yang dulu disetor ke Kabag) <span class="sub">(titipan lama di Buku Kas ' + rp(bk) + ')</span></label>' : '') + '</div></div>' +
        '<div class="f"><label>Nominal</label><div class="rp-in"><input class="in" name="nominal" inputmode="numeric" value="' + d.total + '"></div><small class="abu">Boleh sebagian, mis. sebagian dari kas pondok dan sisanya tunai.</small></div>' +
        '<div class="f"><label>Keterangan</label><input class="in" name="keterangan" placeholder="mis. Pembayaran dompet 23–29 Des"></div>' +
        '<div class="alert info">' + ikon('info') + '<div>Tunai: Kabag menghitung uang lalu menekan terima; masuk Buku Kas sebagai pembayaran tagihan. Rekening: Bendahara mengonfirmasi; tidak ada uang tunai berpindah. Kas pondok: Kabag mengonfirmasi; saldo Buku Kas tetap, hanya dialihkan dari titipan menjadi pembayaran tagihan. Semua dikirim ke SIDAYA per unit.</div></div>',
      siap: function (el) { UI.rpInput($('[name=nominal]', el)); },
      saatOk: function (el) { var f = UI.form(el); return T('setorDompet.ajukan', { cara: f.cara, nominal: angka(f.nominal), keterangan: f.keterangan }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
  }
};
