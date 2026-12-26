/* SITARA — qrtoko.js (v2.0.27): QR tetap per unit usaha — lihat, buka/tutup, ganti, dan cetak lembar tempel A5.
 * Dipakai panel (Admin/Pengelola usaha) dan aplikasi kasir (lihat & cetak saja). */
var QrToko = (function () {
  var LOGO = './img/logo-putih.png', logoData = '';
  function siapLogo() {
    if (logoData || !window.fetch) return Promise.resolve();
    return fetch(LOGO).then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { logoData = f.result; ok(); }; f.onerror = function () { ok(); }; f.readAsDataURL(b); }); }).catch(function () { });
  }
  var CSS = '@page{size:A5 portrait;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'body{font-family:Inter,"Segoe UI",Roboto,Arial,sans-serif;color:#0F1F17}' +
    '.lb{width:148mm;height:210mm;margin:0 auto;display:flex;flex-direction:column;overflow:hidden;position:relative;background:#fff}' +
    '.lb-atas{background:linear-gradient(135deg,#064E33,#0B7A4E 60%,#13945F);color:#fff;padding:9mm 10mm 7mm;display:flex;align-items:center;gap:4mm;position:relative}' +
    '.lb-atas:after{content:"";position:absolute;left:0;right:0;bottom:0;height:1.6mm;background:linear-gradient(90deg,#E3A71A,#F6D27A,#E3A71A)}' +
    '.lb-atas img{width:15mm;height:15mm;object-fit:contain}.lb-atas small{display:block;font-size:3mm;letter-spacing:.5mm;opacity:.85;font-weight:700}' +
    '.lb-atas b{display:block;font-size:7mm;letter-spacing:.4mm;line-height:1.1}' +
    '.lb-isi{flex:1;display:flex;flex-direction:column;align-items:center;padding:7mm 10mm 0;text-align:center}' +
    '.lb-nama{font-size:8.5mm;font-weight:800;line-height:1.1;color:#064E33}.lb-sub{font-size:3.6mm;color:#4B5B53;margin-top:1.5mm}' +
    '.lb-qr{margin-top:6mm;width:92mm;height:92mm;padding:5mm;border-radius:6mm;border:1.2mm solid #E3A71A;background:#fff;display:grid;place-items:center;box-shadow:0 0 0 .4mm #F6D27A inset}' +
    '.lb-qr svg{width:100%;height:100%;display:block}' +
    '.lb-langkah{list-style:none;margin:6mm 0 0;padding:0;display:grid;gap:2.6mm;text-align:left;width:100%}' +
    '.lb-langkah li{display:flex;gap:3mm;align-items:flex-start;font-size:3.7mm;line-height:1.35}' +
    '.lb-langkah i{flex:none;width:6.5mm;height:6.5mm;border-radius:50%;background:#064E33;color:#F6D27A;font-style:normal;font-weight:800;display:grid;place-items:center;font-size:3.5mm}' +
    '.lb-kaki{margin-top:auto;padding:4mm 10mm 6mm;border-top:.3mm dashed #C9D5CE;display:flex;justify-content:space-between;align-items:center;font-size:3mm;color:#4B5B53;gap:4mm}' +
    '.lb-kaki b{color:#064E33}.lb-v{font-family:monospace;font-size:2.8mm;color:#8A9A91;white-space:nowrap}' +
    '@media screen{body{background:#E9EEEB;padding:8mm 0}.lb{box-shadow:0 2mm 8mm rgba(0,0,0,.18)}}';
  function lembar(d, qr) {
    return '<div class="lb"><div class="lb-atas"><img src="' + (logoData || LOGO) + '" alt=""><div><small>' + esc(d.lembaga || '') + '</small><b>BAYAR PAKAI SITARA</b></div></div>' +
      '<div class="lb-isi"><div class="lb-nama">' + esc(d.nama) + '</div><div class="lb-sub">' + esc([d.jenis, d.lokasi].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="lb-qr">' + qr + '</div>' +
      '<ol class="lb-langkah"><li><i>1</i><span><b>Wali:</b> Portal Wali → Dompet → <b>Pindai kasir</b>. <b>Guru:</b> SITARA → Dompet → <b>Pindai kasir</b>. Arahkan kamera ke QR ini.</span></li>' +
        '<li><i>2</i><span>Ketik <b>nominal sesuai harga</b> dari kasir, lalu pilih kategori belanja.</span></li>' +
        '<li><i>3</i><span>Ketik <b>PIN dompet di HP Anda</b>, lalu <b>tunjukkan layar "Berhasil"</b> ke kasir.</span></li></ol></div>' +
      '<div class="lb-kaki"><span>QR ini hanya untuk <b>' + esc(d.nama) + '</b>. Jangan bayar ke QR lain yang ditempel di sini.</span><span class="lb-v">' + esc(d.id) + ' · V' + esc(d.versi) + '</span></div></div>';
  }
  function cetak(d) {
    var w = window.open('', '_blank');
    if (!w) { UI.toast('Izinkan pop-up untuk mencetak lembar QR.', 'gagal'); return Promise.resolve(); }
    w.document.write('<!doctype html><title>Menyiapkan…</title><p style="font-family:sans-serif;padding:20px">Menyiapkan lembar QR…</p>');
    return Promise.all([Struk.muatQr(), siapLogo()]).then(function () {
      var html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>QR Bayar ' + esc(d.nama) + '</title><style>' + CSS + '</style></head><body>' + lembar(d, Struk.qrSvg(d.kode, 340)) +
        '<script>window.onload=function(){setTimeout(function(){window.print()},350)}<\/script></body></html>';
      w.document.open(); w.document.write(html); w.document.close();
    }).catch(function (er) { w.close(); UI.galat(er); });
  }
  /** Modal QR toko: pratinjau, cetak, dan (Admin/Pengelola) buka-tutup & ganti QR. */
  function buka(id) {
    var m = UI.modal({ judul: 'QR bayar toko', sub: 'Dicetak & ditempel di meja kasir', kaki: false, isi: '<div id="qtIsi">' + UI.sk(260) + '</div>' });
    var el = m.el;
    var gambar = function () {
      return Promise.all([API.panggil('usaha.qrToko', id ? { id: id } : {}), Struk.muatQr()]).then(function (h) {
        var d = h[0], box = $('#qtIsi', el); if (!box) return;
        box.innerHTML = '<div class="qt"><div class="qt-kartu"><div class="qt-nama"><b>' + esc(d.nama) + '</b><span class="pil ' + (d.aktif ? 'ok' : 'abu') + '">' + (d.aktif ? 'Dibuka' : 'Ditutup') + '</span></div><div class="qt-qr' + (d.aktif ? '' : ' redup') + '">' + Struk.qrSvg(d.kode, 220) + '</div><small>QR versi ' + d.versi + ' · maksimal ' + rp(d.maks) + ' per pembayaran</small></div>' +
          '<div class="bantu info">' + ikon('info', 'k') + '<span>Wali & guru memindai QR ini dari HP, mengetik nominal dan PIN sendiri. Layar kasir berbunyi dan menampilkan <b>pembayaran masuk</b>. Periksa nominal sebelum menyerahkan barang.</span></div>' +
          '<button class="btn penuh" id="qtCetak">' + ikon('cetak', 'k') + ' Cetak lembar QR (A5)</button>' +
          (d.boleh ? '<div class="qt-atur"><button class="btn dua" id="qtAktif">' + (d.aktif ? ikon('blokir', 'k') + ' Tutup pembayaran QR' : ikon('centang', 'k') + ' Buka pembayaran QR') + '</button><button class="btn dua" id="qtGanti">' + ikon('segar', 'k') + ' Ganti QR</button></div>' +
            '<p class="sub">Ganti QR bila lembar hilang, rusak, atau dicurigai ditimpa QR lain. Lembar lama langsung tidak berlaku.</p>' : '<p class="sub">Membuka, menutup, dan mengganti QR dilakukan Admin atau Pengelola Unit Usaha.' + (d.aktif ? '' : ' QR ini masih <b>ditutup</b>, jadi belum bisa dipakai membayar.') + '</p>') + '</div>';
        $('#qtCetak', box).addEventListener('click', function () { cetak(d); });
        var ba = $('#qtAktif', box); if (ba) ba.addEventListener('click', function () { UI.tombolSibuk(ba, T('usaha.qrAtur', { id: d.id, aktif: !d.aktif }).then(function (x) { UI.toast(x.pesan); return gambar(); })).catch(UI.galat); });
        var bg = $('#qtGanti', box); if (bg) bg.addEventListener('click', function () {
          UI.konfirmasi('Ganti QR ' + d.nama + '?', 'QR yang sudah tertempel langsung tidak berlaku. Setelah ini cetak dan tempel QR baru.', 'Ganti QR', true).then(function (y) { if (y) return T('usaha.qrAtur', { id: d.id, ganti: true }).then(function (x) { UI.toast(x.pesan); return gambar(); }); }).catch(UI.galat);
        });
      }).catch(function (er) { var box = $('#qtIsi', el); if (box) box.innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message) + '</div></div>'; });
    };
    gambar();
    return m;
  }
  return { buka: buka, cetak: cetak, lembar: lembar, css: CSS };
})();
