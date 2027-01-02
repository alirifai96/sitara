/* SITARA — online.js: pengaturan & pemantauan pembayaran online Midtrans (Admin/Kabag). */
Router.daftar('online', {
  judul: 'Pembayaran Online',
  muat: function () { return [['online.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua';
    return Q('online.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkas, s = d.setelan, admin = Sesi.is('ADMIN'), webhook = urlNotifMidtrans(), finishUrl = location.origin + location.pathname.replace(/[^/]*$/, '') + 'wali.html';
      var PIL = { pending: ['tunggu', 'Menunggu bayar'], cek: ['tunggu', 'Menunggu konfirmasi'], ditolak: ['gagal', 'Ditolak'], lunas: ['ok', 'Lunas'], kedaluwarsa: ['abu', 'Kedaluwarsa'], batal: ['abu', 'Dibatalkan'], gagal: ['gagal', 'Gagal'], perlu_cek: ['gagal', 'Perlu dicek'] };
      var pil = function (x) { var p = PIL[x] || ['abu', x]; return '<span class="pil ' + p[0] + '">' + p[1] + '</span>'; };
      var kop = !!d.kopontren; if (kop) { s = { server: {}, biaya: [] }; admin = false; }   // v2.0.83: Manajer Kopontren melihat dana titipan saja, tanpa setelan
      var siap = !kop && s.server.ada && s.aktif;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + (kop ? 'Titipan Masuk Online' : 'Pembayaran Online') + '</h1><p>' + (kop ? 'Isi uang saku, tabungan, Dompet Wali, dan saldo guru yang dibayar lewat Midtrans. Saldo bertambah otomatis saat lunas.' : 'Wali membayar tagihan lewat Midtrans (VA, QRIS, GoPay, ShopeePay). Pelunasan otomatis.') + '</p></div></div>' +
        '<div class="grid ' + (kop ? 'g3' : 'g4') + ' mb">' + kpiKartu(kop ? 'Titipan masuk bulan ini' : 'Diterima bulan ini', rp(r.lunasBulan), r.jumlah + ' transaksi', 'bank', '') + kpiKartu('Biaya layanan bulan ini', rp(r.biayaBulan), 'dibayar wali, di luar ' + (kop ? 'saldo' : 'tagihan'), 'info', 'biru') +
          kpiKartu('Menunggu bayar', String(r.pending), 'transaksi', 'jam', r.pending ? 'emas' : '') + (kop ? '' : kpiKartu('Status', siap ? 'Aktif' : 'Nonaktif', s.produksi ? 'Midtrans Production' : 'Midtrans Sandbox (uji coba)', siap ? 'centang' : 'peringatan', siap ? '' : 'merah')) + '</div>' +
        (admin ? '<div class="bantu info hp-saja mb">' + ikon('info', 'k') + '<span>Pengaturan Midtrans dan biaya layanan dibuka di laptop/komputer.</span></div><div class="grid g2 mb on-grid desk"><div class="kartu p on-set"><h3>Sambungan Midtrans</h3>' +
            '<div class="f"><label for="onKey">Server Key</label><div class="baris-aksi"><input class="in" type="password" id="onKey" autocomplete="off" placeholder="' + esc(s.server.ada ? s.server.samar : 'SB-Mid-server-… / Mid-server-…') + '"><button class="btn dua" id="onKeyS">Simpan</button></div><small class="sub">Dari dashboard Midtrans → Settings → Access Keys. Disimpan di Script Properties, tidak pernah ditampilkan utuh.</small></div>' +
            '<div class="f"><label for="onCk">Client Key</label><input class="in" id="onCk" autocomplete="off" value="' + esc(s.client_key) + '" placeholder="SB-Mid-client-… / Mid-client-…"><small class="sub">Kunci publik untuk membuka jendela bayar Midtrans langsung di dalam Portal Wali (tanpa pindah halaman).</small></div>' +
            '<label class="cek"><input type="checkbox" id="onProd"' + (s.produksi ? ' checked' : '') + '> Mode Production (uang sungguhan)</label>' +
            '<label class="cek"><input type="checkbox" id="onAktif"' + (s.aktif ? ' checked' : '') + '> Tampilkan tombol Bayar online di Portal Wali</label>' +
            '<label class="cek"><input type="checkbox" id="onTopup"' + (s.topup ? ' checked' : '') + '> Wali boleh isi uang saku & tabungan dari rumah</label>' +
            '<label class="cek"><input type="checkbox" id="onTopupGuru"' + (s.topup_guru ? ' checked' : '') + '> Guru boleh isi saldo dompet secara online</label>' +
            '<div class="f mt on-biaya"><label for="onMaks">Maksimal isi saldo per transaksi</label><div class="on-in"><input class="in" id="onMaks" inputmode="numeric" value="' + esc(Number(s.maks_topup || 0).toLocaleString('id-ID')) + '"><span>Rp</span></div></div>' +
            '<div class="f mt"><label>URL notifikasi (tempel di Midtrans → Settings → Payment → Notification URL)</label><div class="baris-aksi"><input class="in" readonly id="onHook" value="' + esc(webhook) + '"><button class="btn dua" id="onHookS">Salin</button></div>' +
              '<span class="bantu">Lewat perantara <code>/api/midtrans</code> di situs Vercel ini, karena Midtrans menolak pengalihan 302 dari Apps Script. ' + (/\.vercel\.app$|localhost/.test(location.hostname) ? '' : '<b>Perantara hanya berjalan bila frontend di-hosting di Vercel.</b> ') + '</span></div>' +
            '<div class="f mt"><label>Finish / Unfinish / Error Redirect URL (Midtrans → Settings → Snap Preferences)</label><div class="baris-aksi"><input class="in" readonly id="onFin" value="' + esc(finishUrl) + '"><button class="btn dua" id="onFinS">Salin</button></div></div>' +
            '<div class="baris-aksi mt"><button class="btn dua" id="onUji">' + ikon('segar', 'k') + ' Uji koneksi</button><button class="btn" id="onSimpan">' + ikon('simpan', 'k') + ' Simpan setelan</button></div></div>' +
          '<div class="kartu p on-set"><h3>Biaya layanan (dibayar wali)</h3><p class="sub">Ditambahkan di atas tagihan dan ditampilkan sebelum wali membayar. Tagihan tetap lunas sebesar nominalnya.</p>' +
            s.biaya.map(function (b) { return '<div class="f on-biaya"><label for="ob_' + b.id + '">' + esc(b.label) + '</label><div class="on-in"><input class="in" id="ob_' + b.id + '" data-biaya="' + b.kunci + '" inputmode="decimal" value="' + esc(String(b.nilai).replace('.', ',')) + '"><span>' + (b.tipe === 'rp' ? 'Rp / transaksi' : '% dari tagihan') + '</span></div></div>'; }).join('') +
            '<p class="sub">Isi 0 bila biaya ditanggung pondok.</p></div></div>' : '') +
        (admin ? kartuSetelanQris(d.qris || {}) : '') +   // v2.0.83
        (PERAN_QRIS.indexOf(Sesi.me.peran) > -1 ? '<div id="onQris"></div>' : '') +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="onCari" placeholder="Cari santri, nomor transaksi, kuitansi…"></div><select class="in" id="onF">' + UI.pilihan([{ v: 'semua', l: 'Semua status' }, { v: 'pending', l: 'Menunggu bayar' }, { v: 'cek', l: 'Menunggu konfirmasi' }, { v: 'lunas', l: 'Lunas' }, { v: 'ditolak', l: 'Ditolak' }, { v: 'kedaluwarsa', l: 'Kedaluwarsa' }, { v: 'batal', l: 'Dibatalkan' }], st.f) + '</select></div><div id="onTbl"></div></div>';
      var t = new Tabel({ el: $('#onTbl', ctx.el), cari: ['santri', 'id', 'no_kuitansi'], kosong: 'Belum ada transaksi online', klik: function (x) { if (x.no_kuitansi) Kuitansi.buka(x.no_kuitansi); },
        kartu: function (x) { return UI.itemHp({ ikon: 'bank', ikonWarna: x.status === 'pending' ? 'emas' : '', judul: x.santri || x.id, pil: pil(x.status), sub: x.metode_label + ' · ' + tgl(x.dibuat, true) + (x.no_kuitansi ? ' · ' + x.no_kuitansi : ''), kanan: rp(x.total), kananSub: x.biaya ? 'biaya ' + rp(x.biaya) : '' }); },
        kolom: [{ judul: 'Dibuat', isi: function (x) { return tgl(x.dibuat, true); } }, { judul: 'Transaksi', isi: function (x) { return '<span class="tbl">' + esc(x.id) + '</span>' + (x.no_kuitansi ? '<div class="sub">' + esc(x.no_kuitansi) + '</div>' : ''); } },
          { judul: 'Santri / guru', isi: function (x) { return '<b>' + esc(x.santri) + '</b><div class="sub">' + (x.jenis === 'guru' ? 'Isi saldo guru' : x.jenis === 'saku' ? 'Isi uang saku' : x.jenis === 'tabungan' ? 'Setor tabungan' : x.jenis === 'dompet_wali' ? 'Isi Dompet Wali' : x.items.length + ' tagihan') + '</div>'; } }, { judul: 'Metode', isi: function (x) { return esc(x.metode_label) + (x.payment_type ? '<div class="sub">' + esc(x.payment_type) + '</div>' : ''); } },
          { judul: 'Nominal', n: 1, isi: function (x) { return rp(x.nominal); } }, { judul: 'Biaya', n: 1, isi: function (x) { return rp(x.biaya); } }, { judul: 'Total', n: 1, isi: function (x) { return '<b>' + rp(x.total) + '</b>'; } },
          { judul: 'Status', isi: function (x) { return pil(x.status) + (x.dibayar ? '<div class="sub">' + tgl(x.dibayar, true) + '</div>' : ''); } },
          { judul: '', isi: function (x) { return x.status === 'pending' ? '<button class="btn dua kecil" data-oncek="' + esc(x.id) + '">Cek status</button>' : ''; } }] });
      t.saring.status = function (x) { return st.f === 'semua' || x.status === st.f; };
      if ($('#onQris', ctx.el)) muatKonfirmasiQris(ctx);
      if (admin) pasangSetelanQris(ctx, d.qris || {});
      t.pasangCari($('#onCari', ctx.el)); t.isi(d.rows);
      $('#onF', ctx.el).addEventListener('change', function () { st.f = this.value; t.hal = 1; t.gambar(); });
      ctx.el.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.oncek) { e.stopPropagation(); return UI.tombolSibuk(b, T('online.cek', { id: b.dataset.oncek }).then(function (x) { UI.toast(x.pesan || x.status); Router.muatUlang(); })).catch(UI.galat); }
        if (b.id === 'onKeyS') { var v = $('#onKey', ctx.el).value.trim(); if (!v) return UI.toast('Tempel Server Key dulu.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: 'MIDTRANS_SERVER_KEY', nilai: v }).then(function (x) { UI.toast(x.pesan || 'Server Key disimpan.'); Router.muatUlang(); })).catch(UI.galat); }
        if (b.id === 'onFinS') { var fz = $('#onFin', ctx.el); fz.select(); if (navigator.clipboard) navigator.clipboard.writeText(fz.value).then(function () { UI.toast('URL disalin.'); }); else document.execCommand('copy'); return; }
        if (b.id === 'onHookS') { var h = $('#onHook', ctx.el); h.select(); if (navigator.clipboard) navigator.clipboard.writeText(h.value).then(function () { UI.toast('URL disalin.'); }); else document.execCommand('copy'); return; }
        if (b.id === 'onUji') return UI.tombolSibuk(b, T('online.uji', {}).then(function (x) { UI.toast(x.pesan); })).catch(UI.galat);
        if (b.id === 'onSimpan') {
          var ck = $('#onCk', ctx.el).value.trim();
          if (ck && !/^(SB-)?Mid-client-[\w-]+$/.test(ck)) return UI.toast('Client Key diawali Mid-client- atau SB-Mid-client-.', 'gagal');
          var nilai = { BAYAR_ONLINE_AKTIF: $('#onAktif', ctx.el).checked ? 'ya' : 'tidak', MIDTRANS_PRODUKSI: $('#onProd', ctx.el).checked ? 'ya' : 'tidak', MIDTRANS_CLIENT_KEY: ck,
            TOPUP_ONLINE_AKTIF: $('#onTopup', ctx.el).checked ? 'ya' : 'tidak', TOPUP_GURU_AKTIF: $('#onTopupGuru', ctx.el).checked ? 'ya' : 'tidak', MAKS_TOPUP_ONLINE: String(angka($('#onMaks', ctx.el).value) || 0) };
          $$('[data-biaya]', ctx.el).forEach(function (i) { nilai[i.dataset.biaya] = String(i.value || '0').replace(/[^\d,.]/g, '').replace(',', '.') || '0'; });
          var lanjut = function () { return UI.tombolSibuk(b, T('pengaturan.simpan', { nilai: nilai }).then(function () { UI.toast('Setelan pembayaran online disimpan.'); Router.muatUlang(); })).catch(UI.galat); };
          if (nilai.MIDTRANS_PRODUKSI === 'ya' && !s.produksi) return UI.konfirmasi('Mode Production', 'Wali akan membayar dengan <b>uang sungguhan</b>. Pastikan Server Key yang tersimpan adalah kunci Production (Mid-server-…).', 'Aktifkan', true).then(function (y) { if (y) lanjut(); });
          return lanjut();
        }
      });
    });
  }
});

/* v2.0.76: Midtrans menolak pengalihan 302 dari Apps Script → notifikasi lewat perantara Vercel /api/midtrans (meneruskan & menjawab 200). */
function urlNotifMidtrans() {
  var gas = String(CFG.GAS_API_URL || ''), m = gas.match(/\/macros\/s\/([\w-]+)\/exec/);
  if (!m) return gas;
  return location.origin + location.pathname.replace(/[^/]*$/, '') + 'api/midtrans?id=' + m[1];
}

/* ================= v2.0.83: QRIS Pondok ================= */
var PERAN_QRIS = ['BENDAHARA', 'KABAG', 'MANAJER_KOPONTREN'];
function kartuSetelanQris(q) {
  return '<div class="kartu p mb on-qris desk"><div class="kartu-kepala tanpa-garis"><div><h3>QRIS Pondok (tanpa payment gateway)</h3><p class="sub">QRIS statis pondok diubah otomatis menjadi QRIS dinamis dengan nominal + kode unik. Wali membayar tanpa biaya layanan; Bendahara/Kabag mencocokkan mutasi lalu menekan Cocok.</p></div>' +
    '<span class="pil ' + (q.ada && q.aktif ? 'ok' : 'abu') + '">' + (q.ada && q.aktif ? 'Aktif' : q.ada ? 'Nonaktif' : 'Belum diisi') + '</span></div>' +
    '<div class="grid g2 on-qris-isi"><div>' +
      '<div class="f"><label for="oqTeks">Kode QRIS statis pondok</label><textarea class="in mono" id="oqTeks" rows="4" placeholder="000201010211…6304XXXX" spellcheck="false"></textarea>' +
        '<small class="sub">Tempel teks QRIS, atau baca dari gambar QRIS resmi pondok (stiker/berkas dari bank atau e-wallet merchant). Jangan memakai QRIS milik orang lain.</small></div>' +
      '<div class="baris-aksi"><label class="btn dua kecil">' + ikon('kamera', 'k') + ' Baca dari gambar<input type="file" accept="image/*" id="oqGambar" hidden></label><span class="sub" id="oqCek"></span></div>' +
      '<label class="cek mt"><input type="checkbox" id="oqAktif"' + (q.aktif ? ' checked' : '') + '> <span>Tampilkan QRIS Pondok sebagai pilihan bayar di Portal Wali, Portal Mahasiswa, dan dompet guru</span></label>' +
      '<div class="baris-aksi mt"><button class="btn" id="oqSimpan">' + ikon('simpan', 'k') + ' Simpan QRIS Pondok</button>' + (q.ada ? '<button class="btn hantu" id="oqHapus">Hapus kode QRIS</button>' : '') + '</div></div>' +
    '<div class="on-qris-pratinjau">' + (q.ada ? '<div class="sub">Tersimpan: <b>' + esc(q.merchant) + '</b>' + (q.kota ? ' · ' + esc(q.kota) : '') + '</div><div id="oqContoh" class="oq-contoh"></div><small class="sub">Contoh QR dinamis Rp10.000. Pindai dengan aplikasi bank untuk memastikan nama merchant dan nominal benar. <b>Jangan dibayar.</b></small>' : UI.kosong('Belum ada QRIS', 'Tempel kode QRIS statis pondok untuk mulai.', 'bank')) + '</div></div></div>';
}
function pasangSetelanQris(ctx, q) {
  var teks = $('#oqTeks', ctx.el); if (!teks) return;
  var cekEl = $('#oqCek', ctx.el), periksa = function () {
    var v = teks.value.replace(/[\r\n\t]+/g, '').trim(); if (!v) { cekEl.textContent = ''; return null; }
    var hasil = cekQrisLokal(v); cekEl.innerHTML = hasil.ok ? '<span class="ok-teks">' + ikon('centang', 'k') + ' ' + esc(hasil.nama || 'QRIS sah') + '</span>' : '<span class="gagal-teks">' + esc(hasil.pesan) + '</span>'; return hasil.ok ? v : null;
  };
  teks.addEventListener('input', periksa);
  if (q.contoh && $('#oqContoh', ctx.el)) Struk.muatQr().then(function () { var w = $('#oqContoh', ctx.el); if (w) w.innerHTML = Struk.qrSvg(q.contoh, 180); }).catch(function () { });
  $('#oqGambar', ctx.el).addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    cekEl.textContent = 'Membaca gambar…';
    bacaQrGambar(f).then(function (isi) { teks.value = isi; periksa(); }).catch(function (er) { cekEl.innerHTML = '<span class="gagal-teks">' + esc(er.message) + '</span>'; });
    this.value = '';
  });
  $('#oqSimpan', ctx.el).addEventListener('click', function () {
    var b = this, v = teks.value.trim(), p = { aktif: $('#oqAktif', ctx.el).checked };
    if (v) { if (!periksa()) return UI.toast('Kode QRIS belum sah.', 'gagal'); p.teks = v; }
    else if (!q.ada && p.aktif) return UI.toast('Isi kode QRIS pondok dulu.', 'tunggu');
    UI.tombolSibuk(b, T('qris.setelan', p).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); })).catch(UI.galat);
  });
  var h = $('#oqHapus', ctx.el);
  if (h) h.addEventListener('click', function () { UI.konfirmasi('Hapus kode QRIS', 'QRIS Pondok akan hilang dari pilihan bayar. Pembayaran yang sudah dilaporkan tetap bisa dikonfirmasi.', 'Hapus', true).then(function (y) { if (y) UI.tombolSibuk(h, T('qris.setelan', { teks: '', aktif: false }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); })).catch(UI.galat); }); });
}
/** Pemeriksaan cepat di browser (server tetap memeriksa ulang). */
function cekQrisLokal(q) {
  var crc = function (s) { var c = 0xffff; for (var i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; } return ('000' + c.toString(16).toUpperCase()).slice(-4); };
  if (!/^000201/.test(q)) return { ok: false, pesan: 'Bukan kode QRIS (harus diawali 000201).' };
  if (!(q.slice(-8, -4) === '6304' && crc(q.slice(0, -4)) === q.slice(-4).toUpperCase())) return { ok: false, pesan: 'Kode QRIS rusak atau terpotong.' };
  var i = 0, nama = '';
  while (i + 4 <= q.length - 8) { var t = q.slice(i, i + 2), n = parseInt(q.slice(i + 2, i + 4), 10); if (isNaN(n)) break; if (t === '59') nama = q.slice(i + 4, i + 4 + n); i += 4 + n; }
  return { ok: true, nama: nama };
}
function bacaQrGambar(berkas) {
  return new Promise(function (ok, gagal) {
    var img = new Image(), url = URL.createObjectURL(berkas);
    img.onerror = function () { gagal(new Error('Gambar tidak dapat dibuka.')); };
    img.onload = function () {
      var sk = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var jsqr = function () {
        var jalan = function () { var r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); r && r.data ? ok(r.data) : gagal(new Error('Kode QR tidak ditemukan di gambar.')); };
        if (window.jsQR) return jalan();
        var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; s.onload = jalan; s.onerror = function () { gagal(new Error('Pembaca QR gagal dimuat. Periksa internet.')); }; document.head.appendChild(s);
      };
      if ('BarcodeDetector' in window) { try { new window.BarcodeDetector({ formats: ['qr_code'] }).detect(c).then(function (r) { r && r[0] && r[0].rawValue ? ok(r[0].rawValue) : jsqr(); }, jsqr); } catch (e) { jsqr(); } }
      else jsqr();
    };
    img.src = url;
  });
}
function muatKonfirmasiQris(ctx) {
  var box = $('#onQris', ctx.el);
  Q('qris.list', {}, { paksa: true }).then(function (d) {
    if (ctx.basi() || !box) return;
    var tunggu = d.rows.filter(function (r) { return r.status === 'cek'; }), belum = d.rows.filter(function (r) { return r.status === 'pending'; });
    if (!d.aktif && !tunggu.length && !belum.length) { box.innerHTML = ''; return; }
    var jenisTeks = function (x) { return x.jenis === 'guru' ? 'Isi saldo guru' : x.jenis === 'saku' ? 'Isi uang saku' : x.jenis === 'tabungan' ? 'Setor tabungan' : x.jenis === 'dompet_wali' ? 'Isi Dompet Wali' : x.items.filter(function (i) { return i.id_tagihan; }).length + ' tagihan'; };
    var baris = function (x, bisa) {
      return '<div class="oq-baris' + (x.status === 'cek' ? ' lapor' : '') + '"><div class="oq-nom"><span>' + QrisPondok.nominalHtml(x.total, x.kode_unik) + '</span><small>kode unik ' + rp(x.kode_unik) + '</small></div>' +
        '<div class="oq-siapa"><b>' + esc(x.santri || x.pembayar) + '</b><span>' + esc(jenisTeks(x)) + ' · ' + esc(x.pembayar || '') + '</span><small>' + (x.status === 'cek' ? 'Dilapor sudah bayar · dibuat ' : 'Belum dilapor · dibuat ') + tgl(x.dibuat, true) + '</small></div>' +
        (bisa ? '<div class="oq-aksi"><button class="btn kecil" data-oqcocok="' + esc(x.id) + '" data-n="' + x.total + '">' + ikon('centang', 'k') + ' Cocok</button><button class="btn hantu kecil" data-oqtolak="' + esc(x.id) + '" data-n="' + x.total + '">Tolak</button></div>' : '') + '</div>';
    };
    box.innerHTML = '<div class="kartu mb oq-kartu"><div class="kartu-kepala"><div><h3>Konfirmasi QRIS Pondok</h3><p class="sub">Cocokkan nominal <b>sampai 3 digit terakhir</b> dengan mutasi masuk di aplikasi bank/merchant' + (d.merchant ? ' ' + esc(d.merchant) : '') + ', lalu tekan Cocok. Kuitansi terbit dan wali diberi tahu otomatis.</p></div>' + (tunggu.length ? '<span class="pil tunggu">' + tunggu.length + ' menunggu</span>' : '') + '</div>' +
      (tunggu.length ? tunggu.map(function (x) { return baris(x, true); }).join('') : '<div class="p">' + UI.kosong('Tidak ada yang menunggu konfirmasi', 'Pembayaran yang dilaporkan wali akan muncul di sini.', 'centang') + '</div>') +
      (belum.length ? '<details class="oq-belum"><summary>' + belum.length + ' QRIS belum dilapor wali</summary><p class="sub">Bila mutasinya sudah masuk walau wali belum menekan "Saya sudah bayar", Anda tetap bisa mengonfirmasi.</p>' + belum.map(function (x) { return baris(x, true); }).join('') + '</details>' : '') + '</div>';
    box.onclick = function (e) {
      var b = e.target.closest('[data-oqcocok],[data-oqtolak]'); if (!b) return;
      var id = b.dataset.oqcocok || b.dataset.oqtolak, n = Number(b.dataset.n);
      if (b.dataset.oqcocok) return UI.konfirmasi('Konfirmasi pembayaran', 'Sudah ada mutasi masuk <b>' + rp(n) + '</b> (persis sampai 3 digit terakhir)?', 'Ya, cocok').then(function (y) {
        if (y) UI.tombolSibuk(b, T('qris.putuskan', { id: id, cocok: true, nominal: n }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); })).catch(UI.galat); });
      UI.modal({ judul: 'Tolak pembayaran ' + rp(n), ok: 'Tolak', isi: '<div class="f"><label for="oqAlasan">Alasan (dibaca wali)</label><textarea class="in" id="oqAlasan" rows="3" placeholder="mis. Tidak ada mutasi masuk Rp' + n.toLocaleString('id-ID') + ' sampai hari ini"></textarea></div>',
        saatOk: function (el) { var a = $('#oqAlasan', el).value.trim(); if (a.length < 5) { UI.toast('Tulis alasan minimal 5 huruf.', 'tunggu'); return false; } T('qris.putuskan', { id: id, cocok: false, alasan: a }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); }).catch(UI.galat); return true; } });
    };
  }).catch(function (er) { if (box) box.innerHTML = ''; UI.galat(er); });
}

