/* SITARA — kopontren.js (v2.0.19): unit KOPONTREN pengelola dana titipan
 * (uang saku & tabungan santri, saldo guru, Dompet Wali).
 * Menampilkan posisi dana titipan (di rekening, di kas Kopontren, masih di kas pondok), serah terima kas pondok ↔ kas Kopontren,
 * dan mutasi kas Kopontren. Kabag menyerahkan dana titipan; Manajer Kopontren menerima atau mengembalikan ke kas pondok. */
var Kopontren = (function () {
  var ST = { menunggu: ['Menunggu konfirmasi', 'tunggu'], diterima: ['Diterima', 'ok'], ditolak: ['Ditolak', 'gagal'], dibatalkan: ['Dibatalkan', 'abu'] };
  function pil(st) { var l = ST[st]; return l ? '<span class="pil ' + l[1] + '">' + l[0] + '</span>' : esc(st); }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }

  function ajukan(d, keKp) {
    var pos = d.posisi, saran = keKp ? Math.max(0, Math.min(pos.di_pondok, d.kas_pondok)) : 0;
    UI.modal({ judul: keKp ? 'Serahkan dana titipan ke ' + d.nama : 'Kembalikan dana ke kas pondok', sub: keKp ? 'Dari kas pondok (Buku Kas)' : 'Dari kas ' + d.nama, ok: 'Ajukan',
      isi: '<div class="f"><label for="kpN">Nominal <span class="wajib">*</span></label><input class="in" id="kpN" inputmode="numeric" value="' + (saran > 0 ? saran : '') + '"></div>' +
        '<div class="f"><label for="kpK">Keterangan</label><input class="in" id="kpK" maxlength="200" placeholder="' + (keKp ? 'mis. Setoran titipan loket 23–25 Des' : 'mis. Kas loket menipis karena tarik tunai') + '"></div>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>' + (keKp ? 'Dana titipan yang masih di kas pondok: <b>' + rp(Math.max(0, pos.di_pondok)) + '</b>. Uang dicatat pindah setelah Manajer ' + esc(d.nama) + ' menghitung dan menekan <b>Terima</b>.'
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

Router.daftar('kopontren', {
  judul: 'Kopontren',
  muat: function () { return [['kopontren.data', {}]]; },
  render: function (ctx) {
    return Q('kopontren.data', {}).then(function (d) {
      if (ctx.basi()) return;
      if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kopontren</h1></div></div>' + UI.kosong('Tabel Kopontren belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha'); return; }
      var p = d.posisi, w = p.kewajiban, menunggu = d.serah.filter(function (s) { return s.status === 'menunggu'; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + esc(d.nama) + '</h1><p>Pengelola dana titipan: uang saku & tabungan santri, saldo guru, dan Dompet Wali. Loket pusat tetap melayani setor & tarik; dananya diserahkan ke ' + esc(d.nama) + '.</p></div>' +
        '<div class="aksi">' + (d.boleh.serah_ke_kp ? '<button class="btn" id="kpSerah">' + ikon('kirim', 'k') + ' Serahkan ke ' + esc(d.nama) + '</button>' : '') +
        (d.boleh.serah_ke_pondok ? '<button class="btn dua" id="kpKembali">' + ikon('tukar', 'k') + ' Kembalikan ke kas pondok</button>' : '') + '</div></div>' +
        (menunggu.length ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div>' + menunggu.map(function (s) { return esc(s.label) + ' ' + rp(s.nominal) + (s.boleh_putus ? ' — <a href="#" data-buka="' + esc(s.id) + '">hitung lalu terima</a>' : ' — menunggu konfirmasi'); }).join('<br>') + '</div></div>' : '') +
        '<div class="grid g4 mb">' + kpiKartu('Total dana titipan', rp(w.total), 'Kewajiban kepada santri, guru, wali & unit usaha', 'uangsaku') +
          kpiKartu('Di kas ' + d.nama, rp(p.di_kopontren), 'Uang tunai yang dipegang Manajer', 'bukukas', 'hijau') +
          kpiKartu('Di rekening yayasan', rp(p.di_bank), 'Pos titipan (dari isi saldo online)', 'bank', 'biru') +
          kpiKartu('Masih di kas pondok', rp(p.di_pondok), p.di_pondok > 0 ? 'Perlu diserahkan ke ' + esc(d.nama) : p.di_pondok < 0 ? 'Kas pondok menalangi; kembalikan dari ' + esc(d.nama) : 'Sudah seimbang', 'kas', p.di_pondok ? 'emas' : '') + '</div>' +
        '<div class="kartu p mb"><h3>Rincian dana titipan</h3><div class="op-rinci mt"><span>Uang saku santri ' + rp(w.saku) + '</span><span>Tabungan santri ' + rp(w.tabungan) + '</span><span>Saldo guru ' + rp(w.guru) + '</span><span>Dompet Wali ' + rp(w.wali) + '</span><span>Belum dibayar ke unit usaha ' + rp(w.usaha) + '</span></div>' +
          '<p class="sub mt">Masih di kas pondok = total dana titipan − di rekening − di kas ' + esc(d.nama) + '. Angka ini bertambah saat loket menerima titipan atau dana gaji guru, dan berkurang saat loket melayani tarik tunai atau membayar pencairan usaha.</p></div>' +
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
      var b1 = $('#kpSerah', ctx.el); if (b1) b1.addEventListener('click', function () { Kopontren.ajukan(d, true); });
      var b2 = $('#kpKembali', ctx.el); if (b2) b2.addEventListener('click', function () { Kopontren.ajukan(d, false); });
      $$('[data-buka]', ctx.el).forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); var s = d.serah.filter(function (x) { return x.id === b.dataset.buka; })[0]; if (s) Kopontren.buka(s); }); });
    });
  }
});
