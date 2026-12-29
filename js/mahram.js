/* SITARA — mahram.js (v2.0.24): desain & cetak Kartu Mahram.
 * Ukuran kartu ID ISO/IEC 7810 ID-1: 85,6 × 54 mm. Lembar A4: 2 kolom × 5 baris = 10 kartu.
 * Cetak bolak-balik: halaman 2 berisi sisi belakang dengan kolom tertukar (balik pada sisi panjang).
 * Dipakai panel petugas (cetak) dan Portal Wali (kartu digital). QR dibuat di peramban (Struk.qrSvg). */
var KartuMahram = (function () {
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tglPendek(s) { s = String(s || ''); return s.length >= 10 ? Number(s.slice(8, 10)) + ' ' + BLN[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4) : '-'; }
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inisialK(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join(''); }
  var LOGO = './img/logo-putih.png', logoData = '';
  function logo() { return logoData || LOGO; }
  /** Logo disematkan sebagai data URL agar jendela cetak tidak menunggu unduhan (dan tetap tampil saat offline). */
  function siapLogo() {
    if (logoData || !window.fetch) return Promise.resolve();
    return fetch(LOGO).then(function (r) { return r.blob(); }).then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { logoData = f.result; ok(); }; f.onerror = function () { ok(); }; f.readAsDataURL(b); }); }).catch(function () { });
  }

  var CSS = [
    '.km-kartu{--h1:#064E33;--h2:#0B7A4E;--emas:#E3A71A;--emas2:#F6D27A;position:relative;width:85.6mm;height:54mm;border-radius:3.2mm;overflow:hidden;background:#fff;color:#0F1F17;font-family:Inter,"Segoe UI",Roboto,Arial,sans-serif;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact;box-shadow:0 0 0 .2mm #D7DED9}',
    '.km-kartu *{box-sizing:border-box}',
    /* depan */
    '.km-dp{display:grid;grid-template-rows:13mm 1fr 5.4mm;grid-template-columns:minmax(0,1fr)}',
    '.km-dp::before{content:"";position:absolute;right:-14mm;bottom:-16mm;width:46mm;height:46mm;border-radius:50%;background:radial-gradient(circle,rgba(11,122,78,.07) 0 58%,transparent 59%),radial-gradient(circle,transparent 0 66%,rgba(227,167,26,.12) 67% 69%,transparent 70%);pointer-events:none}',
    '.km-kp{position:relative;display:flex;align-items:center;gap:2.4mm;padding:0 3.6mm;background:linear-gradient(115deg,var(--h1) 0%,var(--h2) 62%,#13945F 100%);color:#fff}',
    '.km-kp::after{content:"";position:absolute;left:0;right:0;bottom:0;height:.9mm;background:linear-gradient(90deg,var(--emas),var(--emas2) 50%,var(--emas))}',
    '.km-kp::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 1.2mm,transparent 1.2mm 3.4mm);pointer-events:none}',
    '.km-kp img{position:relative;width:8.6mm;height:8.6mm;object-fit:contain;filter:drop-shadow(0 .4mm .6mm rgba(0,0,0,.3))}',
    '.km-kp-t{position:relative;display:flex;flex-direction:column;line-height:1.05;min-width:0;flex:1 1 auto}',
    '.km-kp-t b{font-size:3.5mm;font-weight:800;letter-spacing:.42mm}',
    '.km-kp-t small{font-size:1.75mm;opacity:.92;margin-top:.6mm;letter-spacing:.05mm;line-height:1.15;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.km-kp-l{position:relative;flex:none;margin-left:auto;font-size:1.5mm;font-weight:800;letter-spacing:.2mm;line-height:1.15;text-align:center;color:var(--h1);background:linear-gradient(180deg,var(--emas2),var(--emas));padding:.7mm 1.5mm;border-radius:1mm}',
    '.km-isi{position:relative;display:grid;grid-template-columns:20mm minmax(0,1fr) 19mm;gap:2.6mm;padding:2.6mm 3.6mm 1.6mm;align-items:start}',
    '.km-foto{width:20mm;height:25mm;border-radius:1.8mm;background:linear-gradient(160deg,#E7F2EC,#C9E3D5);border:.55mm solid #fff;box-shadow:0 0 0 .3mm var(--emas),0 .8mm 1.6mm rgba(6,78,51,.25);overflow:hidden;display:grid;place-items:center;color:var(--h2);font-weight:800;font-size:6mm}',
    '.km-foto img{width:100%;height:100%;object-fit:cover;display:block}',
    '.km-data{min-width:0;display:flex;flex-direction:column;gap:.9mm}',
    '.km-nama{font-size:3.3mm;font-weight:800;line-height:1.12;color:#062E1F;text-transform:uppercase;letter-spacing:.08mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.km-hub{align-self:flex-start;font-size:1.9mm;font-weight:700;color:#7A5300;background:#FDF3D7;border:.25mm solid #F0D48A;border-radius:5mm;padding:.35mm 1.8mm}',
    '.km-lbl{font-size:1.6mm;font-weight:700;color:#5B6B62;letter-spacing:.2mm;text-transform:uppercase;margin-top:.4mm}',
    '.km-santri{display:flex;flex-direction:column;gap:.55mm}',
    '.km-santri div{display:flex;align-items:baseline;gap:1mm;font-size:2.05mm;line-height:1.15;min-width:0}',
    '.km-santri div::before{content:"";flex:none;width:1.2mm;height:1.2mm;border-radius:50%;background:var(--emas);transform:translateY(-.25mm)}',
    '.km-santri b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:26mm}',
    '.km-santri span{color:#5B6B62;font-size:1.75mm;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.km-qr{display:flex;flex-direction:column;align-items:center;gap:.6mm}',
    '.km-qr-k{width:19mm;height:19mm;padding:.9mm;background:#fff;border-radius:1.4mm;box-shadow:0 0 0 .3mm #D7DED9}',
    '.km-qr-k svg{width:100%;height:100%;display:block}',
    '.km-qr small{font-size:1.45mm;color:#5B6B62;text-align:center;line-height:1.15}',
    '.km-kaki{position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 3.6mm;background:#F2F7F4;border-top:.25mm solid #DCE8E1;font-size:1.75mm;color:#3F5148}',
    '.km-kaki b{color:#062E1F}',
    '.km-kaki .km-kode{font-family:ui-monospace,"SF Mono",Consolas,monospace;letter-spacing:.15mm;color:var(--h2);font-weight:700}',
    '.km-kartu.km-mati .km-isi{filter:grayscale(1);opacity:.55}',
    '.km-cap{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%) rotate(-12deg);border:.7mm solid #DC2626;color:#DC2626;font-weight:800;font-size:4mm;letter-spacing:.6mm;padding:.8mm 3mm;border-radius:1.2mm;background:rgba(255,255,255,.85)}',
    /* belakang */
    '.km-bl{padding:3.4mm 4mm 3mm;color:#EAF7F0;background:radial-gradient(120% 100% at 100% 0%,#13945F 0%,var(--h2) 38%,var(--h1) 100%);display:flex;flex-direction:column}',
    '.km-bl::before{content:"";position:absolute;inset:0;opacity:.09;background-image:radial-gradient(circle at 50% 50%,transparent 0 2.2mm,#fff 2.3mm 2.5mm,transparent 2.6mm),linear-gradient(45deg,transparent 46%,#fff 47% 53%,transparent 54%),linear-gradient(-45deg,transparent 46%,#fff 47% 53%,transparent 54%);background-size:7mm 7mm;pointer-events:none}',
    '.km-bl::after{content:"";position:absolute;left:0;right:0;top:0;height:.9mm;background:linear-gradient(90deg,var(--emas),var(--emas2) 50%,var(--emas))}',
    '.km-bl-j{position:relative;display:flex;align-items:center;gap:1.6mm;font-size:2.35mm;font-weight:800;letter-spacing:.35mm;color:var(--emas2);margin-bottom:1.6mm}',
    '.km-bl-j img{width:4.6mm;height:4.6mm;object-fit:contain}',
    '.km-bl ol{position:relative;margin:0;padding-left:3.2mm;display:flex;flex-direction:column;gap:.75mm;font-size:1.82mm;line-height:1.28}',
    '.km-bl ol li::marker{color:var(--emas2);font-weight:800}',
    '.km-bl-b{position:relative;margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:3mm}',
    '.km-bl-info{font-size:1.65mm;line-height:1.35;opacity:.92;max-width:44mm}',
    '.km-bl-info b{color:#fff}',
    '.km-ttd{text-align:center;font-size:1.65mm;min-width:24mm}',
    '.km-ttd i{display:block;height:6.4mm;border-bottom:.25mm dashed rgba(255,255,255,.7);margin-bottom:.6mm}',
    /* lembar A4 */
    '.km-lembar{width:210mm;height:297mm;display:grid;grid-template-columns:repeat(2,85.6mm);grid-auto-rows:54mm;column-gap:8mm;row-gap:3.2mm;justify-content:center;align-content:start;padding-top:12mm;box-sizing:border-box;page-break-after:always;break-after:page}',
    '.km-lembar:last-child{page-break-after:auto;break-after:auto}',
    '.km-sel{position:relative}',
    '.km-sel::before,.km-sel::after{content:"";position:absolute;border-color:#9AA7A0;border-style:solid;width:3mm;height:3mm;pointer-events:none}',
    '.km-sel::before{left:-1.6mm;top:-1.6mm;border-width:.15mm 0 0 .15mm}',
    '.km-sel::after{right:-1.6mm;bottom:-1.6mm;border-width:0 .15mm .15mm 0}',
    '.km-kosong{visibility:hidden}',
    /* layar (Portal Wali / pratinjau) */
    '.km-layar{width:100%;display:flex;justify-content:center}',
    /* v2.0.52.1: kartu guru (QR berisi NIY) */
    '.kg-isi{grid-template-columns:17mm minmax(0,1fr) 24mm}',
    '.kg-av{width:17mm;height:17mm;border-radius:50%;background:linear-gradient(160deg,#E7F2EC,#C9E3D5);border:.55mm solid #fff;box-shadow:0 0 0 .3mm var(--emas);display:grid;place-items:center;color:var(--h1);font-weight:800;font-size:5.6mm;margin-top:1mm}',
    '.kg-niy{display:flex;flex-direction:column;gap:.2mm;margin-top:.6mm}',
    '.kg-niy span{font-size:1.6mm;font-weight:700;color:#5B6B62;letter-spacing:.2mm}',
    '.kg-niy b{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-size:3mm;letter-spacing:.2mm;color:var(--h2)}',
    '.kg-unit{font-size:2mm;color:#3F5148;line-height:1.2}',
    '.kg-isi .km-qr-k{width:24mm;height:24mm}',
    '.km-skala{transform-origin:top center;flex:none}'
  ].join('');

  function pasangCss(doc) {
    doc = doc || document;
    if (doc.getElementById('kmCss')) return;
    var st = doc.createElement('style'); st.id = 'kmCss'; st.textContent = CSS; doc.head.appendChild(st);
  }
  function lembaga(ctx) { return (ctx && ctx.lembaga) || (window.Sesi && Sesi.boot && Sesi.boot.lembaga) || { nama: 'Pondok Pesantren An-Nur', sub: 'Tebing Suluh' }; }

  /** Sisi depan. k: { nama, hubungan, santri[], kode, versi, berlaku_sampai, foto, qr, status, berlaku } */
  function depan(k, ctx) {
    var lb = lembaga(ctx), s = (k.santri || []).slice(0, 3), lebih = (k.santri || []).length - s.length;
    var qr = k.qr && window.Struk && Struk.qrSvg ? Struk.qrSvg(k.qr, 160) : '';
    var mati = k.berlaku === false || (k.status && k.status !== 'aktif');
    return '<div class="km-kartu km-dp' + (mati ? ' km-mati' : '') + '">' +
      '<div class="km-kp"><img src="' + logo() + '" alt=""><div class="km-kp-t"><b>KARTU MAHRAM</b><small>' + e(lb.nama) + (lb.sub ? ' · ' + e(lb.sub) : '') + '</small></div><span class="km-kp-l">SAMBANGAN<br>&amp; JEMPUT</span></div>' +
      '<div class="km-isi"><div class="km-foto">' + (k.foto ? '<img src="' + e(k.foto) + '" alt="">' : e(inisialK(k.nama))) + '</div>' +
        '<div class="km-data"><div class="km-nama">' + e(k.nama) + '</div><span class="km-hub">' + e(k.hubungan) + '</span>' +
          '<div class="km-lbl">Mahram dari santri</div><div class="km-santri">' + s.map(function (x) { return '<div><b>' + e(x.nama) + '</b><span>' + e([x.unit, x.kelas].filter(Boolean).join(' ')) + '</span></div>'; }).join('') +
          (lebih > 0 ? '<div><b>+' + lebih + ' santri lain</b></div>' : '') + '</div></div>' +
        '<div class="km-qr"><div class="km-qr-k">' + (qr || '') + '</div><small>Pindai di<br>pos gerbang</small></div></div>' +
      '<div class="km-kaki"><span>Berlaku s.d. <b>' + e(tglPendek(k.berlaku_sampai)) + '</b></span><span class="km-kode">' + e(k.kode) + ((k.versi || 1) > 1 ? ' · K' + k.versi : '') + '</span></div>' +
      (mati ? '<span class="km-cap">' + (k.status === 'dicabut' ? 'DICABUT' : k.status === 'menunggu' ? 'BELUM AKTIF' : 'TIDAK BERLAKU') + '</span>' : '') +
    '</div>';
  }
  /** Sisi belakang: ketentuan, jadwal sambangan, kontak, tanda tangan petugas. */
  function belakang(ctx) {
    var lb = lembaga(ctx), jadwal = ctx && ctx.jadwal, kontak = ctx && ctx.kontak;
    return '<div class="km-kartu km-bl">' +
      '<div class="km-bl-j"><img src="' + logo() + '" alt="">KETENTUAN KARTU MAHRAM</div>' +
      '<ol><li>Tunjukkan kartu ini kepada petugas pos gerbang setiap menjenguk atau menjemput santri.</li>' +
        '<li>Hanya berlaku bagi pemegang yang fotonya tertera. Tidak dapat dipinjamkan.</li>' +
        '<li>Penjemputan pulang hanya dilayani bila santri memiliki izin yang sah.</li>' +
        '<li>Kartu hilang/rusak segera laporkan ke bagian perizinan; kartu lama otomatis tidak berlaku.</li></ol>' +
      '<div class="km-bl-b"><div class="km-bl-info">' + (jadwal ? 'Jadwal sambangan: <b>' + e(jadwal) + '</b><br>' : '') + (kontak ? 'Perizinan: <b>' + e(kontak) + '</b><br>' : '') +
        'Milik ' + e(lb.nama) + '. Bila menemukan kartu ini, mohon kembalikan ke pondok.</div>' +
        '<div class="km-ttd"><i></i>Bagian Perizinan</div></div>' +
    '</div>';
  }

  /** v2.0.52.1: kartu guru. k: { nama, niy, unit, qr } — QR berisi NIY; pembayaran tetap wajib PIN guru. */
  function depanGuru(k, ctx) {
    var lb = lembaga(ctx), qr = k.qr && window.Struk && Struk.qrSvg ? Struk.qrSvg(k.qr, 200) : '';
    return '<div class="km-kartu km-dp">' +
      '<div class="km-kp"><img src="' + logo() + '" alt=""><div class="km-kp-t"><b>KARTU GURU</b><small>' + e(lb.nama) + (lb.sub ? ' · ' + e(lb.sub) : '') + '</small></div><span class="km-kp-l">DOMPET<br>GURU</span></div>' +
      '<div class="km-isi kg-isi"><div class="kg-av">' + e(inisialK(k.nama)) + '</div>' +
        '<div class="km-data"><div class="km-nama">' + e(k.nama) + '</div><div class="kg-niy"><span>NIY</span><b>' + e(k.niy) + '</b></div>' + (k.unit ? '<div class="kg-unit">' + e(k.unit) + '</div>' : '') + '</div>' +
        '<div class="km-qr"><div class="km-qr-k">' + qr + '</div><small>Pindai di kasir · wajib PIN</small></div></div>' +
      '<div class="km-kaki"><span>Belanja koperasi &amp; kantin</span><span class="km-kode">NIY ' + e(k.niy) + '</span></div>' +
    '</div>';
  }
  function belakangGuru(ctx) {
    var lb = lembaga(ctx), kontak = ctx && ctx.kontak;
    return '<div class="km-kartu km-bl">' +
      '<div class="km-bl-j"><img src="' + logo() + '" alt="">KETENTUAN KARTU GURU</div>' +
      '<ol><li>Untuk belanja di kasir koperasi dan kantin pondok dengan saldo Dompet Guru.</li>' +
        '<li>Kasir memindai QR, lalu Anda mengetik PIN 6 angka sendiri. Jangan beri tahu PIN kepada siapa pun.</li>' +
        '<li>Salah PIN 3 kali: pembayaran terkunci sementara. Lupa PIN: minta Admin mengatur ulang.</li>' +
        '<li>Kartu hilang: segera ganti PIN di aplikasi SITARA (Dompet) atau lapor Admin.</li></ol>' +
      '<div class="km-bl-b"><div class="km-bl-info">' + (kontak ? 'Admin: <b>' + e(kontak) + '</b><br>' : '') + 'Milik ' + e(lb.nama) + '. Bila menemukan kartu ini, mohon kembalikan ke pondok.</div>' +
        '<div class="km-ttd"><i></i>Admin SITARA</div></div>' +
    '</div>';
  }

  /** Tampilkan kartu di layar (diskalakan agar pas lebar wadah). */
  function tampil(el, k, ctx, sisi) {
    pasangCss();
    var siap = window.Struk && Struk.muatQr ? Struk.muatQr() : Promise.resolve();
    return siap.catch(function () { }).then(function () {
      el.innerHTML = '<div class="km-layar"><div class="km-skala">' + (sisi === 'belakang' ? belakang(ctx) : depan(k, ctx)) + '</div></div>';
      var sk = el.querySelector('.km-skala'), kartu = el.querySelector('.km-kartu'), lebar = kartu.offsetWidth || 323, wadah = el.clientWidth || lebar;
      var f = Math.min(1.6, wadah / lebar);
      sk.style.transform = 'scale(' + f + ')'; sk.style.width = lebar + 'px'; sk.parentNode.style.height = Math.ceil(kartu.offsetHeight * f) + 'px';
    });
  }

  /** Cetak di jendela baru: 10 kartu per A4, halaman belakang tertukar kolomnya untuk cetak bolak-balik. */
  function cetak(data, bolakBalik, jenis) {
    var guru = jenis === 'guru', fDp = guru ? depanGuru : depan, fBl = guru ? belakangGuru : belakang, sebut = guru ? 'kartu guru' : 'kartu mahram', judulC = guru ? 'Kartu Guru' : 'Kartu Mahram';
    var w = window.open('', '_blank');
    if (!w) { if (window.UI) UI.toast('Izinkan pop-up untuk mencetak kartu.', 'tunggu'); return Promise.resolve(false); }
    w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Menyiapkan kartu…</title></head><body style="font-family:system-ui;padding:24px">Menyiapkan ' + sebut + '…</body></html>');
    var siap = Promise.all([window.Struk && Struk.muatQr ? Struk.muatQr().catch(function () { }) : null, siapLogo()]);
    return siap.catch(function () { }).then(function () {
      var ctx = { lembaga: data.lembaga, jadwal: data.jadwal, kontak: data.kontak }, kartu = data.kartu || [], lembar = [];
      for (var i = 0; i < kartu.length; i += 10) lembar.push(kartu.slice(i, i + 10));
      var base = location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
      var html = lembar.map(function (grp) {
        var dp = '<div class="km-lembar">' + grp.map(function (k) { return '<div class="km-sel">' + fDp(k, ctx) + '</div>'; }).join('') + '</div>';
        if (!bolakBalik) return dp;
        var bl = [];                                   // baris yang sama, kolom ditukar (kiri ↔ kanan)
        for (var r = 0; r < Math.ceil(grp.length / 2); r++) {
          var kiri = grp[r * 2], kanan = grp[r * 2 + 1];
          bl.push(kanan ? '<div class="km-sel">' + fBl(ctx) + '</div>' : '<div class="km-sel km-kosong"></div>');
          bl.push(kiri ? '<div class="km-sel">' + fBl(ctx) + '</div>' : '<div class="km-sel km-kosong"></div>');
        }
        return dp + '<div class="km-lembar">' + bl.join('') + '</div>';
      }).join('');
      w.document.open();
      w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><base href="' + base + '"><title>' + judulC + ' — ' + kartu.length + ' kartu</title>' +
        '<style>@page{size:A4 portrait;margin:0}html,body{margin:0;background:#fff}' + CSS + '@media screen{body{background:#E5E9E7}.km-lembar{background:#fff;margin:12px auto;box-shadow:0 2px 12px rgba(0,0,0,.15)}}</style></head><body>' + html +
        '<script>(function(){var im=[].slice.call(document.images),n=im.length,c=function(){if(--n<=0)setTimeout(function(){window.print()},250)};if(!n){setTimeout(function(){window.print()},250);return}im.forEach(function(i){if(i.complete)c();else{i.onload=c;i.onerror=c}})})()<\/script></body></html>');
      w.document.close();
      return true;
    });
  }
  /** Foto dari kamera/galeri → JPEG 360×450 (potong tengah, rasio 4:5), ±30–50 KB. */
  function kompresFoto(file) {
    return new Promise(function (ok, gagal) {
      if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (JPG/PNG).'));
      var rd = new FileReader();
      rd.onerror = function () { gagal(new Error('Foto tidak bisa dibaca.')); };
      rd.onload = function () {
        var im = new Image();
        im.onerror = function () { gagal(new Error('Format foto tidak didukung.')); };
        im.onload = function () {
          var W = 360, H = 450, c = document.createElement('canvas'); c.width = W; c.height = H;
          var r = Math.max(W / im.width, H / im.height), w = im.width * r, h = im.height * r, x = c.getContext('2d');
          x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, (H - h) / 2.6, w, h);
          ok(c.toDataURL('image/jpeg', 0.82));
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }
  return { css: CSS, pasangCss: pasangCss, kompresFoto: kompresFoto, depan: depan, belakang: belakang, depanGuru: depanGuru, belakangGuru: belakangGuru, tampil: tampil, cetak: cetak, tglPendek: tglPendek };
})();
