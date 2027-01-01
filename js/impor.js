/* SITARA — impor.js (v2.0.73): impor santri, wali & kamar dari Excel (.xlsx / .csv / tempel). Tanpa pustaka luar.
 * Alur: unduh templat → isi → pilih berkas → Periksa (pratinjau di server, tidak menulis) → Simpan. */
var Impor = {
  KOLOM: [['nis', 'NIS', 'wajib'], ['nisn', 'NISN'], ['nama', 'Nama', 'wajib'], ['jk', 'L/P', 'wajib'], ['unit', 'Unit', 'wajib'], ['kelas', 'Kelas'], ['kamar', 'Kamar'], ['asrama', 'Asrama'],
    ['kategori', 'Status tinggal'], ['madin', 'Ikut Madin'], ['status', 'Status'], ['wali_nama', 'Nama Wali'], ['wali_wa', 'No WA Wali'], ['wali_email', 'Email Wali']],
  ALIAS: { nis: ['nis', 'nim', 'nisnim', 'nimnis', 'nomorinduk', 'noinduk'], nisn: ['nisn'], nama: ['nama', 'namasantri', 'namalengkap', 'namamahasiswa'], jk: ['lp', 'jk', 'jeniskelamin', 'kelamin', 'gender'],
    unit: ['unit', 'jenjang', 'lembaga', 'sekolah'], kelas: ['kelas', 'rombel', 'semester'], kamar: ['kamar', 'namakamar'], asrama: ['asrama', 'gedung', 'komplek'], kategori: ['statustinggal', 'kategori', 'tinggal', 'mukim'],
    madin: ['ikutmadin', 'madin'], status: ['status', 'statussantri'], wali_nama: ['namawali', 'wali', 'namaorangtua', 'orangtua', 'namaortu'], wali_wa: ['nowawali', 'wawali', 'nohpwali', 'hpwali', 'nowa', 'nohp', 'whatsappwali', 'nomorwa', 'nomorwawali', 'wa'],
    wali_email: ['emailwali', 'email'] },

  /* ---------- Templat .xlsx: judul wajib hijau tua (*), opsional hijau muda, baris contoh kuning, pilihan drop-down ---------- */
  PETUNJUK: {
    nis: ['Nomor induk santri/mahasiswa, unik. Dipakai sebagai kunci: impor ulang dengan NIS sama memperbarui data.', '2025001'],
    nisn: ['Nomor Induk Siswa Nasional (10 angka). Boleh kosong.', '0081234567'],
    nama: ['Nama lengkap santri.', 'Ahmad Fauzi'],
    jk: ['L = laki-laki, P = perempuan. Pilih dari daftar.', 'L'],
    unit: ['Unit/jenjang sesuai Pengaturan → Daftar unit. Pilih dari daftar.', '{u1}'],
    kelas: ['Nama kelas atau rombel.', 'VII-A'],
    kamar: ['Nama kamar asrama. Kosongkan bila tidak mukim.', 'Kamar 1'],
    asrama: ['Nama asrama/gedung, untuk membedakan kamar bernama sama.', 'Putra'],
    kategori: ['MUKIM atau NONMUKIM. Kosong = MUKIM bila Kamar diisi, selain itu NONMUKIM.', 'MUKIM'],
    madin: ['ya / tidak. Kosong = tidak.', 'ya'],
    status: ['aktif / lulus / keluar / nonaktif. Kosong = aktif.', 'aktif'],
    wali_nama: ['Nama ayah/ibu/wali. Kakak-beradik: tulis wali yang sama.', 'Bpk. Hasan'],
    wali_wa: ['Nomor WhatsApp wali, dipakai masuk Portal Wali (PIN awal = 4 angka terakhir). Kakak-beradik dengan nomor sama = satu akun wali.', '081211112222'],
    wali_email: ['Email wali. Boleh kosong.', 'hasan@gmail.com']
  },
  templat: function () {
    var unit = (Sesi.boot && Sesi.boot.unit) || ['SMP', 'MA'], K = Impor.KOLOM, n = K.length;
    var u1 = unit.filter(function (u) { return /^(SMP|MTS)/.test(u); })[0] || unit.filter(function (u) { return u !== 'RA' && u !== 'MADIN'; })[0] || unit[0] || 'SMP';
    var u2 = unit.filter(function (u) { return /^(MA|SMA|SMK)$/.test(u) && u !== u1; })[0] || u1;   // contoh memakai unit sekolah yang lazim, bukan RA
    var lembaga = (Sesi.boot && Sesi.boot.lembaga && Sesi.boot.lembaga.nama) || '';
    var W = 2, O = 3, D = 4, C = 5;   // gaya: judul wajib, judul opsional, data, contoh
    var kepala = K.map(function (k) { return { v: k[1] + (k[2] ? ' *' : ''), s: k[2] ? W : O }; });
    var contoh = [['2025001', '0081234567', 'Ahmad Fauzi', 'L', u1, 'VII-A', 'Kamar 1', 'Putra', 'MUKIM', 'ya', 'aktif', 'Bpk. Hasan', '081211112222', 'hasan@gmail.com'],
      ['2025002', '', 'Aisyah Fauzi', 'P', u2, 'X-1', 'Kamar 3', 'Putri', 'MUKIM', 'tidak', 'aktif', 'Bpk. Hasan', '081211112222', ''],
      ['2025003', '', 'Budi Santoso', 'L', u1, 'VIII-B', '', '', 'NONMUKIM', 'tidak', 'aktif', 'Ibu Sri', '085733334444', '']].map(function (r) { return r.map(function (v) { return { v: v, s: C }; }); });
    var kosong = []; for (var i = 0; i < 300; i++) { var r = []; for (var x = 0; x < n; x++) r.push({ v: '', s: D }); kosong.push(r); }
    var baris = [
      [{ v: 'TEMPLAT IMPOR DATA SANTRI · SITARA' + (lembaga ? ' · ' + lembaga : ''), s: 1 }],
      [{ v: 'Wajib diisi *', s: 6 }, { v: '', s: 6 }, { v: 'Boleh kosong', s: 7 }, { v: '', s: 7 }, { v: 'Baris kuning = contoh, HAPUS sebelum impor. Isi mulai baris 4. Petunjuk tiap kolom ada di lembar Petunjuk.', s: 8 }],
      kepala
    ].concat(contoh, kosong);
    var akhir = baris.length, sq = function (k) { var x = K.map(function (c) { return c[0]; }).indexOf(k); return Impor.kolHuruf(x) + '4:' + Impor.kolHuruf(x) + akhir; };
    var daftar = [[sq('jk'), 'L,P'], [sq('unit'), unit.join(',')], [sq('kategori'), 'MUKIM,NONMUKIM'], [sq('madin'), 'ya,tidak'], [sq('status'), 'aktif,lulus,keluar,nonaktif']];
    var pet = [[{ v: 'PETUNJUK PENGISIAN', s: 1 }], [{ v: '1. Isi lembar Santri mulai baris 4, satu baris per santri. Hapus 3 baris contoh (kuning).', s: 11 }],
      [{ v: '2. Judul hijau tua bertanda * wajib diisi: NIS, Nama, L/P, Unit. Judul hijau muda boleh kosong.', s: 11 }],
      [{ v: '3. Di SITARA: Data Santri → Impor Excel → pilih berkas ini → Periksa berkas → Simpan. Baris yang salah ditampilkan beserta alasannya.', s: 11 }],
      [{ v: '4. Impor ulang aman: santri dengan NIS sama diperbarui, tidak dobel. Saldo, tagihan, PIN, dan kartu tidak berubah.', s: 11 }], [{ v: '', s: 0 }],
      [{ v: 'Kolom', s: W }, { v: 'Wajib', s: W }, { v: 'Cara mengisi', s: W }, { v: 'Contoh', s: W }]].concat(K.map(function (k) {
        var pt = Impor.PETUNJUK[k[0]] || ['', ''];
        return [{ v: k[1], s: k[2] ? 9 : 10 }, { v: k[2] ? 'Wajib' : 'Tidak', s: k[2] ? 9 : 10 }, { v: k[0] === 'unit' ? pt[0] + ' Pilihan: ' + unit.join(', ') + '.' : pt[0], s: 12 }, { v: String(pt[1]).replace('{u1}', u1), s: 12 }];
      }));
    Impor.tulisXlsx('Templat Impor Santri SITARA.xlsx', [
      { nama: 'Santri', rows: baris, lebar: [12, 14, 26, 7, 10, 11, 12, 12, 15, 12, 11, 20, 17, 24], beku: 3, gabung: ['A1:N1', 'A2:B2', 'C2:D2', 'E2:N2'], tinggi: { 1: 26, 2: 22, 3: 30 }, daftar: daftar, kolGaya: D },
      { nama: 'Petunjuk', rows: pet, lebar: [18, 9, 80, 18], gabung: ['A1:D1', 'A2:D2', 'A3:D3', 'A4:D4', 'A5:D5'], tinggi: { 1: 26, 7: 22 } }]);
  },
  kolHuruf: function (i) { var s = ''; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; },
  tulisXlsx: function (namaBerkas, lembar) {
    var enc = new TextEncoder(), xe = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
    var col = Impor.kolHuruf;
    var sheet = function (l) {
      var sel = function (c, ref) { if (typeof c !== 'object' || c === null) c = { v: c, s: 0 }; return c.v === '' || c.v == null ? '<c r="' + ref + '" s="' + (c.s || 0) + '"/>' : '<c r="' + ref + '" t="inlineStr" s="' + (c.s || 0) + '"><is><t xml:space="preserve">' + xe(c.v) + '</t></is></c>'; };
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">' +
        (l.beku ? '<pane ySplit="' + l.beku + '" topLeftCell="A' + (l.beku + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/>' +
        '<cols>' + l.lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '"' + (l.kolGaya ? ' style="' + l.kolGaya + '"' : '') + ' customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
        l.rows.map(function (r, y) { var t = (l.tinggi || {})[y + 1]; return '<row r="' + (y + 1) + '"' + (t ? ' ht="' + t + '" customHeight="1"' : '') + '>' + r.map(function (c, x) { return sel(c, col(x) + (y + 1)); }).join('') + '</row>'; }).join('') + '</sheetData>' +
        (l.gabung && l.gabung.length ? '<mergeCells count="' + l.gabung.length + '">' + l.gabung.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>' : '') +
        (l.daftar && l.daftar.length ? '<dataValidations count="' + l.daftar.length + '">' + l.daftar.map(function (d) { return '<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Isian tidak dikenal" error="Pilih dari daftar: ' + xe(d[1].replace(/,/g, ', ')) + '" sqref="' + d[0] + '"><formula1>"' + xe(d[1]) + '"</formula1></dataValidation>'; }).join('') + '</dataValidations>' : '') +
        '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    };
    var gs = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="6"><font><sz val="11"/><color rgb="FF111827"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF1B4332"/><name val="Calibri"/></font>' +
        '<font><b/><sz val="14"/><color rgb="FF1B4332"/><name val="Calibri"/></font><font><i/><sz val="11"/><color rgb="FF6B7280"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF4B5563"/><name val="Calibri"/></font></fonts>' +
      '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B4332"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD8EBDF"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF6D6"/></patternFill></fill></fills>' +
      '<borders count="2"><border/><border><left style="thin"><color rgb="FFC9D3CC"/></left><right style="thin"><color rgb="FFC9D3CC"/></right><top style="thin"><color rgb="FFC9D3CC"/></top><bottom style="thin"><color rgb="FFC9D3CC"/></bottom></border></borders>' +
      '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="13">' +
        '<xf/>' +                                                                                                                                                     // 0 biasa
        '<xf fontId="3" applyFont="1"><alignment vertical="center"/></xf>' +                                                                                          // 1 judul
        '<xf numFmtId="49" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +   // 2 judul wajib
        '<xf numFmtId="49" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +   // 3 judul opsional
        '<xf numFmtId="49" borderId="1" applyNumberFormat="1" applyBorder="1"><alignment vertical="center"/></xf>' +                                              // 4 data (teks)
        '<xf numFmtId="49" fontId="4" fillId="4" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' +   // 5 contoh
        '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +   // 6 legenda wajib
        '<xf fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +   // 7 legenda opsional
        '<xf fontId="5" applyFont="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>' +                                                           // 8 catatan
        '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +  // 9 petunjuk kolom wajib
        '<xf fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +  // 10 petunjuk kolom opsional
        '<xf applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +                                                                                    // 11 paragraf
        '<xf numFmtId="49" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +               // 12 sel tabel petunjuk
      '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var f = {
      '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + lembar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + lembar.map(function (l, i) { return '<sheet name="' + xe(l.nama) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + lembar.map(function (l, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId99" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': gs
    };
    lembar.forEach(function (l, i) { f['xl/worksheets/sheet' + (i + 1) + '.xml'] = sheet(l); });
    // ZIP tanpa kompresi (STORE)
    var crcT = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
    var crc = function (b) { var c2 = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c2 = crcT[(c2 ^ b[i]) & 255] ^ (c2 >>> 8); return (c2 ^ 0xFFFFFFFF) >>> 0; };
    var bag = [], pusat = [], off = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    Object.keys(f).forEach(function (nm) {
      var isi = enc.encode(f[nm]), nmB = enc.encode(nm), c3 = crc(isi);
      var lokal = [].concat(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c3), u32(isi.length), u32(isi.length), u16(nmB.length), u16(0));
      bag.push(new Uint8Array(lokal), nmB, isi);
      pusat.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0x21), u32(c3), u32(isi.length), u32(isi.length), u16(nmB.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nmB);
      off += lokal.length + nmB.length + isi.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0), n2 = Object.keys(f).length;
    var akhir = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(n2), u16(n2), u32(ukPusat), u32(off), u16(0)));
    var blob = new Blob(bag.concat(pusat, [akhir]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = namaBerkas; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },

  /* ---------- Membaca berkas → array baris (array of array) ---------- */
  baca: function (file) {
    var nm = String(file.name || '').toLowerCase();
    if (/\.(csv|txt|tsv)$/.test(nm)) return file.text().then(Impor.uraiTeks);
    if (!/\.xlsx$/.test(nm)) return Promise.reject(new Error('Pilih berkas .xlsx atau .csv. Berkas .xls lama: buka di Excel lalu Simpan Sebagai .xlsx.'));
    return file.arrayBuffer().then(Impor.uraiXlsx);
  },
  uraiTeks: function (t) {
    t = String(t || '').replace(/^\uFEFF/, '');
    var baris = t.split(/\r?\n/).filter(function (x) { return x.trim(); }); if (!baris.length) return [];
    var c = baris[0], pem = c.indexOf('\t') > -1 ? '\t' : (c.split(';').length > c.split(',').length ? ';' : ',');
    return baris.map(function (l) {
      if (pem === '\t') return l.split('\t');
      var out = [], cur = '', q = false;
      for (var i = 0; i < l.length; i++) { var ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === pem) { out.push(cur); cur = ''; } else cur += ch; }
      out.push(cur); return out;
    });
  },
  /** Pembaca .xlsx minimal: zip (STORE/DEFLATE via DecompressionStream) → lembar pertama → sel teks/angka. */
  uraiXlsx: function (buf) {
    var d = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder(), ent = {};
    var e = -1; for (var i = u8.length - 22; i >= Math.max(0, u8.length - 66000); i--) if (d.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return Promise.reject(new Error('Berkas bukan .xlsx yang sah. Simpan ulang dari Excel sebagai .xlsx.'));
    var n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true);
    for (var k = 0; k < n; k++) {
      var met = d.getUint16(p + 10, true), uk = d.getUint32(p + 20, true), ln = d.getUint16(p + 28, true), lx = d.getUint16(p + 30, true), lk = d.getUint16(p + 32, true), lo = d.getUint32(p + 42, true);
      var nama = dec.decode(u8.subarray(p + 46, p + 46 + ln)), mulai = lo + 30 + d.getUint16(lo + 26, true) + d.getUint16(lo + 28, true);
      ent[nama] = { met: met, data: u8.subarray(mulai, mulai + uk) };
      p += 46 + ln + lx + lk;
    }
    var ambil = function (nm) {
      var x = ent[nm]; if (!x) return Promise.resolve('');
      if (x.met === 0) return Promise.resolve(dec.decode(x.data));
      if (x.met !== 8 || !window.DecompressionStream) return Promise.reject(new Error('Browser ini belum bisa membaca .xlsx. Gunakan Chrome terbaru, atau tempel dari Excel.'));
      return new Response(new Blob([x.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    };
    return Promise.all([ambil('xl/workbook.xml'), ambil('xl/_rels/workbook.xml.rels'), ambil('xl/sharedStrings.xml')]).then(function (h) {
      var xml = function (s) { return new DOMParser().parseFromString(s || '<x/>', 'application/xml'); };
      var wb = xml(h[0]), rels = xml(h[1]), sst = xml(h[2]), teks = [];
      Array.prototype.forEach.call(sst.getElementsByTagName('si'), function (si) { teks.push(Array.prototype.map.call(si.getElementsByTagName('t'), function (t) { return t.textContent; }).join('')); });
      // lembar bernama "Santri" bila ada, selain itu lembar pertama
      var sh = Array.prototype.slice.call(wb.getElementsByTagName('sheet')), pilih = sh.filter(function (s) { return /santri/i.test(s.getAttribute('name')); })[0] || sh[0];
      var rid = pilih && (pilih.getAttribute('r:id') || pilih.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')), target = 'worksheets/sheet1.xml';
      Array.prototype.forEach.call(rels.getElementsByTagName('Relationship'), function (r) { if (r.getAttribute('Id') === rid) target = r.getAttribute('Target'); });
      target = target.replace(/^\/?xl\//, '').replace(/^\//, '');
      return ambil('xl/' + target).then(function (s) {
        var ws = xml(s), out = [];
        Array.prototype.forEach.call(ws.getElementsByTagName('row'), function (row) {
          var y = Number(row.getAttribute('r')) - 1, r = [];
          Array.prototype.forEach.call(row.getElementsByTagName('c'), function (c) {
            var ref = c.getAttribute('r') || '', x = 0, m = /^([A-Z]+)/.exec(ref);
            if (m) { for (var j = 0; j < m[1].length; j++) x = x * 26 + (m[1].charCodeAt(j) - 64); x--; } else x = r.length;
            var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], val = '';
            if (t === 's') val = teks[Number(v && v.textContent)] || '';
            else if (t === 'inlineStr') val = Array.prototype.map.call(c.getElementsByTagName('t'), function (z) { return z.textContent; }).join('');
            else if (v) { val = v.textContent; if (/^-?\d+\.0+$/.test(val)) val = val.replace(/\.0+$/, ''); if (/e\+/i.test(val)) val = String(Number(val)); }
            r[x] = val;
          });
          out[y] = r;
        });
        for (var z = 0; z < out.length; z++) if (!out[z]) out[z] = [];   // baris kosong dipertahankan agar nomor baris = nomor di Excel
        return out;
      });
    });
  },
  /** Cari baris judul (memuat NIS & Nama), petakan kolom → objek baris. */
  petakan: function (tabel) {
    var nk = function (v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]/g, ''); };
    var kepala = -1, peta = {};
    for (var y = 0; y < Math.min(tabel.length, 20) && kepala < 0; y++) {
      var r = (tabel[y] || []).map(nk);
      if (r.some(function (c) { return Impor.ALIAS.nis.indexOf(c) > -1; }) && r.some(function (c) { return Impor.ALIAS.nama.indexOf(c) > -1; })) kepala = y;
    }
    if (kepala < 0) throw new Error('Baris judul tidak ditemukan. Pastikan ada kolom berjudul NIS dan Nama (pakai templat).');
    (tabel[kepala] || []).forEach(function (c, x) { var h = nk(c); Object.keys(Impor.ALIAS).forEach(function (k) { if (peta[k] === undefined && Impor.ALIAS[k].indexOf(h) > -1) peta[k] = x; }); });
    var rows = [];
    for (var i = kepala + 1; i < tabel.length; i++) {
      var b = tabel[i] || [], o = { _baris: i + 1 }, isi = false;
      Object.keys(peta).forEach(function (k) { var v = b[peta[k]]; o[k] = v == null ? '' : String(v).trim(); if (o[k]) isi = true; });
      if (isi) rows.push(o);
    }
    var kurang = ['nis', 'nama', 'jk', 'unit'].filter(function (k) { return peta[k] === undefined; });
    return { rows: rows, kurang: kurang };
  },

  /* ---------- Jendela impor ---------- */
  buka: function () {
    var unit = (Sesi.boot && Sesi.boot.unit) || [], data = null, pratinjau = null;
    UI.modal({ judul: 'Impor data santri dari Excel', sub: 'Santri, wali, dan kamar sekaligus', lebar: true, ok: 'Periksa berkas',
      isi: '<ol class="imp-langkah">' +
        '<li><b>Unduh templat</b>, lalu isi satu baris per santri. Kolom wajib: NIS, Nama, L/P, Unit (' + esc(unit.join(', ')) + ').<div class="mt"><button class="btn dua kecil" type="button" data-templat>' + ikon('unduh', 'k') + ' Unduh templat Excel</button></div></li>' +
        '<li><b>Pilih berkas</b> (.xlsx atau .csv)<div class="mt"><input class="in" type="file" name="berkas" accept=".xlsx,.csv,.txt"></div>' +
          '<details class="mt"><summary>atau tempel dari Excel / Google Sheets</summary><textarea class="in mono mt" name="tempel" rows="6" placeholder="Salin sel dari Excel (termasuk baris judul), lalu tempel di sini"></textarea></details></li>' +
        '<li><b>Periksa</b>, lalu <b>Simpan</b>. Impor ulang dengan NIS yang sama memperbarui data, bukan menambah. Saldo, tagihan, PIN, dan kartu tidak berubah.' +
          '<label class="cek mt"><input type="checkbox" name="lengkap"> <span>Berkas ini berisi <b>seluruh</b> santri aktif: tandai santri yang tidak ada di berkas sebagai <b>keluar</b></span></label></li></ol>' +
        '<div id="impHasil" aria-live="polite"></div>',
      siap: function (el) {
        var ok = $('[data-ok]', el), reset = function () { pratinjau = null; data = null; ok.textContent = 'Periksa berkas'; $('#impHasil', el).innerHTML = ''; };
        $('[data-templat]', el).addEventListener('click', Impor.templat);
        ['[name=berkas]', '[name=tempel]', '[name=lengkap]'].forEach(function (s) { $(s, el).addEventListener('input', reset); $(s, el).addEventListener('change', reset); });
      },
      saatOk: function (el, ok) {
        var hasil = $('#impHasil', el), lengkap = $('[name=lengkap]', el).checked;
        if (pratinjau && data) {
          return T('impor.santri', { rows: data, lengkap: lengkap, simpan: true }).then(function (r) {
            UI.toast(r.pesan, r.ringkas.salah ? 'tunggu' : 'ok'); Router.muatUlang();
          });
        }
        var f = $('[name=berkas]', el).files[0], tp = $('[name=tempel]', el).value;
        var janji = f ? Impor.baca(f) : tp.trim() ? Promise.resolve(Impor.uraiTeks(tp)) : Promise.reject(new Error('Pilih berkas Excel atau tempel data dulu.'));
        return janji.then(function (tabel) {
          var m = Impor.petakan(tabel);
          if (m.kurang.length) throw new Error('Kolom wajib tidak ditemukan: ' + m.kurang.map(function (k) { return Impor.KOLOM.filter(function (x) { return x[0] === k; })[0][1]; }).join(', ') + '. Pakai templat.');
          if (!m.rows.length) throw new Error('Tidak ada baris santri di bawah baris judul.');
          data = m.rows;
          return T('impor.santri', { rows: data, lengkap: lengkap });
        }).then(function (r) {
          pratinjau = r; Impor.tampilPratinjau(hasil, r);
          setTimeout(function () { ok.textContent = r.ringkas.sah ? 'Simpan ' + r.ringkas.sah + ' santri' : 'Periksa berkas'; if (!r.ringkas.sah) pratinjau = null; }, 0);
          return false;
        }).catch(function (er) { pratinjau = null; hasil.innerHTML = '<div class="alert gagal mt">' + ikon('peringatan', 'k') + '<div>' + esc(er.message) + '</div></div>'; return false; });
      } });
  },
  tampilPratinjau: function (el, r) {
    var s = r.ringkas, kpi = function (l, v, w) { return '<div class="imp-kpi ' + (w || '') + '"><b>' + v + '</b><small>' + l + '</small></div>'; };
    el.innerHTML = '<div class="imp-ringkas mt">' + kpi('santri sah', s.sah, 'ok') + kpi('baru', s.baru) + kpi('diperbarui', s.diperbarui) + kpi('wali baru', s.wali_baru) + kpi('kamar baru', s.kamar_baru) +
      (s.keluar ? kpi('ditandai keluar', s.keluar, 'tunggu') : '') + (s.salah ? kpi('baris salah', s.salah, 'gagal') : '') + '</div>' +
      (s.salah ? '<div class="alert tunggu mt">' + ikon('peringatan', 'k') + '<div><b>' + s.salah + ' baris akan dilewati.</b> Perbaiki di Excel lalu impor ulang, atau simpan dulu baris yang sah.</div></div>' +
        '<div class="tabel-bungkus mt imp-galat"><table class="t"><thead><tr><th class="n">Baris</th><th>Nama / NIS</th><th>Masalah</th></tr></thead><tbody>' + r.galat.map(function (g) { return '<tr><td class="n">' + g.baris + '</td><td>' + esc(g.nama) + '</td><td style="white-space:normal">' + esc(g.pesan) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (r.contoh && r.contoh.length ? '<h4 class="mt">Contoh data yang akan disimpan</h4><div class="tabel-bungkus"><table class="t"><thead><tr><th>NIS</th><th>Nama</th><th>Unit</th><th>Kelas</th><th>Tinggal</th><th>Kamar</th><th>Wali</th></tr></thead><tbody>' +
        r.contoh.map(function (c) { return '<tr><td>' + esc(c.nis) + '</td><td>' + esc(c.nama) + '</td><td>' + esc(c.unit) + '</td><td>' + esc(c.kelas) + '</td><td>' + esc(c.kategori) + '</td><td>' + esc(c.kamar) + '</td><td>' + esc(c.wali) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      (s.sah ? '<p class="sub mt">Belum ada yang disimpan. Tekan <b>Simpan ' + s.sah + ' santri</b> untuk menyimpan.</p>' : '');
  }
};
