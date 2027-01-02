/* SITARA — qris-pondok.js (v2.0.86): tampilan bayar QRIS Pondok (QRIS dinamis + kode unik) untuk Portal Wali, Portal Mahasiswa, dan guru.
 * QR dibuat server (Tag 01=12, Tag 54=total, CRC baru); di sini hanya digambar, diunduh, dan dilaporkan "Saya sudah bayar". */
window.QrisPondok = (function () {
  'use strict';
  function biayaTeks(m) { return m && m.manual ? 'tanpa biaya layanan' : 'biaya ' + (m.tipe === 'rp' ? rp(m.nilai) : String(m.nilai).replace('.', ',') + '%'); }
  function kanvas(teks, ukuran) {
    var q = window.qrcode(0, 'M'); q.addData(teks); q.make();
    var n = q.getModuleCount(), tepi = 4, sel = Math.max(4, Math.floor((ukuran || 720) / (n + tepi * 2))), sisi = sel * (n + tepi * 2);
    var c = document.createElement('canvas'); c.width = c.height = sisi; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, sisi, sisi); x.fillStyle = '#0F172A';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + tepi) * sel, (r + tepi) * sel, sel, sel);
    return c;
  }
  function nominalHtml(total, unik) {
    var s = Number(total).toLocaleString('id-ID'), u = String(unik || ''), i = s.length - (u ? Math.max(3, u.length) : 0);
    return 'Rp ' + (u ? esc(s.slice(0, i)) + '<em>' + esc(s.slice(i)) + '</em>' : esc(s));
  }
  function isiMenunggu(r) {
    return '<div class="qp-lapor"><span class="wl-centang tunggu">' + ikon('jam') + '</span><p><b>Menunggu konfirmasi pondok</b></p>' +
      '<small>Pembayaran ' + nominalHtml(r.total, r.kode_unik) + ' sudah Anda laporkan. Petugas pondok akan mencocokkan dengan mutasi rekening. Kuitansi terbit dan Anda diberi tahu setelah dikonfirmasi.</small></div>';
  }
  /** r: { id, qris_teks, total, kode_unik, kedaluwarsa, merchant, dilapor }  o: { selesai(status), batal(id) } */
  function tampil(r, o) {
    o = o || {};
    var dilapor = !!r.dilapor, tutupStatus = '';
    var m = UI.modal({
      judul: 'Bayar dengan QRIS', sub: r.merchant ? 'Atas nama ' + r.merchant : '',
      kaki: dilapor ? '<button class="btn" data-tutup>Tutup</button>' : '<button class="btn dua" data-tutup>Nanti saja</button><button class="btn" id="qpSudah">' + ikon('centang', 'k') + ' Saya sudah bayar</button>',
      isi: dilapor ? isiMenunggu(r) :
        '<div class="qp">' +
          '<div class="qp-qr" id="qpQr">' + UI.sk(240) + '</div>' +
          '<div class="qp-nom"><small>Bayar persis</small><b>' + nominalHtml(r.total, r.kode_unik) + '</b>' +
            '<button type="button" class="btn hantu kecil" id="qpSalin">' + ikon('salin', 'k') + ' Salin nominal</button></div>' +
          (r.kode_unik ? '<p class="qp-unik">' + ikon('info', 'k') + '<span>Tiga angka terakhir (<b>' + rp(r.kode_unik) + '</b>) adalah kode unik agar pembayaran Anda mudah dikenali. Kode unik tidak hilang: masuk ke saldo/uang saku.</span></p>' : '') +
          '<ol class="qp-langkah"><li>Pindai QR ini dari aplikasi bank atau e-wallet apa pun. Di HP yang sama: tekan <b>Unduh QR</b>, lalu pilih gambarnya di menu QRIS aplikasi.</li>' +
            '<li>Pastikan nominal yang muncul <b>' + rp(r.total) + '</b>, lalu bayar.</li><li>Setelah berhasil, tekan <b>Saya sudah bayar</b>.</li></ol>' +
          '<div class="qp-aksi"><button type="button" class="btn dua kecil" id="qpUnduh">' + ikon('unduh', 'k') + ' Unduh QR</button>' + (o.batal ? '<button type="button" class="btn hantu kecil" id="qpBatal">Batalkan pembayaran</button>' : '') + '</div>' +
          (r.kedaluwarsa ? '<small class="sub qp-batas">Berlaku sampai ' + tgl(r.kedaluwarsa, true) + '</small>' : '') +
        '</div>',
      saatTutup: function () { if (o.selesai) o.selesai(tutupStatus); }
    });
    if (dilapor) return m;
    var gambar = function () {
      var w = $('#qpQr', m.el); if (!w) return;
      if (!r.qris_teks) { w.innerHTML = UI.kosong('QRIS belum tersedia', 'Hubungi pondok.', 'peringatan'); return; }
      (Struk.muatQr ? Struk.muatQr() : Promise.resolve()).then(function () {
        var c = kanvas(r.qris_teks, 720); c.setAttribute('aria-label', 'QRIS ' + rp(r.total)); c.setAttribute('role', 'img'); w.innerHTML = ''; w.appendChild(c);
      }).catch(function () { w.innerHTML = UI.kosong('QR gagal dimuat', 'Periksa koneksi internet lalu buka lagi.', 'peringatan'); });
    };
    gambar();
    $('#qpSalin', m.el).addEventListener('click', function () { var t = String(r.total); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { UI.toast('Nominal ' + rp(r.total) + ' disalin.'); }); });
    $('#qpUnduh', m.el).addEventListener('click', function () {
      var c = $('#qpQr canvas', m.el); if (!c) return UI.toast('QR belum siap.', 'tunggu');
      var a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = 'QRIS-' + r.total + '.png'; document.body.appendChild(a); a.click(); a.remove();
      UI.toast('Gambar QR disimpan. Buka aplikasi bank → QRIS → pilih dari galeri.');
    });
    var bb = $('#qpBatal', m.el);
    if (bb) bb.addEventListener('click', function () { UI.konfirmasi('Batalkan pembayaran', 'Batalkan QRIS ini? <b>Jangan batalkan bila Anda sudah membayar</b>, tekan "Saya sudah bayar" saja.', 'Batalkan', true).then(function (y) { if (!y) return; m.tutup(); o.batal(r.id); }); });
    $('#qpSudah', m.el).addEventListener('click', function () {
      var b = this;
      UI.tombolSibuk(b, T('qris.klaim', { id: r.id }).then(function (x) {
        tutupStatus = x.status;
        $('.modal-isi', m.el).innerHTML = x.status === 'lunas' ? '<div class="qp-lapor"><span class="wl-centang">' + ikon('centang') + '</span><p><b>Pembayaran sudah dikonfirmasi</b></p><small>Kuitansi ' + esc(x.no_kuitansi || '') + '.</small></div>' : isiMenunggu(r);
        $('.modal-kaki', m.el).innerHTML = '<button class="btn" data-tutup>Tutup</button>';
        UI.toast(x.pesan || 'Pembayaran dilaporkan.');
      })).catch(UI.galat);
    });
    return m;
  }
  return { tampil: tampil, biayaTeks: biayaTeks, nominalHtml: nominalHtml };
})();

/* v2.0.86: konfirmasi QRIS oleh Bendahara — dipakai di Perlu Tindakan dan Pembayaran Online */
window.QrisKonfirmasi = {
  cocok: function (id, n, btn, selesai) {
    return UI.konfirmasi('Konfirmasi pembayaran QRIS', 'Buka aplikasi bank/merchant pondok. Sudah ada uang masuk <b>' + rp(n) + '</b> (persis sampai 3 digit terakhir)?', 'Ya, sudah masuk').then(function (y) {
      if (y) UI.tombolSibuk(btn, T('qris.putuskan', { id: id, cocok: true, nominal: n }).then(function (x) { UI.toast(x.pesan); if (selesai) selesai(); else Router.muatUlang(); })).catch(UI.galat);
    });
  },
  tolak: function (id, n, selesai) {
    UI.modal({ judul: 'Tolak pembayaran ' + rp(n), ok: 'Tolak', isi: '<div class="f"><label for="oqAlasan">Alasan (dibaca wali)</label><textarea class="in" id="oqAlasan" rows="3" placeholder="mis. Tidak ada uang masuk Rp' + n.toLocaleString('id-ID') + ' sampai hari ini"></textarea></div>',
      saatOk: function (el) { var a = $('#oqAlasan', el).value.trim(); if (a.length < 5) { UI.toast('Tulis alasan minimal 5 huruf.', 'tunggu'); return false; } T('qris.putuskan', { id: id, cocok: false, alasan: a }).then(function (x) { UI.toast(x.pesan); if (selesai) selesai(); else Router.muatUlang(); }).catch(UI.galat); return true; } });
  }
};
