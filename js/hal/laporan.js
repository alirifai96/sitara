/* SITARA — laporan.js: Laporan (F11) + ekspor Excel (.xlsx asli, tanpa pustaka luar) & PDF (dialog cetak). */

/* ---------- Ekspor .xlsx: zip "store" + SpreadsheetML minimal ---------- */
Ekspor.xlsx = function (nama, judul, kolom, rows) {
  var crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  var crc = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  var enc = new TextEncoder(), xe = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
  var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  var sel = function (ref, v, gaya) {
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (gaya ? ' s="' + gaya + '"' : ' s="2"') + '><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"' + (gaya ? ' s="' + gaya + '"' : '') + '><is><t xml:space="preserve">' + xe(v) + '</t></is></c>';
  };
  var baris = ['<row r="1">' + sel('A1', judul, 1) + '</row>', '<row r="3">' + kolom.map(function (k, i) { return sel(col(i) + '3', k[0], 1); }).join('') + '</row>'];
  rows.forEach(function (r, j) { var no = j + 4; baris.push('<row r="' + no + '">' + kolom.map(function (k, i) { var v = typeof k[1] === 'function' ? k[1](r) : r[k[1]]; return sel(col(i) + no, v); }).join('') + '</row>'); });
  var lebar = kolom.map(function (k, i) { var m = String(k[0]).length; rows.slice(0, 300).forEach(function (r) { var v = typeof k[1] === 'function' ? k[1](r) : r[k[1]]; m = Math.max(m, String(v == null ? '' : typeof v === 'number' ? v.toLocaleString('id-ID') : v).length); }); return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.min(60, m + 3) + '" customWidth="1"/>'; }).join('');
  var f = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="164" applyNumberFormat="1"/></cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + lebar + '</cols><sheetData>' + baris.join('') + '</sheetData><autoFilter ref="A3:' + col(kolom.length - 1) + (rows.length + 3) + '"/></worksheet>'
  };
  var bag = [], pusat = [], off = 0, u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
  Object.keys(f).forEach(function (nm) {
    var d = enc.encode(f[nm]), nb = enc.encode(nm), c = crc(d);
    var h = [].concat([0x50, 0x4B, 3, 4], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nb.length), u16(0));
    bag.push(new Uint8Array(h), nb, d);
    pusat.push(new Uint8Array([].concat([0x50, 0x4B, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(nb.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nb);
    off += h.length + nb.length + d.length;
  });
  var besar = pusat.reduce(function (a, x) { return a + x.length; }, 0);
  var akhir = new Uint8Array([].concat([0x50, 0x4B, 5, 6], u16(0), u16(0), u16(Object.keys(f).length), u16(Object.keys(f).length), u32(besar), u32(off), u16(0)));
  var blob = new Blob(bag.concat(pusat, [akhir]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama + '.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
};
/* ---------- Ekspor PDF: halaman cetak rapi → "Simpan sebagai PDF" ---------- */
Ekspor.pdf = function (judul, sub, kolom, rows, tambahan) {
  var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak / menyimpan PDF.', 'tunggu'); return; }
  var lb = (Sesi.boot && Sesi.boot.lembaga) || {}, fmt = function (v) { return typeof v === 'number' ? v.toLocaleString('id-ID') : esc(v == null ? '' : v); };
  w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(judul) + '</title><style>' +
    '@page{size:A4 ' + (kolom.length > 7 ? 'landscape' : 'portrait') + ';margin:14mm}body{font:11px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111}h1{font-size:16px;margin:0}' +
    '.kop{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #1B4332;padding-bottom:6px;margin-bottom:10px}.kop small{color:#555}table{width:100%;border-collapse:collapse}' +
    'th{background:#1B4332;color:#fff;text-align:left;padding:5px 6px;font-size:10px}td{padding:4px 6px;border-bottom:1px solid #ddd;vertical-align:top}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}' +
    'tr:nth-child(even) td{background:#F6F8F7}tfoot td{font-weight:700;border-top:2px solid #1B4332}.kaki{margin-top:10px;color:#666;font-size:10px}</style></head><body>' +
    '<div class="kop"><div><h1>' + esc(judul) + '</h1><small>' + esc(sub) + '</small></div><div style="text-align:right"><b>' + esc(lb.nama || 'SITARA') + '</b><br><small>' + esc(lb.sub || '') + '</small></div></div>' +
    (tambahan || '') + '<table><thead><tr>' + kolom.map(function (k) { return '<th class="' + (k[2] ? 'n' : '') + '">' + esc(k[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr>' + kolom.map(function (k) { var v = typeof k[1] === 'function' ? k[1](r) : r[k[1]]; return '<td class="' + (k[2] ? 'n' : '') + '">' + fmt(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>' +
    (kolom.some(function (k) { return k[2] === 'jumlah'; }) ? '<tfoot><tr>' + kolom.map(function (k, i) { return '<td class="' + (k[2] ? 'n' : '') + '">' + (k[2] === 'jumlah' ? rows.reduce(function (a, r) { return a + (Number(typeof k[1] === 'function' ? k[1](r) : r[k[1]]) || 0); }, 0).toLocaleString('id-ID') : i === 0 ? 'Jumlah' : '') + '</td>'; }).join('') + '</tr></tfoot>' : '') +
    '</table><div class="kaki">' + rows.length.toLocaleString('id-ID') + ' baris · dicetak ' + new Date().toLocaleString('id-ID') + ' oleh ' + esc((Sesi.boot && Sesi.boot.me && Sesi.boot.me.nama) || '') + '</div>' +
    '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
  w.document.close();
};

/* ---------- Definisi kolom per jenis laporan: [judul, kunci, angka?('jumlah'|1), lebarHp] ---------- */
var LAPORAN_KOLOM = {
  ringkasan: [['Bulan', function (r) { return periodeTeks(r.bulan); }], ['Unit', 'unit'], ['Ditagih', 'ditagih', 'jumlah'], ['Diterima', 'diterima', 'jumlah'], ['Tunggakan', 'sisa', 'jumlah'], ['Pelunasan %', 'persen', 1], ['Kuitansi', 'kuitansi', 'jumlah']],
  tunggakan: [['NIS', 'nis'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Kategori', 'kategori'], ['Jenis', 'jenis'], ['Periode', function (r) { return r.periode ? periodeTeks(r.periode) : ''; }], ['Jatuh tempo', 'jatuh_tempo'], ['Total', 'total', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Sisa', 'sisa', 'jumlah'], ['Status', 'status']],
  pembayaran: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Jenis', 'jenis'], ['Metode', 'metode'], ['Nominal', 'nominal', 'jumlah'], ['Petugas', 'petugas'], ['Status', 'status']],
  saldo: [['NIS', 'nis'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Kategori', 'kategori'], ['Uang saku', 'saku', 'jumlah'], ['Tabungan', 'tabungan', 'jumlah'], ['Ditahan', 'ditahan', 'jumlah'], ['Jumlah', 'jumlah', 'jumlah'], ['Status', 'status']],
  penarikan: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Nama', 'nama'], ['Unit', 'unit'], ['Dari', 'sumber'], ['Alasan', 'alasan'], ['Nominal', 'nominal', 'jumlah'], ['Dicairkan', 'dicairkan'], ['Status', function (r) { return (Tarik.LBL[r.status] || [r.status])[0]; }]],
  bukukas: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Jenis', 'jenis'], ['Keterangan', 'keterangan'], ['Unit', 'unit'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah'], ['Saldo', 'saldo', 1], ['Oleh', 'oleh']]
};

Router.daftar('laporan', {
  judul: 'Laporan',
  muat: function (q) { return [['laporan.data', { jenis: 'ringkasan' }]]; },
  render: function (ctx) {
    var st = ctx.st, hari = hariIni();
    st.jenis = st.jenis || 'ringkasan'; st.dari = st.dari || hari.slice(0, 5) + '01-01'; st.sampai = st.sampai || hari;
    if (st.jenis === 'tunggakan' || st.jenis === 'saldo') { /* tidak bergantung tanggal */ }
    return Q('laporan.data', { jenis: st.jenis, dari: st.dari, sampai: st.sampai }).then(function (d) {
      if (ctx.basi()) return;
      st.jenis = d.jenis;
      var kol = LAPORAN_KOLOM[d.jenis], rows = d.rows, pakaiTgl = ['tunggakan', 'saldo'].indexOf(d.jenis) < 0;
      var nilai = function (r, k) { return typeof k[1] === 'function' ? k[1](r) : r[k[1]]; };
      var uniq = function (key) { var m = {}; rows.forEach(function (r) { if (r[key]) m[r[key]] = 1; }); return Object.keys(m).sort(); };
      var units = uniq('unit'), kelas = uniq('kelas'), status = uniq('status');
      var judul = (d.daftar.filter(function (x) { return x.id === d.jenis; })[0] || {}).label || 'Laporan';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Laporan</h1><p>Cari, saring, urutkan, lalu unduh sebagai Excel atau PDF.</p></div><div class="aksi"><button class="btn dua" id="lpXls">' + ikon('unduh', 'k') + ' Excel</button><button class="btn dua" id="lpPdf">' + ikon('cetak', 'k') + ' PDF</button></div></div>' +
        '<div class="chips mb lp-jenis">' + d.daftar.map(function (x) { return '<button class="chip ' + (x.id === d.jenis ? 'aktif' : '') + '" data-j="' + x.id + '">' + esc(x.label) + '</button>'; }).join('') + '</div>' +
        (d.jenis === 'ringkasan' ? '<div class="kartu mb"><div class="kartu-kepala"><h3>Ditagih vs diterima per bulan</h3><div class="kanan"><span class="pil garis">Rp</span></div></div><div style="padding:8px 16px" id="lpGrafik"></div></div>' : '') +
        '<div class="kartu"><div class="saring lp-saring">' +
          (pakaiTgl ? '<label class="lp-tgl"><span>Dari</span><input class="in" type="date" id="lpDari" value="' + esc(d.dari) + '"></label><label class="lp-tgl"><span>Sampai</span><input class="in" type="date" id="lpSampai" value="' + esc(d.sampai) + '"></label>' : '') +
          '<div class="input-ik cari">' + ikon('cari') + '<input class="in" id="lpCari" placeholder="Cari…"></div>' +
          (units.length > 1 ? '<select class="in" id="lpUnit">' + UI.pilihan(units, '', 'Semua unit') + '</select>' : '') +
          (kelas.length > 1 ? '<select class="in" id="lpKelas">' + UI.pilihan(kelas, '', 'Semua kelas') + '</select>' : '') +
          (status.length > 1 ? '<select class="in" id="lpStatus">' + UI.pilihan(status.map(function (s) { return { v: s, l: (window.Tarik && Tarik.LBL[s] ? Tarik.LBL[s][0] : s) }; }), '', 'Semua status') + '</select>' : '') +
        '</div><div class="lp-ringkas" id="lpRingkas"></div><div id="lpTbl"></div></div>';
      var t = new Tabel({ el: $('#lpTbl', ctx.el), per: 25, cari: Object.keys(rows[0] || {}), kosong: 'Tidak ada data pada rentang ini',
        kartu: function (r) { var j = kol.filter(function (k) { return k[2] === 'jumlah'; }); return UI.itemHp({ judul: String(nilai(r, kol[d.jenis === 'ringkasan' ? 0 : kol[0][0] === 'NIS' || kol[0][0] === 'Waktu' ? 2 : 0]) || ''), sub: kol.filter(function (k) { return !k[2]; }).slice(0, 4).map(function (k) { return nilai(r, k); }).filter(Boolean).join(' · '), kanan: j.length ? rp(nilai(r, j[j.length > 2 ? 2 : 0]) || 0) : '' }); },
        kolom: kol.map(function (k) { return { judul: k[0], n: !!k[2], urut: typeof k[1] === 'string' ? k[1] : null, isi: function (r) { var v = nilai(r, k); return k[2] && k[1] !== 'persen' && k[1] !== 'kuitansi' ? rp(v || 0) : k[1] === 'persen' ? (v || 0) + '%' : esc(v == null ? '' : v); } }; }) });
      var ringkas = function () {
        var rs = t.saringan(), j = kol.filter(function (k) { return k[2] === 'jumlah' && k[1] !== 'kuitansi'; });
        $('#lpRingkas', ctx.el).innerHTML = '<span><b>' + rs.length.toLocaleString('id-ID') + '</b> baris</span>' + j.map(function (k) { return '<span>' + esc(k[0]) + ' <b>' + rp(rs.reduce(function (a, r) { return a + (Number(nilai(r, k)) || 0); }, 0)) + '</b></span>'; }).join('');
      };
      var g0 = t.gambar; t.gambar = function () { g0.call(t); ringkas(); };
      t.pasangCari($('#lpCari', ctx.el));
      [['#lpUnit', 'unit'], ['#lpKelas', 'kelas'], ['#lpStatus', 'status']].forEach(function (x) { var s = $(x[0], ctx.el); if (s) t.pasangSaring(s, x[1]); });
      t.isi(rows);
      if (d.jenis === 'ringkasan') {
        var per = {}; rows.forEach(function (r) { per[r.bulan] = per[r.bulan] || { l: (BULAN[Number(r.bulan.slice(5, 7)) - 1] || r.bulan) + ' ' + r.bulan.slice(2, 4), a: 0, b: 0 }; per[r.bulan].a += r.ditagih; per[r.bulan].b += r.diterima; });
        var data = Object.keys(per).sort().map(function (k) { return per[k]; });
        $('#lpGrafik', ctx.el).innerHTML = data.length ? '<div class="lp-legenda"><span><i style="background:#94A3B8"></i>Ditagih</span><span><i style="background:#1B4332"></i>Diterima</span></div><div class="lp-grafik">' + Grafik.batang(data, { seri: [{ k: 'a', w: '#94A3B8', l: 'Ditagih' }, { k: 'b', w: '#1B4332', l: 'Diterima' }] }) + '</div>' : UI.kosong('Belum ada data', '', 'laporan');
      }
      var namaBerkas = function () { return 'laporan-' + d.jenis + '-' + (pakaiTgl ? d.dari + '_' + d.sampai : hari); };
      var sub = function () { return (pakaiTgl ? 'Periode ' + tgl(d.dari) + ' – ' + tgl(d.sampai) : 'Per ' + tgl(hari)) + [['#lpUnit', 'Unit'], ['#lpKelas', 'Kelas'], ['#lpStatus', 'Status']].map(function (x) { var s = $(x[0], ctx.el); return s && s.value ? ' · ' + x[1] + ' ' + s.value : ''; }).join(''); };
      $('#lpXls', ctx.el).addEventListener('click', function () { Ekspor.xlsx(namaBerkas(), judul + ' — ' + sub(), kol, t.saringan()); });
      $('#lpPdf', ctx.el).addEventListener('click', function () { Ekspor.pdf(judul, sub(), kol, t.saringan()); });
      ctx.el.addEventListener('click', function (e) { var c = e.target.closest('[data-j]'); if (c) { st.jenis = c.dataset.j; Router.tampilkan({ diam: true }); } });
      ['#lpDari', '#lpSampai'].forEach(function (id) { var i = $(id, ctx.el); if (i) i.addEventListener('change', function () { st.dari = $('#lpDari', ctx.el).value; st.sampai = $('#lpSampai', ctx.el).value; Router.tampilkan({ diam: true }); }); });
    });
  }
});
