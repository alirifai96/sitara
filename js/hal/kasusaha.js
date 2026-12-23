/* SITARA — kasusaha.js (v2.0.12): Kas Unit Usaha.
 * Saldo tunai tiap unit usaha (kantin/koperasi) dari pencairan penjualan, dikelola Pengelola Unit Usaha:
 * catat pengeluaran (belanja stok, operasional, …), setor balik ke Kabag (diterima/ditolak), laporan mutasi & per kategori. */
var KasUsaha = (function () {
  var JENIS = { pencairan: 'Pencairan penjualan', pengeluaran: 'Pengeluaran', setor_kabag: 'Setor ke Kabag', setor_ditolak: 'Setoran ditolak (kembali)' };
  var ST = { menunggu: ['Menunggu diterima', 'tunggu'], diterima: ['Diterima Kabag', 'ok'], ditolak: ['Ditolak', 'gagal'] };
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }
  function pil(st) { var l = ST[st]; return l ? '<span class="pil ' + l[1] + '">' + l[0] + '</span>' : ''; }

  function keluar(d, u) {
    UI.modal({ judul: 'Catat pengeluaran', sub: u.nama + ' · saldo ' + rp(u.saldo), ok: 'Simpan',
      isi: '<div class="f"><label for="kuKat">Kategori</label><select class="in" id="kuKat">' + UI.pilihan(d.daftar_kategori.map(function (k) { return { v: k, l: k }; }), 'Belanja stok') + '</select></div>' +
        '<div class="f"><label for="kuN">Nominal <span class="wajib">*</span></label><input class="in" id="kuN" inputmode="numeric"></div>' +
        '<div class="f"><label for="kuK">Keterangan <span class="wajib">*</span></label><input class="in" id="kuK" maxlength="200" placeholder="mis. Belanja roti & air mineral di toko Berkah"></div>' +
        '<div class="f"><label for="kuF">Foto nota (opsional, maks 4 MB)</label><input class="in" type="file" id="kuF" accept="image/*,application/pdf" style="padding-top:8px"></div>',
      siap: function (el) { UI.rpInput($('#kuN', el)); },
      saatOk: function (el) {
        var f = $('#kuF', el).files[0], kirim = function (bukti) { return T('kasusaha.keluar', { id_usaha: u.id, kategori: $('#kuKat', el).value, nominal: angka($('#kuN', el).value), keterangan: $('#kuK', el).value.trim(), bukti: bukti || '', bukti_nama: f ? f.name : '' }).then(selesai); };
        if (!f) return kirim();
        if (f.size > 4 * 1024 * 1024) { UI.toast('Ukuran bukti maksimal 4 MB.', 'gagal'); return false; }
        return new Promise(function (ok, gagal) { var rd = new FileReader(); rd.onload = function () { kirim(rd.result).then(ok, gagal); }; rd.onerror = gagal; rd.readAsDataURL(f); });
      } });
  }
  function setor(d, u) {
    UI.modal({ judul: 'Setor ke Kabag Keuangan', sub: u.nama + ' · saldo ' + rp(u.saldo), ok: 'Catat setoran',
      isi: '<div class="f"><label>Jenis setoran</label><div class="rk-radio">' + Object.keys(d.tujuan).map(function (k, i) { return '<label><input type="radio" name="kuTj" value="' + k + '"' + (i ? '' : ' checked') + '> ' + esc(d.tujuan[k]) + '</label>'; }).join('') + '</div></div>' +
        '<div class="f"><label for="kuSN">Nominal <span class="wajib">*</span></label><input class="in" id="kuSN" inputmode="numeric"></div>' +
        '<div class="f"><label for="kuSK">Keterangan (opsional)</label><input class="in" id="kuSK" maxlength="150" placeholder="mis. Laba bulan Desember"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Saldo kas usaha langsung berkurang. Serahkan uangnya ke Kabag Keuangan; setelah diterima, uang masuk Buku Kas. Bila ditolak, uang kembali ke kas usaha.</span></div>',
      siap: function (el) { UI.rpInput($('#kuSN', el)); },
      saatOk: function (el) { return T('kasusaha.setor', { id_usaha: u.id, nominal: angka($('#kuSN', el).value), tujuan: $('[name=kuTj]:checked', el).value, keterangan: $('#kuSK', el).value.trim() }).then(selesai); } });
  }
  function putus(m) {
    var x = UI.modal({ judul: 'Setoran ' + rp(m.keluar), sub: m.id + ' · ' + m.oleh, kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-ku="tolak">Tolak</button><button class="btn" data-ku="terima">' + ikon('centang', 'k') + ' Terima uang</button>',
      isi: '<p>' + esc(m.keterangan) + '</p><div class="f"><label for="kuCat">Catatan (wajib bila menolak)</label><input class="in" id="kuCat" maxlength="200"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Terima hanya bila uang fisiknya sudah Anda pegang. Uang masuk Buku Kas.</span></div>' });
    $('.modal-kaki', x.el).addEventListener('click', function (e) { var b = e.target.closest('[data-ku]'); if (!b) return;
      UI.tombolSibuk(b, T('kasusaha.terima', { id: m.id, setuju: b.dataset.ku === 'terima', catatan: $('#kuCat', x.el).value.trim() }).then(function (r) { x.tutup(); selesai(r); }).catch(UI.galat)); });
  }
  function cetak(d, u) {
    var ttd = { ttd: [{ jabatan: 'Mengetahui, Kepala Bagian Keuangan', nama: '' }, { jabatan: 'Pengelola ' + u.nama, nama: '' }] };
    Ekspor.dokumen({ judul: 'Laporan Kas Unit Usaha', sub: u.nama + ' · ' + tgl(d.dari) + ' s.d. ' + tgl(d.sampai), kop: Object.assign({}, d.kop || {}, ttd),
      meta: [['Saldo awal', rp(d.ringkas.awal)], ['Masuk', rp(d.ringkas.masuk)], ['Keluar', rp(d.ringkas.keluar)], ['Saldo akhir', rp(d.ringkas.akhir)]],
      isi: (d.kategori.length ? '<h3>Pengeluaran per kategori</h3>' + Ekspor.tabelHtml([['Kategori', 'nama'], ['Jumlah', 'total', 'jumlah']], d.kategori) : '') +
        '<h3>Mutasi kas</h3>' + Ekspor.tabelHtml([['Tanggal', function (m) { return tgl(m.waktu, true); }], ['Jenis', function (m) { return (JENIS[m.jenis] || m.jenis) + (m.jenis === 'pengeluaran' ? ' · ' + m.kategori : ''); }], ['Keterangan', 'keterangan'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah'], ['Saldo', 'saldo', 'jumlah'], ['Oleh', 'oleh']], d.mutasi.slice().reverse()) });
  }
  return { keluar: keluar, setor: setor, putus: putus, cetak: cetak, JENIS: JENIS, pil: pil };
})();

Router.daftar('kasusaha', {
  judul: 'Kas Unit Usaha',
  muat: function (q) { return [['kasusaha.data', { id_usaha: (q && q.u) || '' }]]; },
  render: function (ctx) {
    var st = ctx.st; if (ctx.q && ctx.q.u) st.u = ctx.q.u;
    return Q('kasusaha.data', { id_usaha: st.u || '', dari: st.dari || '', sampai: st.sampai || '' }).then(function (d) {
      if (ctx.basi()) return;
      if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1></div></div>' + UI.kosong('Tabel Kas Unit Usaha belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha'); return; }
      if (!d.unit.length) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1></div></div>' + UI.kosong('Belum ada unit usaha.'); return; }
      st.u = d.id_usaha;
      var u = d.unit.filter(function (x) { return x.id === d.id_usaha; })[0], r = d.ringkas;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1><p>Saldo tunai unit usaha dari pencairan penjualan. Catat setiap uang keluar dan setoran ke Kabag Keuangan.</p></div>' +
        '<div class="aksi"><button class="btn dua desk" id="kuCetak">' + ikon('cetak', 'k') + ' Laporan PDF</button>' +
        (d.boleh.kelola ? '<button class="btn dua" id="kuSetor">' + ikon('kirim', 'k') + ' Setor ke Kabag</button><button class="btn" id="kuKeluar">' + ikon('tambah', 'k') + ' Catat pengeluaran</button>' : '') + '</div></div>' +
        (d.unit.length > 1 ? '<div class="tab mb">' + d.unit.map(function (x) { return '<button data-u="' + esc(x.id) + '" class="' + (x.id === d.id_usaha ? 'aktif' : '') + '">' + esc(x.nama) + ' · ' + rp(x.saldo, true) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="grid g4 mb">' + kpiKartu('Saldo kas ' + u.nama, rp(u.saldo), u.menunggu ? rp(u.menunggu) + ' setoran menunggu diterima' : 'Uang tunai yang dipegang pengelola', 'bukukas') +
          kpiKartu('Masuk periode ini', rp(r.masuk), 'Pencairan penjualan', 'naik', 'biru') + kpiKartu('Keluar periode ini', rp(r.keluar), 'Pengeluaran & setoran', 'pencairan', 'merah') +
          kpiKartu('Saldo awal periode', rp(r.awal), tgl(d.dari), 'jam') + '</div>' +
        (d.kategori.length ? '<div class="kartu p mb"><h3>Pengeluaran per kategori</h3><div class="op-rinci mt">' + d.kategori.map(function (k) { return '<span>' + esc(k.nama) + ' ' + rp(k.total) + '</span>'; }).join('') + '</div></div>' : '') +
        '<div class="kartu"><div class="saring"><input class="in" type="date" id="kuDari" value="' + esc(d.dari) + '" aria-label="Dari tanggal"><input class="in" type="date" id="kuSampai" value="' + esc(d.sampai) + '" aria-label="Sampai tanggal">' +
        '<select class="in" id="kuJenis">' + UI.pilihan(Object.keys(KasUsaha.JENIS).map(function (k) { return { v: k, l: KasUsaha.JENIS[k] }; }), '', 'Semua jenis') + '</select></div><div id="kuTbl"></div></div>';
      var t = new Tabel({ el: $('#kuTbl', ctx.el), kosong: 'Belum ada mutasi pada periode ini', cari: ['keterangan', 'kategori', 'id'],
        klik: function (m) { if (m.boleh_terima) KasUsaha.putus(m); else if (m.bukti_url) window.open(m.bukti_url, '_blank', 'noopener'); },
        kartu: function (m) { return UI.itemHp({ ikon: m.masuk ? 'naik' : 'pencairan', ikonWarna: m.status === 'menunggu' ? 'emas' : m.masuk ? '' : 'merah', judul: m.keterangan || KasUsaha.JENIS[m.jenis], pil: KasUsaha.pil(m.status === 'sah' ? '' : m.status), sub: tgl(m.waktu, true) + ' · ' + (KasUsaha.JENIS[m.jenis] || m.jenis) + (m.jenis === 'pengeluaran' ? ' · ' + m.kategori : ''), kanan: (m.masuk ? '+' : '−') + rp(m.masuk || m.keluar), kananSub: 'saldo ' + rp(m.saldo) }); },
        kolom: [{ judul: 'Waktu', isi: function (m) { return tgl(m.waktu, true) + '<div class="sub">' + esc(m.id) + '</div>'; } },
          { judul: 'Jenis', isi: function (m) { return esc(KasUsaha.JENIS[m.jenis] || m.jenis) + (m.jenis === 'pengeluaran' ? '<div class="sub">' + esc(m.kategori) + '</div>' : '') + (m.status !== 'sah' ? '<div>' + KasUsaha.pil(m.status) + '</div>' : ''); } },
          { judul: 'Keterangan', isi: function (m) { return esc(m.keterangan) + '<div class="sub">' + esc(m.oleh) + (m.pemutus ? ' · diputus ' + esc(m.pemutus) : '') + '</div>'; } },
          { judul: 'Masuk', n: 1, isi: function (m) { return m.masuk ? '<span style="color:#166534">' + rp(m.masuk) + '</span>' : ''; } }, { judul: 'Keluar', n: 1, isi: function (m) { return m.keluar ? '<span style="color:#DC2626">' + rp(m.keluar) + '</span>' : ''; } },
          { judul: 'Saldo', n: 1, isi: function (m) { return '<b>' + rp(m.saldo) + '</b>'; } },
          { judul: '', isi: function (m) { return m.boleh_terima ? '<span class="btn kecil">Terima</span>' : m.bukti_url ? '<a class="btn ikon" target="_blank" rel="noopener" href="' + esc(m.bukti_url) + '">' + ikon('lihat', 'k') + '</a>' : ''; } }] });
      t.pasangSaring($('#kuJenis', ctx.el), 'jenis'); t.isi(d.mutasi);
      $$('[data-u]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { st.u = b.dataset.u; Router.tampilkan({ diam: true }); }); });
      ['kuDari', 'kuSampai'].forEach(function (id) { $('#' + id, ctx.el).addEventListener('change', function () { st.dari = $('#kuDari', ctx.el).value; st.sampai = $('#kuSampai', ctx.el).value; Router.tampilkan({ diam: true }); }); });
      var k = $('#kuKeluar', ctx.el); if (k) k.addEventListener('click', function () { KasUsaha.keluar(d, u); });
      var s = $('#kuSetor', ctx.el); if (s) s.addEventListener('click', function () { KasUsaha.setor(d, u); });
      $('#kuCetak', ctx.el).addEventListener('click', function () { KasUsaha.cetak(d, u); });
    });
  }
});
