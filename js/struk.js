/* SITARA — struk.js: mesin struk thermal 58/80 mm (pola gas-struk-resi-printer).
 * Satu render → pratinjau HTML, byte ESC/POS (Web Bluetooth / RawBT), dialog cetak browser.
 * Template direktif: [C] [L] [R] [B] [2] [LR]kiri||kanan [-] [=] [BOX] [QR] [CUT] {{KUNCI|rp}} {{#ITEM}}…{{/ITEM}} {{?K}}…{{/K}}
 */
var Struk = (function () {
  var TEMPLATE = {
    KUITANSI: '[C][B]{{LEMBAGA}}\n[C]{{SUB}}\n{{?HEADER}}[C]{{HEADER}}\n{{/HEADER}}[=]\n[C][B]{{JUDUL}}\n[-]\n[LR]No||{{NO}}\n[LR]Waktu||{{WAKTU|tgljam}}\n[LR]Santri||{{SANTRI}}\n[LR]NIS · Unit||{{NIS}} · {{UNIT}}\n[-]\n{{#ITEM}}[L]{{JENIS}}\n{{?PERIODE}}[L]  {{PERIODE}}\n{{/PERIODE}}[LR]  ||{{NOMINAL|rp}}\n{{/ITEM}}[-]\n[LR][B]TOTAL||{{TOTAL|rp}}\n[LR]Metode||{{METODE}}\n{{?DITERIMA}}[LR]Diterima||{{DITERIMA|rp}}\n[LR]Kembali||{{KEMBALI|rp}}\n{{/DITERIMA}}{{?SALDO}}[LR]Sisa saldo||{{SALDO|rp}}\n{{/SALDO}}[-]\n[C][BOX] {{STATUS}} \n[LR]Petugas||{{PETUGAS}}\n[QR]\n[C]Pindai untuk cek keaslian\n[C]{{FOOTER}}\n[FEED]\n[CUT]'
  };
  var PREF = 'sitara_printer';
  function pref() { try { return Object.assign({ lebar: '58', metode: 'dialog', rangkap: 1 }, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch (e) { return { lebar: '58', metode: 'dialog', rangkap: 1 }; } }
  function simpanPref(p) { localStorage.setItem(PREF, JSON.stringify(Object.assign(pref(), p))); }

  function modif(v, m) {
    if (m === 'rp') return 'Rp' + (Number(v) || 0).toLocaleString('id-ID');
    if (m === 'tgljam') return tgl(v, true);
    if (m === 'kapital') return String(v).toUpperCase();
    return v;
  }
  function isi(tpl, d) {
    tpl = tpl.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (_, k, blok) { return (d[k] || []).map(function (it) { return isi(blok, Object.assign({}, d, it)); }).join(''); });
    tpl = tpl.replace(/\{\{\?(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (_, k, blok) { var v = d[k]; return v && v !== '0' ? isi(blok, d) : ''; });
    return tpl.replace(/\{\{(\w+)((?:\|\w+)*)\}\}/g, function (_, k, m) { var v = d[k] == null ? '' : d[k]; (m || '').split('|').filter(String).forEach(function (x) { v = modif(v, x); }); return String(v); });
  }
  function bungkus(t, n) { var out = []; t = String(t); while (t.length > n) { var p = t.lastIndexOf(' ', n); if (p < n / 2) p = n; out.push(t.slice(0, p)); t = t.slice(p).replace(/^ /, ''); } out.push(t); return out; }
  /** Render → daftar baris {teks, rata, tebal, besar, kotak, qr, potong} */
  function render(jenis, data, lebar) {
    var kol = lebar === '80' ? 48 : 32, baris = [];
    isi(TEMPLATE[jenis] || TEMPLATE.KUITANSI, data).split('\n').forEach(function (l) {
      if (/^\/\//.test(l)) return;
      var o = { rata: 'L', tebal: false, besar: false }, m;
      while ((m = l.match(/^\[(C|L|R|B|2|BOX)\]/))) { if (m[1] === 'B') o.tebal = true; else if (m[1] === '2') o.besar = true; else if (m[1] === 'BOX') { o.kotak = true; o.rata = 'C'; o.tebal = true; } else o.rata = m[1]; l = l.slice(m[0].length); }
      if (l === '[-]' || l === '[=]') return baris.push({ teks: (l === '[-]' ? '-' : '=').repeat(kol) });
      if (l === '[CUT]') return baris.push({ potong: true });
      if (l === '[FEED]') return baris.push({ teks: '' });
      if (l.indexOf('[QR]') === 0) return baris.push({ qr: l.slice(4) || data.URL_VERIFIKASI || '' });
      if (l.indexOf('[LR]') === 0) {
        var bag = l.slice(4).split('||'), ki = bag[0] || '', ka = bag[1] || '', ruang = kol - ka.length - 1;
        if (ki.length > ruang) { bungkus(ki, kol).forEach(function (x) { baris.push({ teks: x, tebal: o.tebal }); }); ki = ''; }
        return baris.push({ teks: ki + ' '.repeat(Math.max(1, kol - ki.length - ka.length)) + ka, tebal: o.tebal });
      }
      bungkus(l, o.besar ? kol / 2 : kol).forEach(function (x) { baris.push(Object.assign({}, o, { teks: x })); });
    });
    return { baris: baris, kol: kol };
  }
  var qrLib = null;
  function muatQr() {
    if (window.qrcode) return Promise.resolve();
    if (qrLib) return qrLib;
    qrLib = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'; s.onload = ok; s.onerror = gagal; document.head.appendChild(s); });
    return qrLib;
  }
  function qrSvg(teks, ukuran) { if (!window.qrcode || teks == null || teks === '') return ''; var q = qrcode(0, 'M'); q.addData(String(teks)); q.make(); return q.createSvgTag({ cellSize: Math.max(2, Math.floor((ukuran || 120) / q.getModuleCount())), margin: 0 }); }
  function html(r, lebar) {
    return '<div class="struk ' + (lebar === '80' ? 'w80' : '') + '">' + r.baris.map(function (b) {
      if (b.potong) return '<div style="border-top:1px dotted #999;margin:8px -14px 0;text-align:center;font-size:9px;color:#999">✂</div>';
      if (b.qr) return '<div class="c">' + qrSvg(b.qr, 110) + '</div>';
      var t = esc(b.teks).replace(/ /g, '&nbsp;') || '&nbsp;';
      return '<div style="text-align:' + { L: 'left', C: 'center', R: 'right' }[b.rata || 'L'] + ';' + (b.tebal ? 'font-weight:700;' : '') + (b.besar ? 'font-size:18px;' : '') + '">' + (b.kotak ? '<span style="background:#000;color:#fff;padding:0 6px">' + t + '</span>' : t) + '</div>';
    }).join('') + '</div>';
  }
  /* ---------- ESC/POS ---------- */
  function escpos(r) {
    var out = [27, 64, 27, 116, 16], enc = function (s) { for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); out.push(c < 256 ? c : 63); } };
    r.baris.forEach(function (b) {
      if (b.potong) { out.push(10, 10, 10, 29, 86, 66, 0); return; }
      if (b.qr) {
        var d = [], s = b.qr; for (var i = 0; i < s.length; i++) d.push(s.charCodeAt(i) & 255);
        var n = d.length + 3;
        out.push(27, 97, 1, 29, 40, 107, 4, 0, 49, 65, 50, 0, 29, 40, 107, 3, 0, 49, 67, 5, 29, 40, 107, 3, 0, 49, 69, 49, 29, 40, 107, n & 255, n >> 8, 49, 80, 48);
        out.push.apply(out, d); out.push(29, 40, 107, 3, 0, 49, 81, 48, 10, 27, 97, 0); return;
      }
      out.push(27, 97, { L: 0, C: 1, R: 2 }[b.rata || 'L'], 27, 69, b.tebal ? 1 : 0, 29, 33, b.besar ? 17 : 0, 29, 66, b.kotak ? 1 : 0);
      enc(b.teks || ''); out.push(10);
    });
    out.push(27, 97, 0, 27, 69, 0, 29, 33, 0, 29, 66, 0);
    return new Uint8Array(out);
  }
  var bt = null;
  async function kirimBluetooth(bytes) {
    if (!navigator.bluetooth) throw new Error('Browser ini tidak mendukung Web Bluetooth. Pakai Chrome Android/desktop atau pilih RawBT/dialog cetak.');
    if (!bt || !bt.char || !bt.dev.gatt.connected) {
      var svc = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
      var dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: svc });
      var gatt = await dev.gatt.connect(), ch = null;
      for (var i = 0; i < svc.length && !ch; i++) { try { var s = await gatt.getPrimaryService(svc[i]); var cs = await s.getCharacteristics(); ch = cs.filter(function (c) { return c.properties.write || c.properties.writeWithoutResponse; })[0]; } catch (e) { } }
      if (!ch) throw new Error('Printer tidak menyediakan layanan cetak yang dikenali.');
      bt = { dev: dev, char: ch };
    }
    for (var j = 0; j < bytes.length; j += 180) { var potong = bytes.slice(j, j + 180); await (bt.char.properties.writeWithoutResponse ? bt.char.writeValueWithoutResponse(potong) : bt.char.writeValue(potong)); }
  }
  function kirimRawBT(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); location.href = 'rawbt:base64,' + btoa(s); }
  function dialogCetak(htmlStruk, lebar) {
    var area = document.getElementById('cetak-area') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cetak-area' }));
    area.innerHTML = '<style>@page{size:' + (lebar === '80' ? '80mm' : '58mm') + ' auto;margin:0}#cetak-area .struk{border:0;width:' + (lebar === '80' ? '76mm' : '54mm') + ';padding:2mm}</style>' + htmlStruk;
    setTimeout(function () { window.print(); setTimeout(function () { area.innerHTML = ''; }, 800); }, 60);
  }

  /** Data kuitansi/struk dari respons server → kamus template. */
  function dataDari(k, jenisJudul) {
    var b = (Sesi.boot && Sesi.boot.lembaga) || {}, verif = (CFG.VERIFIKASI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'verifikasi.html')) + '#' + encodeURIComponent(k.qr || '');
    return { LEMBAGA: k.lembaga || b.nama || 'Pondok Pesantren An-Nur', SUB: k.usaha || b.sub || '', HEADER: k.header || '', JUDUL: jenisJudul || 'KUITANSI PEMBAYARAN', NO: k.no, WAKTU: k.waktu, SANTRI: k.santri, NIS: k.nis || '', UNIT: [k.unit, k.kelas].filter(Boolean).join(' '),
      ITEM: (k.rincian || []).map(function (r) { return { JENIS: r.jenis, PERIODE: (r.periode && /^\d{4}-\d{2}/.test(r.periode) ? periodeTeks(r.periode) : (r.periode || '')) + (r.sisa > 0 ? ' · sisa ' + rp(r.sisa) : ''), NOMINAL: r.nominal }; }),
      TOTAL: k.total, METODE: k.metode || 'Tunai', DITERIMA: k.diterima && k.diterima !== k.total ? k.diterima : '', KEMBALI: k.kembali || 0, SALDO: k.saldo != null ? k.saldo : '', STATUS: k.batal ? 'DIBATALKAN' : (k.rincian || []).some(function (r) { return r.sisa > 0; }) ? 'DICICIL' : 'LUNAS', PETUGAS: k.petugas || '', FOOTER: k.footer || 'Terima kasih', URL_VERIFIKASI: verif };
  }

  /** Dialog pratinjau + pilihan cara cetak (fallback otomatis ke dialog browser). */
  function pratinjau(k, judul) {
    var p = pref(), data = dataDari(k, judul);
    return muatQr().catch(function () { }).then(function () {
      var gambar = function () { return html(render('KUITANSI', data, p.lebar), p.lebar); };
      UI.modal({ judul: judul ? judul.charAt(0) + judul.slice(1).toLowerCase() : 'Kuitansi', sub: k.no + ' · ' + rp(k.total), lebar: false,
        isi: '<div class="seg" style="align-self:center"><button data-lb="58" class="' + (p.lebar === '58' ? 'aktif' : '') + '">58 mm</button><button data-lb="80" class="' + (p.lebar === '80' ? 'aktif' : '') + '">80 mm</button></div><div id="prv" style="background:#F3F4F6;padding:14px;border-radius:12px;max-height:52vh;overflow:auto">' + gambar() + '</div>' +
          '<div class="f"><label>Cara cetak</label><select class="in" id="metodeCetak">' + UI.pilihan([{ v: 'bluetooth', l: 'Bluetooth langsung (Chrome)' }, { v: 'rawbt', l: 'Aplikasi RawBT (Android)' }, { v: 'dialog', l: 'Dialog cetak browser (printer USB/LAN)' }], p.metode) + '</select></div>',
        kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn" id="btnCetak">' + ikon('cetak', 'k') + ' Cetak</button>',
        siap: function (el) {
          el.addEventListener('click', function (e) { var b = e.target.closest('[data-lb]'); if (b) { p.lebar = b.dataset.lb; simpanPref({ lebar: p.lebar }); $$('[data-lb]', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#prv', el).innerHTML = gambar(); } });
          $('#btnCetak', el).addEventListener('click', function () {
            var m = $('#metodeCetak', el).value, r = render('KUITANSI', data, p.lebar); simpanPref({ metode: m });
            var jalan = m === 'bluetooth' ? kirimBluetooth(escpos(r)) : m === 'rawbt' ? Promise.resolve(kirimRawBT(escpos(r))) : Promise.resolve(dialogCetak(gambar(), p.lebar));
            UI.tombolSibuk(this, jalan.then(function () { UI.toast('Struk dikirim ke printer.'); }, function (er) { UI.toast(er.message + ' — beralih ke dialog cetak.', 'tunggu'); dialogCetak(gambar(), p.lebar); }));
          });
        } });
    });
  }
  /** Cetak halaman A4 (kartu akun wali, surat bebas) lewat dialog cetak browser. */
  function cetakA4(isi) {
    var area = document.getElementById('cetak-area') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cetak-area' }));
    area.innerHTML = '<style>@page{size:A4;margin:12mm}#cetak-area{width:100%}</style>' + isi;
    setTimeout(function () { window.print(); setTimeout(function () { area.innerHTML = ''; }, 800); }, 120);
  }
  return { pratinjau: pratinjau, cetakA4: cetakA4, render: render, escpos: escpos, html: html, muatQr: muatQr, qrSvg: qrSvg, dataDari: dataDari, cetakLangsung: function (k, judul) {
    var p = pref(), r = render('KUITANSI', dataDari(k, judul), p.lebar);
    if (p.metode === 'bluetooth') return kirimBluetooth(escpos(r)).catch(function () { return pratinjau(k, judul); });
    if (p.metode === 'rawbt') return Promise.resolve(kirimRawBT(escpos(r)));
    return pratinjau(k, judul);
  } };
})();
