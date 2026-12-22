/* SITARA — lap-ekspor.js (v1.9.0): unduhan laporan resmi.
 * Ekspor.xlsx  → .xlsx asli tanpa pustaka luar: kop 3 baris, header hijau, garis tabel, angka #,##0, baris jumlah, beberapa blok tabel per lembar.
 * Ekspor.dokumen → halaman cetak A4 berkop (logo, nama, alamat, garis ganda) + blok tanda tangan → "Simpan sebagai PDF".
 * Ekspor.pdf   → tabel biasa di atas Ekspor.dokumen.
 */
var Ekspor = window.Ekspor || {};

/** Kop & penanda tangan dari laporan.data (server) atau boot. */
Ekspor.kop = function (kop) {
  var lb = (Sesi.boot && Sesi.boot.lembaga) || {};
  kop = kop || {};
  return { nama: kop.nama || lb.nama || 'Pondok Pesantren An-Nur', sub: kop.sub || lb.sub || '', alamat: kop.alamat || '', kontak: kop.kontak || '', kota: kop.kota || lb.sub || '',
    ttd: kop.ttd || [{ jabatan: 'Mengetahui, Pengasuh', nama: '' }, { jabatan: 'Kepala Bagian Keuangan', nama: '' }] };
};

/** Baris yang ikut dijumlahkan: transaksi dibatalkan/ditolak tidak dihitung. */
Ekspor.dihitung = function (r) { return !r || ['Dibatalkan', 'Ditolak', 'batal', 'ditolak'].indexOf(r.status) < 0; };

/* ---------------- Excel ---------------- */
/**
 * Ekspor.xlsx(namaBerkas, blok, opsi)
 *  blok: [{ judul?, kolom: [[judul, kunci|fn, angka?('jumlah'|1)]], rows, jumlah?: bool }]  (atau kolom & rows langsung, gaya lama)
 *  opsi: { judul, sub, kop }
 */
Ekspor.xlsx = function (nama, blok, opsi, rowsLama) {
  if (typeof blok === 'string') { blok = [{ kolom: opsi, rows: rowsLama }]; opsi = { judul: arguments[1] }; }   // gaya lama (nama, judul, kolom, rows)
  opsi = opsi || {}; var kop = Ekspor.kop(opsi.kop);
  var crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  var crc = function (b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  var enc = new TextEncoder(), xe = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); };
  var col = function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  /* gaya: 0 biasa · 1 judul lembaga · 2 judul laporan · 3 sub (abu miring) · 4 header · 5 teks bergaris · 6 angka bergaris · 7 jumlah label · 8 jumlah angka · 9 judul blok · 10 persen bergaris */
  var sel = function (ref, v, g) {
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + (g == null ? 6 : g) + '"><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr" s="' + (g == null ? 5 : g) + '"><is><t xml:space="preserve">' + xe(v) + '</t></is></c>';
  };
  var maksKol = Math.max.apply(null, blok.map(function (b) { return b.kolom.length; }).concat([3]));
  var baris = [], gabung = [], r = 1, lebar = [], filterRef = '', bekuDi = 0;
  var tulis = function (sels) { baris.push('<row r="' + r + '">' + sels.join('') + '</row>'); r++; };
  tulis([sel('A1', kop.nama + (kop.sub ? ' ' + kop.sub : ''), 1)]); gabung.push('A1:' + col(maksKol - 1) + '1');
  tulis([sel('A2', opsi.judul || 'Laporan', 2)]); gabung.push('A2:' + col(maksKol - 1) + '2');
  tulis([sel('A3', (opsi.sub || '') + (opsi.sub ? ' · ' : '') + 'Dicetak ' + new Date().toLocaleString('id-ID'), 3)]); gabung.push('A3:' + col(maksKol - 1) + '3');
  r++;
  blok.forEach(function (b, bi) {
    var nilai = function (row, k) { return typeof k[1] === 'function' ? k[1](row) : row[k[1]]; };
    if (b.judul) { tulis([sel('A' + r, b.judul, 9)]); }
    var hr = r; tulis(b.kolom.map(function (k, i) { return sel(col(i) + r, k[0], 4); }));
    if (bi === 0) bekuDi = hr;
    b.rows.forEach(function (row) { tulis(b.kolom.map(function (k, i) { var v = nilai(row, k); return sel(col(i) + r, v, typeof v === 'number' ? (k[2] === 'persen' ? 10 : 6) : 5); })); });
    if (bi === 0 && b.rows.length) filterRef = 'A' + hr + ':' + col(b.kolom.length - 1) + (r - 1);
    if (b.jumlah !== false && b.kolom.some(function (k) { return k[2] === 'jumlah'; })) {
      tulis(b.kolom.map(function (k, i) { return k[2] === 'jumlah' ? sel(col(i) + r, b.rows.filter(Ekspor.dihitung).reduce(function (a, row) { return a + (Number(nilai(row, k)) || 0); }, 0), 8) : sel(col(i) + r, i === 0 ? (b.rows.some(function (x) { return !Ekspor.dihitung(x); }) ? 'Jumlah (tanpa yang dibatalkan)' : 'Jumlah') : '', 7); }));
    }
    b.kolom.forEach(function (k, i) { var m = String(k[0]).length; b.rows.slice(0, 400).forEach(function (row) { var v = nilai(row, k); m = Math.max(m, String(v == null ? '' : typeof v === 'number' ? v.toLocaleString('id-ID') : v).length); }); lebar[i] = Math.max(lebar[i] || 8, Math.min(48, m + 3)); });
    r++;
  });
  var cols = lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('');
  var garis = '<border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right><top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FFD1D5DB"/></bottom><diagonal/></border>';
  var gaya = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="0&quot;%&quot;"/></numFmts>' +
    '<fonts count="6"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="13"/><color rgb="FF1B4332"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF6B7280"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B4332"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F3EE"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + garis + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="11"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>' +
    '<xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="164" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var f = {
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Laporan" sheetId="1" r:id="rId1"/></sheets>' + (filterRef ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Laporan!$' + filterRef.replace(/([A-Z]+)(\d+)/g, '$1$$$2').replace(':', ':$') + '</definedName></definedNames>' : '') + '</workbook>',
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': gaya,
    'xl/worksheets/sheet1.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" showGridLines="0">' + (bekuDi ? '<pane ySplit="' + bekuDi + '" topLeftCell="A' + (bekuDi + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + cols + '</cols><sheetData>' + baris.join('') + '</sheetData>' +
      (blok.length === 1 && filterRef ? '<autoFilter ref="' + filterRef + '"/>' : '') + '<mergeCells count="' + gabung.length + '">' + gabung.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>' +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (maksKol > 7 ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/></worksheet>'
  };
  if (!filterRef || blok.length !== 1) f['xl/workbook.xml'] = f['xl/workbook.xml'].replace(/<definedNames>.*<\/definedNames>/, '');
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
  Ekspor._terakhirXlsx = blob;
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama + '.xlsx'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
};

/* ---------------- PDF (dokumen cetak berkop) ---------------- */
Ekspor.CSS_CETAK = '@page{margin:12mm 12mm 14mm}*{box-sizing:border-box}body{margin:0;font:10.5px/1.45 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;color:#111827;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
  '.kop{display:grid;grid-template-columns:58px 1fr 58px;align-items:center;gap:12px;padding-bottom:8px;border-bottom:3px double #1B4332}.kop img{width:56px;height:56px;object-fit:contain}.kop .tg{text-align:center}.kop h1{margin:0;font-size:17px;letter-spacing:.02em;color:#1B4332;text-transform:uppercase}.kop .s{font-size:12px;font-weight:600}.kop small{display:block;color:#4B5563;font-size:10px}' +
  '.judul{text-align:center;margin:14px 0 4px}.judul h2{margin:0;font-size:14px;text-transform:uppercase;letter-spacing:.04em}.judul p{margin:3px 0 0;color:#4B5563}' +
  '.meta{display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center;margin:6px 0 12px;font-size:10px;color:#374151}.meta b{color:#111827}' +
  '.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 12px}.kpi div{border:1px solid #D1D5DB;border-radius:6px;padding:7px 9px}.kpi small{display:block;color:#6B7280;font-size:9px;text-transform:uppercase;letter-spacing:.05em}.kpi b{font-size:13px;font-variant-numeric:tabular-nums}.kpi em{display:block;font-style:normal;font-size:9px;color:#6B7280}' +
  'table{width:100%;border-collapse:collapse;margin-bottom:10px}thead{display:table-header-group}tr{page-break-inside:avoid}th{background:#1B4332;color:#fff;text-align:left;padding:5px 6px;font-size:9.5px;font-weight:600;border:1px solid #1B4332}td{padding:4px 6px;border:1px solid #E5E7EB;vertical-align:top}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
  'tbody tr:nth-child(even) td{background:#F8FAF9}tfoot td{font-weight:700;background:#E8F3EE;border-top:2px solid #1B4332}tr.grup td{background:#EEF2F0;font-weight:700;color:#1B4332}' +
  'h3{font-size:12px;margin:14px 0 6px;padding-bottom:3px;border-bottom:1px solid #1B4332;color:#1B4332;text-transform:uppercase;letter-spacing:.04em;page-break-after:avoid}.bag{page-break-inside:avoid}.dua{display:grid;grid-template-columns:1fr 1fr;gap:14px}' +
  '.grafik{width:100%;height:auto}.grafik text{font-size:10px;fill:#6B7280}.grafik .garis-grid{stroke:#EEF0F2}.grafik .sumbu{stroke:#D1D5DB}.batang-h{display:flex;flex-direction:column;gap:7px}.batang-h .baris{display:flex;justify-content:space-between;gap:6px}.batang-h .bar{height:7px;border-radius:9px;background:#F1F5F9;overflow:hidden;margin-top:3px}.batang-h .bar>i{display:block;height:100%;border-radius:9px}' +
  '.mx{display:inline-block;min-width:16px;text-align:center;border-radius:3px;font-weight:700;font-size:9px;padding:1px 2px}.mx.L{background:#DCFCE7;color:#166534}.mx.S{background:#FEF3C7;color:#92400E}.mx.B{background:#FEE2E2;color:#991B1B}.mx.N{color:#9CA3AF}td.mxc{text-align:center;padding:3px 2px}' +
  '.legenda{display:flex;gap:12px;font-size:9.5px;color:#4B5563;margin:0 0 6px}.cat{font-size:9.5px;color:#4B5563;margin:4px 0}' +
  '.ttd{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:22px;page-break-inside:avoid;text-align:center}.ttd .tg{margin-bottom:58px}.ttd b{display:inline-block;min-width:170px;border-bottom:1px solid #111;padding-bottom:1px}.ttd small{display:block;color:#6B7280}' +
  '.kaki{margin-top:14px;padding-top:5px;border-top:1px solid #E5E7EB;color:#6B7280;font-size:9px;display:flex;justify-content:space-between}' +
  '.alat{position:fixed;top:10px;right:10px;display:flex;gap:6px}.alat button{font:600 12px system-ui;padding:8px 14px;border-radius:8px;border:1px solid #1B4332;background:#1B4332;color:#fff;cursor:pointer}.alat button.dua{background:#fff;color:#1B4332}@media print{.alat{display:none}}';

/**
 * Ekspor.dokumen({ judul, sub, meta: [[label, nilai]], isi (html), orientasi: 'portrait'|'landscape', kop, ttd: true, tanggalTtd })
 * Membuka jendela cetak berkop. Pengguna memilih "Simpan sebagai PDF".
 */
Ekspor.dokumen = function (o) {
  var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak atau menyimpan PDF.', 'tunggu'); return null; }
  w.document.write('<!doctype html><meta charset="utf-8"><title>Menyiapkan…</title><p style="font:14px system-ui;padding:24px;color:#1B4332">Menyiapkan dokumen…</p>');
  Ekspor.logo().then(function (logo) { Ekspor._tulis(w, o, logo); });
  return w;
};
/** Logo sebagai data URL (jendela cetak tidak selalu memuat gambar dari alamat situs). */
Ekspor.logo = function () {
  if (Ekspor._logo) return Ekspor._logo;
  Ekspor._logo = fetch('img/logo-ikon.png').then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = function () { ok(''); }; fr.readAsDataURL(b); }); }).catch(function () { Ekspor._logo = null; return ''; });
  return Ekspor._logo;
};
Ekspor._tulis = function (w, o, logo) {
  var kop = Ekspor.kop(o.kop), nm = (Sesi.boot && Sesi.boot.me && Sesi.boot.me.nama) || '';
  var tglTtd = o.tanggalTtd || new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  var html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(o.judul) + ' — ' + esc(kop.nama) + '</title><style>@page{size:A4 ' + (o.orientasi || 'portrait') + '}' + Ekspor.CSS_CETAK + '</style></head><body>' +
    '<div class="alat"><button onclick="window.print()">Cetak / Simpan PDF</button><button class="dua" onclick="window.close()">Tutup</button></div>' +
    '<div class="kop">' + (logo ? '<img src="' + logo + '" alt="">' : '<span></span>') + '<div class="tg"><h1>' + esc(kop.nama) + '</h1>' + (kop.sub ? '<div class="s">' + esc(kop.sub) + '</div>' : '') + (kop.alamat ? '<small>' + esc(kop.alamat) + '</small>' : '') + (kop.kontak ? '<small>' + esc(kop.kontak) + '</small>' : '') + '</div><span></span></div>' +
    '<div class="judul"><h2>' + esc(o.judul) + '</h2>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '</div>' +
    (o.meta && o.meta.length ? '<div class="meta">' + o.meta.map(function (m) { return '<span>' + esc(m[0]) + ': <b>' + esc(m[1]) + '</b></span>'; }).join('') + '</div>' : '') +
    o.isi +
    (o.ttd === false ? '' : '<div class="ttd">' + kop.ttd.map(function (t, i) { return '<div><div class="tg">' + (i === kop.ttd.length - 1 ? esc(kop.kota ? kop.kota + ', ' : '') + tglTtd + '<br>' : '<br>') + esc(t.jabatan) + '</div><b>' + (t.nama ? esc(t.nama) : '&nbsp;') + '</b></div>'; }).join('') + '</div>') +
    '<div class="kaki"><span>SITARA · ' + esc(kop.nama) + '</span><span>Dicetak ' + esc(new Date().toLocaleString('id-ID')) + (nm ? ' oleh ' + esc(nm) : '') + '</span></div>' +
    '<script>window.onload=function(){setTimeout(function(){window.print()},450)}<\/script></body></html>';
  w.document.open(); w.document.write(html); w.document.close();
};
setTimeout(function () { if (window.fetch) Ekspor.logo(); }, 4000);

/** Tabel HTML untuk dokumen cetak. kolom: [judul, kunci|fn, angka?('jumlah'|1|'persen')]. opsi.grup: fn(row) → teks baris grup. */
Ekspor.tabelHtml = function (kolom, rows, opsi) {
  opsi = opsi || {};
  var nilai = function (r, k) { return typeof k[1] === 'function' ? k[1](r) : r[k[1]]; };
  var fmt = function (v, k) { return typeof v === 'number' ? (k[2] === 'persen' ? v + '%' : v.toLocaleString('id-ID')) : esc(v == null ? '' : v); };
  var g0 = null, body = '';
  rows.forEach(function (r) {
    if (opsi.grup) { var g = opsi.grup(r); if (g !== g0) { g0 = g; body += '<tr class="grup"><td colspan="' + kolom.length + '">' + esc(g) + '</td></tr>'; } }
    body += '<tr>' + kolom.map(function (k) { var v = nilai(r, k); return '<td class="' + (k[2] ? 'n' : '') + (k[3] ? ' ' + k[3] : '') + '">' + (k[4] ? k[4](r) : fmt(v, k)) + '</td>'; }).join('') + '</tr>';
  });
  if (!rows.length) body = '<tr><td colspan="' + kolom.length + '" style="text-align:center;color:#6B7280;padding:14px">Tidak ada data</td></tr>';
  var adaJ = opsi.jumlah !== false && kolom.some(function (k) { return k[2] === 'jumlah'; });
  return '<table><thead><tr>' + kolom.map(function (k) { return '<th class="' + (k[2] ? 'n' : '') + '">' + esc(k[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody>' +
    (adaJ ? '<tfoot><tr>' + kolom.map(function (k, i) { return '<td class="' + (k[2] ? 'n' : '') + '">' + (k[2] === 'jumlah' ? rows.filter(Ekspor.dihitung).reduce(function (a, r) { return a + (Number(nilai(r, k)) || 0); }, 0).toLocaleString('id-ID') : i === 0 ? (rows.some(function (r) { return !Ekspor.dihitung(r); }) ? 'Jumlah (tanpa yang dibatalkan)' : 'Jumlah') : '') + '</td>'; }).join('') + '</tr></tfoot>' : '') + '</table>';
};

/** Ekspor.pdf(judul, sub, kolom, rows, opsi{ kop, meta, kpi:[[label,nilai,ket]], orientasi, sebelum }) */
Ekspor.pdf = function (judul, sub, kolom, rows, opsi) {
  opsi = opsi || {};
  var kpi = opsi.kpi && opsi.kpi.length ? '<div class="kpi">' + opsi.kpi.slice(0, 4).map(function (k) { return '<div><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b>' + (k[2] ? '<em>' + esc(k[2]) + '</em>' : '') + '</div>'; }).join('') + '</div>' : '';
  return Ekspor.dokumen({ judul: judul, sub: sub, meta: (opsi.meta || []).concat([['Jumlah baris', rows.length.toLocaleString('id-ID')]]), kop: opsi.kop, orientasi: opsi.orientasi || (kolom.length > 7 ? 'landscape' : 'portrait'),
    isi: kpi + (opsi.sebelum || '') + Ekspor.tabelHtml(kolom, rows, opsi) });
};
