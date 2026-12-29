/* SITARA — rekening.js (v2.0.2, v2.0.12): Rekening Online.
 * v2.0.12: pembayaran online langsung tercatat masuk rekening yayasan per pos saat lunas.
 * Kabag meminta tarik tunai per pos → Bendahara mencairkan → saldo tunai (Buku Kas).
 * Tab: Ringkasan · Tarik tunai · Mutasi rekening · (Pembayaran lama & Pencairan lama bila masih ada data sebelum v2.0.12). */
var Rekening = (function () {
  var ST = { menunggu: ['Menunggu', 'tunggu'], disetujui: ['Disetujui', 'ok'], dicairkan: ['Dicairkan', 'ok'], ditolak: ['Ditolak', 'gagal'], batal: ['Dibatalkan', 'abu'] };
  var JENIS = { pencairan_online: 'Pembayaran online masuk', potongan_midtrans: 'Potongan Midtrans', selisih_pencairan: 'Selisih pencairan', pemakaian: 'Pemakaian dana', tarik_tunai: 'Tarik tunai ke kas', pembalik: 'Pembatalan kuitansi', pindah_dompet: 'Pindah pos: bayar tagihan via Dompet Wali' };
  var WARNA = { pendapatan: 'ok', layanan: 'info', titipan: 'tunggu', beban: 'gagal', selisih: 'abu' };
  function pil(s) { var l = ST[s] || [s, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function pilKat(k, label) { return '<span class="pil ' + (WARNA[k] || 'abu') + '">' + esc(label || k) + '</span>'; }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }
  function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function namaPos(p) { return p.pos + (p.unit && String(p.pos).indexOf(p.unit) === -1 ? ' · ' + p.unit : ''); }

  /* ---------- CSV settlement Midtrans (dibaca di browser) */
  function bacaCsv(teks) {
    teks = teks.replace(/^\uFEFF/, '');
    var baris1 = teks.split(/\r?\n/)[0] || '', pisah = (baris1.split(';').length > baris1.split(',').length) ? ';' : (baris1.indexOf('\t') > -1 ? '\t' : ',');
    var out = [], sel = '', row = [], kutip = false;
    for (var i = 0; i < teks.length; i++) {
      var c = teks[i];
      if (kutip) { if (c === '"') { if (teks[i + 1] === '"') { sel += '"'; i++; } else kutip = false; } else sel += c; }
      else if (c === '"') kutip = true;
      else if (c === pisah) { row.push(sel); sel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); sel = ''; if (row.some(function (x) { return x.trim(); })) out.push(row); row = []; }
      else sel += c;
    }
    row.push(sel); if (row.some(function (x) { return x.trim(); })) out.push(row);
    return out;
  }
  function uang(s) {   // "Rp 1.250.000,00" · "1250000.00" · "1,250,000"
    s = String(s || '').replace(/[^\d.,\-]/g, ''); if (!s) return 0;
    if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/\.\d{1,2}$/.test(s) && (s.match(/\./g) || []).length === 1) s = s.replace(/,/g, '');
    else s = s.replace(/[.,]/g, '');
    return Math.round(Number(s) || 0);
  }
  function kolomCsv(head) {
    var h = head.map(function (x) { return String(x).toLowerCase().trim(); }), cari = function (re, kecuali) { for (var i = 0; i < h.length; i++) if (re.test(h[i]) && !(kecuali && kecuali.test(h[i]))) return i; return -1; };
    return { order: cari(/order.?id|id.?pesanan|order/), kotor: cari(/gross|amount|nominal|jumlah/, /net|fee|mdr|biaya/), potongan: cari(/fee|mdr|biaya|potongan|charge|komisi/), bersih: cari(/net|bersih|settle/, /date|tanggal|time|waktu/) };
  }

  function ajukanCsv() {
    var m = UI.modal({ judul: 'Unggah laporan settlement Midtrans', sub: 'File CSV dari Dashboard Midtrans', lebar: true, ok: 'Ajukan pencairan',
      isi: '<div class="f"><label for="rkFile">File CSV</label><input class="in" type="file" id="rkFile" accept=".csv,text/csv"><span class="bantu">Dashboard Midtrans → laporan Settlement / Payout → unduh CSV untuk satu kali dana masuk. Kolom yang dibaca: Order ID, Gross Amount, Fee/MDR.</span></div>' +
        '<div id="rkHasil" class="mt"></div>',
      siap: function (el) {
        $('#rkFile', el).addEventListener('change', function (e) {
          var f = e.target.files[0]; if (!f) return;
          var box = $('#rkHasil', el); box.innerHTML = UI.sk(120);
          f.text().then(function (t) {
            var rows = bacaCsv(t); if (rows.length < 2) throw new Error('File kosong atau bukan CSV.');
            var k = kolomCsv(rows[0]);
            if (k.order < 0 || k.kotor < 0) throw new Error('Kolom Order ID / Gross Amount tidak ditemukan. Pastikan baris pertama berisi judul kolom.');
            var item = rows.slice(1).filter(function (r) { return String(r[k.order] || '').trim(); }).map(function (r) { return { order_id: String(r[k.order]).trim(), kotor: uang(r[k.kotor]), potongan: k.potongan > -1 ? Math.abs(uang(r[k.potongan])) : 0, bersih: k.bersih > -1 ? uang(r[k.bersih]) : null }; });
            el._bersih = {}; item.forEach(function (i) { el._bersih[i.order_id] = i.bersih; });
            return Q('rekening.cocokkan', { item: item }, { paksa: true }).then(function (c) { el._c = c; gambarCocok(el, c, k.potongan > -1); });
          }).catch(function (er) { box.innerHTML = '<div class="bantu info">' + ikon('peringatan', 'k') + '<span>' + esc(er.message) + '</span></div>'; el._c = null; });
        });
      },
      saatOk: function (el) {
        var c = el._c; if (!c || !c.cocok.length) { UI.toast('Belum ada transaksi yang cocok.', 'gagal'); return false; }
        return T('rekening.ajukan', { sumber: 'csv', tanggal_cair: $('#rkTgl', el).value, nominal_bank: angka($('#rkBank', el).value), ket_selisih: $('#rkKet', el).value.trim(), catatan: $('#rkCat', el).value.trim(),
          item: c.cocok.map(function (o) { return { order_id: o.order_id, kotor: o.kotor, potongan: o.potongan }; }) }).then(selesai);
      } });
    return m;
  }
  function gambarCocok(el, c, adaFee) {
    var kotor = c.cocok.reduce(function (a, o) { return a + o.kotor; }, 0), pot = c.cocok.reduce(function (a, o) { return a + o.potongan; }, 0);
    var bersih = c.cocok.reduce(function (a, o) { var b = el._bersih[o.order_id]; return a === null || b === null || b === undefined ? null : a + b; }, 0);
    $('#rkHasil', el).innerHTML =
      '<div class="op-angka"><div><small>Cocok (' + c.cocok.length + ' trx)</small><b>' + rp(kotor) + '</b></div><div><small>Potongan Midtrans</small><b>−' + rp(pot) + '</b></div><div class="hijau"><small>Seharusnya masuk</small><b>' + rp(kotor - pot) + '</b></div></div>' +
      (!adaFee ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Kolom potongan/fee tidak ditemukan, potongan dianggap 0. Bila ada potongan, selisihnya perlu dijelaskan.</span></div>' : '') +
      (c.beda.length ? '<div class="bantu info mt rk-gagal">' + ikon('peringatan', 'k') + '<span><b>' + c.beda.length + ' nominal berbeda</b> (tidak ikut diajukan): ' + c.beda.slice(0, 5).map(function (o) { return esc(o.order_id) + ' CSV ' + rp(o.kotor_csv) + ' / SITARA ' + rp(o.kotor_sitara); }).join('; ') + '</span></div>' : '') +
      (c.sudah.length ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + c.sudah.length + ' transaksi sudah diproses di pencairan lain, dilewati.</span></div>' : '') +
      (c.asing.length ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + c.asing.length + ' baris CSV bukan pembayaran SITARA (mis. transaksi lain di akun Midtrans yang sama), dilewati.</span></div>' : '') +
      '<div class="grid g2 mt"><div class="f"><label for="rkTgl">Tanggal dana masuk rekening</label><input class="in" type="date" id="rkTgl" value="' + hariIni() + '" max="' + hariIni() + '"></div>' +
      '<div class="f"><label for="rkBank">Nominal masuk menurut mutasi bank</label><input class="in" id="rkBank" inputmode="numeric" value="' + (bersih !== null ? bersih : kotor - pot).toLocaleString('id-ID') + '"></div></div>' +
      '<div id="rkSel"></div><div class="f" id="rkKetF" hidden><label for="rkKet">Penjelasan selisih</label><input class="in" id="rkKet" maxlength="300" placeholder="mis. potongan biaya transfer bank"></div>' +
      '<div class="f"><label for="rkCat">Catatan (opsional)</label><input class="in" id="rkCat" maxlength="200"></div>';
    pasangSelisih(el, function () { return kotor - pot; });
  }
  function pasangSelisih(el, seharusnya) {
    var bank = $('#rkBank', el); UI.rpInput(bank);
    var hitung = function () { var s = angka(bank.value) - seharusnya(), f = $('#rkKetF', el); f.hidden = s === 0;
      $('#rkSel', el).innerHTML = s === 0 ? '<div class="bantu info">' + ikon('centang', 'k') + '<span>Mutasi bank cocok dengan perhitungan.</span></div>' : '<div class="bantu info rk-gagal">' + ikon('peringatan', 'k') + '<span>Selisih ' + rp(s) + '. Wajib dijelaskan, dan dicatat di pos Selisih pencairan.</span></div>'; };
    bank.addEventListener('input', hitung); hitung();
  }

  function ajukanManual(rows) {
    var m = UI.modal({ judul: 'Ajukan pencairan (pilih manual)', sub: 'Untuk data lama atau bila CSV tidak tersedia', lebar: true, ok: 'Ajukan pencairan',
      isi: '<div class="rk-pilih-atas"><label class="rk-cek"><input type="checkbox" id="rkSemua"> <b>Pilih semua</b></label><span class="sub" id="rkJml"></span></div>' +
        '<div class="rk-pilih">' + rows.map(function (o, i) { return '<label class="rk-cek"><input type="checkbox" data-i="' + i + '"><span><b>' + esc(o.santri || '-') + '</b><small>' + tgl(o.waktu, true) + ' · ' + esc(o.order_id) + '</small></span><b class="n">' + rp(o.kotor) + '</b></label>'; }).join('') + '</div>' +
        '<div class="grid g2 mt"><div class="f"><label for="rkTgl">Tanggal dana masuk</label><input class="in" type="date" id="rkTgl" value="' + hariIni() + '" max="' + hariIni() + '"></div>' +
        '<div class="f"><label for="rkPot">Total potongan Midtrans</label><input class="in" id="rkPot" inputmode="numeric" value="0"></div></div>' +
        '<div class="f"><label for="rkBank">Nominal masuk menurut mutasi bank</label><input class="in" id="rkBank" inputmode="numeric" value="0"></div>' +
        '<div id="rkSel"></div><div class="f" id="rkKetF" hidden><label for="rkKet">Penjelasan selisih</label><input class="in" id="rkKet" maxlength="300"></div>' +
        '<div class="f"><label for="rkCat">Catatan (opsional)</label><input class="in" id="rkCat" maxlength="200" placeholder="mis. Saldo awal sebelum v2.0.2"></div>',
      siap: function (el) {
        var cb = $$('[data-i]', el), pot = $('#rkPot', el); UI.rpInput(pot);
        var kotor = function () { return cb.reduce(function (a, c) { return a + (c.checked ? rows[c.dataset.i].kotor : 0); }, 0); };
        var segar = function (isiBank) { var k = kotor(), n = cb.filter(function (c) { return c.checked; }).length; $('#rkJml', el).textContent = n + ' dipilih · ' + rp(k);
          if (isiBank) $('#rkBank', el).value = Math.max(0, k - angka(pot.value)).toLocaleString('id-ID'); $('#rkBank', el).dispatchEvent(new Event('input')); };
        $('#rkSemua', el).addEventListener('change', function (e) { cb.forEach(function (c) { c.checked = e.target.checked; }); segar(true); });
        cb.forEach(function (c) { c.addEventListener('change', function () { segar(true); }); });
        pot.addEventListener('input', function () { segar(true); });
        pasangSelisih(el, function () { return kotor() - angka(pot.value); }); segar(true);
      },
      saatOk: function (el) {
        var pilih = $$('[data-i]', el).filter(function (c) { return c.checked; }).map(function (c) { return { order_id: rows[c.dataset.i].order_id }; });
        if (!pilih.length) { UI.toast('Pilih minimal satu pembayaran.', 'gagal'); return false; }
        return T('rekening.ajukan', { sumber: 'manual', item: pilih, tanggal_cair: $('#rkTgl', el).value, potongan_total: angka($('#rkPot', el).value), nominal_bank: angka($('#rkBank', el).value), ket_selisih: $('#rkKet', el).value.trim(), catatan: $('#rkCat', el).value.trim() }).then(selesai);
      } });
    return m;
  }

  function cetak(d) {
    var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak.', 'tunggu'); return; }
    var r = function (n) { return (n < 0 ? '−' : '') + 'Rp' + Math.abs(Number(n || 0)).toLocaleString('id-ID'); };
    var grup = {}; d.pos.forEach(function (p) { (grup[p.label_kategori] = grup[p.label_kategori] || []).push(p); });
    var ok = d.status === 'disetujui';
    w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Berita Acara ' + esc(d.id) + '</title><style>@page{size:A4;margin:16mm}body{font:11.5px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111}' +
      'h1{font-size:15px;text-align:center;margin:8px 0 2px}.c{text-align:center}.kop{text-align:center;border-bottom:2px solid #1B4332;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #ccc;padding:4px 7px}th{background:#F1F5F3;text-align:left}.n{text-align:right;font-variant-numeric:tabular-nums}' +
      '.g td{background:#FAFAF7;font-weight:600}.ring td{font-weight:700}.ttd{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:26px;text-align:center}.ttd div{min-height:84px}h2{font-size:12.5px;margin:16px 0 0}' +
      '.cap{display:inline-block;border:2px solid ' + (ok ? '#166534' : '#B45309') + ';color:' + (ok ? '#166534' : '#B45309') + ';padding:1px 10px;border-radius:6px;font-weight:700;letter-spacing:.06em}</style></head><body>' +
      '<div class="kop"><b style="font-size:15px">' + esc(d.lembaga.nama) + '</b><br>' + esc(d.lembaga.sub) + '</div><h1>BERITA ACARA PENCAIRAN DANA PEMBAYARAN ONLINE</h1><div class="c">Nomor ' + esc(d.id) + ' · Dana masuk rekening yayasan ' + tgl(d.tanggal_cair) + '</div>' +
      '<table><tbody><tr><td>Jumlah transaksi</td><td class="n">' + d.jumlah + '</td></tr><tr><td>Total pembayaran (kotor)</td><td class="n">' + r(d.kotor) + '</td></tr><tr><td>Potongan Midtrans</td><td class="n">' + r(-d.potongan) + '</td></tr>' +
      '<tr><td>Seharusnya masuk</td><td class="n">' + r(d.seharusnya) + '</td></tr><tr class="ring"><td>Masuk menurut mutasi bank</td><td class="n">' + r(d.bank) + '</td></tr>' +
      '<tr><td>Selisih' + (d.ket_selisih ? ' — ' + esc(d.ket_selisih) : '') + '</td><td class="n">' + r(d.selisih) + '</td></tr></tbody></table>' +
      '<h2>Alokasi per pos</h2><table><thead><tr><th>Pos</th><th>Unit</th><th class="n">Jumlah</th></tr></thead><tbody>' +
      Object.keys(grup).map(function (g) { var s = grup[g].reduce(function (a, p) { return a + p.total; }, 0); return '<tr class="g"><td colspan="2">' + esc(g) + '</td><td class="n">' + r(s) + '</td></tr>' + grup[g].map(function (p) { return '<tr><td>' + esc(p.pos) + '</td><td>' + esc(p.unit || '-') + '</td><td class="n">' + r(p.total) + '</td></tr>'; }).join(''); }).join('') +
      '</tbody></table><p style="color:#555">Dana titipan (uang saku, tabungan, dompet wali, saldo guru, pengembalian) adalah milik santri/wali/guru, bukan pendapatan yayasan.</p>' +
      '<h2>Daftar transaksi</h2><table><thead><tr><th>Waktu</th><th>Order ID</th><th>Kuitansi</th><th>Santri / pemilik</th><th class="n">Kotor</th><th class="n">Potongan</th></tr></thead><tbody>' +
      d.order.map(function (o) { return '<tr><td>' + tgl(o.waktu, true) + '</td><td>' + esc(o.order_id) + '</td><td>' + esc(o.no) + '</td><td>' + esc(o.santri) + '</td><td class="n">' + r(o.kotor) + '</td><td class="n">' + (o.potongan ? r(o.potongan) : '-') + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p>Status: <span class="cap">' + (ST[d.status] || [d.status])[0].toUpperCase() + '</span>' + (d.catatan ? ' — ' + esc(d.catatan) : '') + '</p>' +
      '<div class="ttd"><div>Disiapkan oleh,<br>Staf / Bendahara<br><br><br><b>' + esc(d.pengaju) + '</b><br><small>' + tgl(d.waktu, true) + '</small></div>' +
      '<div>Disetujui oleh,<br>Kabag Keuangan<br><br><br><b>' + esc(ok ? d.penyetuju : '..............................') + '</b>' + (ok ? '<br><small>' + tgl(d.waktu_putus, true) + '</small>' : '') + '</div></div>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
    w.document.close();
  }

  function buka(r) {
    Q('rekening.pencairanDetail', { id: r.id }, { paksa: true }).then(function (d) {
      var kaki = '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-rk="cetak">' + ikon('cetak', 'k') + ' Berita acara</button>';
      if (d.boleh_batal) kaki += '<button class="btn dua" data-rk="batal">Batalkan</button>';
      if (d.boleh_setuju) kaki += '<button class="btn dua" data-rk="tolak">Tolak</button><button class="btn" data-rk="setuju">' + ikon('centang', 'k') + ' Setujui</button>';
      var baris = function (a, b) { return '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>'; };
      var m = UI.modal({ judul: 'Pencairan ' + d.id, sub: 'Dana masuk ' + tgl(d.tanggal_cair) + ' · ' + d.jumlah + ' transaksi', lebar: true, kaki: kaki,
        isi: '<div class="op-angka"><div><small>Kotor</small><b>' + rp(d.kotor) + '</b></div><div><small>Potongan</small><b>−' + rp(d.potongan) + '</b></div><div class="hijau"><small>Masuk bank</small><b>' + rp(d.bank) + '</b></div></div>' +
          (d.selisih ? '<div class="bantu info mt rk-gagal">' + ikon('peringatan', 'k') + '<span>Selisih ' + rp(d.selisih) + ': ' + esc(d.ket_selisih) + '</span></div>' : '') +
          '<div class="iz-detail mt">' + baris('Status', pil(d.status)) + baris('Diajukan', esc(d.pengaju) + ' · ' + tgl(d.waktu, true) + ' · ' + (d.sumber === 'csv' ? 'CSV Midtrans' : 'pilih manual')) +
          (d.penyetuju ? baris(d.status === 'batal' ? 'Dibatalkan' : 'Diputuskan', esc(d.penyetuju) + ' · ' + tgl(d.waktu_putus, true)) : '') + (d.catatan ? baris('Catatan', esc(d.catatan)) : '') + '</div>' +
          '<h4 class="mt">Alokasi per pos</h4><div class="tabel-bungkus"><table class="t"><thead><tr><th>Pos</th><th>Kategori</th><th class="n">Jumlah</th></tr></thead><tbody>' +
          d.pos.map(function (p) { return '<tr><td>' + esc(namaPos(p)) + '</td><td>' + pilKat(p.kategori, p.label_kategori) + '</td><td class="n">' + rp(p.total) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          (d.status === 'menunggu' && !d.boleh_setuju && Sesi.is('KABAG') ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Pengajuan Anda sendiri harus disetujui Kabag lain.</span></div>' : '') });
      $('.modal-kaki', m.el).classList.add('kw-kaki');
      $('.modal-kaki', m.el).addEventListener('click', function (e) {
        var b = e.target.closest('[data-rk]'); if (!b) return; var a = b.dataset.rk;
        if (a === 'cetak') return cetak(d);
        m.tutup();
        if (a === 'setuju') UI.modal({ judul: 'Setujui pencairan ' + d.id, ok: 'Setujui',
          isi: '<p>' + rp(d.bank) + ' dicatat masuk Buku Bank dan dibagi ke ' + d.pos.length + ' pos. Pastikan nominal ini sudah terlihat di mutasi rekening yayasan tanggal ' + tgl(d.tanggal_cair) + '.</p><div class="f"><label for="rkCatS">Catatan (opsional)</label><input class="in" id="rkCatS" maxlength="200"></div>',
          saatOk: function (el) { return T('rekening.putuskan', { id: d.id, setuju: true, catatan: $('#rkCatS', el).value.trim() }).then(function (x) { selesai(x); UI.konfirmasi('Cetak berita acara', 'Cetak berita acara pencairan untuk arsip dan tanda tangan?', 'Cetak').then(function (y) { if (y) Q('rekening.pencairanDetail', { id: d.id }, { paksa: true }).then(cetak); }); }); } });
        else UI.modal({ judul: a === 'tolak' ? 'Tolak pencairan' : 'Batalkan pengajuan', ok: a === 'tolak' ? 'Tolak' : 'Batalkan',
          isi: '<div class="f"><label for="rkAl">Alasan</label><input class="in" id="rkAl" maxlength="200" placeholder="mis. Nominal belum sesuai mutasi bank"></div>',
          saatOk: function (el) { var al = $('#rkAl', el).value.trim(); return T(a === 'tolak' ? 'rekening.putuskan' : 'rekening.batal', a === 'tolak' ? { id: d.id, setuju: false, catatan: al } : { id: d.id, alasan: al }).then(selesai); } });
      });
    }).catch(UI.galat);
  }

  function pakai(d) {
    var pilihan = d.pos.filter(function (p) { return ['pendapatan', 'layanan', 'titipan'].indexOf(p.kategori) > -1 && p.saldo > 0; });
    if (!pilihan.length) { UI.toast('Belum ada pos yang bersaldo.', 'tunggu'); return; }
    UI.modal({ judul: 'Catat pengeluaran / transfer keluar', sub: 'Dari rekening yayasan', ok: 'Catat',
      isi: '<div class="f"><label for="rkPos">Pos sumber dana</label><select class="in" id="rkPos">' + UI.pilihan(pilihan.map(function (p) { return { v: p.kunci, l: namaPos(p) + ' — saldo ' + rp(p.saldo) }; }), '', 'Pilih pos') + '</select></div>' +
        '<div class="f"><label for="rkN">Nominal</label><input class="in" id="rkN" inputmode="numeric"></div>' +
        '<div class="f"><label for="rkK">Keperluan</label><input class="in" id="rkK" maxlength="200" placeholder="mis. Transfer pengembalian dana ke wali a.n. …"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Untuk mengambil uang tunai ke kas, gunakan tab <b>Tarik tunai</b>. Dana titipan hanya boleh dipakai untuk pemiliknya.</span></div>',
      siap: function (el) { UI.rpInput($('#rkN', el)); },
      saatOk: function (el) { return T('rekening.pakai', { pos: $('#rkPos', el).value, nominal: angka($('#rkN', el).value), cara: 'keluar', keterangan: $('#rkK', el).value.trim() }).then(selesai); } });
  }

  /* ---------- Tarik tunai: Kabag meminta per pos → Bendahara mencairkan */
  function mintaTarik() {
    Q('rekening.tarikList', {}, { paksa: true }).then(function (x) {
      var pos = x.pos.filter(function (p) { return p.tersedia > 0 && p.boleh_minta !== false; });   // v2.0.19: pos titipan → Manajer Kopontren
      if (!pos.length) { UI.toast('Belum ada saldo pos yang bisa ditarik.', 'tunggu'); return; }
      var grup = {}, urut = []; pos.forEach(function (p) { if (!grup[p.kategori]) { grup[p.kategori] = []; urut.push(p.kategori); } grup[p.kategori].push(p); });
      UI.modal({ judul: 'Minta tarik tunai', sub: 'Dari rekening yayasan ke saldo tunai, dirinci per pos', lebar: true, ok: 'Kirim permintaan',
        isi: '<div class="tabel-bungkus"><table class="t rk-tarik"><thead><tr><th>Pos</th><th class="n">Tersedia</th><th class="n" style="width:160px">Ditarik</th></tr></thead><tbody>' +
          urut.map(function (k) { return '<tr class="rk-grup"><td colspan="3">' + pilKat(k, grup[k][0].label_kategori) + '</td></tr>' + grup[k].map(function (p) {
            return '<tr><td>' + esc(namaPos(p)) + '</td><td class="n">' + rp(p.tersedia) + ' <button type="button" class="btn dua kecil" data-penuh="' + esc(p.kunci) + '">Semua</button></td><td class="n"><input class="in rk-n" inputmode="numeric" data-pos="' + esc(p.kunci) + '" data-maks="' + p.tersedia + '" aria-label="Nominal ' + esc(p.pos) + '"></td></tr>'; }).join(''); }).join('') +
          '</tbody><tfoot><tr><td colspan="2">Jumlah ditarik</td><td class="n"><b id="rkTot">Rp0</b></td></tr></tfoot></table></div>' +
          '<div class="f mt"><label for="rkKp">Keperluan</label><input class="in" id="rkKp" maxlength="200" placeholder="mis. Pencairan kantin & kas uang saku pekan ini"></div>' +
          '<div class="bantu info">' + ikon('info', 'k') + '<span>Permintaan dikirim ke Bendahara. Setelah uang ditarik dari bank dan ditandai <b>Dicairkan</b>, saldo rekening tiap pos berkurang dan uangnya masuk Buku Kas (saldo tunai) dengan pos yang sama. Saldo pos ditahan selama permintaan menunggu.</span></div>',
        siap: function (el) {
          var hitung = function () { var t = 0, salah = false; $$('.rk-n', el).forEach(function (i) { var n = angka(i.value); t += n; var lewat = n > Number(i.dataset.maks); i.classList.toggle('salah', lewat); if (lewat) salah = true; }); $('#rkTot', el).textContent = rp(t); el._t = t; el._salah = salah; };
          $$('.rk-n', el).forEach(function (i) { UI.rpInput(i); i.addEventListener('input', hitung); });
          $$('[data-penuh]', el).forEach(function (b) { b.addEventListener('click', function () { var i = $('.rk-n[data-pos="' + b.dataset.penuh + '"]', el); i.value = Number(i.dataset.maks).toLocaleString('id-ID'); hitung(); }); });
          hitung();
        },
        saatOk: function (el) {
          if (el._salah) { UI.toast('Ada nominal melebihi saldo tersedia.', 'gagal'); return false; }
          if (!el._t) { UI.toast('Isi nominal minimal satu pos.', 'gagal'); return false; }
          var rinci = $$('.rk-n', el).map(function (i) { return { pos: i.dataset.pos, nominal: angka(i.value) }; }).filter(function (r) { return r.nominal > 0; });
          return T('rekening.tarikAjukan', { keperluan: $('#rkKp', el).value.trim(), rincian: rinci }).then(selesai);
        } });
    }).catch(UI.galat);
  }
  function bukaTarik(t) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-tr="cetak">' + ikon('cetak', 'k') + ' Cetak</button>';
    if (t.boleh_batal) kaki += '<button class="btn dua" data-tr="batal">Batalkan</button>';
    if (t.boleh_cair) kaki += '<button class="btn dua" data-tr="tolak">Tolak</button><button class="btn" data-tr="cair">' + ikon('centang', 'k') + ' Sudah ditarik, cairkan</button>';
    var baris = function (a, b) { return '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>'; };
    var m = UI.modal({ judul: 'Tarik tunai ' + rp(t.total), sub: t.id, kaki: kaki, lebar: true,
      isi: '<div class="iz-detail">' + baris('Keperluan', esc(t.keperluan)) + baris('Diminta', esc(t.pengaju) + ' · ' + tgl(t.waktu, true)) + baris('Status', pil(t.status) + (t.pemutus ? ' · ' + esc(t.pemutus) + ' · ' + tgl(t.waktu_putus, true) : '')) + (t.catatan ? baris('Catatan', esc(t.catatan)) : '') + '</div>' +
        '<div class="tabel-bungkus mt"><table class="t"><thead><tr><th>Pos</th><th>Kelompok</th><th class="n">Nominal</th></tr></thead><tbody>' + t.rincian.map(function (r) { return '<tr><td>' + esc(namaPos(r)) + '</td><td>' + pilKat(r.kategori, { pendapatan: 'Pendapatan unit', layanan: 'Biaya layanan', titipan: 'Dana titipan' }[r.kategori]) + '</td><td class="n">' + rp(r.nominal) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="2">Jumlah</td><td class="n"><b>' + rp(t.total) + '</b></td></tr></tfoot></table></div>' +
        (t.status === 'menunggu' && !t.boleh_cair && Sesi.is('BENDAHARA') ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Anda pengaju permintaan ini, jadi pencairan dilakukan Bendahara lain.</span></div>' : '') });
    $('.modal-kaki', m.el).classList.add('kw-kaki');
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-tr]'); if (!b) return; var a = b.dataset.tr;
      if (a === 'cetak') return cetakTarik(t);
      m.tutup();
      if (a === 'cair') UI.modal({ judul: 'Cairkan ' + rp(t.total), sub: t.id, ok: 'Cairkan',
        isi: '<p>Tandai bahwa uang <b>' + rp(t.total) + '</b> sudah ditarik dari rekening yayasan dan diserahkan ke ' + esc(t.penerima || 'Kabag Keuangan') + '.</p><div class="f"><label for="trCat">Catatan (opsional)</label><input class="in" id="trCat" maxlength="200" placeholder="mis. Tarik di teller BSI, slip no. …"></div>',
        saatOk: function (el) { return T('rekening.tarikPutuskan', { id: t.id, cair: true, catatan: $('#trCat', el).value.trim() }).then(selesai); } });
      else if (a === 'tolak') UI.modal({ judul: 'Tolak permintaan', ok: 'Tolak', isi: '<div class="f"><label for="trAl">Alasan</label><input class="in" id="trAl" maxlength="200"></div>',
        saatOk: function (el) { return T('rekening.tarikPutuskan', { id: t.id, cair: false, catatan: $('#trAl', el).value.trim() }).then(selesai); } });
      else if (a === 'batal') UI.konfirmasi('Batalkan permintaan', 'Batalkan permintaan tarik tunai ' + t.id + '?', 'Batalkan').then(function (y) { if (y) T('rekening.tarikBatal', { id: t.id }).then(selesai).catch(UI.galat); });
    });
  }
  var KOP = null;
  function cetakTarik(t) {
    var R = function (n) { return Number(n || 0).toLocaleString('id-ID'); };
    var kop = Object.assign({}, KOP || {}, { ttd: [{ jabatan: 'Yang meminta, Kepala Bagian Keuangan', nama: t.pengaju }, { jabatan: 'Yang mencairkan, Bendahara Yayasan', nama: t.status === 'dicairkan' ? t.pemutus : '' }] });
    Ekspor.dokumen({ judul: 'Permintaan Tarik Tunai Rekening Yayasan', sub: t.id + ' · ' + tgl(t.waktu), kop: kop,
      meta: [['Keperluan', t.keperluan], ['Diminta oleh', t.pengaju], ['Status', (ST[t.status] || [t.status])[0] + (t.pemutus ? ' · ' + t.pemutus + ' ' + tgl(t.waktu_putus) : '')]],
      isi: Ekspor.tabelHtml([['Pos', function (r) { return namaPos(r); }], ['Kelompok', function (r) { return { pendapatan: 'Pendapatan unit', layanan: 'Biaya layanan', titipan: 'Dana titipan' }[r.kategori] || r.kategori; }], ['Nominal', 'nominal', 'jumlah']], t.rincian) +
        '<p class="cat">Jumlah ditarik: <b>Rp' + R(t.total) + '</b>. Dana titipan hanya boleh dipakai untuk pemiliknya (uang saku/tabungan santri, dompet wali, saldo guru).</p>' });
  }
  function tabTarik(el, d, x) {
    KOP = x.kop;
    var tunggu = x.rows.filter(function (t) { return t.status === 'menunggu'; });
    el.innerHTML = '<div class="kartu"><div class="kartu-kepala"><div><h3>Permintaan tarik tunai</h3><small>Kabag meminta per pos → Bendahara menarik di bank dan menandai dicairkan → masuk saldo tunai.</small></div>' +
      (d.boleh.tarik ? '<div class="kanan"><button class="btn kecil" id="rkMinta">' + ikon('penarikan', 'k') + ' Minta tarik tunai</button></div>' : '') + '</div><div id="rkTbl"></div></div>' +
      (tunggu.length && d.boleh.cairkan_tarik ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + tunggu.length + ' permintaan menunggu. Klik barisnya, lalu <b>Sudah ditarik, cairkan</b> setelah uang diambil dari bank.</span></div>' : '');
    new Tabel({ el: $('#rkTbl', el), kosong: 'Belum ada permintaan tarik tunai', klik: bukaTarik, cari: ['id', 'keperluan', 'pengaju'],
      kartu: function (t) { return UI.itemHp({ ikon: 'penarikan', ikonWarna: t.status === 'menunggu' ? 'emas' : '', judul: t.keperluan, pil: pil(t.status), sub: tgl(t.waktu, true) + ' · ' + t.rincian.length + ' pos', kanan: rp(t.total), panah: true }); },
      kolom: [{ judul: 'Nomor', isi: function (t) { return '<b>' + esc(t.id) + '</b><div class="sub">' + tgl(t.waktu, true) + '</div>'; } }, { judul: 'Keperluan', isi: function (t) { return esc(t.keperluan) + '<div class="sub">' + esc(t.pengaju) + '</div>'; } },
        { judul: 'Pos', isi: function (t) { return '<div class="rk-chip">' + t.rincian.map(function (r) { return '<span class="pil ' + (WARNA[r.kategori] || 'abu') + '">' + esc(r.pos) + ' ' + rp(r.nominal, true) + '</span>'; }).join('') + '</div>'; } },
        { judul: 'Jumlah', n: 1, isi: function (t) { return '<b>' + rp(t.total) + '</b>'; } }, { judul: 'Status', isi: function (t) { return pil(t.status) + (t.boleh_cair ? '<div class="sub">Perlu Anda cairkan</div>' : ''); } }] }).isi(x.rows);
    var b = $('#rkMinta', el); if (b) b.addEventListener('click', mintaTarik);
  }
  function masukkan() {
    UI.konfirmasi('Masukkan ke rekening', 'Pembayaran online lama (sebelum v2.0.12) akan dicatat masuk rekening yayasan per pos, dengan potongan Midtrans sebesar biaya layanan. Lanjutkan?', 'Masukkan').then(function (y) { if (y) T('rekening.masukkan', {}).then(selesai).catch(UI.galat); });
  }

  function cekSaldo(d) {
    UI.modal({ judul: 'Cek saldo rekening yayasan', sub: 'Cocokkan dengan rekening koran / mutasi bank', ok: 'Simpan',
      isi: '<div class="iz-detail"><div class="iz-baris"><span>Saldo menurut buku SITARA</span><b>' + rp(d.saldo_buku) + '</b></div></div>' +
        '<div class="grid g2 mt"><div class="f"><label for="rkT">Tanggal saldo bank</label><input class="in" type="date" id="rkT" value="' + hariIni() + '" max="' + hariIni() + '"></div>' +
        '<div class="f"><label for="rkSB">Saldo menurut bank</label><input class="in" id="rkSB" inputmode="numeric"></div></div><div id="rkSelC"></div>' +
        '<div class="f"><label for="rkKC">Penjelasan bila berbeda</label><input class="in" id="rkKC" maxlength="300" placeholder="mis. dana Midtrans tgl 22 belum diajukan · biaya admin bank"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Rekening yayasan juga menerima dana selain pembayaran online? Isi saldo bagian pembayaran online saja (mis. bila memakai rekening khusus), atau jelaskan selisihnya.</span></div>',
      siap: function (el) { var i = $('#rkSB', el); UI.rpInput(i); i.addEventListener('input', function () { var s = angka(i.value) - d.saldo_buku; $('#rkSelC', el).innerHTML = i.value ? '<div class="bantu info' + (s < 0 ? ' rk-gagal' : '') + '">' + ikon(s ? 'peringatan' : 'centang', 'k') + '<span>' + (s === 0 ? 'Cocok.' : 'Selisih ' + rp(s) + (s < 0 ? ': bank lebih kecil dari buku.' : '.')) + '</span></div>' : ''; }); },
      saatOk: function (el) { return T('rekening.cekSaldo', { tanggal: $('#rkT', el).value, saldo_bank: angka($('#rkSB', el).value), keterangan: $('#rkKC', el).value.trim() }).then(selesai); } });
  }


  /* ---------- Rekap PDF untuk Pengasuh */
  function rekap() {
    var d0 = hariIni(), awal = d0.slice(0, 8) + '01';
    UI.modal({ judul: 'Rekap Rekening Online', sub: 'Dokumen berkop untuk diserahkan ke Pengasuh', ok: 'Buat PDF',
      isi: '<div class="grid g2"><div class="f"><label for="rpDari">Dari tanggal</label><input class="in" type="date" id="rpDari" value="' + awal + '" max="' + d0 + '"></div>' +
        '<div class="f"><label for="rpSampai">Sampai tanggal</label><input class="in" type="date" id="rpSampai" value="' + d0 + '" max="' + d0 + '"></div></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Berisi saldo per pos (awal, masuk, keluar, akhir), pencairan Midtrans yang disetujui, pemakaian dana, pembayaran yang belum cair, dan cek saldo bank. Tanda tangan: Pengasuh dan Kepala Bagian Keuangan (atur nama di Pengaturan → Laporan).</span></div>',
      saatOk: function (el) {
        return Q('rekening.rekap', { dari: $('#rpDari', el).value, sampai: $('#rpSampai', el).value }, { paksa: true }).then(cetakRekap);
      } });
  }
  function cetakRekap(d) {
    var R = function (n) { n = Number(n) || 0; return (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('id-ID'); };
    var T = Ekspor.tabelHtml, per = d.per, mid = d.midtrans.per, lay = d.layanan, tr = d.diterima;
    var kpi = '<div class="kpi"><div><small>Diterima dari wali</small><b>Rp' + R(tr.total) + '</b><em>' + tr.trx + ' transaksi online periode ini</em></div>' +
      '<div><small>Sudah cair ke rekening</small><b>Rp' + R(tr.cair) + '</b><em>dari penerimaan periode ini</em></div>' +
      '<div><small>Masih di Midtrans</small><b>Rp' + R(d.midtrans.total) + '</b><em>belum cair per ' + tgl(d.sampai) + '</em></div>' +
      '<div><small>Saldo rekening (buku)</small><b>Rp' + R(d.total.akhir) + '</b><em>per ' + tgl(d.sampai) + '</em></div></div>';
    var baris = function (lbl, k, kuat) { var a = per[k] || 0, b = mid[k] || 0; return '<tr' + (kuat ? ' class="grup"' : '') + '><td>' + lbl + '</td><td class="n">' + R(a) + '</td><td class="n">' + R(b) + '</td><td class="n">' + R(a + b) + '</td></tr>'; };
    var milik = function (o) { return (o.pendapatan || 0) + (o.layanan || 0) + (o.beban || 0) + (o.selisih || 0); };
    var ringkas = '<h3>A. Posisi dana pembayaran online per ' + tgl(d.sampai) + '</h3><table><thead><tr><th>Uraian</th><th class="n">Di rekening yayasan</th><th class="n">Masih di Midtrans</th><th class="n">Jumlah</th></tr></thead><tbody>' +
      baris('Pendapatan unit (syahriah, SPP, dll.)', 'pendapatan') + baris('Biaya layanan online', 'layanan') + baris('Potongan Midtrans (beban)', 'beban') + baris('Selisih pencairan', 'selisih') +
      '<tr class="grup"><td>Dana milik yayasan</td><td class="n">' + R(milik(per)) + '</td><td class="n">' + R(milik(mid)) + '</td><td class="n">' + R(milik(per) + milik(mid)) + '</td></tr>' +
      baris('Dana titipan (uang saku, tabungan, dompet wali, saldo guru, pengembalian) — <i>bukan pendapatan</i>', 'titipan') +
      '</tbody><tfoot><tr><td>Jumlah dana pembayaran online</td><td class="n">' + R(d.total.akhir) + '</td><td class="n">' + R(d.total.midtrans) + '</td><td class="n">' + R(d.total.semua) + '</td></tr></tfoot></table>' +
      '<p class="cat">"Masih di Midtrans" = sudah dibayar wali, tetapi dananya belum diajukan/disetujui sebagai pencairan ke rekening yayasan. Biaya layanan diterima periode ini Rp' + R(lay.diterima) + ' · potongan Midtrans pada pencairan periode ini Rp' + R(lay.potongan) + '.</p>';
    var tTerima = '<div><h3>B. Pembayaran online diterima dalam periode (per pos)</h3>' + T([['Pos', 'pos'], ['Unit', function (x) { return x.unit || '-'; }], ['Diterima', 'diterima', 'jumlah'], ['Sudah cair', 'cair', 'jumlah'], ['Masih di Midtrans', 'belum', 'jumlah']], tr.rows, { grup: function (x) { return x.label_kategori; } }) + '</div>';
    var tPos = '<div><h3>C. Saldo per pos per ' + tgl(d.sampai) + '</h3>' + T([['Pos', 'pos'], ['Unit', function (x) { return x.unit || '-'; }], ['Saldo awal rek.', 'awal', 'jumlah'], ['Masuk rek.', 'masuk', 'jumlah'], ['Keluar rek.', 'keluar', 'jumlah'], ['Saldo rekening', 'akhir', 'jumlah'], ['Di Midtrans', 'midtrans', 'jumlah'], ['Jumlah', 'total', 'jumlah']], d.pos, { grup: function (x) { return x.label_kategori; } }) + '</div>';
    var tCair = '<h3>D. Pencairan dana Midtrans ke rekening (disetujui dalam periode)</h3>' + T([['Nomor', 'id'], ['Dana masuk', function (r) { return tgl(r.tanggal_cair); }], ['Trx', 'jumlah', 1], ['Kotor', 'kotor', 'jumlah'], ['Potongan', 'potongan', 'jumlah'], ['Masuk bank', 'bank', 'jumlah'], ['Selisih', 'selisih', 'jumlah'], ['Disiapkan / disetujui', function (r) { return r.pengaju + ' / ' + r.penyetuju; }]], d.pencairan) +
      (d.pencairan.some(function (r) { return r.selisih; }) ? '<p class="cat">Penjelasan selisih: ' + d.pencairan.filter(function (r) { return r.selisih; }).map(function (r) { return esc(r.id) + ' — ' + esc(r.ket_selisih); }).join('; ') + '</p>' : '');
    var JN = { pemakaian: 'Pemakaian', tarik_tunai: 'Tarik tunai ke kas', pembalik: 'Pembatalan kuitansi', pindah_dompet: 'Pindah pos: bayar tagihan via Dompet Wali' };
    var tMut = '<h3>E. Pemakaian dana rekening & koreksi</h3>' + T([['Tanggal', function (r) { return tgl(r.waktu); }], ['Jenis', function (r) { return JN[r.jenis] || r.jenis; }], ['Pos', function (r) { return r.pos + (r.unit ? ' · ' + r.unit : ''); }], ['Keterangan', 'keterangan'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah'], ['Oleh', 'oleh']], d.mutasi);
    var tLain = '<div class="bag"><h3>F. Catatan pengawasan</h3><table><tbody>' +
      '<tr><td>Pembayaran online belum diajukan pencairannya (posisi saat dicetak)</td><td class="n">' + d.belum.jumlah + ' trx · Rp' + R(d.belum.total) + (d.belum.jumlah ? ' · tertua ' + d.belum.tertua + ' hari' : '') + '</td></tr>' +
      '<tr><td>Pencairan menunggu persetujuan Kabag</td><td class="n">' + d.proses.jumlah + ' trx · Rp' + R(d.proses.total) + '</td></tr>' +
      '<tr><td>Cek saldo bank terakhir</td><td class="n">' + (d.cek ? tgl(d.cek.tanggal) + ': bank Rp' + R(d.cek.bank) + ' · buku Rp' + R(d.cek.buku) + (d.cek.selisih ? ' · selisih Rp' + R(d.cek.selisih) + ' (' + esc(d.cek.keterangan) + ')' : ' · cocok') : '<b>Belum pernah dicek</b>') + '</td></tr>' +
      '</tbody></table><p class="cat">Angka berasal dari pembukuan SITARA. "Di rekening" = Buku Bank (pencairan yang sudah disetujui Kabag); "Masih di Midtrans" = pembayaran wali yang belum dicairkan. Dana titipan hanya boleh dipakai untuk pemiliknya.</p></div>';
    Ekspor.dokumen({ judul: 'Rekap Pembayaran Online & Rekening Yayasan', sub: 'Periode ' + tgl(d.dari) + ' s.d. ' + tgl(d.sampai), kop: d.kop,
      meta: [['Transaksi online', tr.trx + ' (Rp' + R(tr.total) + ')'], ['Pencairan', d.pencairan.length + ' kali'], ['Disusun oleh', d.dicetak_oleh]],
      isi: '<style>tfoot{display:table-row-group}</style>' + kpi + ringkas + tTerima + tPos + tCair + tMut + tLain });
  }

  /* ---------- Ajukan pencairan dari kepala halaman */
  function ajukan() {
    Q('rekening.belumCair', {}, { paksa: true }).then(function (x) {
      if (!x.rows.length) { UI.toast(x.proses ? 'Semua pembayaran online sudah diajukan dan menunggu persetujuan Kabag.' : 'Tidak ada pembayaran online yang belum cair.', 'tunggu'); return; }
      UI.modal({ judul: 'Ajukan pencairan', sub: x.rows.length + ' pembayaran online belum cair', kaki: false,
        isi: '<div class="rk-pilihan"><button class="kartu p" data-cara="csv">' + ikon('tambah') + '<b>Unggah CSV Midtrans</b><span class="sub">Disarankan. Dicocokkan otomatis per transaksi beserta potongannya.</span></button>' +
          '<button class="kartu p" data-cara="manual">' + ikon('centang') + '<b>Pilih manual</b><span class="sub">Untuk data lama atau bila CSV tidak tersedia. Isi total potongan sendiri.</span></button></div>',
        siap: function (el, tutup) { el.addEventListener('click', function (e) { var b = e.target.closest('[data-cara]'); if (!b) return; tutup(); if (b.dataset.cara === 'csv') ajukanCsv(); else ajukanManual(x.rows); }); } });
    }).catch(UI.galat);
  }

  /* ---------- tab */
  function tabRingkasan(el, d) {
    var grup = {}, urut = [];
    d.pos.forEach(function (p) { if (!grup[p.kategori]) { grup[p.kategori] = []; urut.push(p.kategori); } grup[p.kategori].push(p); });
    el.innerHTML = (d.peringatan.length ? '<div class="rk-awas mb">' + d.peringatan.map(function (a) { return '<div class="bantu info' + (a.jenis === 'gagal' ? ' rk-gagal' : a.jenis === 'tunggu' ? ' rk-tunggu' : '') + '">' + ikon(a.jenis === 'info' ? 'info' : 'peringatan', 'k') + '<span>' + esc(a.teks) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Saldo per pos</h3><small>Bagian tiap pos di rekening yayasan. Pembayaran online langsung tercatat di sini saat lunas.</small></div>' +
        (d.boleh.pakai ? '<div class="kanan"><button class="btn dua kecil" id="rkCek">' + ikon('centang', 'k') + ' Cek saldo bank</button><button class="btn dua kecil" id="rkPakai">' + ikon('kirim', 'k') + ' Transfer keluar</button>' + (d.boleh.tarik ? '<button class="btn kecil" id="rkMinta2">' + ikon('penarikan', 'k') + ' Minta tarik tunai</button>' : '') + '</div>' : '') + '</div>' +
        (d.pos.length ? '<div class="tabel-bungkus"><table class="t rk-pos"><thead><tr><th>Pos</th><th>Unit</th><th class="n">Masuk</th><th class="n">Keluar</th><th class="n">Saldo</th></tr></thead><tbody>' +
          urut.map(function (k) { var s = grup[k].reduce(function (a, p) { return a + p.saldo; }, 0);
            return '<tr class="rk-grup"><td colspan="4">' + pilKat(k, grup[k][0].label_kategori) + '</td><td class="n"><b>' + rp(s) + '</b></td></tr>' + grup[k].map(function (p) { return '<tr><td>' + esc(p.pos) + '</td><td>' + esc(p.unit || '-') + '</td><td class="n">' + rp(p.masuk) + '</td><td class="n">' + rp(p.keluar) + '</td><td class="n"><b class="' + (p.saldo < 0 ? 'merah' : '') + '">' + rp(p.saldo) + '</b></td></tr>'; }).join(''); }).join('') +
          '</tbody><tfoot><tr><td colspan="4">Saldo buku rekening</td><td class="n"><b>' + rp(d.saldo_buku) + '</b></td></tr><tr><td colspan="4">Biaya layanan bersih (layanan − potongan Midtrans)</td><td class="n">' + rp(d.layanan_bersih) + '</td></tr></tfoot></table></div>'
          : UI.kosong('Belum ada dana di rekening', 'Saldo per pos tampil di sini setelah ada pembayaran online yang lunas.', 'bank')) + '</div>' +
      (d.cek ? '<p class="sub mt">Cek saldo terakhir ' + tgl(d.cek.tanggal) + ': bank ' + rp(d.cek.saldo_bank) + ' · buku ' + rp(d.cek.saldo_buku) + (d.cek.selisih ? ' · selisih ' + rp(d.cek.selisih) + ' (' + esc(d.cek.keterangan) + ')' : ' · cocok') + ' — ' + esc(d.cek.oleh) + '</p>' : '');
    var c = $('#rkCek', el); if (c) c.addEventListener('click', function () { cekSaldo(d); });
    var p = $('#rkPakai', el); if (p) p.addEventListener('click', function () { pakai(d); });
    var mt = $('#rkMinta2', el); if (mt) mt.addEventListener('click', mintaTarik);
  }
  function tabBelum(el, d, x) {
    el.innerHTML = '<div class="kartu"><div class="kartu-kepala"><div><h3>Pembayaran online lama</h3><small>Dibayar sebelum v2.0.12 dan belum tercatat di rekening yayasan. ' + (x.proses ? x.proses + ' transaksi sedang menunggu persetujuan pencairan lama.' : '') + '</small></div>' +
      (d.boleh.masukkan && x.rows.length ? '<div class="kanan"><button class="btn kecil" id="rkMasuk">' + ikon('bank', 'k') + ' Masukkan ke rekening</button></div>' : '') + '</div><div id="rkTbl"></div></div>' +
      (!d.boleh.masukkan && x.rows.length ? '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Bendahara dapat memasukkan semuanya ke rekening sekali klik.</span></div>' : '');
    var t = new Tabel({ el: $('#rkTbl', el), kosong: 'Semua pembayaran online sudah cair', cari: ['order_id', 'santri', 'no'],
      kartu: function (o) { return UI.itemHp({ ikon: 'bank', ikonWarna: o.hari > 7 ? 'emas' : '', judul: esc(o.santri || '-'), sub: tgl(o.waktu, true) + ' · ' + esc(o.order_id), kanan: rp(o.kotor), kananSub: o.hari + ' hari' }); },
      kolom: [{ judul: 'Waktu bayar', isi: function (o) { return tgl(o.waktu, true) + '<div class="sub">' + esc(o.no) + '</div>'; } }, { judul: 'Order ID', isi: function (o) { return '<span class="tbl">' + esc(o.order_id) + '</span>'; } },
        { judul: 'Santri / pemilik', isi: function (o) { return esc(o.santri || '-'); } },
        { judul: 'Pos', isi: function (o) { return '<div class="rk-chip">' + o.rincian.map(function (r) { return '<span class="pil ' + (WARNA[r.kategori] || 'abu') + '">' + esc(r.pos) + ' ' + rp(r.nominal, true) + '</span>'; }).join('') + '</div>'; } },
        { judul: 'Kotor', n: 1, isi: function (o) { return '<b>' + rp(o.kotor) + '</b>'; } }, { judul: 'Umur', n: 1, isi: function (o) { return o.hari > 7 ? '<span class="pil tunggu">' + o.hari + ' hari</span>' : o.hari + ' hari'; } }] });
    t.isi(x.rows);
    var a = $('#rkMasuk', el); if (a) a.addEventListener('click', masukkan);
  }
  function tabPencairan(el, rows) {
    el.innerHTML = '<div class="kartu"><div class="kartu-kepala"><div><h3>Riwayat pencairan</h3><small>Diajukan Bendahara/Staf, disetujui Kabag Keuangan yang bukan pengaju.</small></div></div><div id="rkTbl"></div></div>';
    var t = new Tabel({ el: $('#rkTbl', el), kosong: 'Belum ada pencairan', klik: buka, cari: ['id', 'pengaju'],
      kartu: function (r) { return UI.itemHp({ ikon: 'bank', ikonWarna: r.status === 'menunggu' ? 'emas' : '', judul: esc(r.id), pil: pil(r.status), sub: 'Masuk ' + tgl(r.tanggal_cair) + ' · ' + r.jumlah + ' trx', kanan: rp(r.bank), panah: true }); },
      kolom: [{ judul: 'Nomor', isi: function (r) { return '<b>' + esc(r.id) + '</b><div class="sub">' + esc(r.pengaju) + '</div>'; } }, { judul: 'Dana masuk', isi: function (r) { return tgl(r.tanggal_cair) + '<div class="sub">' + r.jumlah + ' transaksi</div>'; } },
        { judul: 'Kotor', n: 1, isi: function (r) { return rp(r.kotor); } }, { judul: 'Potongan', n: 1, isi: function (r) { return rp(r.potongan); } },
        { judul: 'Masuk bank', n: 1, isi: function (r) { return '<b>' + rp(r.bank) + '</b>' + (r.selisih ? '<div class="sub merah">selisih ' + rp(r.selisih) + '</div>' : ''); } },
        { judul: 'Status', isi: function (r) { return pil(r.status) + (r.boleh_setuju ? '<div class="sub">Perlu persetujuan Anda</div>' : ''); } }] });
    t.isi(rows);
  }
  function tabMutasi(el, d, st) {
    el.innerHTML = '<div class="kartu"><div class="kartu-kepala"><div><h3>Mutasi rekening (Buku Bank)</h3><small>Setiap baris menyebut pos. Tidak ada penghapusan; koreksi dicatat sebagai baris baru.</small></div></div>' +
      '<div class="saring"><input class="in" type="date" id="rkDari" value="' + esc(st.dari || '') + '" aria-label="Dari tanggal"><input class="in" type="date" id="rkSampai" value="' + esc(st.sampai || '') + '" aria-label="Sampai tanggal">' +
      '<select class="in" id="rkPosF">' + UI.pilihan(d.pos.map(function (p) { return { v: p.kunci, l: namaPos(p) }; }), st.pos || '', 'Semua pos') + '</select></div><div id="rkTbl">' + UI.sk(160) + '</div></div>';
    var muat = function () {
      Q('rekening.mutasi', { dari: st.dari || '', sampai: st.sampai || '', pos: st.pos || '' }).then(function (rows) {
        var t = new Tabel({ el: $('#rkTbl', el), kosong: 'Belum ada mutasi', cari: ['keterangan', 'ref', 'pos'],
          kartu: function (b) { return UI.itemHp({ ikon: b.masuk ? 'tambah' : 'pencairan', judul: esc(JENIS[b.jenis] || b.jenis), sub: tgl(b.waktu, true) + ' · ' + esc(namaPos(b)), kanan: (b.masuk ? '+' : '−') + rp(b.masuk || b.keluar), kananSub: 'saldo ' + rp(b.saldo) }); },
          kolom: [{ judul: 'Waktu', isi: function (b) { return tgl(b.waktu, true) + '<div class="sub">' + esc(b.id) + '</div>'; } }, { judul: 'Jenis', isi: function (b) { return esc(JENIS[b.jenis] || b.jenis) + '<div class="sub">' + esc(b.oleh) + '</div>'; } },
            { judul: 'Pos', isi: function (b) { return esc(namaPos(b)) + '<div>' + pilKat(b.kategori, b.label_kategori) + '</div>'; } },
            { judul: 'Masuk', n: 1, isi: function (b) { return b.masuk ? rp(b.masuk) : ''; } }, { judul: 'Keluar', n: 1, isi: function (b) { return b.keluar ? rp(b.keluar) : ''; } },
            { judul: 'Saldo', n: 1, isi: function (b) { return '<b>' + rp(b.saldo) + '</b>'; } }, { judul: 'Keterangan', isi: function (b) { return esc(b.keterangan) + (b.ref ? '<div class="sub">' + esc(b.ref) + '</div>' : ''); } }] });
        t.isi(rows);
      }).catch(UI.galat);
    };
    ['rkDari', 'rkSampai', 'rkPosF'].forEach(function (id) { $('#' + id, el).addEventListener('change', function () { st.dari = $('#rkDari', el).value; st.sampai = $('#rkSampai', el).value; st.pos = $('#rkPosF', el).value; muat(); }); });
    muat();
  }
  return { mintaTarik: mintaTarik, masukkan: masukkan, tabTarik: tabTarik, rekap: rekap, ajukan: ajukan, tabRingkasan: tabRingkasan, tabBelum: tabBelum, tabPencairan: tabPencairan, tabMutasi: tabMutasi, pil: pil, buka: buka, cetak: cetak, bacaCsv: bacaCsv, uang: uang, kolomCsv: kolomCsv };
})();

Router.daftar('rekening', {
  judul: 'Rekening Online',
  muat: function () { return [['rekening.ringkasan', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'ringkasan';
    var lain = st.tab === 'belum' ? Q('rekening.belumCair', {}) : st.tab === 'pencairan' ? Q('rekening.pencairan', {}) : st.tab === 'tarik' ? Q('rekening.tarikList', {}) : Promise.resolve(null);
    return Promise.all([Q('rekening.ringkasan', {}), lain]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0];
      if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Rekening Online</h1></div></div>' + UI.kosong('Tabel Rekening Online belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'bank'); return; }
      if ((st.tab === 'belum' || st.tab === 'pencairan') && !d.lama) st.tab = 'ringkasan';
      var tab = [['ringkasan', 'Ringkasan'], ['tarik', 'Tarik tunai' + (d.tarik && d.tarik.jumlah ? ' (' + d.tarik.jumlah + ')' : '')], ['mutasi', 'Mutasi rekening']];
      if (d.lama) tab.push(['belum', 'Pembayaran lama' + (d.belum.jumlah ? ' (' + d.belum.jumlah + ')' : '')], ['pencairan', 'Pencairan lama' + (d.menunggu ? ' (' + d.menunggu + ')' : '')]);
      var milik = (d.per.pendapatan || 0) + (d.per.layanan || 0) + (d.per.beban || 0) + (d.per.selisih || 0);
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Rekening Online</h1><p>Pembayaran online langsung tercatat masuk rekening yayasan, dipisah per pos. Kabag meminta tarik tunai per pos; Bendahara mencairkannya ke saldo tunai.</p></div>' +
        '<div class="aksi"><button class="btn dua" id="rkRekap">' + ikon('cetak', 'k') + ' Rekap PDF</button>' + (d.boleh.masukkan ? '<button class="btn dua" id="rkMasukH">' + ikon('bank', 'k') + ' Masukkan pembayaran lama</button>' : '') + (d.boleh.tarik ? '<button class="btn" id="rkMintaH">' + ikon('penarikan', 'k') + ' Minta tarik tunai</button>' : '') + '</div></div>' +
        '<div class="grid g4 mb">' + kpiKartu('Saldo rekening (buku)', rp(d.saldo_buku), 'Semua pos', 'bank') +
          kpiKartu('Milik yayasan', rp(milik), 'Pendapatan & biaya layanan bersih', 'pembayaran', 'biru') +
          kpiKartu('Dana titipan di rekening', rp(d.per.titipan || 0), 'Bukan pendapatan yayasan', 'tabungan') +
          kpiKartu('Tarik tunai menunggu', rp(d.tarik ? d.tarik.total : 0), (d.tarik ? d.tarik.jumlah : 0) + ' permintaan', 'penarikan', d.tarik && d.tarik.jumlah ? 'emas' : '') + '</div>' +
        '<div class="tab mb">' + tab.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="rkIsi"></div>';
      var el = $('#rkIsi', ctx.el);
      $('#rkRekap', ctx.el).addEventListener('click', Rekening.rekap);
      if ($('#rkMintaH', ctx.el)) $('#rkMintaH', ctx.el).addEventListener('click', Rekening.mintaTarik);
      if ($('#rkMasukH', ctx.el)) $('#rkMasukH', ctx.el).addEventListener('click', Rekening.masukkan);
      if (st.tab === 'belum') Rekening.tabBelum(el, d, h[1]);
      else if (st.tab === 'pencairan') Rekening.tabPencairan(el, h[1]);
      else if (st.tab === 'tarik') Rekening.tabTarik(el, d, h[1]);
      else if (st.tab === 'mutasi') Rekening.tabMutasi(el, d, st);
      else Rekening.tabRingkasan(el, d);
      ctx.el.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t && t.closest('.tab')) { st.tab = t.dataset.tab; Router.tampilkan({ diam: true }); } });
    });
  }
});
