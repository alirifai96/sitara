/* SITARA — hal/mahram.js (v2.0.24): Kartu Mahram untuk petugas Perizinan/Admin (Pengasuh melihat).
 * Periksa pengajuan wali, input langsung, ubah, ganti kartu (hilang), cabut, pilih lalu cetak 10 kartu per A4. */
(function () {
  var STP = { menunggu: 'tunggu', aktif: 'ok', ditolak: 'gagal', dicabut: 'gagal', dibatalkan: 'abu' };
  function pil(r) { return '<span class="pil ' + (STP[r.status] || 'abu') + '">' + esc(r.status === 'aktif' && !r.berlaku ? 'Kedaluwarsa' : r.label) + '</span>'; }
  function namaSantri(r) { return r.santri.map(function (s) { return s.nama; }).join(', '); }
  function selesai(x) { UI.toast(x.pesan); Router.muatUlang(); }

  /* ---------- form tambah / ubah (petugas) ---------- */
  function form(d, r) {
    var pilihan = r ? r.santri.map(function (s) { return s.id; }) : [], foto = '', wali = r ? r.id_wali : '';
    var m = UI.modal({ judul: r ? 'Ubah data mahram' : 'Tambah mahram', sub: r ? r.kode : 'Langsung aktif, siap dicetak', ok: 'Simpan', lebar: true,
      isi: '<div class="grid g2 mh-form"><div>' +
          '<div class="f"><label for="mhN">Nama lengkap mahram <span class="wajib">*</span></label><input class="in" id="mhN" maxlength="80" value="' + esc(r ? r.nama : '') + '"></div>' +
          '<div class="f"><label for="mhH">Hubungan dengan santri <span class="wajib">*</span></label><select class="in" id="mhH">' + UI.pilihan(d.hubungan.map(function (h) { return { v: h, l: h }; }), r ? r.hubungan : 'Ayah') + '</select></div>' +
          '<div class="f"><label for="mhP">No. HP / WA <span class="wajib">*</span></label><input class="in" id="mhP" inputmode="tel" maxlength="20" value="' + esc(r ? r.no_hp : '') + '"></div>' +
          '<div class="f"><label for="mhK">Keterangan</label><input class="in" id="mhK" maxlength="200" value="' + esc(r ? r.keterangan : '') + '" placeholder="Wajib bila hubungan: Wali (bukan keluarga inti)"></div>' +
          '<div class="f"><label for="mhB">Berlaku sampai</label><input class="in" type="date" id="mhB" value="' + esc((r && r.berlaku_sampai) || d.berlaku_bawaan) + '"></div></div>' +
        '<div><div class="f"><label>Foto wajah <span class="wajib">*</span></label><div class="mh-foto-in"><div class="mh-foto-pv" id="mhPv">' + (r && r.ada_foto ? UI.sk(110) : ikon('kamera')) + '</div>' +
          '<div><input type="file" id="mhF" accept="image/*" capture="user" hidden><button type="button" class="btn dua" id="mhFb">' + ikon('kamera', 'k') + ' ' + (r ? 'Ganti foto' : 'Ambil / pilih foto') + '</button><p class="sub">Wajah menghadap depan, terang, tanpa masker. Dipotong otomatis 4:5.</p></div></div></div>' +
          '<div class="f"><label>Santri <span class="wajib">*</span></label><div id="mhS" class="mh-santri">' + UI.sk(40) + '</div><div class="input-ik mt">' + ikon('cari') + '<input class="in" id="mhQ" placeholder="Cari santri (nama/NIS) untuk ditambahkan" autocomplete="off"></div><div id="mhQh" class="mh-qh"></div></div></div></div>',
      saatOk: function (el) {
        return T('mahram.simpan', { id: r ? r.id : '', nama: $('#mhN', el).value, hubungan: $('#mhH', el).value, no_hp: $('#mhP', el).value, keterangan: $('#mhK', el).value,
          berlaku_sampai: $('#mhB', el).value, santri: pilihan, foto: foto }).then(selesai);
      } });
    var el = m.el;
    if (r && r.ada_foto) T('mahram.foto', { id: r.id }, { diam: true }).then(function (x) { $('#mhPv', el).innerHTML = x.foto ? '<img src="' + x.foto + '" alt="">' : ikon('kamera'); }).catch(function () { });
    $('#mhFb', el).addEventListener('click', function () { $('#mhF', el).click(); });
    $('#mhF', el).addEventListener('change', function () {
      var f = this.files[0]; if (!f) return;
      KartuMahram.kompresFoto(f).then(function (u) { foto = u; $('#mhPv', el).innerHTML = '<img src="' + u + '" alt="">'; }).catch(UI.galat);
    });
    Q('santri.list', {}).then(function (rows) {
      var peta = {}; rows.forEach(function (s) { peta[s.id] = s; });
      var gambarPilih = function () {
        $('#mhS', el).innerHTML = pilihan.length ? pilihan.map(function (id) { var s = peta[id] || { nama: id }; return '<span class="chip aktif">' + esc(s.nama) + (s.kelas ? ' · ' + esc(s.kelas) : '') + ' <button type="button" data-hapus="' + esc(id) + '" aria-label="Hapus">×</button></span>'; }).join('') +
          (function () { var sdr = wali ? rows.filter(function (s) { return s.id_wali === wali && pilihan.indexOf(s.id) === -1; }) : []; return sdr.length ? '<div class="sub mt">Saudara kandung: ' + sdr.map(function (s) { return '<button type="button" class="chip" data-tambah="' + esc(s.id) + '">+ ' + esc(s.nama) + '</button>'; }).join(' ') + '</div>' : ''; })()
          : '<p class="sub">Belum ada santri dipilih.</p>';
      };
      var cari = function () {
        var k = $('#mhQ', el).value.trim().toLowerCase();
        if (k.length < 2) { $('#mhQh', el).innerHTML = ''; return; }
        var h = rows.filter(function (s) { return (s.nama + ' ' + s.nis).toLowerCase().indexOf(k) > -1 && pilihan.indexOf(s.id) === -1 && (!wali || s.id_wali === wali); }).slice(0, 8);
        $('#mhQh', el).innerHTML = h.length ? h.map(function (s) { return '<button type="button" class="item-hp klik" data-tambah="' + esc(s.id) + '">' + UI.itemHp({ av: inisial(s.nama), judul: s.nama, sub: [s.nis, s.unit, s.kelas, s.kamar].filter(Boolean).join(' · ') }) + '</button>'; }).join('')
          : '<p class="sub">' + (wali ? 'Hanya santri dari wali yang sama.' : 'Tidak ditemukan.') + '</p>';
      };
      gambarPilih();
      $('#mhQ', el).addEventListener('input', debounce(cari, 120));
      el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tambah]'), h = e.target.closest('[data-hapus]');
        if (t) { var s = peta[t.dataset.tambah]; pilihan.push(s.id); wali = s.id_wali || wali; $('#mhQ', el).value = ''; $('#mhQh', el).innerHTML = ''; gambarPilih(); }
        if (h) { pilihan = pilihan.filter(function (x) { return x !== h.dataset.hapus; }); if (!pilihan.length && !r) wali = ''; gambarPilih(); }
      });
    }).catch(UI.galat);
  }

  /* ---------- detail ---------- */
  function detail(d, r) {
    var boleh = d.boleh.putus, kaki = '<button class="btn dua" data-tutup>Tutup</button>';
    if (boleh && r.status === 'menunggu') kaki += '<button class="btn dua" data-mh="tolak">Tolak</button><button class="btn" data-mh="setuju">' + ikon('centang', 'k') + ' Setujui</button>';
    if (boleh && r.status === 'aktif') kaki += '<button class="btn dua" data-mh="cabut">Cabut</button><button class="btn dua" data-mh="ganti">Ganti kartu</button><button class="btn dua" data-mh="ubah">Ubah</button>' + (r.berlaku ? '<button class="btn" data-mh="cetak">' + ikon('cetak', 'k') + ' Cetak</button>' : '');
    var baris = function (a, b) { return b ? '<div class="iz-baris"><span>' + a + '</span><b>' + b + '</b></div>' : ''; };
    var m = UI.modal({ judul: r.nama, sub: r.kode + ' · ' + r.hubungan, kaki: kaki, lebar: true,
      isi: '<div class="mh-detail"><div class="mh-pv" id="mhKartu">' + UI.sk(200) + '</div><div class="iz-detail">' +
        baris('Status', pil(r) + (r.dicetak ? ' <span class="sub">dicetak ' + r.dicetak + '×</span>' : r.status === 'aktif' ? ' <span class="sub">belum dicetak</span>' : '')) +
        baris('Santri', r.santri.map(function (s) { return esc(s.nama) + ' <span class="sub">' + esc([s.unit, s.kelas, s.kamar].filter(Boolean).join(' · ')) + '</span>'; }).join('<br>')) +
        baris('Wali', esc(r.wali)) + baris('No. HP', esc(r.no_hp)) + baris('Keterangan', esc(r.keterangan)) + baris('Berlaku s.d.', r.berlaku_sampai ? tgl(r.berlaku_sampai) : '') +
        baris('Diajukan', esc(r.diajukan) + ' · ' + tgl(r.waktu_ajuan, true)) + baris('Diputus', r.diputus ? esc(r.diputus) + ' · ' + tgl(r.waktu_putus, true) : '') + baris('Catatan', esc(r.catatan)) +
        (boleh && r.status === 'menunggu' ? '<div class="f mt"><label for="mhBs">Berlaku sampai</label><input class="in" type="date" id="mhBs" value="' + esc(d.berlaku_bawaan) + '"></div><div class="bantu info">' + ikon('info', 'k') + '<span>Cocokkan foto dan hubungan dengan data keluarga santri sebelum menyetujui.</span></div>' : '') +
        '</div></div>' });
    var muatFoto = r.ada_foto ? T('mahram.foto', { id: r.id }, { diam: true }).then(function (x) { return x.foto; }).catch(function () { return ''; }) : Promise.resolve('');
    muatFoto.then(function (f) { KartuMahram.tampil($('#mhKartu', m.el), Object.assign({}, r, { foto: f, qr: r.berlaku ? 'pratinjau' : '' })); });
    $('.modal-kaki', m.el).classList.add('kw-kaki');
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-mh]'); if (!b) return; var a = b.dataset.mh;
      if (a === 'setuju') { var bs = $('#mhBs', m.el).value; m.tutup(); return T('mahram.putuskan', { id: r.id, setuju: true, berlaku_sampai: bs }).then(selesai).catch(UI.galat); }
      m.tutup();
      if (a === 'ubah') return form(d, r);
      if (a === 'cetak') return cetak([r.id]);
      if (a === 'ganti') return UI.konfirmasi('Ganti kartu ' + esc(r.nama) + '?', 'Untuk kartu hilang atau rusak. QR kartu lama langsung tidak berlaku di pos, lalu kartu baru perlu dicetak.', 'Ganti kartu').then(function (y) { if (y) return T('mahram.gantiKartu', { id: r.id }).then(selesai); }).catch(UI.galat);
      var cabut = a === 'cabut';
      UI.modal({ judul: (cabut ? 'Cabut kartu ' : 'Tolak pengajuan ') + r.nama, ok: cabut ? 'Cabut' : 'Tolak', isi: '<div class="f"><label for="mhAl">Alasan</label><input class="in" id="mhAl" maxlength="200" placeholder="' + (cabut ? 'mis. Permintaan wali' : 'mis. Foto buram, mohon unggah ulang') + '"></div>' + (cabut ? '' : '<p class="sub">Alasan dikirim ke wali agar bisa diperbaiki.</p>'),
        saatOk: function (el) { var al = $('#mhAl', el).value.trim(); return T(cabut ? 'mahram.cabut' : 'mahram.putuskan', cabut ? { id: r.id, alasan: al } : { id: r.id, setuju: false, catatan: al }).then(selesai); } });
    });
  }

  /* ---------- cetak ---------- */
  function cetak(ids) {
    var bolak = true;
    var m = UI.modal({ judul: 'Cetak ' + ids.length + ' kartu mahram', sub: 'Kartu ID 85,6 × 54 mm · 10 kartu per A4', ok: 'Cetak',
      isi: '<label class="cek"><input type="checkbox" id="mhBb" checked> Cetak bolak-balik (halaman berikutnya sisi belakang)</label>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Di dialog cetak pilih kertas <b>A4</b>, skala <b>100% / ukuran sebenarnya</b>, dan <b>tanpa margin</b>. Untuk bolak-balik pilih <b>balik pada sisi panjang</b>. Potong mengikuti tanda sudut, lalu laminasi.</span></div>',
      saatOk: function (el) {
        bolak = $('#mhBb', el).checked;
        var potong = []; for (var i = 0; i < ids.length; i += 10) potong.push(ids.slice(i, i + 10));
        return Promise.all(potong.map(function (p) { return T('mahram.cetak', { ids: p }); })).then(function (hasil) {
          var data = { lembaga: hasil[0].lembaga, jadwal: hasil[0].jadwal, kontak: hasil[0].kontak, kartu: [].concat.apply([], hasil.map(function (h) { return h.kartu; })) };
          return KartuMahram.cetak(data, bolak);
        }).then(function () { Router.muatUlang(); });
      } });
  }

  Router.daftar('mahram', {
    judul: 'Kartu Mahram',
    muat: function () { return [['mahram.list', {}]]; },
    render: function (ctx) {
      var st = ctx.st; st.pilih = st.pilih || {};
      return Q('mahram.list', {}).then(function (d) {
        if (ctx.basi()) return;
        KartuMahram.pasangCss();
        if (!d.siap) { ctx.el.innerHTML = '<div class="kepala"><div><h1>Kartu Mahram</h1></div></div>' + UI.kosong('Tabel Mahram belum dibuat', 'Admin: jalankan setupAppEnvironment sekali lagi di Apps Script, lalu buat versi deployment baru.', 'kartu'); return; }
        var h = d.hitung; st.tab = st.tab || (h.menunggu ? 'menunggu' : 'aktif');
        var saring = { menunggu: function (r) { return r.status === 'menunggu'; }, aktif: function (r) { return r.status === 'aktif'; }, cetak: function (r) { return r.status === 'aktif' && r.berlaku && !r.dicetak; }, semua: function () { return true; } };
        var rows = d.rows.filter(saring[st.tab]).map(function (r) { r.cari = r.nama + ' ' + r.hubungan + ' ' + namaSantri(r) + ' ' + r.wali + ' ' + r.kode; return r; });
        Object.keys(st.pilih).forEach(function (id) { if (!d.rows.some(function (r) { return r.id === id && r.berlaku; })) delete st.pilih[id]; });
        var nPilih = function () { return Object.keys(st.pilih).length; };
        ctx.el.innerHTML = '<div class="kepala"><div><h1>Kartu Mahram</h1><p>Kartu untuk keluarga yang boleh menjenguk dan menjemput santri. Wali mengajukan lewat Portal Wali; petugas memeriksa, lalu mencetak. QR kartu dipindai di pos gerbang.</p></div>' +
          '<div class="aksi">' + (d.boleh.putus ? '<button class="btn dua" id="mhTambah">' + ikon('tambah', 'k') + ' Tambah mahram</button><button class="btn" id="mhCetak">' + ikon('cetak', 'k') + ' Cetak kartu <span id="mhN">(' + nPilih() + ')</span></button>' : '') + '</div></div>' +
          '<div class="grid g3 mb">' + kpiKartu('Menunggu persetujuan', String(h.menunggu), 'Pengajuan dari wali', 'jam', h.menunggu ? 'emas' : '') + kpiKartu('Kartu aktif', String(h.aktif), 'Bisa dipindai di pos', 'kartu', 'hijau') + kpiKartu('Belum dicetak', String(h.belum_cetak), 'Disetujui, kartu belum dibuat', 'cetak', h.belum_cetak ? 'biru' : '') + '</div>' +
          '<div class="seg mb kd-tabs" role="tablist">' + [['menunggu', 'Menunggu (' + h.menunggu + ')'], ['cetak', 'Belum dicetak (' + h.belum_cetak + ')'], ['aktif', 'Aktif'], ['semua', 'Semua']].map(function (x) { return '<button type="button" data-tab="' + x[0] + '" class="' + (st.tab === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<div class="kartu"><div class="kartu-kepala"><div class="input-ik" style="flex:1;max-width:360px">' + ikon('cari') + '<input class="in" id="mhCari" placeholder="Cari nama mahram, santri, wali, kode"></div>' +
            (d.boleh.putus && (st.tab === 'aktif' || st.tab === 'cetak') ? '<div class="kanan"><label class="cek"><input type="checkbox" id="mhSemua"> Pilih semua di daftar</label></div>' : '') + '</div><div id="mhTbl"></div></div>';
        var cek = function (r) { return d.boleh.putus && r.berlaku ? '<input type="checkbox" class="mh-cek" data-pilih="' + esc(r.id) + '"' + (st.pilih[r.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(r.nama) + '">' : ''; };
        var t = new Tabel({ el: $('#mhTbl', ctx.el), cari: ['cari'], kosong: st.tab === 'menunggu' ? 'Tidak ada pengajuan yang menunggu' : 'Belum ada kartu mahram', klik: function (r) { detail(d, r); },
          kartu: function (r) { return '<div class="mh-baris-hp">' + cek(r) + UI.itemHp({ av: inisial(r.nama), judul: r.nama + ' · ' + r.hubungan, pil: pil(r), sub: namaSantri(r) + (r.dicetak ? ' · dicetak' : ''), panah: true }) + '</div>'; },
          kolom: [{ judul: '', isi: cek }, { judul: 'Mahram', isi: function (r) { return '<b>' + esc(r.nama) + '</b><div class="sub">' + esc(r.hubungan) + ' · ' + esc(r.kode) + '</div>'; } },
            { judul: 'Santri', isi: function (r) { return r.santri.map(function (s) { return esc(s.nama) + ' <span class="sub">' + esc(s.kelas) + '</span>'; }).join('<br>'); } },
            { judul: 'Wali', isi: function (r) { return esc(r.wali) + '<div class="sub">' + esc(r.no_hp) + '</div>'; } },
            { judul: 'Berlaku s.d.', isi: function (r) { return r.berlaku_sampai ? tgl(r.berlaku_sampai) : '-'; } },
            { judul: 'Status', isi: function (r) { return pil(r) + '<div class="sub">' + (r.status === 'aktif' ? (r.dicetak ? 'Dicetak ' + r.dicetak + '×' : 'Belum dicetak') : tgl(r.waktu_ajuan, true)) + '</div>'; } }] });
        t.isi(rows);
        var cariIn = $('#mhCari', ctx.el); cariIn.addEventListener('input', debounce(function () { t.cari = cariIn.value; t.hal = 1; t.gambar(); }, 120));
        var segarN = function () { var n = $('#mhN', ctx.el); if (n) n.textContent = '(' + nPilih() + ')'; };
        ctx.el.addEventListener('change', function (e) {
          var c = e.target.closest('[data-pilih]');
          if (c) { if (c.checked) st.pilih[c.dataset.pilih] = 1; else delete st.pilih[c.dataset.pilih]; segarN(); }
          if (e.target.id === 'mhSemua') { (t.terakhir || rows).forEach(function (r) { if (r.berlaku) { if (e.target.checked) st.pilih[r.id] = 1; else delete st.pilih[r.id]; } }); t.gambar(); segarN(); }
        });
        $$('[data-tab]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { st.tab = b.dataset.tab; Router.segarkanDiam ? Router.segarkanDiam() : Router.muatUlang(); }); });
        var bt = $('#mhTambah', ctx.el); if (bt) bt.addEventListener('click', function () { form(d, null); });
        var bc = $('#mhCetak', ctx.el); if (bc) bc.addEventListener('click', function () { var ids = Object.keys(st.pilih); if (!ids.length) return UI.toast('Centang kartu yang akan dicetak (tab Belum dicetak atau Aktif).', 'tunggu'); cetak(ids); });
      });
    }
  });
})();
