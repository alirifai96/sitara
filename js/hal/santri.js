/* Halaman: Data Santri (salinan SINAYA) + Detail Santri. */
Router.daftar('santri', {
  judul: 'Data Santri', judulAnak: 'Detail Santri',
  muat: function (q, arg) { return arg && arg[0] ? [['santri.detail', { id: arg[0], ringkas: true }]] : [['santri.list', {}]]; },
  render: function (ctx) { return ctx.arg[0] ? detailSantri(ctx, ctx.arg[0]) : daftarSantri(ctx); }
});

function daftarSantri(ctx) {
  return Q('santri.list', {}).then(function (data) {
    if (ctx.basi()) return;
    var st = ctx.st, unit = {}, kelas = {}, kamar = {}, keu = !data.length || data[0].keu !== false, excel = !!(Sesi.boot && Sesi.boot.imporExcel);   // v2.0.73
    data.forEach(function (s) { unit[s.unit] = 1; kelas[s.kelas] = 1; if (s.kamar) kamar[s.kamar] = 1; });
    ctx.el.innerHTML = '<div class="kepala"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><h1>Data Santri</h1>' + (excel ? '<span class="pil info">' + ikon('info', 'k') + ' Data dari impor Excel</span>' : '<span class="pil info">' + ikon('info', 'k') + ' Data dari SINAYA — ubah di SINAYA</span>') + '</div>' +
      '<div class="aksi">' + (Sesi.is('ADMIN') ? (excel ? '<button class="btn" id="imporBtn">' + ikon('unduh', 'k') + ' Impor Excel</button>' : '<button class="btn dua" id="sinkBtn">' + ikon('segar', 'k') + ' Sinkron sekarang</button>') : '') + '</div></div>' +
      (excel && !data.length && Sesi.is('ADMIN') ? '<div class="alert info mb">' + ikon('info', 'k') + '<div><b>Belum ada data santri.</b> Tekan <b>Impor Excel</b>, unduh templatnya, isi data santri beserta wali dan kamarnya, lalu unggah kembali.</div></div>' : '') +
      '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="sCari" placeholder="Cari nama, NIS, atau NISN…" value="' + esc(st.cari || '') + '"></div>' +
      '<select class="in" id="sUnit">' + UI.pilihan(Object.keys(unit).sort(), st.unit || '', 'Unit: Semua') + '</select>' +
      '<select class="in" id="sKelas">' + UI.pilihan(Object.keys(kelas).sort(), st.kelas || '', 'Kelas: Semua') + '</select>' +
      '<select class="in" id="sKamar">' + UI.pilihan(Object.keys(kamar).sort(), st.kamar || '', 'Kamar: Semua') + '</select>' +
      '<select class="in" id="sKat">' + UI.pilihan(['MUKIM', 'NONMUKIM'], st.kategori || '', 'Kategori: Semua') + '</select>' +
      (keu ? '<select class="in" id="sTung">' + UI.pilihan([{ v: 'ya', l: 'Bertunggakan' }, { v: 'tidak', l: 'Lunas' }], st.tung || '', 'Tunggakan: Semua') + '</select>' : '') + '</div><div id="tblSantri"></div></div>';
    var t = new Tabel({ el: $('#tblSantri', ctx.el), cari: ['nama', 'nis', 'nisn'], urut: 'nama', klik: function (s) { location.hash = '#/santri/' + s.id; }, kosong: 'Santri tidak ditemukan',
      kartu: function (s) { if (!keu) return UI.itemHp({ av: inisial(s.nama), judul: s.nama, pil: UI.pilKategori(s.kategori), sub: [s.unit + (s.madin ? '+Madin' : ''), s.kelas, s.kamar].filter(Boolean).join(' · '), panah: true }); return UI.itemHp({ av: inisial(s.nama), judul: s.nama, pil: UI.pilKategori(s.kategori) + (s.ditahan ? ' <span class="pil gagal">Ditahan</span>' : ''), sub: [s.unit + (s.madin ? '+Madin' : ''), s.kelas, s.kamar].filter(Boolean).join(' · '), kanan: s.tunggakan ? rp(s.tunggakan) : rp(s.saldo), kananSub: s.tunggakan ? 'tunggakan' : 'saldo saku', warna: s.tunggakan ? '#B91C1C' : '', panah: true }); },
      kolom: [
        { judul: 'Nama Santri', urut: 'nama', isi: function (s) { return '<div class="nama-sel"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div><b>' + esc(s.nama) + '</b>' + (s.ditahan ? ' <span class="pil gagal">Kartu ditahan</span>' : '') + '</div></div>'; } },
        { judul: 'NIS', urut: 'nis', isi: function (s) { return '<span class="angka" style="color:var(--teks-2)">' + esc(s.nis) + '</span>'; } },
        { judul: 'NISN', isi: function (s) { return '<span class="angka" style="color:var(--teks-2)">' + esc(s.nisn) + '</span>'; } },
        { judul: 'Unit', urut: 'unit', isi: function (s) { return esc(s.unit) + (s.madin ? ' <span class="tbl">+MADIN</span>' : ''); } },
        { judul: 'Kelas', urut: 'kelas', isi: function (s) { return esc(s.kelas); } },
        { judul: 'Kamar', isi: function (s) { return '<span style="color:var(--teks-2)">' + esc(s.kamar || 'Non-Asrama') + '</span>'; } },
        { judul: 'Kategori', isi: function (s) { return UI.pilKategori(s.kategori); } },
        { judul: 'Saldo Uang Saku', n: 1, urut: 'saldo', isi: function (s) { return rp(s.saldo); } },
        { judul: 'Tunggakan', n: 1, urut: 'tunggakan', isi: function (s) { return s.tunggakan ? '<span style="color:#DC2626">' + rp(s.tunggakan) + '</span>' : rp(0); } }
      ].filter(function (k) { return keu || ['Saldo Uang Saku', 'Tunggakan'].indexOf(k.judul) < 0; }) });
    t.cari = st.cari || '';
    [['#sUnit', 'unit'], ['#sKelas', 'kelas'], ['#sKat', 'kategori']].forEach(function (x) { var s = $(x[0], ctx.el); t.saring[x[1]] = s.value; s.addEventListener('change', function () { st[x[1]] = s.value; }); t.pasangSaring(s, x[1]); });
    var km = $('#sKamar', ctx.el); t.saring.kamar = km.value; km.addEventListener('change', function () { st.kamar = km.value; }); t.pasangSaring(km, 'kamar');
    var tg = $('#sTung', ctx.el) || document.createElement('select'), fTung = function () { st.tung = tg.value; t.saring.tung = tg.value === 'ya' ? function (s) { return s.tunggakan > 0; } : tg.value === 'tidak' ? function (s) { return !s.tunggakan; } : ''; t.hal = 1; t.gambar(); };
    tg.addEventListener('change', fTung);
    var ci = $('#sCari', ctx.el); t.pasangCari(ci); ci.addEventListener('input', function () { st.cari = ci.value; });
    t.isi(data); if (st.tung) fTung();
    var ib = $('#imporBtn', ctx.el); if (ib) ib.addEventListener('click', function () { Impor.buka(); });
    var sb = $('#sinkBtn', ctx.el);
    if (sb) sb.addEventListener('click', function () { UI.tombolSibuk(sb, T('sinkron.sekarang', {}).then(function (h) { UI.toast(h.pesan, h.ok ? 'ok' : 'gagal'); Router.muatUlang(); })).catch(UI.galat); });
  });
}

function detailSantriKesantrian(ctx, d) {
  var s = d.santri, w = d.wali;
  var ST = { menunggu_musyrif: ['Menunggu musyrif', 'tunggu'], menunggu_acc: ['Menunggu ACC', 'tunggu'], disetujui: ['Disetujui', 'ok'], keluar: ['Di luar', 'info'], kembali: ['Sudah kembali', 'ok'], ditolak: ['Ditolak', 'gagal'], dibatalkan: ['Dibatalkan', 'abu'], hangus: ['Hangus', 'abu'] };
  var pil = function (x) { var p = ST[x] || [x, 'abu']; return '<span class="pil ' + p[1] + '">' + esc(p[0]) + '</span>'; };
  ctx.el.innerHTML = '<section class="kartu sd-profil"><div class="sd-atas"><div class="avatar besar">' + esc(inisial(s.nama)) + '</div><div class="sd-nama"><h2>' + esc(s.nama) + '</h2>' +
      '<div class="sd-meta">NIS ' + esc(s.nis) + ' · NISN ' + esc(s.nisn || '-') + '</div>' +
      '<div class="chips">' + UI.pilKategori(s.kategori) + '<span class="pil garis">' + esc(s.unit) + '</span><span class="pil garis">' + esc(s.kelas) + '</span>' + (s.kamar ? '<span class="pil garis">Kamar ' + esc(s.kamar) + '</span>' : '') + (s.madin ? '<span class="pil abu">Ikut MADIN</span>' : '') + (s.kartu ? '<span class="pil ok">Kartu RFID aktif</span>' : '<span class="pil tunggu">Belum punya kartu</span>') + '</div></div></div>' +
      '<div class="sd-wali">' + ikon('pengguna1', 'k') + '<div><small>Wali santri</small><b>' + esc(w ? w.nama : 'Belum tercatat') + '</b></div>' + (w && w.no_wa ? '<a class="btn dua kecil" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(w.no_wa).replace(/\D/g, '').replace(/^0/, '62')) + '">' + ikon('pesan', 'k') + ' WhatsApp</a>' : '') + '</div></section>' +
    '<div class="kartu mt"><div class="kartu-kepala"><h3>Riwayat izin</h3><div class="kanan"><a class="btn hantu kecil" href="#/izin">Perizinan ' + ikon('kanan', 'k') + '</a></div></div>' +
      (d.izin.length ? '<div class="daftar-hp">' + d.izin.map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'perizinan', ikonWarna: r.terlambat ? 'merah' : '', judul: (r.jenis || 'Izin') + (r.tujuan ? ' · ' + r.tujuan : ''), pil: pil(r.status) + (r.terlambat ? ' <span class="pil gagal">Terlambat</span>' : ''), sub: (r.keluar ? 'Keluar ' + tgl(r.keluar, true) : '') + (r.kembali ? ' · kembali ' + tgl(r.kembali, true) : r.rencana ? ' · rencana kembali ' + tgl(r.rencana, true) : '') + (r.alasan ? ' · ' + r.alasan : '') }) + '</div>'; }).join('') + '</div>'
        : UI.kosong('Belum ada izin', '', 'perizinan')) + '</div>';
}

/* Kirim pengingat / rincian tagihan ke wali langsung dari halaman santri (v2.0.9).
 * Tanpa WA gateway: buka WhatsApp sendiri (wa.me) dan tercatat "dikirim manual". Dengan gateway: masuk antrean. */
function kirimTagihanWa(s) {
  var st = { jenis: 'tunggakan', d: null };
  var m = UI.modal({ judul: 'Kirim tagihan ke wali', sub: s.nama, kaki: false,
    isi: '<div class="seg mb" id="kwJenis"><button type="button" data-j="tunggakan" class="aktif">Pengingat tunggakan</button><button type="button" data-j="tagihan_santri">Rincian semua tagihan</button></div>' +
      '<p class="sub" id="kwKet"></p><div class="f"><label for="kwIsi">Isi pesan <small>(boleh diubah)</small></label><textarea class="in" id="kwIsi" rows="8" maxlength="1000">Memuat…</textarea></div>' +
      '<div class="kw-aksi" id="kwAksi"></div>' });
  var el = m.el, isi = $('#kwIsi', el);
  var waUrl = function () { return 'https://wa.me/' + String(st.d.no_wa).replace(/\D/g, '').replace(/^0/, '62') + '?text=' + encodeURIComponent(isi.value); };
  var gambar = function () {
    var d = st.d;
    $('#kwKet', el).innerHTML = d.jumlah && !d.no_wa ? '<b>Nomor WhatsApp wali belum tercatat.</b> Salin pesan lalu kirim lewat nomor lain, atau lengkapi nomor wali dulu. ' + d.jumlah + ' tagihan · ' + rp(d.total) : d.jumlah ? 'Ke <b>' + esc(d.wali || 'wali') + '</b> · ' + esc(d.no_wa) + ' · ' + d.jumlah + ' tagihan · ' + rp(d.total) : (st.jenis === 'tunggakan' ? 'Belum ada tagihan yang lewat jatuh tempo. Pilih <b>Rincian semua tagihan</b>.' : 'Tidak ada tagihan yang belum lunas.');
    isi.value = d.jumlah ? d.isi : ''; isi.disabled = !d.jumlah;
    $('#kwAksi', el).innerHTML = !d.jumlah ? '<button class="btn dua" data-tutup>Tutup</button>' : !d.no_wa ? '<button class="btn" id="kwSalin">' + ikon('salin', 'k') + ' Salin pesan</button><button class="btn dua" data-tutup>Tutup</button>' :
      '<a class="btn kw-wa" target="_blank" rel="noopener" id="kwBuka" href="' + esc(waUrl()) + '">' + ikon('pesan', 'k') + ' Buka WhatsApp</a>' +
      (d.gateway ? '<button class="btn dua" id="kwGateway">' + ikon('kirim', 'k') + ' Kirim otomatis (gateway)</button>' : '');
  };
  var muat = function () {
    isi.value = 'Memuat…'; isi.disabled = true; $('#kwAksi', el).innerHTML = '';
    T('santri.pesanWa', { id: s.id, jenis: st.jenis }, { diam: true }).then(function (d) { st.d = d; gambar(); }).catch(function (er) { UI.galat(er); m.tutup(); });
  };
  isi.addEventListener('input', function () { var a = $('#kwBuka', el); if (a) a.href = waUrl(); });
  el.addEventListener('click', function (e) {
    var j = e.target.closest('#kwJenis [data-j]');
    if (j) { $$('#kwJenis button', el).forEach(function (b) { b.classList.toggle('aktif', b === j); }); st.jenis = j.dataset.j; return muat(); }
    if (e.target.closest('#kwBuka')) {               // tautan tetap terbuka di tab baru / aplikasi WhatsApp; lalu dicatat
      T('santri.kirimWa', { id: s.id, jenis: st.jenis, isi: isi.value, via: 'manual' }).then(function (r) { UI.toast(r.pesan); m.tutup(); }).catch(UI.galat); return;
    }
    if (e.target.closest('#kwSalin')) { (navigator.clipboard ? navigator.clipboard.writeText(isi.value) : Promise.reject()).then(function () { UI.toast('Pesan disalin.'); }, function () { isi.select(); UI.toast('Tekan Ctrl+C untuk menyalin.', 'tunggu'); }); return; }
    var g = e.target.closest('#kwGateway');
    if (g) UI.tombolSibuk(g, T('santri.kirimWa', { id: s.id, jenis: st.jenis, isi: isi.value, via: 'gateway' }).then(function (r) { UI.toast(r.pesan); m.tutup(); })).catch(UI.galat);
  });
  muat();
}
function detailSantri(ctx, id) {
  // v2.0.62: detail dimuat ringkas (tanpa riwayat). Riwayat bayar/uang saku/belanja diambil hanya saat tabnya dibuka.
  return Q('santri.detail', { id: id, ringkas: true }).then(function (d) {
    if (d && d.riwayat_terpisah && ['bayar', 'uangsaku', 'belanja'].indexOf(ctx.st.tab) === -1) { Data.prefetch([['santri.riwayat', { id: id }]]); return d; }   // diambil diam-diam saat senggang
    if (!d || !d.riwayat_terpisah) return d;
    return Q('santri.riwayat', { id: id }).then(function (r) { return Object.assign({}, d, r); });
  }).then(function (d) {
    if (ctx.basi()) return;
    if (d.keu === false) return detailSantriKesantrian(ctx, d);
    var s = d.santri, st = ctx.st, hp = UI.hp();
    var TAB = hp ? { tagihan: 'Tagihan', bayar: 'Riwayat', uangsaku: 'Saku', belanja: 'Belanja', kartu: 'Kartu', lainnya: 'Lainnya' } : { tagihan: 'Tagihan', bayar: 'Riwayat bayar', uangsaku: 'Uang saku', belanja: 'Belanja', kartu: 'Kartu & PIN' };
    var tab = TAB[st.tab] ? st.tab : 'tagihan'; st.ftg = st.ftg || 'belum';
    var belumTg = d.tagihan.filter(function (t) { return t.status !== 'lunas'; });
    var batas = s.batas_efektif || 0, pr = batas ? Math.min(100, Math.round(d.belanja_hari_ini / batas * 100)) : 0;
    var akunLbl = { belum: 'Belum pernah masuk', aktif: 'Aktif', terkunci: 'Terkunci (PIN salah)', nonaktif: 'Nonaktif', tanpa_hp: 'Tanpa nomor HP' }[d.akun_wali] || '—';
    var daftar = function (rows, kosong) { return rows.length ? '<div class="daftar-hp">' + rows.join('') + '</div>' : kosong; };
    var isiTab = {
      tagihan: function () {
        var list = st.ftg === 'semua' ? d.tagihan : belumTg, grup = {}, ux = d.ubah || { ubah_tunggu: {}, tarif_khusus: [], jenis_rutin: [] };
        var bisaUbah = function (t) { return ux.bolehUbah && (!ux.unitSaya || t.unit === ux.unitSaya) && !ux.ubah_tunggu[t.id]; };
        var tandaTunggu = function (t) { var w = ux.ubah_tunggu[t.id]; return w ? ' <span class="pil tunggu">Diajukan jadi ' + rp(w.total_baru) + '</span>' : ''; };
        var tombolUbah = function (t) { return bisaUbah(t) ? '<button type="button" class="btn ikon kecil" data-ubahtg="' + esc(t.id) + '" title="Ubah jumlah tagihan" aria-label="Ubah jumlah ' + esc(t.jenis) + '">' + ikon('ubah', 'k') + '</button>' : ''; };
        var khusus = ux.tarif_khusus.length || (ux.bolehUbah && ux.jenis_rutin.length) ? '<section class="ts-blok"><div class="ts-kep"><div><b>Tarif khusus</b><small>' + (ux.tarif_khusus.length ? 'Tagihan rutin santri ini memakai nominal berikut' : 'Belum ada. Tagihan rutin memakai tarif biasa.') + '</small></div>' +
            (ux.bolehUbah && ux.jenis_rutin.length ? '<button type="button" class="btn dua kecil" id="tsBaru">' + ikon('tambah', 'k') + ' Atur tarif khusus</button>' : '') + '</div>' +
            ux.tarif_khusus.map(function (r) { return '<div class="ts-baris"><div><b>' + esc(r.jenis) + '</b><small>' + esc(UbahTg.labelTarif(r)) + ' · ' + esc(r.alasan) + '</small></div>' + UI.pilStatus(r.status) +
              ((r.status === 'diajukan' && r.id_pengaju === Sesi.boot.me.id) || (r.status !== 'diajukan' && Sesi.is('BENDAHARA', 'KABAG')) ? '<button type="button" class="btn hantu kecil" data-tshenti="' + esc(r.id) + '">' + (r.status === 'diajukan' ? 'Batalkan' : 'Hentikan') + '</button>' : '') + '</div>'; }).join('') + '</section>' : '';
        list.forEach(function (t) { (grup[t.unit] = grup[t.unit] || []).push(t); });
        return khusus + '<div class="sd-alat"><div class="seg"><button type="button" data-ftg="belum" class="' + (st.ftg === 'belum' ? 'aktif' : '') + '">Belum lunas <b>' + belumTg.length + '</b></button><button type="button" data-ftg="semua" class="' + (st.ftg === 'semua' ? 'aktif' : '') + '">Semua <b>' + d.tagihan.length + '</b></button></div>' + (belumTg.length && Sesi.is('ADMIN', 'BENDAHARA', 'KABAG', 'STAF', 'ADMIN_UNIT', 'PETUGAS_UNIT') ? '<button type="button" class="btn kecil" data-watagih>' + ikon('pesan', 'k') + ' Kirim tagihan ke wali</button>' : '') + '</div>' +
          (!list.length ? UI.kosong(st.ftg === 'belum' ? 'Semua tagihan lunas' : 'Belum ada tagihan', '', 'centang') : Object.keys(grup).map(function (u) {
            var g = grup[u], sisa = g.reduce(function (a, t) { return a + Math.max(0, t.total - t.terbayar); }, 0);
            return '<section class="sd-unit"><div class="sd-unit-kep"><div><b>' + esc(u) + '</b><small>' + g.length + ' tagihan</small></div><div class="sd-unit-sisa">' + (sisa ? '<small>Sisa</small><b>' + rp(sisa) + '</b>' : '<span class="pil ok">Lunas</span>') + '</div>' +
                (d.boleh.bayar && sisa ? '<button class="btn kecil" data-bayar>' + ikon('loket', 'k') + ' Bayar</button>' : '') + '</div>' +
              (hp ? daftar(g.map(function (t) { var si = Math.max(0, t.total - t.terbayar);
                  return '<div class="item-hp sd-tg-hp">' + UI.itemHp({ judul: t.jenis, sub: (t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + (t.potongan ? ' · potongan ' + rp(t.potongan) : '') + (t.terbayar && si ? ' · dibayar ' + rp(t.terbayar) : ''), kanan: rp(si || t.total), kananSub: UI.pilStatus(t.status) }) + (tandaTunggu(t) || bisaUbah(t) ? '<div class="sd-tg-ubah">' + tandaTunggu(t) + (bisaUbah(t) ? '<button type="button" class="btn hantu kecil" data-ubahtg="' + esc(t.id) + '">' + ikon('ubah', 'k') + ' Ubah jumlah</button>' : '') + '</div>' : '') + '</div>'; }), '')
                : '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Komponen</th><th class="n">Tagihan</th><th class="n">Terbayar</th><th class="n">Sisa</th><th>Status</th>' + (ux.bolehUbah ? '<th></th>' : '') + '</tr></thead><tbody>' +
                  g.map(function (t) { return '<tr><td><b>' + esc(t.jenis) + '</b><div class="sub">' + esc(t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + (t.potongan ? ' · potongan ' + rp(t.potongan) : '') + tandaTunggu(t) + '</div></td><td class="n">' + rp(t.total) + '</td><td class="n">' + (t.terbayar ? rp(t.terbayar) : '–') + '</td><td class="n"><b>' + rp(Math.max(0, t.total - t.terbayar)) + '</b></td><td>' + UI.pilStatus(t.status) + '</td>' + (ux.bolehUbah ? '<td>' + tombolUbah(t) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>') + '</section>';
          }).join(''));
      },
      bayar: function () {
        var rows = d.pembayaran || [], lbl = { tunai: 'Tunai', dompet_wali: 'Dompet Wali' }, metode = function (m) { return lbl[m] || (m ? String(m).replace(/_/g, ' ').toUpperCase() : 'Tunai'); };
        if (!rows.length) return UI.kosong('Belum ada pembayaran', 'Pembayaran tagihan (tunai, online, Dompet Wali) akan tampil di sini.', 'pembayaran');
        var sah = rows.filter(function (r) { return r.status === 'sah'; }), tot = sah.reduce(function (a, r) { return a + r.total; }, 0);
        var isiTeks = function (r) { return r.isi.map(function (x) { return x.jenis + (x.periode ? ' ' + periodeTeks(x.periode) : ''); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', '); };
        return '<div class="sd-info">' + ikon('pembayaran', 'k') + '<span><b>' + sah.length + ' kuitansi</b> · total ' + rp(tot) + (rows.length >= 80 ? ' · 80 terakhir' : '') + '</span></div>' +
          (hp ? daftar(rows.map(function (r) { return '<div class="item-hp" data-kw="' + esc(r.no) + '" role="button" tabindex="0">' + UI.itemHp({ ikon: r.metode === 'tunai' ? 'kas' : r.metode === 'dompet_wali' ? 'uangsaku' : 'bank', judul: isiTeks(r), sub: tgl(r.waktu, true) + ' · ' + metode(r.metode) + ' · ' + r.no, kanan: rp(r.total), kananSub: r.status !== 'sah' ? UI.pilStatus(r.status) : '' }) + '</div>'; }), '')
            : '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Tagihan</th><th>Metode</th><th class="n">Nominal</th></tr></thead><tbody>' + rows.map(function (r) {
              return '<tr data-kw="' + esc(r.no) + '" style="cursor:pointer" title="Buka kuitansi"><td>' + tgl(r.waktu, true) + '<div class="sub mono">' + esc(r.no) + '</div></td><td>' + esc(isiTeks(r)) + '<div class="sub">' + esc(r.isi.map(function (x) { return x.unit; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(', ')) + '</div></td><td>' + esc(metode(r.metode)) + '<div class="sub">' + esc(r.petugas) + '</div></td><td class="n"><b>' + rp(r.total) + '</b>' + (r.status !== 'sah' ? '<div>' + UI.pilStatus(r.status) + '</div>' : '') + '</td></tr>';
            }).join('') + '</tbody></table></div>');
      },
      uangsaku: function () {
        return '<div class="sd-info">' + ikon('saring', 'k') + '<span>Batas jajan <b>' + (batas ? rp(batas) + '/hari' : 'tidak dibatasi') + '</b> · ' + (s.batas_jajan_wali ? 'diatur wali' : s.batas_jajan_harian ? 'diatur admin' : 'bawaan pondok') + '</span>' +
            (d.boleh.titip ? '<button class="btn dua kecil" data-topup>' + ikon('uangsaku', 'k') + ' Titip di loket</button>' : '') + '</div>' +
          (hp ? daftar(d.mutasi.map(function (m) { return '<div class="item-hp">' + UI.itemHp({ ikon: m.masuk ? 'naik' : 'uangsaku', ikonWarna: m.masuk ? 'hijau' : '', judul: labelMutasi(m.jenis), sub: tgl(m.waktu, true) + ' · saldo ' + rp(m.saldo) + (m.ref ? ' · ' + m.ref : ''), kanan: m.masuk ? '+' + rp(m.masuk) : '−' + rp(m.keluar), warna: m.masuk ? '#166534' : '#B91C1C' }) + '</div>'; }), UI.kosong('Belum ada mutasi', '', 'uangsaku'))
            : d.mutasi.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Jenis</th><th class="n">Masuk</th><th class="n">Keluar</th><th class="n">Saldo</th><th>Ref</th></tr></thead><tbody>' + d.mutasi.map(function (m) { return '<tr><td>' + tgl(m.waktu, true) + '</td><td>' + esc(labelMutasi(m.jenis)) + '</td><td class="n" style="color:#166534">' + (m.masuk ? rp(m.masuk) : '–') + '</td><td class="n" style="color:#DC2626">' + (m.keluar ? rp(m.keluar) : '–') + '</td><td class="n"><b>' + rp(m.saldo) + '</b></td><td><span class="tbl">' + esc(m.ref) + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada mutasi', '', 'uangsaku'));
      },
      belanja: function () {
        return hp ? daftar(d.belanja.map(function (b) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'usaha', judul: b.usaha, sub: tgl(b.waktu, true) + ' · ' + b.kategori + ' · ' + String(b.cara).toUpperCase() + (b.mode === 'offline' ? ' · offline' : ''), kanan: rp(b.nominal), kananSub: b.status !== 'sah' ? UI.pilStatus(b.status) : '' }) + '</div>'; }), UI.kosong('Belum ada belanja', '', 'usaha'))
          : d.belanja.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Waktu</th><th>Unit usaha</th><th>Kategori</th><th>Cara</th><th class="n">Nominal</th><th>Status</th></tr></thead><tbody>' + d.belanja.map(function (b) { return '<tr><td>' + tgl(b.waktu, true) + '</td><td>' + esc(b.usaha) + '</td><td>' + esc(b.kategori) + '</td><td><span class="pil garis">' + esc(String(b.cara).toUpperCase()) + '</span>' + (b.mode === 'offline' ? ' <span class="pil tunggu">offline</span>' : '') + '</td><td class="n">' + rp(b.nominal) + '</td><td>' + UI.pilStatus(b.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada belanja', '', 'usaha');
      },
      kartu: function () {
        return '<div class="sd-kartu"><div class="sd-kartu-ik">' + ikon('rfid', 'b') + '</div><div class="sd-kartu-isi"><small>Kartu RFID aktif</small><b class="angka">' + esc(s.kartu || 'Belum ada kartu') + '</b>' +
            '<div class="chips">' + UI.pilStatus(s.status_kartu) + (s.punya_pin ? '<span class="pil ok">PIN aktif</span>' : '<span class="pil tunggu">PIN belum diatur</span>') + '</div></div></div>' +
          (d.boleh.resetPin ? '<div class="sd-tombol">' + '<button class="btn dua" data-kartu>' + ikon('rfid', 'k') + ' ' + (s.kartu ? 'Ganti kartu' : 'Daftarkan kartu') + '</button>' + (s.kartu ? '<button class="btn bahaya" data-nonaktif>' + ikon('blokir', 'k') + ' Kartu hilang</button>' : '') + '<button class="btn dua" id="lPin">' + ikon('segar', 'k') + ' Reset PIN</button></div>' : '') +
          '<div class="alert info">' + ikon('qr') + '<div>QR NISN untuk kasir berisi <b class="angka">' + esc(s.nisn || '—') + '</b>. Kasir tetap meminta PIN santri. Wali juga bisa mengganti PIN dari Portal Wali.</div></div>';
      },
      lainnya: function () { return kartuAdmin(); }
    };
    function kartuAdmin() {
      return '<div class="sd-admin">' +
        '<section><h3>Wali & administrasi</h3><div class="sd-baris"><span>Akun portal wali</span><b>' + esc(akunLbl) + '</b></div>' +
          '<div class="sd-baris"><span>Surat bebas administrasi</span><b>' + (d.dispensasi ? 'Dispensasi s.d. ' + tgl(d.dispensasi.sampai) : d.tunggakan ? 'Belum bisa terbit' : 'Bisa diterbitkan wali') + '</b></div>' +
          (d.dispensasi ? '<p class="sd-ket">' + esc(d.dispensasi.keterangan) + '</p>' : '') +
          (d.boleh.dispensasi ? (d.dispensasi ? '<button class="btn hantu kecil" id="dsCabut">Cabut dispensasi</button>' : d.tunggakan ? '<button class="btn dua kecil" id="dsBeri">' + ikon('centang', 'k') + ' Beri dispensasi</button>' : '') : '') + '</section>' +
        '<section><h3>Pengaturan lokal</h3><p class="sd-ket">Khusus SITARA, tidak ditimpa sinkron SINAYA.</p>' +
          '<div class="f"><label>Kategori potongan</label><select class="in" id="lPot"' + (d.boleh.ubahLokal ? '' : ' disabled') + '>' + UI.pilihan([{ v: 'yatim', l: 'Yatim' }, { v: 'dhuafa', l: 'Dhuafa' }, { v: 'beasiswa', l: 'Beasiswa' }], s.kategori_potongan, 'Tidak ada') + '</select></div>' +
          '<div class="f"><label>Batas jajan harian (admin)</label><div class="rp-in"><input class="in" id="lBatas" inputmode="numeric" value="' + (s.batas_jajan_harian ? Number(s.batas_jajan_harian).toLocaleString('id-ID') : '') + '"' + (d.boleh.ubahLokal ? '' : ' disabled') + ' placeholder="Bawaan"></div><span class="bantu">Batas dari wali (bila ada) lebih diutamakan.</span></div>' +
          (d.boleh.ubahLokal ? '<button class="btn penuh" id="lSimpan">' + ikon('simpan', 'k') + ' Simpan pengaturan</button>' : '') + '</section></div>';
    }
    var w = d.wali, bisaWaTagih = !!(w && w.no_wa && belumTg.length && Sesi.is('ADMIN', 'BENDAHARA', 'KABAG', 'STAF', 'ADMIN_UNIT', 'PETUGAS_UNIT'));
    ctx.el.innerHTML = '<section class="kartu sd-profil"><div class="sd-atas"><div class="avatar besar">' + esc(inisial(s.nama)) + '</div><div class="sd-nama"><h2>' + esc(s.nama) + '</h2>' +
        '<div class="sd-meta">NIS ' + esc(s.nis) + ' · NISN ' + esc(s.nisn || '-') + '</div>' +
        '<div class="chips">' + UI.pilKategori(s.kategori) + '<span class="pil garis">' + esc(s.unit) + '</span><span class="pil garis">' + esc(s.kelas) + '</span>' + (s.kamar ? '<span class="pil garis">Kamar ' + esc(s.kamar) + '</span>' : '') + (s.madin ? '<span class="pil abu">Ikut MADIN</span>' : '') + (s.status !== 'aktif' ? UI.pilStatus('nonaktif') : '') + '</div></div></div>' +
        '<div class="sd-wali">' + ikon('pengguna1', 'k') + '<div><small>Wali santri</small><b>' + esc(w ? w.nama : 'Belum tercatat') + '</b></div>' + (w && w.no_wa ? '<div class="sd-wali-aksi">' + (bisaWaTagih ? '<button type="button" class="btn kecil" data-watagih>' + ikon('pesan', 'k') + ' Kirim tagihan</button>' : '') + '<a class="btn dua kecil" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(w.no_wa).replace(/\D/g, '').replace(/^0/, '62')) + '">' + ikon('pesan', 'k') + ' WhatsApp</a></div>' : '') + '</div></section>' +
      '<div class="sd-angka">' +
        '<button type="button" data-tab="tagihan" class="' + (d.tunggakan ? 'merah' : 'hijau') + '"><small>Tunggakan</small><b>' + rp(d.tunggakan) + '</b><span>' + (d.tunggakan ? belumTg.length + ' tagihan belum lunas' : 'Semua lunas') + '</span></button>' +
        '<button type="button" data-tab="uangsaku"><small>Uang saku</small><b>' + rp(d.saldo) + '</b><span>Saldo jajan</span></button>' +
        '<button type="button" data-tab="uangsaku" class="ungu"><small>Tabungan</small><b>' + rp(d.tabungan || 0) + '</b><span>Tidak untuk jajan</span></button>' +
        '<button type="button" data-tab="belanja"><small>Jajan hari ini</small><b>' + rp(d.belanja_hari_ini) + '</b>' + (batas ? '<i class="sd-bar"><i style="width:' + pr + '%" class="' + (pr >= 90 ? 'merah' : pr >= 60 ? 'emas' : '') + '"></i></i><span>dari ' + rp(batas) + '</span>' : '<span>Tanpa batas</span>') + '</button></div>' +
      (d.boleh.bayar ? '<div class="sd-aksi"><button class="btn" data-bayar>' + ikon('loket', 'k') + ' Bayar di loket</button>' + (d.boleh.titip ? '<button class="btn dua" data-topup>' + ikon('uangsaku', 'k') + ' Titip uang saku</button>' : '') + '</div>' : '') +
      '<div class="sd-tata"><section class="kartu sd-tab-kartu"><div class="sd-tab" role="tablist">' + Object.keys(TAB).map(function (k) { return '<button type="button" role="tab" data-tab="' + k + '" class="' + (tab === k ? 'aktif' : '') + '" aria-selected="' + (tab === k) + '">' + TAB[k] + (k === 'tagihan' && belumTg.length ? ' <b>' + belumTg.length + '</b>' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="sd-tab-isi">' + isiTab[tab]() + '</div></section>' +
        (hp ? '' : '<aside class="kartu sd-samping">' + kartuAdmin() + '</aside>') + '</div>';
    var lb = $('#lBatas', ctx.el); if (lb) UI.rpInput(lb);
    ctx.el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; Router.tampilkan({ diam: true }); return; }
      var f = e.target.closest('[data-ftg]'); if (f) { st.ftg = f.dataset.ftg; Router.tampilkan({ diam: true }); return; }
      var ut = e.target.closest('[data-ubahtg]'); if (ut) { var tg = d.tagihan.filter(function (x) { return x.id === ut.dataset.ubahtg; })[0]; if (tg) return UbahTg.formUbah(tg, s.nama, d.ubah.langsung); }
      if (e.target.closest('#tsBaru')) return UbahTg.formTarif(s, d.ubah);
      var th = e.target.closest('[data-tshenti]'); if (th) { var tk = d.ubah.tarif_khusus.filter(function (x) { return x.id === th.dataset.tshenti; })[0]; if (tk) return UbahTg.hentikan(tk); }
      if (e.target.closest('[data-bayar]')) return Loket.buka(s.id);
      if (e.target.closest('[data-watagih]')) return kirimTagihanWa(s);
      var kw = e.target.closest('[data-kw]'); if (kw && typeof Kuitansi !== 'undefined') return Kuitansi.buka(kw.dataset.kw);
      if (e.target.closest('[data-topup]')) return Loket.buka(s.id, true);
      if (e.target.closest('#dsCabut')) return UI.konfirmasi('Cabut dispensasi', 'Wali tidak bisa menerbitkan surat bebas sampai tagihan lunas.', 'Cabut', true).then(function (y) { if (y) T('dispensasi.cabut', { id_orang: s.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
      if (e.target.closest('#dsBeri')) return UI.modal({ judul: 'Dispensasi surat bebas', sub: s.nama, ok: 'Beri dispensasi',
        isi: '<p class="bantu">Wali boleh menerbitkan surat bebas administrasi walau masih ada tunggakan ' + rp(d.tunggakan) + '.</p><div class="f"><label>Alasan <span class="wajib">*</span></label><input class="in" name="keterangan" placeholder="mis. Diangsur sampai Februari"></div><div class="f"><label>Berlaku (hari)</label><input class="in" name="hari" inputmode="numeric" value="30"></div>',
        saatOk: function (el) { var fm = UI.form(el); if (!String(fm.keterangan).trim()) { UI.toast('Isi alasan dispensasi.', 'tunggu'); return false; } return T('dispensasi.simpan', { id_orang: s.id, keterangan: fm.keterangan, hari: angka(fm.hari) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
      if (e.target.closest('[data-kartu]')) return daftarKartu(s);
      if (e.target.closest('[data-nonaktif]')) return UI.konfirmasi('Kartu hilang', 'Nonaktifkan kartu ' + esc(s.kartu) + ' milik ' + esc(s.nama) + '? Kartu langsung ditolak di kasir dan pos.', 'Nonaktifkan', true).then(function (y) { if (y) T('kartu.nonaktif', { id_orang: s.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
      var sim = e.target.closest('#lSimpan'); if (sim) return UI.tombolSibuk(sim, T('santri.setLokal', { id: s.id, kategori_potongan: $('#lPot', ctx.el).value, batas_jajan_harian: angka($('#lBatas', ctx.el).value) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat);
      if (e.target.closest('#lPin')) return UI.konfirmasi('Reset PIN', 'Buat PIN 6 digit baru untuk ' + esc(s.nama) + '? PIN lama langsung tidak berlaku.', 'Buat PIN baru').then(function (y) {
        if (y) T('santri.resetPin', { id: s.id }).then(function (r) { UI.modal({ judul: 'PIN Baru', isi: '<p>Serahkan PIN ini ke santri/wali. PIN tidak ditampilkan lagi.</p><div style="font-size:44px;font-weight:800;letter-spacing:.3em;text-align:center;color:var(--hijau)" class="angka">' + esc(r.pin) + '</div>', kaki: '<button class="btn" data-tutup>Sudah dicatat</button>' }); Router.muatUlang(); }).catch(UI.galat);
      });
    });
  });
}
function labelMutasi(j) { return { pindah_ke_tabungan: 'Pindah ke tabungan', batal_topup: 'Pembatalan titip (kuitansi batal)', batal_setor: 'Pembatalan setoran (kuitansi batal)', topup_tunai: 'Titip tunai di loket', topup_online: 'Top up online', belanja: 'Belanja', batal_belanja: 'Pembatalan belanja', saldo_awal: 'Saldo awal', tarik_tunai: 'Tarik tunai', bayar_tagihan: 'Bayar tagihan dari saldo' }[j] || j; }
function daftarKartu(s) {
  UI.modal({ judul: s.kartu ? 'Ganti Kartu RFID' : 'Daftarkan Kartu RFID', sub: s.nama, ok: 'Simpan Kartu',
    isi: '<div style="text-align:center;padding:10px 0"><div style="width:110px;height:110px;border-radius:50%;background:var(--hijau-muda);color:var(--hijau);display:grid;place-items:center;margin:0 auto 12px">' + ikon('rfid', 'b') + '</div><b>Tempelkan kartu baru ke pembaca</b><p style="color:var(--teks-2)">Pembaca RFID USB mengetik UID otomatis ke kotak di bawah.</p></div>' +
      '<div class="f"><label>UID kartu</label><input class="in" id="uid" autocomplete="off" style="font-size:20px;text-align:center;letter-spacing:.08em"></div>' + (s.kartu ? '<div class="alert info">' + ikon('info') + '<div>Saldo, PIN, dan batas jajan tetap. Kartu lama otomatis tidak berlaku.</div></div>' : ''),
    siap: function (el) { $('#uid', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('[data-ok]', el).click(); } }); },
    saatOk: function (el) { var u = $('#uid', el).value.trim(); if (!u) { UI.toast('Tempelkan kartu dulu.', 'tunggu'); return false; } return T('kartu.daftar', { id_orang: s.id, uid: u }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
