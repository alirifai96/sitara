/* SITARA — kesantrian.js: Perizinan (F8, F23, F24), Absensi malam (F9), Sambangan (F25), Kartu RFID (F33).
 * Izin.buka(id) dipakai di halaman Perizinan, Perlu Tindakan, dan Beranda.
 */
var Izin = (function () {
  function buka(id) {
    var m = UI.modal({ judul: 'Izin', isi: '<div class="kw-sk">' + UI.sk(26, '50%') + UI.sk(14, '70%') + UI.sk(80) + '</div>', kaki: '<button class="btn dua" data-tutup>Tutup</button>' });
    Q('izin.detail', { id: id }, { paksa: true }).then(function (d) {
      if (!m.el.isConnected) return;
      $('.modal-judul, .modal-kepala h3', m.el) && ($('.modal-judul, .modal-kepala h3', m.el).textContent = (d.jenis === 'pulang' ? 'Izin pulang' : 'Izin keluar') + ' · ' + d.id);
      var baris = function (l, v) { return v ? '<div class="iz-baris"><span>' + esc(l) + '</span><b>' + v + '</b></div>' : ''; };
      $('.modal-isi', m.el).innerHTML = '<div class="kw-atas"><div><div class="iz-nama">' + esc(d.santri) + '</div><div class="sub">' + esc([d.kelas, d.unit, d.kamar].filter(Boolean).join(' · ')) + '</div></div>' + pilIzin(d) + '</div>' +
        '<div class="iz-detail">' + baris('Waktu', esc(rentangIzin(d))) + baris('Alasan', esc(d.alasan)) + baris('Tujuan', esc(d.tujuan)) + baris('Penjemput', esc(d.penjemput)) +
        baris('Diajukan', esc(d.diajukan) + ' · ' + waktuIzin(d.waktu_ajuan)) + baris('Catatan musyrif', esc(d.catatan_musyrif)) + baris('Keputusan', d.diacc ? esc(d.diacc) + (d.catatan_acc ? ': “' + esc(d.catatan_acc) + '”' : '') : '') +
        baris('Keluar pos', d.keluar_pos ? waktuIzin(d.keluar_pos) : '') + baris('Kembali pos', d.kembali_pos ? waktuIzin(d.kembali_pos) + (d.terlambat ? ' <span class="pil gagal">Terlambat</span>' : '') : '') + '</div>';
      var a = d.aksi || {}, k = '';
      if (a.batal) k += '<button class="btn dua" data-iz="batal">Batalkan izin</button>';
      if (a.periksa) k += '<button class="btn dua" data-iz="tolak-m">Tolak</button><button class="btn" data-iz="ok-m">' + ikon('centang', 'k') + ' Teruskan ke perizinan</button>';
      if (a.acc) k += '<button class="btn dua" data-iz="tolak-a">Tolak</button><button class="btn" data-iz="ok-a">' + ikon('centang', 'k') + ' ACC izin pulang</button>';
      var kaki = $('.modal-kaki', m.el); kaki.innerHTML = k || '<button class="btn dua" data-tutup>Tutup</button>'; kaki.classList.add('kw-kaki');
      m.el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-iz]'); if (!b) return; var x = b.dataset.iz;
        var selesai = function (r) { m.tutup(); UI.toast(r.pesan); Router.muatUlang(); };
        if (x === 'ok-m' || x === 'ok-a') return UI.tombolSibuk(b, T(x === 'ok-m' ? 'izin.periksa' : 'izin.putuskan', { id: d.id, setuju: true }).then(selesai)).catch(UI.galat);
        if (x === 'batal') return UI.konfirmasi('Batalkan izin', 'Batalkan izin <b>' + esc(d.santri) + '</b>? Pos akan menolak santri ini.', 'Batalkan', true).then(function (y) { if (y) T('izin.batal', { id: d.id }).then(selesai).catch(UI.galat); });
        if (x === 'tolak-m' || x === 'tolak-a') {
          m.tutup();
          UI.modal({ judul: 'Tolak izin', sub: d.santri, ok: 'Tolak izin', isi: '<div class="f"><label for="izCat">Alasan penolakan</label><textarea class="in" id="izCat" rows="3" maxlength="200" placeholder="Agar wali / musyrif tahu alasannya"></textarea></div>',
            saatOk: function (el) { var c = $('#izCat', el).value.trim(); if (c.length < 3) { UI.toast('Tulis alasan penolakan.', 'gagal'); return false; }
              return T(x === 'tolak-m' ? 'izin.periksa' : 'izin.putuskan', { id: d.id, setuju: false, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
        }
      });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }

  /** Form izin baru (musyrif / admin). santriAwal opsional. */
  function form(santriAwal) {
    Q('santri.list', {}).then(function (semua) {
      var mukim = semua.filter(function (s) { return s.kategori === 'MUKIM' && s.status === 'aktif'; }).sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
      if (!mukim.length) return UI.toast('Tidak ada santri MUKIM dalam wewenang Anda.', 'tunggu');
      var besok = (function () { var d = new Date(Date.now() + 864e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })();
      UI.modal({ judul: 'Catat izin', ok: 'Simpan izin',
        isi: '<div class="f"><label for="izSan">Santri</label><select class="in" id="izSan" name="id_orang">' + mukim.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === santriAwal ? ' selected' : '') + '>' + esc(s.nama) + ' · ' + esc(s.kelas || s.unit) + '</option>'; }).join('') + '</select></div>' +
          '<div class="f"><label>Jenis izin</label><div class="seg penuh" id="izJenis"><button type="button" data-j="keluar" class="aktif">Izin keluar (hari ini)</button><button type="button" data-j="pulang">Izin pulang / menginap</button></div><input type="hidden" name="jenis" value="keluar"></div>' +
          '<div class="f"><label for="izAlasan">Alasan</label><input class="in" id="izAlasan" name="alasan" maxlength="200" placeholder="mis. Berobat ke puskesmas"></div>' +
          '<div class="grid g2 iz-g2"><div class="f"><label for="izTujuan">Tujuan</label><input class="in" id="izTujuan" name="tujuan" maxlength="120" placeholder="opsional"></div><div class="f"><label for="izJemput">Penjemput <span class="iz-pulang" hidden>*</span></label><input class="in" id="izJemput" name="penjemput" maxlength="80" placeholder="opsional untuk izin keluar"></div></div>' +
          '<div class="iz-keluar-f f"><label for="izJam">Kembali paling lambat (jam)</label><input class="in" type="time" id="izJam" name="jam" value="17:00"></div>' +
          '<div class="iz-pulang grid g2 iz-g2" hidden><div class="f"><label for="izTgl">Tanggal keluar</label><input class="in" type="date" id="izTgl" name="tgl_keluar" min="' + hariIni() + '" value="' + besok + '"></div><div class="f"><label for="izKembali">Rencana kembali</label><input class="in" type="datetime-local" id="izKembali" name="kembali"></div></div>' +
          '<div class="bantu info">' + ikon('info', 'k') + '<span id="izBantu">Izin keluar langsung berstatus <b>Siap keluar</b> dan bisa dipakai di pos hari ini.</span></div>',
        siap: function (el) {
          $('#izJenis', el).addEventListener('click', function (e) {
            var b = e.target.closest('[data-j]'); if (!b) return;
            $$('#izJenis button', el).forEach(function (x) { x.classList.toggle('aktif', x === b); });
            var p = b.dataset.j === 'pulang'; $('[name=jenis]', el).value = b.dataset.j;
            $$('.iz-pulang', el).forEach(function (x) { x.hidden = !p; }); $('.iz-keluar-f', el).hidden = p;
            $('#izJemput', el).placeholder = p ? 'Nama penjemput (wajib)' : 'opsional untuk izin keluar';
            $('#izBantu', el).innerHTML = p ? 'Izin pulang menunggu <b>ACC petugas perizinan</b>. Setelah di-ACC, santri keluar di pos dengan kartu RFID / QR NISN-nya.' : 'Izin keluar langsung berstatus <b>Siap keluar</b> dan bisa dipakai di pos hari ini.';
          });
        },
        saatOk: function (el) {
          var f = UI.form(el), p = f.jenis === 'pulang';
          var kirim = { id_orang: f.id_orang, jenis: f.jenis, alasan: f.alasan, tujuan: f.tujuan, penjemput: f.penjemput, tgl_keluar: p ? f.tgl_keluar : '', rencana_kembali: p ? f.kembali : f.jam };
          return T('izin.buat', kirim).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
        } });
    }).catch(UI.galat);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-izin]'); if (!b) return;
    e.preventDefault(); buka(b.dataset.izin);
  });
  return { buka: buka, form: form };
})();

/* ---------- Halaman Perizinan ---------- */
Router.daftar('izin', {
  judul: 'Perizinan',
  muat: function (q) { return [['izin.list', { tab: (HST.izin && HST.izin.tab) || 'aktif' }]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'aktif';
    return Q('izin.list', { tab: st.tab }).then(function (d) {
      if (ctx.basi()) return;
      var h = d.hitung, kamar = {}; d.rows.forEach(function (r) { if (r.kamar) kamar[r.kamar] = 1; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Perizinan</h1><p>Izin keluar dan pulang santri MUKIM, divalidasi di pos dengan kartu RFID atau QR NISN santri.</p></div><div class="aksi">' + (d.boleh.buat ? '<button class="btn" id="izBaru">' + ikon('tambah', 'k') + ' Catat izin</button>' : '') + '</div></div>' +
        '<div class="grid g3 mb iz-kpi">' + kpiKartu('Sedang di luar', h.luar, 'Keluar + pulang', 'perizinan', 'biru') + kpiKartu('Terlambat kembali', h.terlambat, h.terlambat ? '<span class="pil gagal">Perlu dicek</span>' : 'Tidak ada', 'jam', 'merah') + kpiKartu('Menunggu', h.menunggu, 'Pemeriksaan musyrif / ACC', 'tindakan', 'emas') + '</div>' +
        '<div class="tab mb">' + [['aktif', 'Aktif'], ['menunggu', 'Menunggu'], ['luar', 'Di luar'], ['semua', 'Semua']].map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="izCari" placeholder="Cari nama santri…"></div>' + (Object.keys(kamar).length > 1 ? '<select class="in" id="izKamar">' + UI.pilihan(Object.keys(kamar).sort(), '', 'Semua Kamar') + '</select>' : '') + '<select class="in" id="izJns">' + UI.pilihan([{ v: 'keluar', l: 'Izin keluar' }, { v: 'pulang', l: 'Izin pulang' }], '', 'Semua Jenis') + '</select></div><div id="izTbl"></div></div>';
      var t = new Tabel({ el: $('#izTbl', ctx.el), cari: ['santri', 'id', 'alasan'], kosong: 'Belum ada izin', klik: function (r) { Izin.buka(r.id); },
        kartu: function (r) { return UI.itemHp({ ikon: r.jenis === 'pulang' ? 'rumah' : 'perizinan', ikonWarna: r.status === 'terlambat' ? 'merah' : '', judul: r.santri, pil: pilIzin(r), sub: (r.jenis === 'pulang' ? 'Pulang · ' : 'Keluar · ') + rentangIzin(r), subHtml: '<div class="sb">' + esc(r.alasan) + '</div>', panah: true }); },
        kolom: [{ judul: 'Santri', urut: 'santri', isi: function (r) { return '<b>' + esc(r.santri) + '</b><div class="sub">' + esc(r.kamar) + '</div>'; } },
          { judul: 'Jenis', isi: function (r) { return r.jenis === 'pulang' ? 'Pulang' : 'Keluar'; } }, { judul: 'Waktu', isi: function (r) { return esc(rentangIzin(r)); } },
          { judul: 'Alasan', isi: function (r) { return esc(r.alasan) + (r.sumber === 'wali' ? ' <span class="pil garis">dari wali</span>' : ''); } }, { judul: 'Status', isi: pilIzin }] });
      t.pasangCari($('#izCari', ctx.el));
      [['#izKamar', 'kamar'], ['#izJns', 'jenis']].forEach(function (x) { var s = $(x[0], ctx.el); if (s) t.pasangSaring(s, x[1]); });
      t.isi(d.rows);
      ctx.el.addEventListener('click', function (e) {
        var tb = e.target.closest('[data-tab]'); if (tb) { st.tab = tb.dataset.tab; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#izBaru')) Izin.form();
      });
    });
  }
});

/* ---------- Halaman Absensi malam ---------- */
var LBL_ABSEN = { hadir: 'H', izin: 'I', sakit: 'S', alpa: 'A' }, NM_ABSEN = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa', belum: 'Belum' };
Router.daftar('absensi', {
  judul: 'Absensi Malam',
  muat: function () { return [['absensi.kamar', { tanggal: hariIni(), id_kamar: '' }]]; },   // v2.0.22
  render: function (ctx) {
    var st = ctx.st; st.tanggal = st.tanggal || hariIni();
    return Q('absensi.kamar', { tanggal: st.tanggal, id_kamar: st.kamar || '' }, { paksa: !!st.kamar }).then(function (d) {
      if (ctx.basi()) return;
      if (!st.kamar && d.kamar.length === 1 && Sesi.is('MUSYRIF')) { st.kamar = d.kamar[0].id_kamar; return Router.tampilkan({ diam: true }); }
      var bolehTgl = !Sesi.is('MUSYRIF');
      var kepala = '<div class="kepala"><div><h1>Absensi Malam</h1><p>' + (st.kamar ? esc(d.nama_kamar) + ' · ' : '') + tgl(d.tanggal) + '. Satu kali kirim per kamar; santri yang sedang di luar otomatis Izin.</p></div><div class="aksi">' +
        (st.kamar && d.boleh_kirim && d.santri && d.santri.length ? '<button class="btn" id="abPindai">' + ikon('kamera', 'k') + ' Absen dengan pindai kartu</button>' : '') + (st.kamar && d.kamar.length > 1 ? '<button class="btn dua" id="abKembali">' + ikon('kiri', 'k') + ' Semua kamar</button>' : '') + (bolehTgl ? '<input class="in" type="date" id="abTgl" value="' + esc(d.tanggal) + '" max="' + hariIni() + '">' : '') + '</div></div>';
      if (!st.kamar) {
        var sudah = d.kamar.filter(function (k) { return k.terkirim; }).length;
        ctx.el.innerHTML = kepala + '<div class="alert ' + (sudah === d.kamar.length ? 'ok' : 'tunggu') + ' mb">' + ikon(sudah === d.kamar.length ? 'centang' : 'jam') + '<div><b>' + sudah + ' dari ' + d.kamar.length + ' kamar</b> sudah mengirim absensi.</div></div>' +
          (d.kamar.length ? '<div class="ab-kamar">' + d.kamar.map(function (k) { return '<button class="kartu ab-k" data-kamar="' + esc(k.id_kamar) + '"><span class="ikon-hp ' + (k.terkirim ? '' : 'emas') + '">' + ikon(k.terkirim ? 'centang' : 'absensi') + '</span><span><b>' + esc(k.nama) + '</b><small>' + (k.terkirim ? 'Terkirim ' + jamSaja(k.info.waktu) + ' · ' + k.info.n + ' santri' + (k.info.alpa ? ' · ' + k.info.alpa + ' alpa' : '') : 'Belum dikirim') + '</small></span>' + ikon('kanan', 'k') + '</button>'; }).join('') + '</div>' : UI.kosong('Belum ada kamar', 'Kamar dibaca dari Buku Induk.', 'absensi'));
      } else {
        var nilai = {}, jamPindai = {}, pindai = null; d.santri.forEach(function (s) { nilai[s.id] = s.status; });
        var ringkas = function () { var c = { hadir: 0, izin: 0, sakit: 0, alpa: 0, belum: 0 }; Object.keys(nilai).forEach(function (k) { c[nilai[k]]++; }); return c; };
        var baris = function (s) {
          var kunci = !d.boleh_kirim || s.terkunci;
          return '<div class="ab-baris' + (nilai[s.id] === 'alpa' ? ' alpa' : nilai[s.id] === 'belum' ? ' belum' : '') + (jamPindai[s.id] ? ' dipindai' : '') + '" data-s="' + esc(s.id) + '"><div class="ab-n"><b>' + esc(s.nama) + '</b><small>' + esc([s.kelas, s.unit].filter(Boolean).join(' · ')) + (s.ket ? ' · <span class="pil ungu">' + esc(s.ket) + '</span>' : '') + (jamPindai[s.id] ? ' · <span class="pil ok">' + ikon('qr', 'k') + ' ' + esc(jamPindai[s.id].slice(0, 5)) + '</span>' : s.cara === 'pindai' ? ' · <span class="pil ok">' + ikon('qr', 'k') + ' dipindai</span>' : '') + '</small></div>' +
            '<div class="ab-pil" role="radiogroup" aria-label="Status ' + esc(s.nama) + '">' + ['hadir', 'izin', 'sakit', 'alpa'].map(function (x) { return '<button type="button" role="radio" aria-checked="' + (nilai[s.id] === x) + '" title="' + NM_ABSEN[x] + '" data-v="' + x + '" class="' + x + (nilai[s.id] === x ? ' aktif' : '') + '"' + (kunci ? ' disabled' : '') + '>' + LBL_ABSEN[x] + '</button>'; }).join('') + '</div></div>';
        };
        var c = ringkas();
        ctx.el.innerHTML = kepala + (d.terkirim ? '<div class="alert ok mb">' + ikon('centang') + '<div>Terkirim oleh <b>' + esc(d.oleh) + '</b> pukul ' + jamSaja(d.waktu) + '. Absensi tidak bisa diubah lagi.</div></div>' : !d.boleh_kirim ? '<div class="alert tunggu mb">' + ikon('info') + '<div>Belum ada absensi untuk tanggal ini.</div></div>' : '') +
          '<div id="abScan"></div><div class="kartu ab-daftar">' + (d.santri.length ? d.santri.map(baris).join('') : UI.kosong('Tidak ada santri MUKIM aktif', '', 'santri')) + '</div>' +
          (d.boleh_kirim && d.santri.length ? '<div class="ab-kaki"><div id="abRingkas"></div><button class="btn" id="abKirim">' + ikon('kirim', 'k') + ' Kirim absensi</button></div>' : '');
        var tulisRingkas = function () { var c2 = ringkas(), el = $('#abRingkas', ctx.el); if (el) el.innerHTML = ['hadir', 'izin', 'sakit', 'alpa'].map(function (x) { return '<span class="ab-c ' + x + '">' + LBL_ABSEN[x] + ' <b>' + c2[x] + '</b></span>'; }).join('') + (c2.belum ? '<span class="ab-c belum">Belum <b>' + c2.belum + '</b></span>' : ''); };
        var gambarBaris = function (id) { var s = d.santri.filter(function (x) { return x.id === id; })[0], lama = $('[data-s="' + id + '"]', ctx.el); if (s && lama) { var t = document.createElement('div'); t.innerHTML = baris(s); lama.replaceWith(t.firstChild); } };
        tulisRingkas();
        ctx.el.addEventListener('click', function (e) {
          var b = e.target.closest('.ab-pil button'); if (!b || b.disabled) return;
          var row = b.closest('[data-s]'); nilai[row.dataset.s] = b.dataset.v;
          $$('button', row).forEach(function (x) { var on = x === b; x.classList.toggle('aktif', on); x.setAttribute('aria-checked', on); });
          row.classList.toggle('alpa', b.dataset.v === 'alpa'); row.classList.remove('belum'); tulisRingkas(); if (pindai) pindai.segar();
        });
        /* v2.0.29: absen dengan memindai QR NISN / kartu RFID santri. Yang belum memindai berstatus Belum sampai musyrif memutuskan. */
        var tombolPindai = $('#abPindai', ctx.el);
        if (tombolPindai) tombolPindai.addEventListener('click', function () {
          if (pindai) return;
          if (!window.Pindai) return UI.toast('Pemindai belum termuat. Muat ulang halaman.', 'gagal');
          d.santri.forEach(function (s) { if (!s.terkunci && !jamPindai[s.id]) nilai[s.id] = 'belum'; });
          d.santri.forEach(function (s) { gambarBaris(s.id); }); tulisRingkas();
          tombolPindai.hidden = true;
          var box = $('#abScan', ctx.el), peta = {}, wajib = d.santri.filter(function (s) { return !s.terkunci; }).length;
          d.santri.forEach(function (s) { if (s.nisn) peta['N' + s.nisn.replace(/\D/g, '')] = s; if (s.uid) peta['U' + s.uid] = s; });
          box.innerHTML = '<div class="kartu ab-scan"><div class="ab-scan-kam"><video id="abVid" playsinline muted></video><span class="wp-bingkai" aria-hidden="true"></span></div>' +
            '<div class="ab-scan-isi"><div class="ab-scan-hit"><b id="abHit">0</b><span>dari ' + wajib + ' santri sudah memindai</span></div><div class="ab-scan-akhir" id="abAkhir">' + ikon('qr', 'k') + ' Santri bergantian menunjukkan QR NISN di kartunya ke kamera.</div>' +
            '<div class="f"><label for="abUid">Atau tempel kartu RFID / ketik NISN</label><input class="in" id="abUid" autocomplete="off" placeholder="UID kartu atau NISN, lalu Enter"></div>' +
            '<button class="btn dua penuh" id="abSelesai">' + ikon('centang', 'k') + ' Selesai memindai</button></div></div>';
          var akhir = function (h, kls) { var e = $('#abAkhir', box); if (e) { e.className = 'ab-scan-akhir ' + (kls || ''); e.innerHTML = h; } };
          var hit = function () { var n = Object.keys(jamPindai).length; var e = $('#abHit', box); if (e) e.textContent = n; return n; };
          var catat = function (teks) {
            teks = String(teks || '').trim(); if (!teks) return;
            var s = peta['U' + teks.toUpperCase()] || peta['N' + teks.replace(/\D/g, '')];
            if (!s) { Pindai.bunyi(false); return akhir(ikon('peringatan', 'k') + ' Kartu tidak dikenal atau bukan santri kamar ini.', 'gagal'); }
            if (s.terkunci) { Pindai.bunyi(false); return akhir(ikon('info', 'k') + ' ' + esc(s.nama) + ' sedang di luar pondok (izin), otomatis Izin.', 'info'); }
            if (jamPindai[s.id]) { Pindai.bunyi(true); return akhir(ikon('centang', 'k') + ' ' + esc(s.nama) + ' sudah tercatat hadir.', 'info'); }
            var d0 = new Date(); jamPindai[s.id] = ('0' + d0.getHours()).slice(-2) + ':' + ('0' + d0.getMinutes()).slice(-2) + ':' + ('0' + d0.getSeconds()).slice(-2);
            nilai[s.id] = 'hadir'; gambarBaris(s.id); tulisRingkas(); Pindai.bunyi(true);
            var n = hit(); akhir(ikon('centang', 'k') + ' <b>' + esc(s.nama) + '</b> hadir · ' + n + '/' + wajib, 'ok');
            var r = $('[data-s="' + s.id + '"]', ctx.el); if (r) { r.classList.add('kilat'); setTimeout(function () { r.classList.remove('kilat'); }, 900); }
            if (n >= wajib) akhir(ikon('centang', 'k') + ' Semua santri sudah memindai. Tekan <b>Selesai memindai</b>, lalu Kirim absensi.', 'ok');
          };
          var cam = Pindai.terus($('#abVid', box), catat);
          cam.siap.catch(function (er) { var k = $('.ab-scan-kam', box); if (k) k.hidden = true; akhir(ikon('peringatan', 'k') + ' ' + esc(er.message) + ' Gunakan pembaca kartu RFID atau ketik NISN.', 'gagal'); });
          var inp = $('#abUid', box);
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); catat(inp.value); inp.value = ''; } });
          pindai = { henti: function () { cam.henti(); }, segar: function () { hit(); } };
          $('#abSelesai', box).addEventListener('click', function () {
            cam.henti(); box.innerHTML = ''; pindai = null;
            var belum = d.santri.filter(function (s) { return nilai[s.id] === 'belum'; });
            if (!belum.length) return UI.toast('Semua santri sudah tercatat. Periksa lalu kirim absensi.');
            UI.modal({ judul: belum.length + ' santri belum memindai', kaki: '<button class="btn dua" data-tutup>Pilih manual</button><button class="btn bahaya" data-ok>Tandai Alpa</button>',
              isi: '<p>' + belum.map(function (s) { return '<b>' + esc(s.nama) + '</b>'; }).join(', ') + '</p><p class="sub">Tandai semuanya <b>Alpa</b>, atau pilih Izin/Sakit satu per satu di daftar.</p>',
              saatOk: function () { belum.forEach(function (s) { nilai[s.id] = 'alpa'; gambarBaris(s.id); }); tulisRingkas(); return true; } });
          });
        });
        var kirim = $('#abKirim', ctx.el);
        if (kirim) kirim.addEventListener('click', function () {
          var c3 = ringkas();
          if (c3.belum) return UI.toast('Masih ada ' + c3.belum + ' santri berstatus Belum. Pilih H/I/S/A atau tekan Selesai memindai.', 'gagal');
          if (pindai) { pindai.henti(); pindai = null; var sb = $('#abScan', ctx.el); if (sb) sb.innerHTML = ''; }
          UI.konfirmasi('Kirim absensi', 'Kirim absensi <b>' + esc(d.nama_kamar) + '</b>: ' + c3.hadir + ' hadir, ' + c3.izin + ' izin, ' + c3.sakit + ' sakit, <b>' + c3.alpa + ' alpa</b>.' + (c3.alpa ? ' Santri alpa diteruskan ke Sistem Kedisiplinan.' : '') + ' Absensi hanya bisa dikirim sekali.', 'Kirim').then(function (y) {
            if (!y) return;
            UI.tombolSibuk(kirim, T('absensi.kirim', { id_kamar: st.kamar, data: Object.keys(nilai).map(function (k) { return { id_orang: k, status: nilai[k], cara: jamPindai[k] ? 'pindai' : 'manual', jam: jamPindai[k] || '' }; }) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat);
          });
        });
      }
      ctx.el.addEventListener('click', function (e) {
        var k = e.target.closest('[data-kamar]'); if (k) { st.kamar = k.dataset.kamar; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#abKembali')) { st.kamar = ''; Router.tampilkan({ diam: true }); }
      });
      var t = $('#abTgl', ctx.el); if (t) t.addEventListener('change', function () { st.tanggal = t.value || hariIni(); Router.tampilkan({ diam: true }); });
    });
  }
});

/* ---------- Halaman Sambangan ---------- */
Router.daftar('sambangan', {
  judul: 'Sambangan',
  muat: function () { return [['sambangan.list', {}]]; },
  render: function (ctx) {
    return Q('sambangan.list', {}).then(function (rows) {
      if (ctx.basi()) return;
      var luar = rows.filter(function (r) { return r.di_luar_jadwal; }).length;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Sambangan</h1><p>Kunjungan wali 30 hari terakhir, dicatat petugas pos.</p></div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Kunjungan', rows.length, '30 hari terakhir', 'sambangan') + kpiKartu('Di luar jadwal', luar, luar ? '<span class="pil tunggu">Ditandai pos</span>' : 'Semua sesuai jadwal', 'jam', 'emas') +
        kpiKartu('Masih berkunjung', rows.filter(function (r) { return !r.jam_pulang; }).length, 'Belum tercatat pulang', 'pengguna', 'biru') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="sbCari" placeholder="Cari santri atau pengunjung…"></div><select class="in" id="sbJadwal">' + UI.pilihan([{ v: 'ya', l: 'Di luar jadwal' }], '', 'Semua kunjungan') + '</select></div><div id="sbTbl"></div></div>';
      var t = new Tabel({ el: $('#sbTbl', ctx.el), cari: ['santri', 'nama_pengunjung', 'hubungan'], kosong: 'Belum ada kunjungan',
        kartu: function (r) { return UI.itemHp({ ikon: 'sambangan', ikonWarna: r.di_luar_jadwal ? 'emas' : '', judul: r.santri, pil: r.di_luar_jadwal ? '<span class="pil tunggu">Di luar jadwal</span>' : '', sub: r.nama_pengunjung + (r.hubungan ? ' (' + r.hubungan + ')' : '') + ' · ' + tgl(r.jam_datang, true) + (r.jam_pulang ? '–' + jamSaja(r.jam_pulang) : ''), subHtml: r.catatan ? '<div class="sb">' + esc(r.catatan) + '</div>' : '' }); },
        kolom: [{ judul: 'Datang', isi: function (r) { return tgl(r.jam_datang, true); } }, { judul: 'Pulang', isi: function (r) { return r.jam_pulang ? jamSaja(r.jam_pulang) : '<span class="pil info">Berkunjung</span>'; } },
          { judul: 'Santri', isi: function (r) { return '<b>' + esc(r.santri) + '</b><div class="sub">' + esc(r.kamar) + '</div>'; } },
          { judul: 'Pengunjung', isi: function (r) { return esc(r.nama_pengunjung) + (r.hubungan ? '<div class="sub">' + esc(r.hubungan) + '</div>' : ''); } },
          { judul: 'Catatan', isi: function (r) { return esc(r.catatan || ''); } }, { judul: '', isi: function (r) { return r.di_luar_jadwal ? '<span class="pil tunggu">Di luar jadwal</span>' : ''; } }] });
      t.pasangCari($('#sbCari', ctx.el));
      var sj = $('#sbJadwal', ctx.el); t.saring.di_luar_jadwal = ''; sj.addEventListener('change', function () { t.saring.di_luar_jadwal = sj.value ? function (r) { return r.di_luar_jadwal; } : ''; t.hal = 1; t.gambar(); });
      t.isi(rows);
    });
  }
});

/* ---------- Halaman Kartu RFID (F33) ---------- */
Router.daftar('kartu', {
  judul: 'Kartu RFID',
  muat: function () { return [['kartu.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua';
    return Q('kartu.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkas;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Kartu RFID</h1><p>Daftarkan kartu baru, ganti kartu hilang, atau nonaktifkan. Kartu pengganti mewarisi saldo, PIN, dan batas jajan.</p></div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Santri aktif', r.total, '', 'santri') + kpiKartu('Sudah punya kartu', r.punya, r.total ? Math.round(r.punya / r.total * 100) + '% santri' : '', 'kartu', 'biru') + kpiKartu('Belum punya kartu', r.total - r.punya, d.biaya ? 'Biaya pengganti ' + rp(d.biaya) : 'Kartu pengganti gratis', 'peringatan', 'emas') + '</div>' +
        '<div class="tab mb">' + [['semua', 'Semua'], ['belum', 'Belum punya'], ['punya', 'Punya kartu']].map(function (x) { return '<button data-tab="' + x[0] + '" class="' + (st.f === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="kCari" placeholder="Cari nama atau NIS…"></div></div><div id="kTbl"></div></div>';
      var t = new Tabel({ el: $('#kTbl', ctx.el), cari: ['nama', 'nis'], kosong: 'Tidak ada santri', klik: function (x) { formKartu(x, d.biaya); },
        kartu: function (x) { return UI.itemHp({ ikon: x.kartu ? 'kartu' : 'rfid', ikonWarna: x.kartu ? '' : 'emas', judul: x.nama, pil: x.ditahan ? '<span class="pil gagal">Ditahan</span>' : '', sub: x.unit + ' · ' + (x.kelas || '') + ' · ' + (x.kartu ? 'Kartu ' + x.kartu : 'Belum punya kartu'), panah: true }); },
        kolom: [{ judul: 'Santri', urut: 'nama', isi: function (x) { return '<b>' + esc(x.nama) + '</b><div class="sub">NIS ' + esc(x.nis || '-') + '</div>'; } }, { judul: 'Unit & kelas', isi: function (x) { return esc(x.unit) + ' · ' + esc(x.kelas || ''); } },
          { judul: 'Kartu', isi: function (x) { return x.kartu ? '<span class="angka">' + esc(x.kartu) + '</span><div class="sub">sejak ' + tgl(x.sejak) + (x.diganti ? ' · ganti ' + x.diganti + '×' : '') + '</div>' : '<span class="pil tunggu">Belum ada</span>'; } },
          { judul: 'PIN', isi: function (x) { return x.pin ? '<span class="pil ok">Diatur</span>' : '<span class="pil abu">Belum</span>'; } }, { judul: '', isi: function (x) { return x.ditahan ? '<span class="pil gagal">Ditahan</span>' : ''; } }] });
      t.pasangCari($('#kCari', ctx.el));
      t.saring.f = st.f === 'semua' ? '' : function (x) { return st.f === 'punya' ? !!x.kartu : !x.kartu; };
      t.isi(d.rows);
      ctx.el.addEventListener('click', function (e) { var tb = e.target.closest('[data-tab]'); if (tb) { st.f = tb.dataset.tab; Router.tampilkan({ diam: true }); } });
    });
  }
});
function formKartu(x, biaya) {
  var ganti = !!x.kartu;
  UI.modal({ judul: ganti ? 'Ganti kartu' : 'Daftarkan kartu', sub: x.nama + ' · ' + x.unit, ok: ganti ? 'Aktifkan kartu baru' : 'Daftarkan',
    isi: (ganti ? '<div class="alert tunggu">' + ikon('info') + '<div>Kartu lama <b>' + esc(x.kartu) + '</b> langsung tidak berlaku. Saldo, PIN, dan batas jajan tetap.</div></div>' : '') +
      '<div class="f"><label for="kUid">Tempelkan kartu ke pembaca RFID</label><div class="input-ik">' + ikon('rfid') + '<input class="in angka" id="kUid" name="uid" autocomplete="off" placeholder="UID kartu terisi otomatis"></div><small class="sub">Pembaca RFID USB mengetik UID lalu Enter. Bisa juga diketik manual.</small></div>' +
      (ganti && biaya ? '<label class="cek-baris"><input type="checkbox" name="tanpa_biaya"> Tanpa tagihan kartu pengganti (' + rp(biaya) + ')</label>' : ''),
    kaki: ganti ? '<button class="btn bahaya" data-nonaktif>Nonaktifkan saja</button><button class="btn dua" data-tutup>Batal</button><button class="btn" data-ok>Aktifkan kartu baru</button>' : null,
    siap: function (el, tutup) {
      var i = $('#kUid', el); setTimeout(function () { i.focus(); }, 50);
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var ok = $('[data-ok]', el.closest('.modal') || el); if (ok) ok.click(); } });
      var n = (el.closest('.modal') || document).querySelector('[data-nonaktif]');
      if (n) n.addEventListener('click', function () { tutup(); UI.konfirmasi('Nonaktifkan kartu', 'Kartu ' + esc(x.kartu) + ' milik <b>' + esc(x.nama) + '</b> akan ditolak di kasir dan pos.', 'Nonaktifkan', true).then(function (y) { if (y) T('kartu.nonaktif', { id_orang: x.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); }); });
    },
    saatOk: function (el) {
      var f = UI.form(el), uid = String(f.uid || '').trim();
      if (uid.length < 4) { UI.toast('Tempelkan kartu atau isi UID.', 'gagal'); $('#kUid', el).focus(); return false; }
      return T('kartu.daftar', { id_orang: x.id, uid: uid, tanpa_biaya: !!f.tanpa_biaya }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
    } });
}

/* ---------- Dashboard untuk musyrif / perizinan / pengasuh ---------- */
function dashKesantrian(d, z, me) {
  var h = z.hitung, ab = z.absen || [], sudah = ab.filter(function (k) { return k.terkirim; }).length;
  return '<div class="kepala"><div><h1>Assalamu\'alaikum, ' + esc(me.nama) + '</h1><p>' + esc(me.labelPeran) + ' · ' + z.santri + ' santri MUKIM dalam wewenang.</p></div><div class="aksi">' +
      (App.boleh('absensi') && Sesi.is('MUSYRIF') ? '<a class="btn dua" href="#/absensi">' + ikon('absensi', 'k') + ' Absensi malam</a>' : '') + (Sesi.is('MUSYRIF', 'ADMIN') ? '<button class="btn" data-izin-baru>' + ikon('tambah', 'k') + ' Catat izin</button>' : '') + '</div></div>' +
    '<div class="grid g4 mb">' + kpiKartu('Sedang di luar', h.luar, h.pulang + ' izin pulang', 'perizinan', 'biru') + kpiKartu('Terlambat kembali', h.terlambat, h.terlambat ? '<span class="pil gagal">Perlu dicek</span>' : 'Tidak ada', 'jam', 'merah') +
      kpiKartu('Izin menunggu', h.menunggu, 'Pemeriksaan / ACC', 'tindakan', 'emas') + kpiKartu('Absensi malam ini', sudah + '/' + ab.length, 'kamar sudah mengirim', 'absensi') + '</div>' +
    '<div class="grid g-7-5 mb"><div class="kartu"><div class="kartu-kepala"><div><h3>Keluar pos 7 hari terakhir</h3><small>Izin keluar + izin pulang</small></div></div><div style="padding:8px 16px 12px">' +
      Grafik.batang(z.minggu.map(function (x) { return { l: tgl(x.tanggal).split(' ').slice(0, 2).join(' '), v: x.keluar + x.pulang }; }), { label: 'Santri keluar per hari', angka: true }) + '</div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Absensi malam ini</h3><small>' + tgl(hariIni()) + '</small></div><div class="kanan"><a class="btn kecil dua" href="#/absensi">Buka</a></div></div>' +
      (ab.length ? '<div class="ab-mini">' + ab.slice(0, 8).map(function (k) { return '<div><span>' + esc(k.nama) + '</span>' + (k.terkirim ? '<span class="pil ok">Terkirim' + (k.info.alpa ? ' · ' + k.info.alpa + ' alpa' : '') + '</span>' : '<span class="pil tunggu">Belum</span>') + '</div>'; }).join('') + '</div>' : UI.kosong('Belum ada kamar', '', 'absensi')) + '</div></div>';
}
document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-izin-baru]')) Izin.form(); });
