/* SITARA — daftarwali.js: Admin meninjau nomor WhatsApp yang diisi wali lewat halaman umum daftar-wali.html. */
var DaftarWali = (function () {
  var ST = { menunggu: ['Menunggu', 'tunggu'], disetujui: ['Disetujui', 'ok'], ditolak: ['Ditolak', 'gagal'] };
  function pil(s) { var l = ST[s] || [s, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function tautan() { return CFG.DAFTAR_WALI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'daftar-wali.html'); }
  function waLink(hp) { var d = String(hp || '').replace(/\D/g, ''); if (d.charAt(0) === '0') d = '62' + d.slice(1); return 'https://wa.me/' + d; }
  function putuskan(ids, keputusan, setelah) {
    var n = ids.length;
    if (keputusan === 'setuju') return UI.konfirmasi('Setujui ' + n + ' pengajuan', 'Nomor WhatsApp langsung aktif untuk masuk Portal Wali (PIN awal 4 angka terakhir nomor HP) dan dikirim ke Buku Induk. Pastikan nama orang tua dan nomornya benar.', 'Setujui').then(function (y) {
      if (y) return T('daftarwali.putuskan', { ids: ids, keputusan: 'setuju' }).then(function (x) { UI.toast(x.pesan, x.gagal && x.gagal.length ? 'tunggu' : 'ok'); setelah(); }).catch(UI.galat);
    });
    UI.modal({ judul: 'Tolak ' + n + ' pengajuan', ok: 'Tolak', isi: '<div class="f"><label for="dwAl">Alasan</label><input class="in" id="dwAl" maxlength="200" placeholder="mis. Bukan orang tua santri / nomor tidak aktif"></div><p class="sub mt">Nama santrinya bisa dicari dan diisi lagi di halaman umum.</p>',
      saatOk: function (el) { var a = $('#dwAl', el).value.trim(); if (a.length < 3) { UI.toast('Tulis alasan.', 'gagal'); return false; } return T('daftarwali.putuskan', { ids: ids, keputusan: 'tolak', catatan: a }).then(function (x) { UI.toast(x.pesan); setelah(); }); } });
  }
  return { pil: pil, tautan: tautan, waLink: waLink, putuskan: putuskan };
})();

Router.daftar('daftarwali', {
  judul: 'Pengajuan Nomor Wali',
  muat: function () { return [['daftarwali.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'menunggu'; st.pilih = st.pilih || {};
    return Q('daftarwali.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var link = DaftarWali.tautan(), hit = { menunggu: 0, disetujui: 0, ditolak: 0, semua: d.rows.length };
      d.rows.forEach(function (r) { hit[r.status] = (hit[r.status] || 0) + 1; });
      var q = (st.q || '').toLowerCase();
      var list = d.rows.filter(function (r) { return (st.f === 'semua' || r.status === st.f) && (!q || (r.santri + ' ' + r.nama_wali + ' ' + r.no_wa + ' ' + r.kelas).toLowerCase().indexOf(q) > -1); });
      var dipilih = list.filter(function (r) { return r.status === 'menunggu' && st.pilih[r.id]; });
      var pesanWa = 'Assalamu\'alaikum Bapak/Ibu wali santri. Mohon isi nomor WhatsApp orang tua untuk Portal Wali di tautan berikut: ' + link;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Pengajuan Nomor Wali</h1><p>Nomor WhatsApp yang diisi orang tua lewat halaman umum. Nomor yang disetujui (otomatis atau oleh Admin) aktif untuk Portal Wali dan dikirim ke Buku Induk.</p></div>' +
          '<div class="aksi"><a class="btn dua" href="#/akunwali">' + ikon('akunwali', 'k') + ' Akun Wali</a></div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Menunggu ditinjau', String(hit.menunggu), 'pengajuan', 'jam', 'emas') + kpiKartu('Belum mengisi', String(d.belum), 'dari ' + d.total + ' santri aktif', 'santri', 'biru') + kpiKartu('Disetujui', String(hit.disetujui || 0), 'pengajuan', 'centang') + '</div>' +
        '<div class="kartu p mb dw-tautan"><div class="dw-baris"><div><b>Tautan untuk wali</b><div class="sub">' + (d.aktif ? 'Halaman sedang <b>dibuka</b> untuk umum.' : 'Halaman sedang <b>ditutup</b>. Wali melihat pesan "pendataan ditutup".') + '</div></div>' +
          '<label class="saklar"><input type="checkbox" id="dwAktif"' + (d.aktif ? ' checked' : '') + '><span></span> ' + (d.aktif ? 'Dibuka' : 'Ditutup') + '</label></div>' +
          '<div class="dw-baris mt"><div><b>Persetujuan otomatis</b><div class="sub">' + (d.otomatis ? 'Nomor yang diisi wali <b>langsung aktif</b> dan wali diarahkan ke halaman masuk Portal Wali. Nomor yang salah diperbaiki di menu Akun Wali.' : 'Nomor yang diisi wali <b>menunggu persetujuan</b> Admin di halaman ini.') + '</div></div>' +
          '<label class="saklar"><input type="checkbox" id="dwOto"' + (d.otomatis ? ' checked' : '') + '><span></span> ' + (d.otomatis ? 'Otomatis' : 'Manual') + '</label></div>' +
          '<div class="dw-link"><input class="in" readonly value="' + esc(link) + '" id="dwLink"><button class="btn dua" id="dwSalin">' + ikon('salin', 'k') + ' Salin</button>' +
          '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(pesanWa) + '">' + ikon('pesan', 'k') + ' Bagikan</a></div></div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="dwCari" placeholder="Cari santri, nama wali, atau nomor…" value="' + esc(st.q || '') + '"></div>' +
          '<div class="chip-saring">' + [['menunggu', 'Menunggu'], ['disetujui', 'Disetujui'], ['ditolak', 'Ditolak'], ['semua', 'Semua']].map(function (x) { return '<button type="button" class="chip' + (st.f === x[0] ? ' aktif' : '') + '" data-f="' + x[0] + '">' + x[1] + ' <b>' + (hit[x[0]] || 0) + '</b></button>'; }).join('') + '</div></div>' +
          (st.f === 'menunggu' && list.length ? '<div class="aw-alat"><label class="cek-baris"><input type="checkbox" id="dwSemua"' + (list.every(function (r) { return st.pilih[r.id]; }) ? ' checked' : '') + '> Pilih semua yang tampil (' + list.length + ')</label></div>' : '') +
          (list.length ? '<div class="daftar-hp dw-daftar">' + list.map(function (r) {
            var catat = [];
            if (r.wali_lama && r.wali_lama.no_wa && r.wali_lama.no_wa !== r.no_wa) catat.push('Buku Induk mencatat ' + esc(r.wali_lama.nama || 'wali') + ' · ' + esc(r.wali_lama.no_wa));
            if (r.nomor_lain.length) catat.push('Nomor yang sama juga untuk: ' + esc(r.nomor_lain.join(', ')) + ' (digabung sebagai kakak/adik bila disetujui)');
            return '<div class="aw-item' + (st.pilih[r.id] ? ' pilih' : '') + '">' + (r.status === 'menunggu' ? '<label class="aw-cek"><input type="checkbox" data-pilih="' + esc(r.id) + '"' + (st.pilih[r.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(r.santri) + '"></label>' : '<span class="aw-cek"></span>') +
              '<div class="aw-info"><div class="aw-nama"><b>' + esc(r.santri) + '</b>' + DaftarWali.pil(r.status) + '</div>' +
              '<small>' + esc([r.unit, r.kelas ? 'Kelas ' + r.kelas : '', r.nis ? 'NIS ' + r.nis : ''].filter(Boolean).join(' · ')) + '</small>' +
              '<div class="dw-wali">' + ikon('pengguna1', 'k') + ' <b>' + esc(r.nama_wali) + '</b> · <a href="' + esc(DaftarWali.waLink(r.no_wa)) + '" target="_blank" rel="noopener">' + esc(r.no_wa) + '</a></div>' +
              '<small class="sub">Diisi ' + tgl(r.waktu, true) + (r.status === 'disetujui' ? ' · Buku Induk: ' + esc({ antre: 'menunggu dikirim', terkirim: 'terkirim', gagal: 'gagal dikirim' }[r.kirim_bi] || '-') : '') + (r.catatan ? ' · ' + esc(r.catatan) : '') + '</small>' +
              (catat.length ? '<div class="aw-ganjil">' + ikon('peringatan', 'k') + ' ' + catat.join('<br>') + '</div>' : '') + '</div>' +
              (r.status === 'menunggu' ? '<div class="aw-tombol-baris"><button type="button" class="btn dua kecil" data-tolak="' + esc(r.id) + '">Tolak</button><button type="button" class="btn kecil" data-setuju="' + esc(r.id) + '">' + ikon('centang', 'k') + ' Setujui</button></div>' : '') + '</div>';
          }).join('') + '</div>' : UI.kosong(st.f === 'menunggu' ? 'Tidak ada pengajuan menunggu' : 'Tidak ada data', st.f === 'menunggu' ? 'Bagikan tautan di atas ke grup wali santri.' : '', 'akunwali')) + '</div>' +
        (dipilih.length ? '<div class="kal-simpan aw-aksi"><span><b>' + dipilih.length + '</b> dipilih</span><button type="button" class="btn dua kecil" id="dwBatal">Batal</button><button type="button" class="btn dua kecil" id="dwTolakPilih">Tolak</button><button type="button" class="btn kecil" id="dwSetujuPilih">' + ikon('centang', 'k') + ' Setujui</button></div>' : '');
      var ulang = function () { st.pilih = {}; Router.muatUlang(); };
      var cari = $('#dwCari', ctx.el);
      cari.addEventListener('input', debounce(function () { st.q = cari.value; Router.tampilkan({ diam: true }).then(function () { var c = $('#dwCari'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }); }, 250));
      $$('[data-f]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { st.f = b.dataset.f; st.pilih = {}; Router.tampilkan({ diam: true }); }); });
      $$('[data-pilih]', ctx.el).forEach(function (c) { c.addEventListener('change', function () { st.pilih[c.dataset.pilih] = c.checked; Router.tampilkan({ diam: true }); }); });
      var semua = $('#dwSemua', ctx.el); if (semua) semua.addEventListener('change', function () { list.forEach(function (r) { st.pilih[r.id] = semua.checked; }); Router.tampilkan({ diam: true }); });
      $$('[data-setuju]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { DaftarWali.putuskan([b.dataset.setuju], 'setuju', ulang); }); });
      $$('[data-tolak]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { DaftarWali.putuskan([b.dataset.tolak], 'tolak', ulang); }); });
      var ids = dipilih.map(function (r) { return r.id; });
      if ($('#dwSetujuPilih', ctx.el)) { $('#dwSetujuPilih', ctx.el).addEventListener('click', function () { DaftarWali.putuskan(ids, 'setuju', ulang); }); $('#dwTolakPilih', ctx.el).addEventListener('click', function () { DaftarWali.putuskan(ids, 'tolak', ulang); }); $('#dwBatal', ctx.el).addEventListener('click', function () { st.pilih = {}; Router.tampilkan({ diam: true }); }); }
      $('#dwSalin', ctx.el).addEventListener('click', function () { var t = link; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { UI.toast('Tautan disalin'); }, function () { $('#dwLink', ctx.el).select(); UI.toast('Tekan Ctrl+C untuk menyalin', 'info'); }); });
      $('#dwOto', ctx.el).addEventListener('change', function () { var on = this.checked; T('pengaturan.simpan', { nilai: { PENDAFTARAN_WALI_OTOMATIS: on ? 'ya' : 'tidak' } }).then(function () { UI.toast(on ? 'Nomor wali langsung aktif tanpa persetujuan' : 'Nomor wali menunggu persetujuan Admin'); Router.muatUlang(); }).catch(UI.galat); });
      $('#dwAktif', ctx.el).addEventListener('change', function () { var on = this.checked; T('pengaturan.simpan', { nilai: { PENDAFTARAN_WALI_AKTIF: on ? 'ya' : 'tidak' } }).then(function () { UI.toast(on ? 'Halaman dibuka untuk wali' : 'Halaman ditutup'); Router.muatUlang(); }).catch(UI.galat); });
    });
  }
});
