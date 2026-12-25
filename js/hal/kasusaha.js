/* SITARA — kasusaha.js (v2.0.13): Kas Unit Usaha.
 * v2.0.13: modal kembalian harian kasir & setoran tunai harian (penjualan tunai = pendapatan usaha, selisih dicatat).
 * Saldo tunai tiap unit usaha (kantin/koperasi) dari pencairan penjualan, dikelola Pengelola Unit Usaha:
 * catat pengeluaran (belanja stok, operasional, …), setor balik ke Kabag (diterima/ditolak), laporan mutasi & per kategori. */
var KasUsaha = (function () {
  var JENIS = { pencairan: 'Pencairan penjualan', penjualan_tunai: 'Penjualan tunai', modal_kasir: 'Modal ke kasir', modal_kembali: 'Modal kembali dari kasir', selisih_kasir: 'Selisih kasir', pengeluaran: 'Pengeluaran', setor_kabag: 'Setor ke Kabag', setor_ditolak: 'Setoran ditolak (kembali)' };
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
  function modalKasir(d, u) {
    UI.modal({ judul: 'Beri modal kembalian', sub: u.nama + ' · saldo ' + rp(u.saldo), ok: 'Berikan modal',
      isi: '<div class="f"><label for="kmNama">Nama kasir <span class="wajib">*</span></label><input class="in" id="kmNama" list="kmDaftar" maxlength="60" autocomplete="off" placeholder="Pilih atau ketik nama">' +
          '<datalist id="kmDaftar">' + d.daftar_kasir.map(function (k) { return '<option value="' + esc(k.nama) + '">'; }).join('') + '</datalist></div>' +
        '<div class="f"><label for="kmN">Modal kembalian <span class="wajib">*</span></label><input class="in" id="kmN" inputmode="numeric"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Modal bukan pengeluaran: uangnya pindah ke laci kasir dan kembali saat kasir menyetor di akhir hari.</span></div>',
      siap: function (el) { UI.rpInput($('#kmN', el)); },
      saatOk: function (el) {
        var nama = $('#kmNama', el).value.trim(), k = d.daftar_kasir.filter(function (x) { return x.nama === nama; })[0];
        return T('kasusaha.modal', { id_usaha: u.id, nama_kasir: nama, id_kasir: k ? k.id : '', modal: angka($('#kmN', el).value) }).then(selesai);
      } });
  }
  /** Setoran harian kasir. k = modal kasir terbuka (boleh kosong: pilih di dalam modal). */
  function setorKasir(d, u, k) {
    var buka = d.kasir_buka, pilih = k ? '' : '<div class="f"><label for="ksK">Kasir</label><select class="in" id="ksK">' +
      buka.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + ' · modal ' + rp(x.modal) + ' (' + tgl(x.tanggal) + ')</option>'; }).join('') + '<option value="">Kasir tanpa modal…</option></select></div>' +
      '<div class="f" id="ksNamaF" hidden><label for="ksNama">Nama kasir <span class="wajib">*</span></label><input class="in" id="ksNama" list="ksDaftar" maxlength="60" autocomplete="off">' +
      '<datalist id="ksDaftar">' + d.daftar_kasir.map(function (x) { return '<option value="' + esc(x.nama) + '">'; }).join('') + '</datalist></div>';
    UI.modal({ judul: 'Terima setoran kasir', sub: u.nama + (k ? ' · ' + k.nama + ' · ' + tgl(k.tanggal) : ''), ok: 'Simpan setoran',
      isi: pilih + '<div class="grid g3 ks-rinci"><div><span>Modal</span><b id="ksModal">' + rp(k ? k.modal : 0) + '</b></div><div><span>Harus disetor</span><b id="ksHarus">' + rp(k ? k.modal : 0) + '</b></div><div><span>Selisih</span><b id="ksSel">Rp0</b></div></div>' +
        '<div class="f"><label for="ksJ">Total penjualan tunai hari ini (catatan kasir) <span class="wajib">*</span></label><input class="in" id="ksJ" inputmode="numeric"></div>' +
        '<div class="f"><label for="ksU">Uang yang diterima (dihitung) <span class="wajib">*</span></label><input class="in" id="ksU" inputmode="numeric"></div>' +
        '<div class="f"><label for="ksKet">Keterangan (wajib bila ada selisih)</label><input class="in" id="ksKet" maxlength="200"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Penjualan tunai masuk sebagai pendapatan usaha dan modal kembali ke kas. Bila uang lebih atau kurang, selisihnya dicatat terpisah.</span></div>',
      siap: function (el) {
        UI.rpInput($('#ksJ', el)); UI.rpInput($('#ksU', el));
        var sel = $('#ksK', el), cari = function () { var id = k ? k.id : sel && sel.value; return buka.filter(function (x) { return x.id === id; })[0]; };
        var hitung = function () {
          var x = cari(), m = x ? x.modal : 0, j = angka($('#ksJ', el).value), uang = $('#ksU', el).value.trim(), s = uang === '' ? 0 : angka(uang) - m - j, b = $('#ksSel', el);
          $('#ksModal', el).textContent = rp(m); $('#ksHarus', el).textContent = rp(m + j);
          b.textContent = s === 0 ? 'Rp0 (pas)' : (s > 0 ? 'lebih ' : 'kurang ') + rp(Math.abs(s)); b.style.color = s === 0 ? '#166534' : '#DC2626';
          if ($('#ksNamaF', el)) $('#ksNamaF', el).hidden = !!x;
        };
        ['ksJ', 'ksU'].forEach(function (id) { $('#' + id, el).addEventListener('input', hitung); });
        if (sel) { if (!buka.length) sel.value = ''; sel.addEventListener('change', hitung); }
        hitung();
      },
      saatOk: function (el) {
        var id = k ? k.id : ($('#ksK', el) ? $('#ksK', el).value : ''), nama = $('#ksNama', el) ? $('#ksNama', el).value.trim() : '', kk = d.daftar_kasir.filter(function (x) { return x.nama === nama; })[0];
        var j = $('#ksJ', el).value.trim(), uang = $('#ksU', el).value.trim();
        if (j === '' || uang === '') { UI.toast('Isi total penjualan tunai dan uang yang diterima.', 'gagal'); return false; }
        return T('kasusaha.setorKasir', { id_usaha: u.id, id: id, nama_kasir: nama, id_kasir: kk ? kk.id : '', penjualan: angka(j), uang: angka(uang), keterangan: $('#ksKet', el).value.trim() }).then(selesai);
      } });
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
      meta: [['Saldo awal', rp(d.ringkas.awal)], ['Masuk', rp(d.ringkas.masuk)], ['Keluar', rp(d.ringkas.keluar)], ['Modal di kasir (bersih)', rp(d.ringkas.modal)], ['Saldo akhir', rp(d.ringkas.akhir)], ['Penjualan tunai', rp(d.ringkas.penjualan_tunai)], ['Selisih kasir', rp(d.ringkas.selisih)]],
      isi: (d.setoran_kasir.length ? '<h3>Setoran harian kasir</h3>' + Ekspor.tabelHtml([['Tanggal', function (x) { return tgl(x.tanggal); }], ['Kasir', 'nama'], ['Modal', 'modal', 'jumlah'], ['Penjualan tunai', 'penjualan', 'jumlah'], ['Uang disetor', 'uang', 'jumlah'], ['Selisih', 'selisih', 'jumlah'], ['Keterangan', 'keterangan']], d.setoran_kasir.slice().reverse()) : '') +
        (d.kategori.length ? '<h3>Pengeluaran per kategori</h3>' + Ekspor.tabelHtml([['Kategori', 'nama'], ['Jumlah', 'total', 'jumlah']], d.kategori) : '') +
        '<h3>Mutasi kas</h3>' + Ekspor.tabelHtml([['Tanggal', function (m) { return tgl(m.waktu, true); }], ['Jenis', function (m) { return (JENIS[m.jenis] || m.jenis) + (m.jenis === 'pengeluaran' ? ' · ' + m.kategori : ''); }], ['Keterangan', 'keterangan'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah'], ['Saldo', 'saldo', 'jumlah'], ['Oleh', 'oleh']], d.mutasi.slice().reverse()) });
  }
  return { keluar: keluar, setor: setor, modalKasir: modalKasir, setorKasir: setorKasir, putus: putus, cetak: cetak, JENIS: JENIS, pil: pil };
})();

Router.daftar('kasusaha', {
  judul: 'Kas Unit Usaha',
  muat: function (q) { return [['kasusaha.data', { id_usaha: (q && q.u) || '', dari: '', sampai: '' }]]; },   // v2.0.22: kunci sama dengan render
  render: function (ctx) {
    var st = ctx.st; if (ctx.q && ctx.q.u) st.u = ctx.q.u;
    return Q('kasusaha.data', { id_usaha: st.u || '', dari: st.dari || '', sampai: st.sampai || '' }).then(function (d) {
      if (ctx.basi()) return;
      if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1></div></div>' + UI.kosong('Tabel Kas Unit Usaha belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'usaha'); return; }
      if (!d.unit.length) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1></div></div>' + UI.kosong('Belum ada unit usaha.'); return; }
      st.u = d.id_usaha;
      var u = d.unit.filter(function (x) { return x.id === d.id_usaha; })[0], r = d.ringkas;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Kas Unit Usaha</h1><p>Saldo tunai unit usaha dari penjualan tunai dan pencairan penjualan. Catat modal kasir, setoran harian kasir, uang keluar, dan setoran ke Kabag Keuangan.</p></div>' +
        '<div class="aksi"><button class="btn dua desk" id="kuCetak">' + ikon('cetak', 'k') + ' Laporan PDF</button>' +
        (d.boleh.kelola ? '<button class="btn dua" id="kuSetor">' + ikon('kirim', 'k') + ' Setor ke Kabag</button><button class="btn dua" id="kuKeluar">' + ikon('tambah', 'k') + ' Catat pengeluaran</button>' : '') + '</div></div>' +
        (d.unit.length > 1 ? '<div class="tab mb">' + d.unit.map(function (x) { return '<button data-u="' + esc(x.id) + '" class="' + (x.id === d.id_usaha ? 'aktif' : '') + '">' + esc(x.nama) + ' · ' + rp(x.saldo, true) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="grid g4 mb">' + kpiKartu('Saldo kas ' + u.nama, rp(u.saldo), u.menunggu ? rp(u.menunggu) + ' setoran menunggu diterima' : 'Uang tunai yang dipegang pengelola', 'bukukas') +
          kpiKartu('Modal di laci kasir', rp(u.di_kasir), d.kasir_buka.length ? d.kasir_buka.length + ' kasir belum setor' : 'Semua kasir sudah setor', 'loket', 'emas') +
          kpiKartu('Penjualan tunai', rp(r.penjualan_tunai), 'Periode ini' + (r.selisih ? ' · selisih ' + (r.selisih > 0 ? '+' : '−') + rp(Math.abs(r.selisih)) : ''), 'naik', 'biru') +
          kpiKartu('Keluar periode ini', rp(r.keluar), 'Pengeluaran & setoran', 'pencairan', 'merah') + '</div>' +
        '<div class="kartu p mb"><div class="ks-kepala"><h3>Kasir</h3>' + (d.boleh.kelola ? '<div class="aksi"><button class="btn dua kecil" id="kuModal">' + ikon('tambah', 'k') + ' Beri modal kasir</button><button class="btn kecil" id="kuSetorKasir">' + ikon('centang', 'k') + ' Terima setoran kasir</button></div>' : '') + '</div>' +
          (d.kasir_buka.length ? '<div class="ks-daftar">' + d.kasir_buka.map(function (k) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'loket', ikonWarna: k.lewat ? 'merah' : 'emas', judul: k.nama, pil: k.lewat ? '<span class="pil gagal">Belum setor sejak ' + tgl(k.tanggal) + '</span>' : '<span class="pil tunggu">Memegang modal</span>', sub: 'Modal ' + tgl(k.tanggal) + (k.oleh ? ' · diberi ' + k.oleh : ''), kanan: rp(k.modal), kananSub: d.boleh.kelola ? '<span class="btn kecil" data-ks="' + esc(k.id) + '">Terima setoran</span>' : '' }) + '</div>'; }).join('') + '</div>' : '<p class="sub mt">Tidak ada kasir yang memegang modal.</p>') +
          (d.setoran_kasir.length ? '<h4 class="mt">Setoran kasir periode ini</h4><div class="ks-daftar">' + d.setoran_kasir.slice(0, 7).map(function (x) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'centang', ikonWarna: x.selisih ? 'merah' : '', judul: x.nama + ' · ' + tgl(x.tanggal), sub: 'Penjualan ' + rp(x.penjualan) + (x.modal ? ' · modal ' + rp(x.modal) : '') + (x.selisih ? ' · ' + (x.selisih > 0 ? 'lebih ' : 'kurang ') + rp(Math.abs(x.selisih)) + (x.keterangan ? ' (' + x.keterangan + ')' : '') : ''), kanan: rp(x.uang), kananSub: 'disetor' }) + '</div>'; }).join('') + '</div>' : '') + '</div>' +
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
      var mk = $('#kuModal', ctx.el); if (mk) mk.addEventListener('click', function () { KasUsaha.modalKasir(d, u); });
      var sk = $('#kuSetorKasir', ctx.el); if (sk) sk.addEventListener('click', function () { KasUsaha.setorKasir(d, u); });
      $$('[data-ks]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { KasUsaha.setorKasir(d, u, d.kasir_buka.filter(function (k) { return k.id === b.dataset.ks; })[0]); }); });
      $('#kuCetak', ctx.el).addEventListener('click', function () { KasUsaha.cetak(d, u); });
    });
  }
});
