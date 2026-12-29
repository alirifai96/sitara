/* SITARA — guru.js (v1.8.0): Data Guru (admin & loket), Gaji Guru (admin & kabag), Dompet (peran Guru). */
var Guru = {
  nominalCepat: [50000, 100000, 200000, 500000],
  chipNominal: function () { return '<div class="chips mt">' + Guru.nominalCepat.map(function (n) { return '<button type="button" class="chip" data-cepat="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div>'; },
  pasangCepat: function (el) { var i = $('[name=nominal]', el); UI.rpInput(i); el.addEventListener('click', function (e) { var c = e.target.closest('[data-cepat]'); if (c) { i.value = Number(c.dataset.cepat).toLocaleString('id-ID'); i.dispatchEvent(new Event('input')); } }); },
  pinInput: function (label) { return '<div class="f"><label>' + esc(label) + ' <span class="wajib">*</span></label><input class="in pin-in" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" placeholder="••••••"></div>'; },
  struk: function (r, judul) { if (r.struk) UI.modal({ judul: 'Berhasil', isi: '<div class="alert ok">' + ikon('centang') + '<div>' + esc(r.pesan) + (r.saldo != null ? '<br>Saldo sekarang <b>' + rp(r.saldo) + '</b>.' : '') + '</div></div>', kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn" data-ok>' + ikon('cetak', 'k') + ' Cetak struk</button>', saatOk: function () { Struk.pratinjau(r.struk, judul); } }); },

  setor: function (g) {
    UI.modal({ judul: 'Isi saldo guru (tunai)', sub: g.nama + (g.saldo != null ? ' · saldo ' + rp(g.saldo) : ''), ok: 'Terima uang & isi saldo',
      isi: '<div class="f"><label>Uang yang diterima <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div></div>' + Guru.chipNominal() +
        '<p class="bantu">' + ikon('info', 'k') + '<span>Uang ini masuk Kas Harian Anda sebagai titipan dan ikut disetor saat tutup kas.</span></p>',
      siap: function (el) { Guru.pasangCepat(el); },
      saatOk: function (el) { var n = angka(UI.form(el).nominal); if (n < 1000) { UI.toast('Isi nominal minimal Rp1.000.', 'tunggu'); return false; }
        return T('guru.setor', { id: g.id, nominal: n }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); Guru.struk(r, 'STRUK ISI SALDO GURU'); }); } });
  },
  tarik: function (g) {
    UI.modal({ judul: 'Tarik tunai guru', sub: g.nama + (g.saldo != null ? ' · saldo ' + rp(g.saldo) : ''), ok: 'Tarik & serahkan uang',
      isi: '<div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div></div>' + Guru.chipNominal() +
        '<div class="alert info mt">' + ikon('info') + '<div>Berikan perangkat ke guru untuk mengetik PIN-nya sendiri.</div></div>' + Guru.pinInput('PIN guru') +
        '<div id="trkPesan"></div>',
      siap: function (el) { Guru.pasangCepat(el); },
      saatOk: function (el) {
        var f = UI.form(el), n = angka(f.nominal);
        if (n < 1000) { UI.toast('Isi nominal minimal Rp1.000.', 'tunggu'); return false; }
        if (g.saldo != null && n > g.saldo) { UI.toast('Saldo tidak cukup.', 'tunggu'); return false; }
        if (!/^\d{6}$/.test(f.pin)) { UI.toast('Minta guru mengetik PIN 6 angka.', 'tunggu'); return false; }
        return T('guru.tarik', { id: g.id, nominal: n, pin: f.pin }).then(function (r) {
          if (!r.ok) { $('#trkPesan', el).innerHTML = '<div class="alert gagal mt">' + ikon('peringatan') + '<div>' + esc(r.pesan) + '</div></div>'; $('[name=pin]', el).value = ''; return false; }
          UI.toast(r.pesan); Router.muatUlang(); Guru.struk(r, 'BUKTI TARIK TUNAI GURU');
        });
      } });
  },
  form: function (g, unit) {
    g = g || {};
    if (g.sumber === 'bi') return UI.modal({ judul: g.nama, sub: 'Data dari SINAYA', ok: 'Mengerti', kaki: '<button class="btn" data-tutup>Mengerti</button>',
      isi: '<div class="alert info">' + ikon('info') + '<div>Nama, email, NIP, unit mengajar, nomor WA, dan status guru ini diambil dari <b>SINAYA</b>. Ubah di SINAYA, lalu tekan <b>Sinkron data</b>. Kartu RFID, PIN, dan saldo tetap dikelola di SITARA.</div></div>' +
        '<dl class="dl-rapi"><dt>Email</dt><dd>' + esc(g.email || '-') + '</dd><dt>NIY</dt><dd>' + esc(g.nip || '-') + '</dd><dt>Unit</dt><dd>' + esc(g.unit || '-') + '</dd><dt>WhatsApp</dt><dd>' + esc(g.no_wa || '-') + '</dd><dt>Status</dt><dd>' + (g.aktif ? 'Aktif' : 'Nonaktif') + '</dd></dl>' });
    UI.modal({ judul: g.id ? 'Ubah data guru' : 'Tambah guru', lebar: true, ok: 'Simpan',
      isi: '<div class="grid g2"><div class="f"><label>Nama lengkap <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(g.nama || '') + '"></div>' +
        '<div class="f"><label>Email Google <span class="wajib">*</span></label><input class="in" name="email" type="email" value="' + esc(g.email || '') + '" placeholder="nama@gmail.com"><small style="color:var(--teks-2)">Dipakai guru untuk masuk SITARA.</small></div>' +
        '<div class="f"><label>NIY (Nomor Induk Yayasan)</label><input class="in" name="nip" value="' + esc(g.nip || '') + '"></div>' +
        '<div class="f"><label>Unit mengajar <small style="color:var(--teks-2);font-weight:400">· boleh lebih dari satu</small></label><div class="gr-unit">' + unit.map(function (u) { return '<label class="chip-cek"><input type="checkbox" name="unit_' + esc(u) + '"' + ((g.units || []).indexOf(u) > -1 ? ' checked' : '') + '><span>' + esc(u) + '</span></label>'; }).join('') + '</div></div>' +
        '<div class="f"><label>Nomor WhatsApp</label><input class="in" name="no_wa" inputmode="tel" value="' + esc(g.no_wa || '') + '" placeholder="08…"></div>' +
        (g.id ? '<label class="cek-baris" style="align-self:end"><input type="checkbox" name="aktif"' + (g.aktif ? ' checked' : '') + '> Akun aktif</label>' : '') + '</div>' +
        (g.id ? '' : '<p class="bantu">' + ikon('info', 'k') + '<span>Setelah disimpan, daftarkan kartu RFID dan minta guru membuat PIN di menu Dompet.</span></p>'),
      saatOk: function (el) { var f = UI.form(el), un = unit.filter(function (u) { var c = $('[name="unit_' + u + '"]', el); return c && c.checked; }); return T('guru.simpan', { id: g.id || '', nama: f.nama, email: f.email, nip: f.nip, unit: un, no_wa: f.no_wa, aktif: g.id ? !!f.aktif : true }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
  },
  impor: function () {
    UI.modal({ judul: 'Impor data guru', lebar: true, ok: 'Impor',
      isi: '<p>Salin dari Excel atau Google Sheets (dengan baris judul), lalu tempel di sini. Kolom: <b>nama, email, niy, unit, no_wa</b> (kolom <b>nip</b> juga diterima sebagai NIY). Guru yang mengajar di beberapa unit: tulis unitnya dipisah koma, mis. <code>SMP, MADIN</code>.</p>' +
        '<textarea class="in mono" name="teks" rows="9" placeholder="nama\temail\tniy\tunit\tno_wa\nUst. Hasan Basri\thasan@gmail.com\t1987001\tSMP\t0812…"></textarea><div id="impInfo" class="bantu"></div>',
      siap: function (el) { el.addEventListener('input', function () { var r = Guru.urai(UI.form(el).teks); $('#impInfo', el).textContent = r.length ? r.length + ' guru terbaca.' : ''; }); },
      saatOk: function (el) {
        var rows = Guru.urai(UI.form(el).teks);
        if (!rows.length) { UI.toast('Belum ada baris yang terbaca. Pastikan ada baris judul.', 'tunggu'); return false; }
        return T('guru.impor', { rows: rows }).then(function (r) {
          UI.toast(r.pesan); Router.muatUlang();
          if (r.gagal.length) UI.modal({ judul: 'Baris yang dilewati', isi: '<ul class="daftar-gagal">' + r.gagal.map(function (x) { return '<li><b>Baris ' + x.baris + '</b> ' + esc(x.nama) + ': ' + esc(x.pesan) + '</li>'; }).join('') + '</ul>', kaki: '<button class="btn" data-tutup>Tutup</button>' });
        });
      } });
  },
  /* Teks tempelan (tab/koma/titik koma) dengan baris judul → [{kolom:nilai}] */
  urai: function (teks) {
    var baris = String(teks || '').split(/\r?\n/).filter(function (b) { return b.trim(); });
    if (baris.length < 2) return [];
    var pisah = baris[0].indexOf('\t') > -1 ? '\t' : baris[0].indexOf(';') > -1 ? ';' : ',';
    var kep = baris[0].split(pisah).map(function (h) { return h.trim().toLowerCase().replace(/[^a-z_]/g, '').replace(/^(nomor_?wa|wa|whatsapp|hp)$/, 'no_wa').replace(/^(gaji|jumlah)$/, 'nominal'); });
    return baris.slice(1).map(function (b) { var v = b.split(pisah), o = {}; kep.forEach(function (k, i) { o[k] = (v[i] || '').trim(); }); return o; });
  },
  kelola: function (g, unit) {
    var m = UI.modal({ judul: g.nama, sub: [g.nip, g.unit].filter(String).join(' · ') || g.email, kaki: false,
      isi: '<div class="gr-kelola"><button type="button" data-k="mutasi">' + ikon('log') + '<span><b>Riwayat saldo</b><small>Saldo ' + rp(g.saldo) + '</small></span></button>' +
        '<button type="button" data-k="kartu">' + ikon('kartu') + '<span><b>' + (g.uid ? 'Ganti kartu RFID' : 'Daftarkan kartu RFID') + '</b><small>' + (g.uid ? esc(g.uid) : 'Belum ada kartu') + '</small></span></button>' +
        '<button type="button" data-k="cetak">' + ikon('cetak') + '<span><b>Cetak kartu guru</b><small>' + (g.nip ? 'QR berisi NIY ' + esc(g.nip) : 'Isi NIY dulu') + '</small></span></button>' +
        '<button type="button" data-k="pin">' + ikon('gembok') + '<span><b>Atur ulang PIN</b><small>' + (g.punyaPin ? 'PIN sudah dibuat' : 'Guru belum membuat PIN') + '</small></span></button>' +
        '<button type="button" data-k="ubah">' + ikon('ubah') + '<span><b>' + (g.sumber === 'bi' ? 'Lihat data guru' : 'Ubah data guru') + '</b><small>' + (g.sumber === 'bi' ? 'Dikelola di SINAYA' : 'Nama, email, NIY, unit, status') + '</small></span></button></div>' });
    m.el.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; m.tutup(); var k = b.dataset.k; if (k === 'mutasi') Guru.mutasi(g); else if (k === 'cetak') Guru.cetakKartu([g]); else if (k === 'kartu') Guru.kartu(g); else if (k === 'pin') Guru.pin(g); else Guru.form(g, unit); });
  },
  /* ---------- v2.0.48: kartu guru cetak, QR berisi NIY (pengenal) — pembayaran tetap wajib PIN ---------- */
  pilihCetak: function (list) {
    var aktif = list.filter(function (g) { return g.aktif; }), punya = aktif.filter(function (g) { return g.nip; }), units = {};
    punya.forEach(function (g) { (g.units || String(g.unit || '').split(/\s*,\s*/)).filter(Boolean).forEach(function (u) { units[u] = (units[u] || 0) + 1; }); });
    var m = UI.modal({ judul: 'Cetak kartu guru', sub: 'Kartu ID 85,6 × 54 mm · 10 kartu per A4', ok: 'Lanjut cetak',
      isi: '<div class="grid"><div class="f"><label>Guru yang dicetak</label><select class="in" name="unit"><option value="">Semua guru aktif ber-NIY (' + punya.length + ')</option>' +
        Object.keys(units).sort().map(function (u) { return '<option value="' + esc(u) + '">Unit ' + esc(u) + ' (' + units[u] + ')</option>'; }).join('') + '</select></div>' +
        (aktif.length > punya.length ? '<div class="bantu tunggu">' + ikon('peringatan', 'k') + '<span>' + (aktif.length - punya.length) + ' guru aktif belum punya NIY dan tidak ikut dicetak. Isi NIY lewat Kelola → Ubah data guru.</span></div>' : '') + '</div>',
      saatOk: function (el) {
        var u = $('[name="unit"]', el).value, pilih = punya.filter(function (g) { return !u || (g.units || String(g.unit || '').split(/\s*,\s*/)).indexOf(u) > -1; });
        if (!pilih.length) throw new Error('Tidak ada guru ber-NIY untuk dicetak.');
        setTimeout(function () { Guru.cetakKartu(pilih); }, 50);
      } });
  },
  cetakKartu: function (list) {
    list = list.filter(function (g) { return g.nip; });
    if (!list.length) return UI.toast('Isi NIY guru dulu (Kelola → Ubah data guru).', 'tunggu');
    var m = UI.modal({ judul: 'Cetak ' + list.length + ' kartu guru', sub: 'QR kartu berisi NIY · pembayaran tetap wajib PIN', ok: 'Cetak',
      isi: '<div id="kgPra" class="mb"></div><label class="cek"><input type="checkbox" id="kgBb" checked> Cetak bolak-balik (halaman berikutnya sisi belakang)</label>' +
        '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Di dialog cetak pilih kertas <b>A4</b>, skala <b>100% / ukuran sebenarnya</b>, dan <b>tanpa margin</b>. Untuk bolak-balik pilih <b>balik pada sisi panjang</b>. Potong mengikuti tanda sudut, lalu laminasi.</span></div>',
      saatOk: function (el) {
        var lb = (Sesi.boot && Sesi.boot.lembaga) || null;
        return KartuMahram.cetak({ lembaga: lb, kontak: (Sesi.boot && Sesi.boot.kontakAdmin) || '', kartu: list.map(function (g) { return { nama: g.nama, niy: String(g.nip).trim(), unit: g.unit, qr: String(g.nip).trim() }; }) }, $('#kgBb', el).checked, 'guru');
      } });
    KartuMahram.pasangCss();
    var g0 = list[0], pra = $('#kgPra', m.el);
    if (window.Struk && Struk.muatQr) Struk.muatQr().catch(function () { }).then(function () {
      pra.innerHTML = '<div class="kg-pra"><div class="km-skala" style="transform:scale(1);">' + KartuMahram.depanGuru({ nama: g0.nama, niy: String(g0.nip).trim(), unit: g0.unit, qr: String(g0.nip).trim() }) + '</div></div>';
      var k = $('.km-kartu', pra), w = (pra.clientWidth || 340) - 20, f = Math.min(1.4, w / (k.offsetWidth || 323)), sk = $('.km-skala', pra);
      sk.style.transformOrigin = 'top left'; sk.style.transform = 'scale(' + f + ')'; sk.style.marginLeft = Math.max(0, (w - k.offsetWidth * f) / 2) + 'px'; pra.style.height = Math.ceil(k.offsetHeight * f) + 20 + 'px';
    });
  },
  pin: function (g) {
    UI.konfirmasi('Atur ulang PIN', 'Buat PIN baru 6 angka untuk ' + esc(g.nama) + '? PIN lama langsung tidak berlaku.', 'Buat PIN baru').then(function (y) {
      if (y) T('guru.resetPin', { id: g.id }).then(function (r) { Router.muatUlang(); UI.modal({ judul: 'PIN baru', isi: '<p>Serahkan langsung ke ' + esc(g.nama) + '. PIN tidak ditampilkan lagi. Guru bisa menggantinya di menu Dompet.</p><div class="pin-besar">' + esc(r.pin) + '</div>', kaki: '<button class="btn" data-tutup>Sudah dicatat</button>' }); }).catch(UI.galat);
    });
  },
  kartu: function (g) {
    UI.modal({ judul: g.uid ? 'Ganti kartu RFID' : 'Daftarkan kartu RFID', sub: g.nama, ok: 'Simpan kartu',
      isi: (g.uid ? '<p>Kartu sekarang: <b class="mono">' + esc(g.uid) + '</b>. Kartu lama tidak berlaku setelah diganti.</p>' : '') +
        '<div class="f"><label>Nomor kartu</label><input class="in mono besar" name="uid" autocomplete="off" placeholder="Tempelkan kartu ke pembaca…"></div>' +
        (g.uid ? '<button type="button" class="btn bahaya kecil" id="krtNon">' + ikon('blokir', 'k') + ' Nonaktifkan kartu saja</button>' : ''),
      siap: function (el, tutup) {
        var i = $('[name=uid]', el); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('[data-ok]', el).click(); } });
        var n = $('#krtNon', el); if (n) n.addEventListener('click', function () { T('guru.kartu', { id: g.id, nonaktif: true }).then(function (r) { UI.toast(r.pesan); tutup(); Router.muatUlang(); }).catch(UI.galat); });
      },
      saatOk: function (el) { var u = UI.form(el).uid.trim(); if (!u) { UI.toast('Tempelkan kartu ke pembaca RFID.', 'tunggu'); return false; } return T('guru.kartu', { id: g.id, uid: u }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
  },
  mutasi: function (g) {
    var m = UI.modal({ judul: 'Riwayat saldo', sub: g.nama, lebar: true, isi: UI.sk(220), kaki: '<button class="btn" data-tutup>Tutup</button>' });
    Q('guru.mutasi', { id: g.id }).then(function (d) { $('.modal-isi', m.el).innerHTML = '<div class="saldo-ringkas">Saldo sekarang <b>' + rp(d.saldo) + '</b></div>' + Guru.daftarMutasi(d.mutasi); }).catch(UI.galat);
  },
  daftarMutasi: function (rows) {
    if (!rows.length) return UI.kosong('Belum ada transaksi', 'Isi saldo dan belanja akan tampil di sini.', 'uangsaku');
    return '<div class="mutasi-guru">' + rows.map(function (r) {
      var masuk = r.masuk > 0;
      return '<div class="mg-baris"><span class="mg-ik ' + (masuk ? 'masuk' : 'keluar') + '">' + ikon(r.jenis === 'gaji' ? 'gaji' : /kirim/.test(r.jenis) ? 'tukar' : r.jenis === 'belanja' ? 'usaha' : masuk ? 'tambah' : 'penarikan', 'k') + '</span>' +
        '<div class="mg-isi"><b>' + esc(r.label) + '</b><small>' + esc(r.ket || '') + (r.ket ? ' · ' : '') + tgl(r.waktu, true) + '</small></div>' +
        '<div class="mg-n ' + (masuk ? 'masuk' : '') + '">' + (masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar)) + '<small>saldo ' + rp(r.saldo) + '</small></div></div>';
    }).join('') + '</div>';
  }
};

Router.daftar('guru', {
  judul: 'Data Guru',
  muat: function () { return [['guru.list', {}]]; },
  render: function (ctx) {
    return Q('guru.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var k = d.ringkas, b = d.boleh;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Data Guru</h1><p>Guru masuk dengan akun Google, belanja di koperasi dengan kartu RFID, kartu QR (NIY), atau QR di HP + PIN. Gaji guru ditransfer yayasan ke rekening guru (lewat SIDAYA).</p></div>' +
        (b.ubah ? '<div class="aksi"><button class="btn dua" data-cetak-kartu>' + ikon('cetak', 'k') + ' Cetak kartu guru</button><button class="btn dua" data-impor>' + ikon('unduh', 'k') + ' Impor</button><button class="btn" data-tambah>' + ikon('tambah', 'k') + ' Tambah guru</button></div>' : '') + '</div>' +
        '<div class="grid g4 mb">' + kpiKartu('Guru aktif', String(k.jumlah), 'punya akun SITARA', 'guru') + kpiKartu('Total saldo guru', rp(k.saldo), 'titipan di pondok', 'uangsaku', 'emas') +
        kpiKartu('Belum punya kartu', String(k.tanpaKartu), k.tanpaKartu ? 'Belum bisa belanja di kasir' : 'Semua sudah', 'kartu', k.tanpaKartu ? 'merah' : '') + kpiKartu('Belum membuat PIN', String(k.tanpaPin), k.tanpaPin ? 'Minta buat di menu Dompet' : 'Semua sudah', 'gembok', k.tanpaPin ? 'merah' : '') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="grCari" placeholder="Cari nama, NIY, atau email…"></div></div><div id="grTbl"></div></div>';
      var aksi = function (g) {
        return '<div class="aksi-sel">' + (g.aktif ? ((b.setor || (b.loket && b.setor === undefined)) ? '<button class="btn dua kecil" data-setor="' + esc(g.id) + '">' + ikon('tambah', 'k') + ' Isi</button>' : '') + ((b.tarik || (b.loket && b.tarik === undefined)) ? '<button class="btn dua kecil" data-tarik="' + esc(g.id) + '">' + ikon('penarikan', 'k') + ' Tarik</button>' : '') : '') +
          (b.ubah ? '<button class="btn ikon" data-kartu="' + esc(g.id) + '" title="Kartu RFID" aria-label="Kartu RFID ' + esc(g.nama) + '">' + ikon('kartu', 'k') + '</button><button class="btn ikon" data-pin="' + esc(g.id) + '" title="Atur ulang PIN" aria-label="Atur ulang PIN ' + esc(g.nama) + '">' + ikon('gembok', 'k') + '</button><button class="btn ikon" data-ubah="' + esc(g.id) + '" title="Ubah" aria-label="Ubah ' + esc(g.nama) + '">' + ikon('ubah', 'k') + '</button>' : '') + '</div>';
      };
      var aksiHp = function (g) {
        return '<div class="aksi-sel gr-aksi-hp">' + (g.aktif ? ((b.setor || (b.loket && b.setor === undefined)) ? '<button class="btn dua kecil" data-setor="' + esc(g.id) + '">' + ikon('tambah', 'k') + ' Isi</button>' : '') + ((b.tarik || (b.loket && b.tarik === undefined)) ? '<button class="btn dua kecil" data-tarik="' + esc(g.id) + '">' + ikon('penarikan', 'k') + ' Tarik</button>' : '') : '') +
          (b.ubah ? '<button class="btn hantu kecil" data-kelola="' + esc(g.id) + '">Kelola</button>' : '') + '</div>';
      };
      var pinPil = function (g) { return g.terkunci ? '<span class="pil gagal">Terkunci</span>' : g.punyaPin ? '<span class="pil ok">Ada</span>' : '<span class="pil tunggu">Belum</span>'; };
      var t = new Tabel({ el: $('#grTbl', ctx.el), cari: ['nama', 'nip', 'email'], urut: 'nama', kosong: 'Belum ada guru. Tambahkan atau impor dari Excel.', klik: function (g) { Guru.mutasi(g); },
        kartu: function (g) { return UI.itemHp({ av: inisial(g.nama), judul: g.nama, pil: g.aktif ? '' : '<span class="pil abu">Nonaktif</span>', sub: [g.nip, g.unit].filter(String).join(' · ') || g.email, kanan: rp(g.saldo), kananSub: (g.uid ? 'Kartu ✓' : 'Tanpa kartu') + ' · PIN ' + (g.terkunci ? 'terkunci' : g.punyaPin ? '✓' : 'belum'), subHtml: aksiHp(g) }); },
        kolom: [{ judul: 'Guru', isi: function (g) { return '<b>' + esc(g.nama) + '</b>' + (g.aktif ? '' : ' <span class="pil abu">Nonaktif</span>') + (g.sumber === 'bi' ? ' <span class="pil info" title="Data dari SINAYA">BI</span>' : '') + '<div class="sub">' + esc([g.nip, g.unit, g.email].filter(String).join(' · ')) + '</div>'; } },
          { judul: 'Kartu', isi: function (g) { return g.uid ? '<span class="tbl mono">' + esc(g.uid) + '</span>' : '<span class="pil tunggu">Belum</span>'; } },
          { judul: 'PIN', isi: pinPil }, { judul: 'Saldo', n: 1, isi: function (g) { return '<b>' + rp(g.saldo) + '</b>'; } }, { judul: '', n: 1, isi: aksi }] });
      t.isi(d.guru); t.pasangCari($('#grCari', ctx.el));
      var cari = function (id) { return d.guru.filter(function (g) { return g.id === id; })[0]; };
      ctx.el.addEventListener('click', function (e) {
        var x;
        if ((x = e.target.closest('[data-setor]'))) { e.stopPropagation(); return Guru.setor(cari(x.dataset.setor)); }
        if ((x = e.target.closest('[data-tarik]'))) { e.stopPropagation(); return Guru.tarik(cari(x.dataset.tarik)); }
        if ((x = e.target.closest('[data-kelola]'))) { e.stopPropagation(); return Guru.kelola(cari(x.dataset.kelola), d.unit); }
        if ((x = e.target.closest('[data-kartu]'))) { e.stopPropagation(); return Guru.kartu(cari(x.dataset.kartu)); }
        if ((x = e.target.closest('[data-pin]'))) { e.stopPropagation(); return Guru.pin(cari(x.dataset.pin)); }
        if ((x = e.target.closest('[data-ubah]'))) { e.stopPropagation(); return Guru.form(cari(x.dataset.ubah), d.unit); }
        if (e.target.closest('[data-tambah]')) return Guru.form(null, d.unit);
        if (e.target.closest('[data-impor]')) return Guru.impor();
        if (e.target.closest('[data-cetak-kartu]')) return Guru.pilihCetak(d.guru);
      }, true);
    });
  }
});

/* ================= Gaji guru ================= */
var Gaji = {
  pil: function (s) { return s === 'diajukan' ? '<span class="pil tunggu">Menunggu Kabag</span>' : UI.pilStatus(s); },
  buat: function (d) {
    var guru = d.guru, kini = bulanIniTeks();
    UI.modal({ judul: 'Ajukan daftar gaji', sub: guru.length + ' guru aktif', lebar: true, ok: 'Ajukan ke Kabag',
      isi: '<div class="grid g2"><div class="f"><label>Bulan <span class="wajib">*</span></label><input class="in" type="month" name="periode" value="' + kini + '"></div>' +
        '<div class="f"><label>Keterangan</label><input class="in" name="keterangan" value="Gaji" maxlength="80" placeholder="Gaji, THR, Insentif…"></div></div>' +
        '<details class="gj-tempel"><summary>' + ikon('unduh', 'k') + ' Tempel dari Excel (email atau NIP + nominal)</summary><textarea class="in mono" id="gjTeks" rows="5" placeholder="email\tnominal\nhasan@gmail.com\t2500000"></textarea><button type="button" class="btn dua kecil mt" id="gjPakai">Isikan ke tabel</button><div id="gjTempelInfo" class="bantu"></div></details>' +
        '<div class="gj-alat"><button type="button" class="btn hantu kecil" id="gjSama">Isi nominal terakhir</button><button type="button" class="btn hantu kecil" id="gjKosong">Kosongkan</button></div>' +
        '<div class="gj-tabel">' + guru.map(function (g) { return '<label class="gj-baris"><span><b>' + esc(g.nama) + '</b><small>' + esc([g.nip, g.unit].filter(String).join(' · ')) + (g.terakhir ? ' · terakhir ' + rp(g.terakhir) : '') + '</small></span><span class="rp-in"><input class="in" data-gj="' + esc(g.id) + '" inputmode="numeric" placeholder="0"></span></label>'; }).join('') + '</div>' +
        '<div class="gj-total" id="gjTotal"></div>',
      siap: function (el) {
        var inputs = $$('[data-gj]', el), hitung = function () { var n = 0, t = 0; inputs.forEach(function (i) { var v = angka(i.value); if (v) { n++; t += v; } }); $('#gjTotal', el).innerHTML = '<span>' + n + ' guru</span><b>' + rp(t) + '</b>'; };
        inputs.forEach(function (i) { UI.rpInput(i); }); el.addEventListener('input', hitung); hitung();
        $('#gjSama', el).addEventListener('click', function () { inputs.forEach(function (i) { var g = guru.filter(function (x) { return x.id === i.dataset.gj; })[0]; if (g && g.terakhir) i.value = g.terakhir.toLocaleString('id-ID'); }); hitung(); });
        $('#gjKosong', el).addEventListener('click', function () { inputs.forEach(function (i) { i.value = ''; }); hitung(); });
        $('#gjPakai', el).addEventListener('click', function () {
          var rows = Guru.urai($('#gjTeks', el).value), cocok = 0, gagal = [];
          rows.forEach(function (r) {
            var kunci = String(r.email || r.nip || '').trim().toLowerCase(), g = guru.filter(function (x) { return x.email.toLowerCase() === kunci || (x.nip && x.nip.toLowerCase() === kunci); })[0];
            if (!g) return gagal.push(kunci || '(kosong)');
            var i = $('[data-gj="' + g.id + '"]', el); i.value = angka(r.nominal).toLocaleString('id-ID'); cocok++;
          });
          $('#gjTempelInfo', el).innerHTML = cocok + ' guru terisi.' + (gagal.length ? ' <span style="color:var(--gagal)">Tidak dikenali: ' + esc(gagal.slice(0, 5).join(', ')) + (gagal.length > 5 ? ', …' : '') + '</span>' : '');
          hitung();
        });
      },
      saatOk: function (el) {
        var f = UI.form(el), items = $$('[data-gj]', el).map(function (i) { return { id_guru: i.dataset.gj, nominal: angka(i.value) }; }).filter(function (x) { return x.nominal; });
        if (!items.length) { UI.toast('Isi nominal minimal untuk satu guru.', 'tunggu'); return false; }
        return T('gaji.ajukan', { periode: f.periode, keterangan: f.keterangan, items: items }).then(function (r) { UI.toast(r.pesan); Router.ke('#/gaji/' + r.id); });
      } });
  }
};

Router.daftar('gaji', {
  judul: 'Gaji Guru', judulAnak: 'Detail',
  muat: function (q, arg) { return arg && arg[0] ? [['gaji.detail', { id: arg[0] }], ['gaji.list', {}]] : [['gaji.list', {}]]; },
  render: function (ctx) {
    var id = ctx.arg && ctx.arg[0];
    if (id) return Promise.all([Q('gaji.detail', { id: id }), Q('gaji.list', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], b = d.batch, L = h[1], bisa = b.status === 'diajukan' && L.boleh.putuskan && b.id_pengaju !== L.me, milik = b.status === 'diajukan' && b.id_pengaju === L.me;
      ctx.el.innerHTML = '<a class="kembali" href="#/gaji">' + ikon('kiri', 'k') + ' Semua daftar gaji</a>' +
        '<div class="kepala"><div><h1>' + esc(b.keterangan) + ' ' + periodeTeks(b.periode) + '</h1><p>' + esc(b.id) + ' · diajukan ' + esc(b.oleh) + ' ' + tgl(b.waktu, true) + '</p></div><div class="aksi">' + Gaji.pil(b.status) + '</div></div>' +
        '<div class="grid g3 mb">' + kpiKartu('Total', rp(b.total), b.jumlah + ' guru', 'gaji', 'emas') + kpiKartu('Rata-rata', rp(b.jumlah ? Math.round(b.total / b.jumlah) : 0), 'per guru', 'laporan', 'biru') +
        kpiKartu('Status', b.status === 'diajukan' ? 'Menunggu' : b.status === 'disetujui' ? 'Masuk saldo' : b.status === 'ditolak' ? 'Ditolak' : 'Dibatalkan', b.penyetuju ? 'oleh ' + b.penyetuju : '', 'centang') + '</div>' +
        (b.catatan ? '<div class="alert ' + (b.status === 'ditolak' ? 'gagal' : 'info') + ' mb">' + ikon('info') + '<div>Catatan: ' + esc(b.catatan) + '</div></div>' : '') +
        (bisa ? '<div class="kartu p mb gj-putus"><b>Setujui daftar gaji ini?</b><p>Saldo ' + b.jumlah + ' guru langsung bertambah dan bisa dipakai belanja atau ditarik tunai di loket.</p>' +
          '<label class="cek-baris"><input type="checkbox" id="gjDana"> Dana gaji ' + rp(b.total) + ' sudah diserahkan ke kas Kopontren (dicatat di kas Kopontren sebagai titipan guru, tidak masuk Buku Kas)</label>' +
          '<div class="aksi mt"><button class="btn bahaya dua" data-gjtolak>Tolak</button><button class="btn" data-gjsetuju>' + ikon('centang', 'k') + ' Setujui & kirim ke saldo</button></div></div>' : '') +
        (milik ? '<div class="alert tunggu mb">' + ikon('jam') + '<div>Menunggu persetujuan Kabag Keuangan. <button class="btn hantu kecil" data-gjbatal>Batalkan pengajuan</button></div></div>' : '') +
        '<div class="kartu"><div class="kartu-kepala"><h3>Rincian per guru</h3></div><div id="gjRinci"></div></div>';
      var t = new Tabel({ el: $('#gjRinci', ctx.el), urut: 'nama', kartu: function (r) { return UI.itemHp({ av: inisial(r.nama), judul: r.nama, sub: [r.nip, r.unit].filter(String).join(' · '), kanan: rp(r.nominal) }); },
        kolom: [{ judul: 'Guru', isi: function (r) { return '<b>' + esc(r.nama) + '</b>'; } }, { judul: 'NIP', isi: function (r) { return esc(r.nip || '-'); } }, { judul: 'Unit', isi: function (r) { return esc(r.unit || '-'); } }, { judul: 'Nominal', n: 1, isi: function (r) { return '<b>' + rp(r.nominal) + '</b>'; } }] });
      t.isi(d.item);
      ctx.el.addEventListener('click', function (e) {
        if (e.target.closest('[data-gjsetuju]')) {
          if (!$('#gjDana', ctx.el).checked) return UI.toast('Centang dulu bahwa dana gaji sudah diserahkan ke kas Kopontren.', 'tunggu');
          return UI.konfirmasi('Kirim gaji ke saldo', 'Saldo ' + b.jumlah + ' guru bertambah total ' + rp(b.total) + '. Lanjutkan?', 'Setujui').then(function (y) { if (y) T('gaji.putuskan', { id: b.id, setuju: true, danaMasuk: true }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
        }
        if (e.target.closest('[data-gjtolak]')) return UI.modal({ judul: 'Tolak daftar gaji', ok: 'Tolak', isi: '<div class="f"><label>Alasan <span class="wajib">*</span></label><textarea class="in" name="catatan" maxlength="200"></textarea></div>',
          saatOk: function (el) { var c = UI.form(el).catatan; if (!c.trim()) { UI.toast('Isi alasan penolakan.', 'tunggu'); return false; } return T('gaji.putuskan', { id: b.id, setuju: false, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
        if (e.target.closest('[data-gjbatal]')) return UI.konfirmasi('Batalkan pengajuan', 'Daftar gaji ini dibatalkan dan tidak bisa disetujui lagi.', 'Batalkan', true).then(function (y) { if (y) T('gaji.batal', { id: b.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
      });
    });
    return Q('gaji.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var tunggu = d.batch.filter(function (b) { return b.status === 'diajukan'; }), bulan = bulanIniTeks();
      var bulanIni = d.batch.filter(function (b) { return b.status === 'disetujui' && b.periode === bulan; }).reduce(function (a, b) { return a + b.total; }, 0);
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Gaji Guru</h1><p>Gaji dikirim ke saldo guru setelah disetujui Kabag Keuangan. Guru bisa memakainya di koperasi, mengirim ke guru lain, atau menarik tunai di loket.</p></div>' +
        (d.boleh.ajukan ? '<div class="aksi"><button class="btn" data-gjbaru' + (d.guru.length ? '' : ' disabled') + '>' + ikon('tambah', 'k') + ' Ajukan daftar gaji</button></div>' : '') + '</div>' +
        '<div class="grid g3 mb">' + kpiKartu('Menunggu persetujuan', String(tunggu.length), rp(tunggu.reduce(function (a, b) { return a + b.total; }, 0)), 'jam', tunggu.length ? 'emas' : '') +
        kpiKartu('Dikirim bulan ini', rp(bulanIni), periodeTeks(bulan), 'gaji', 'biru') + kpiKartu('Guru aktif', String(d.guru.length), d.guru.length ? 'Siap menerima gaji' : 'Tambahkan di menu Data Guru', 'guru') + '</div>' +
        '<div class="kartu"><div class="kartu-kepala"><h3>Daftar gaji</h3></div><div id="gjTbl"></div></div>';
      var t = new Tabel({ el: $('#gjTbl', ctx.el), kosong: 'Belum ada daftar gaji.', klik: function (b) { Router.ke('#/gaji/' + b.id); },
        kartu: function (b) { return UI.itemHp({ ikon: 'gaji', ikonWarna: b.status === 'diajukan' ? 'emas' : '', judul: esc(b.keterangan + ' ' + periodeTeks(b.periode)), pil: Gaji.pil(b.status), sub: b.jumlah + ' guru · ' + esc(b.oleh), kanan: rp(b.total), panah: true }); },
        kolom: [{ judul: 'Daftar', isi: function (b) { return '<b>' + esc(b.keterangan) + ' ' + periodeTeks(b.periode) + '</b><div class="sub">' + esc(b.id) + '</div>'; } }, { judul: 'Guru', n: 1, isi: function (b) { return String(b.jumlah); } },
          { judul: 'Total', n: 1, isi: function (b) { return '<b>' + rp(b.total) + '</b>'; } }, { judul: 'Diajukan', isi: function (b) { return esc(b.oleh) + '<div class="sub">' + tgl(b.waktu, true) + '</div>'; } }, { judul: 'Status', isi: function (b) { return Gaji.pil(b.status) + (b.penyetuju && b.status !== 'diajukan' ? '<div class="sub">' + esc(b.penyetuju) + '</div>' : ''); } }] });
      t.isi(d.batch);
      var nb = $('[data-gjbaru]', ctx.el); if (nb) nb.addEventListener('click', function () { Gaji.buat(d); });
    });
  }
});

/* ================= Dompet (peran Guru) ================= */
var Dompet = {
  /* ---- Isi saldo online (Midtrans Snap, v1.8.1) ---- */
  muat: function (teks) {
    var o = $('#dpMuatBayar');
    if (teks === false) { if (o) { o.classList.add('hilang'); setTimeout(function () { o.remove(); }, 250); } return; }
    if (!o) { o = document.createElement('div'); o.id = 'dpMuatBayar'; o.className = 'wl-muat-bayar'; document.body.appendChild(o); }
    o.innerHTML = '<div class="wl-muat-kartu"><div class="wl-muat-ik"><span class="cincin"></span>' + ikon('gembok') + '</div><b>' + esc(teks || 'Menyiapkan pembayaran…') + '</b><small>Koneksi aman ke Midtrans. Jangan tutup halaman ini.</small><div class="wl-muat-bar"><i></i></div></div>';
  },
  _snapJs: null,
  muatSnap: function (r) {
    if (window.snap && window.snap.pay) return Promise.resolve();
    if (!r.client_key) return Promise.reject(new Error('tanpa client key'));
    if (!this._snapJs) this._snapJs = new Promise(function (ok, gagal) {
      var sc = document.createElement('script'); sc.src = r.sandbox ? 'https://app.sandbox.midtrans.com/snap/snap.js' : 'https://app.midtrans.com/snap/snap.js';
      sc.setAttribute('data-client-key', r.client_key); sc.onload = ok; sc.onerror = function () { Dompet._snapJs = null; gagal(new Error('snap.js gagal dimuat')); };
      document.head.appendChild(sc); setTimeout(function () { gagal(new Error('snap.js lambat')); }, 12000);
    });
    return this._snapJs;
  },
  bukaSnap: function (r) {
    var self = this; this.muat('Membuka halaman pembayaran…');
    this.muatSnap(r).then(function () {
      self.muat(false);
      window.snap.pay(r.token, {
        onSuccess: function () { self.tunggu(r.id); }, onPending: function () { self.tunggu(r.id); },
        onError: function () { UI.toast('Pembayaran gagal. Silakan coba lagi.', 'gagal'); Router.muatUlang(); },
        onClose: function () { T('dompet.topupCek', { id: r.id }, { diam: true }).then(function (c) { if (c.status === 'lunas') self.tunggu(r.id); else { UI.toast('Pembayaran belum selesai. Anda bisa melanjutkannya dari kartu kuning.', 'info'); Router.muatUlang(); } }).catch(function () { Router.muatUlang(); }); }
      });
    }).catch(function () { self.muat('Mengalihkan ke halaman pembayaran…'); location.href = r.url; });
  },
  lanjut: function (id) {
    var self = this;
    Q('dompet.topupInfo', {}).then(function (z) { var r = z.rows.filter(function (x) { return x.id === id; })[0]; if (!r || !r.token) return Router.muatUlang(); self.bukaSnap({ id: r.id, token: r.token, url: r.url, client_key: z.client_key, sandbox: z.sandbox }); }).catch(UI.galat);
  },
  topup: function (d) {
    var self = this, m = UI.modal({ judul: 'Isi saldo online', sub: 'Saldo sekarang ' + rp(d.saldo), ok: 'Lanjut bayar', isi: UI.sk(220) });
    Q('dompet.topupInfo', {}).then(function (z) {
      var el = m.el, isi = $('.modal-isi', el);
      if (!z.aktif) { isi.innerHTML = UI.kosong('Isi saldo online belum dibuka', 'Silakan isi saldo di loket Staf Keuangan.', 'uangsaku'); return; }
      var biaya = function (mt, n) { return !mt ? 0 : mt.tipe === 'rp' ? Math.round(mt.nilai) : Math.ceil(n * mt.nilai / 100); };
      var sub = $('.modal-kepala small', el); if (z.sandbox && sub) sub.textContent += ' · MODE UJI COBA';
      isi.innerHTML = '<div class="f"><label for="dpTopN">Nominal</label><div class="chip-hp wl-chip-nom">' + [50000, 100000, 200000, 500000].map(function (n) { return '<button type="button" class="chip" data-nom="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div>' +
          '<div class="rp-in"><input class="in besar" id="dpTopN" name="nominal" inputmode="numeric" placeholder="0"></div><small class="sub">Minimal Rp10.000' + (z.maks ? ', maksimal ' + rp(z.maks) : '') + ', kelipatan Rp1.000.</small></div>' +
        '<div class="f"><label>Metode pembayaran</label><div class="wl-metode">' + z.metode.map(function (mt, i) { return '<label><input type="radio" name="metode" value="' + mt.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(mt.label) + '</b><small>' + esc(mt.sub) + ' · biaya ' + (mt.tipe === 'rp' ? rp(mt.nilai) : String(mt.nilai).replace('.', ',') + '%') + '</small></span></label>'; }).join('') + '</div></div>' +
        '<div class="wl-rincian" id="dpRinci"></div><p class="bantu">' + ikon('info', 'k') + '<span>Saldo bertambah otomatis begitu pembayaran diterima. Biaya layanan dibayar terpisah, tidak mengurangi saldo.</span></p>';
      var nom = $('#dpTopN', el); UI.rpInput(nom);
      var hitung = function () {
        var n = angka(nom.value), mid = ($('[name=metode]:checked', el) || {}).value, mt = z.metode.filter(function (x) { return x.id === mid; })[0], b = n ? biaya(mt, n) : 0;
        $('#dpRinci', el).innerHTML = '<div><span>Saldo diisi</span><b>' + rp(n) + '</b></div><div><span>Biaya layanan</span><b>' + rp(b) + '</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n + b) + '</b></div>';
        $$('[data-nom]', el).forEach(function (c) { c.classList.toggle('aktif', Number(c.dataset.nom) === n); });
        var ok = $('[data-ok]', el); if (ok) ok.textContent = n ? 'Bayar ' + rp(n + b) : 'Isi nominal';
      };
      $$('[data-nom]', el).forEach(function (c) { c.addEventListener('click', function () { nom.value = Number(c.dataset.nom).toLocaleString('id-ID'); hitung(); }); });
      isi.addEventListener('input', hitung); isi.addEventListener('change', hitung); hitung(); setTimeout(function () { nom.focus(); }, 60);
      $('[data-ok]', el).addEventListener('click', function () {
        var n = angka(nom.value), mt = ($('[name=metode]:checked', el) || {}).value;
        if (n < 10000) return UI.toast('Nominal minimal Rp10.000.', 'tunggu');
        if (z.maks && n > z.maks) return UI.toast('Nominal maksimal ' + rp(z.maks) + '.', 'tunggu');
        if (n % 1000) return UI.toast('Bulatkan nominal ke ribuan.', 'tunggu');
        m.tutup(); self.muat('Menyiapkan pembayaran…');
        T('dompet.topupBuat', { nominal: n, metode: mt, kembali: location.origin + location.pathname }).then(function (r) { self.bukaSnap(r); }).catch(function (er) { self.muat(false); UI.galat(er); });
      });
    }).catch(UI.galat);
  },
  tunggu: function (id) {
    var selesai = false, n = 0;
    var m = UI.modal({ judul: 'Menunggu pembayaran', kaki: '<button class="btn dua" data-tutup>Tutup</button><button class="btn" id="dpCekB">Saya sudah bayar</button>',
      isi: '<div class="wl-tunggu"><span class="wl-putar">' + ikon('segar', 'k putar') + '</span><p>Selesaikan pembayaran di halaman Midtrans. Saldo bertambah otomatis di sini.</p><small id="dpTungguS">Memeriksa status…</small></div>',
      saatTutup: function () { selesai = true; Router.muatUlang(); } });
    var cek = function (manual) {
      if (selesai) return;
      T('dompet.topupCek', { id: id }, { diam: true }).then(function (r) {
        if (selesai) return;
        var s = $('#dpTungguS', m.el); if (s) s.textContent = r.pesan || r.status;
        if (r.status === 'lunas') { selesai = true; $('.modal-isi', m.el).innerHTML = '<div class="wl-tunggu ok"><span class="wl-centang">' + ikon('centang') + '</span><p><b>Saldo berhasil diisi</b></p><small>No. ' + esc(r.no_kuitansi || '') + '. Saldo sudah bisa dipakai belanja.</small></div>'; UI.toast('Saldo berhasil diisi.'); return; }
        if (r.status !== 'pending') { selesai = true; UI.toast(r.pesan || 'Pembayaran tidak selesai.', 'tunggu'); m.tutup(); return; }
        if (manual) UI.toast('Belum ada pembayaran masuk. Coba lagi sebentar.', 'info');
      }).catch(function () { });
    };
    $('#dpCekB', m.el).addEventListener('click', function () { cek(true); });
    var putar = function () { if (selesai || ++n > 75) return; if (!document.hidden) cek(false); setTimeout(putar, 8000); };
    setTimeout(function () { cek(false); setTimeout(putar, 6000); }, 1500);
  },
  pin: function (ada) {
    UI.modal({ judul: ada ? 'Ganti PIN' : 'Buat PIN', ok: 'Simpan PIN',
      isi: '<p>PIN 6 angka dipakai di kasir koperasi, saat tarik tunai di loket, dan saat mengirim saldo. Jangan beri tahu siapa pun.</p>' +
        (ada ? '<div class="f"><label>PIN lama</label><input class="in pin-in" name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div>' : '') +
        '<div class="grid g2"><div class="f"><label>PIN baru</label><input class="in pin-in" name="baru" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div><div class="f"><label>Ulangi PIN baru</label><input class="in pin-in" name="ulang" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div></div>',
      saatOk: function (el) {
        var f = UI.form(el);
        if (!/^\d{6}$/.test(f.baru)) { UI.toast('PIN harus 6 angka.', 'tunggu'); return false; }
        if (f.baru !== f.ulang) { UI.toast('Ulangi PIN belum sama.', 'tunggu'); return false; }
        return T('dompet.buatPin', { lama: f.lama || '', baru: f.baru }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
      } });
  },
  kirim: function (d) {
    var m = UI.modal({ judul: 'Kirim saldo ke guru', sub: 'Saldo Anda ' + rp(d.saldo), ok: 'Kirim', isi: UI.sk(160) });
    Q('dompet.penerima', {}).then(function (list) {
      var el = m.el, isi = $('.modal-isi', el);
      if (!list.length) { isi.innerHTML = UI.kosong('Belum ada guru lain', 'Penerima harus guru yang punya akun SITARA.', 'guru'); return; }
      isi.innerHTML = '<div class="f"><label>Penerima <span class="wajib">*</span></label><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="kmCari" placeholder="Ketik nama guru…" autocomplete="off"></div><div class="km-daftar" id="kmDaftar"></div><input type="hidden" name="ke"></div>' +
        '<div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div><small style="color:var(--teks-2)">Maksimal ' + rp(d.maksKirim) + ' sekali kirim.</small></div>' +
        '<div class="f"><label>Catatan</label><input class="in" name="catatan" maxlength="80" placeholder="mis. patungan konsumsi rapat"></div>' + Guru.pinInput('PIN Anda') + '<div id="kmPesan"></div>';
      UI.rpInput($('[name=nominal]', el));
      var pilih = function (g) { $('[name=ke]', el).value = g ? g.id : ''; $('#kmCari', el).value = g ? g.nama : ''; gambar(g ? '' : $('#kmCari', el).value); if (g) $('[name=nominal]', el).focus(); };
      var gambar = function (q) {
        var dipilih = $('[name=ke]', el).value; q = String(q || '').toLowerCase();
        var x = q ? list.filter(function (g) { return g.nama.toLowerCase().indexOf(q) > -1; }).slice(0, 6) : [];
        $('#kmDaftar', el).innerHTML = dipilih ? '' : x.map(function (g) { return '<button type="button" class="km-item" data-ke="' + esc(g.id) + '"><span class="avatar kecil">' + esc(inisial(g.nama)) + '</span><span><b>' + esc(g.nama) + '</b><small>' + esc(g.unit || 'Guru') + '</small></span></button>'; }).join('') || (q && !dipilih ? '<div class="bantu">Tidak ada guru bernama itu.</div>' : '');
      };
      $('#kmCari', el).addEventListener('input', function () { $('[name=ke]', el).value = ''; gambar(this.value); });
      $('#kmDaftar', el).addEventListener('click', function (e) { var b = e.target.closest('[data-ke]'); if (b) pilih(list.filter(function (g) { return g.id === b.dataset.ke; })[0]); });
      setTimeout(function () { $('#kmCari', el).focus(); }, 60);
    }).catch(UI.galat);
    $('[data-ok]', m.el).addEventListener('click', function () {
      var el = m.el, f = UI.form(el), n = angka(f.nominal), b = $('[data-ok]', el);
      if (!f.ke) return UI.toast('Pilih penerima dari daftar.', 'tunggu');
      if (n < 1000) return UI.toast('Minimal kirim Rp1.000.', 'tunggu');
      if (n > d.saldo) return UI.toast('Saldo tidak cukup.', 'tunggu');
      if (!/^\d{6}$/.test(f.pin)) return UI.toast('Ketik PIN 6 angka.', 'tunggu');
      UI.tombolSibuk(b, T('dompet.kirim', { ke: f.ke, nominal: n, catatan: f.catatan, pin: f.pin }).then(function (r) {
        if (!r.ok) { $('#kmPesan', el).innerHTML = '<div class="alert gagal mt">' + ikon('peringatan') + '<div>' + esc(r.pesan) + '</div></div>'; $('[name=pin]', el).value = ''; return; }
        m.tutup(); UI.toast(r.pesan); Router.muatUlang();
      })).catch(UI.galat);
    });
  }
};

/* ================= Dompet guru: tampilan kartu premium (v1.8.2) ================= */
var DG_SEMBUNYI = 'sitara_dompet_sembunyi';
function dgSembunyi() { try { return localStorage.getItem(DG_SEMBUNYI) === '1'; } catch (e) { return false; } }
function dgTanggal(w) {
  var t = String(w || '').slice(0, 10), n = new Date(), h = n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  var k = new Date(n.getTime() - 864e5), kk = k.getFullYear() + '-' + ('0' + (k.getMonth() + 1)).slice(-2) + '-' + ('0' + k.getDate()).slice(-2);
  return t === h ? 'Hari ini' : t === kk ? 'Kemarin' : tgl(t);
}
function dgRiwayat(rows, saring) {
  var x = rows.filter(function (r) { return saring === 'masuk' ? r.masuk > 0 : saring === 'keluar' ? r.keluar > 0 : true; });
  if (!x.length) return UI.kosong(saring === 'semua' ? 'Belum ada transaksi' : 'Tidak ada transaksi ' + saring, 'Isi saldo dan belanja akan tampil di sini.', 'uangsaku');
  var grup = '', h = '';
  x.forEach(function (r) {
    var g = dgTanggal(r.waktu); if (g !== grup) { grup = g; h += '<div class="dg-tgl">' + esc(g) + '</div>'; }
    var masuk = r.masuk > 0, ik = r.jenis === 'gaji' ? 'gaji' : /kirim/.test(r.jenis) ? 'tukar' : r.jenis === 'belanja' ? 'usaha' : /online/.test(r.jenis) ? 'bank' : masuk ? 'tambah' : 'penarikan';
    h += '<div class="dg-baris"><span class="dg-bik ' + (masuk ? 'masuk' : 'keluar') + ' j-' + esc(r.jenis) + '">' + ikon(ik, 'k') + '</span><div class="dg-bisi"><b>' + esc(r.label) + '</b><small>' + esc(r.ket || '') + '</small></div>' +
      '<div class="dg-bn ' + (masuk ? 'masuk' : '') + '"><b>' + (masuk ? '+' + rp(r.masuk) : '−' + rp(r.keluar)) + '</b><small>' + String(r.waktu || '').slice(11, 16) + '</small></div></div>';
  });
  return '<div class="dg-daftar">' + h + '</div>';
}
Dompet.qr = function (d) {
  var self = this, habis = 0, putar = null, tutup = false;
  var m = UI.modal({ judul: 'Bayar dengan QR', sub: 'Tunjukkan ke kasir koperasi atau kantin', kaki: false,
    isi: '<div class="dq"><div class="dq-kartu"><div class="dq-kepala"><span>' + ikon('qr', 'k') + ' QR Dompet Guru</span><b id="dqWaktu">--:--</b></div><div class="dq-qr" id="dqQr">' + UI.sk(220) + '</div>' +
      '<div class="dq-nama"><b>' + esc(d.nama) + '</b><small>Saldo <span id="dqSaldo">' + rp(d.saldo) + '</span></small></div></div>' +
      '<ol class="dq-langkah"><li>Kasir memilih <b>QR</b> lalu memindai layar ini.</li><li>Ketik <b>PIN</b> Anda di perangkat kasir.</li></ol>' +
      '<p class="bantu">' + ikon('gembok', 'k') + '<span>QR berganti otomatis dan hanya berlaku beberapa menit. Tangkapan layar tidak bisa dipakai lagi, dan tanpa PIN tidak ada yang bisa membayar atas nama Anda.</span></p>' +
      '<button class="btn dua penuh" id="dqUlang">' + ikon('segar', 'k') + ' Perbarui QR</button></div>',
    saatTutup: function () { tutup = true; clearInterval(putar); } });
  var el = m.el;
  var detak = function () {
    var s = Math.max(0, Math.round((habis - Date.now()) / 1000)), w = $('#dqWaktu', el);
    if (w) { w.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); w.classList.toggle('hampir', s < 60); }
    if (s <= 0) { var q = $('#dqQr', el); if (q && !q.classList.contains('basi')) { q.classList.add('basi'); } }
    if (habis - Date.now() < (habis - Date.now() > 0 ? 8 * 60000 : 0) && !self._qrMuat) ambil();   // perbarui tiap ±2 menit
  };
  var ambil = function () {
    if (tutup) return; self._qrMuat = true;
    Promise.all([T('dompet.qr', {}, { diam: true }), Struk.muatQr()]).then(function (h) {
      self._qrMuat = false; if (tutup) return;
      var r = h[0]; habis = r.berlaku;
      $('#dqQr', el).classList.remove('basi'); $('#dqQr', el).innerHTML = Struk.qrSvg(r.kode, 240); $('#dqSaldo', el).textContent = rp(r.saldo); detak();
    }).catch(function (er) { self._qrMuat = false; if (tutup) return; $('#dqQr', el).innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message || 'QR gagal dimuat. Periksa internet.') + '</div></div>'; });
  };
  $('#dqUlang', el).addEventListener('click', function () { habis = 0; ambil(); });
  ambil(); putar = setInterval(detak, 1000);
};

Router.daftar('dompet', {
  judul: 'Dompet',
  muat: function () { return [['dompet.saya', {}]]; },
  render: function (ctx) {
    return Q('dompet.saya', {}).then(function (d) {
      if (ctx.basi()) return;
      var sb = dgSembunyi(), saring = (window.HST && HST.dompet && HST.dompet.saring) || 'semua';
      var nb = new Date(), bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][nb.getMonth()] + ' ' + nb.getFullYear();
      var maks = Math.max(1, d.bulan.masuk, d.bulan.keluar);
      var aksi = [d.online ? ['topup', 'tambah', 'Isi saldo', ''] : null, ['pindai', 'kamera', 'Pindai kasir', d.punyaPin ? '' : 'Buat PIN dulu'], ['qr', 'qr', 'QR saya', d.punyaPin ? '' : 'Buat PIN dulu'], ['kirim', 'kirim', 'Kirim', d.punyaPin ? '' : 'Buat PIN dulu'], ['pin', 'gembok', d.punyaPin ? 'Ganti PIN' : 'Buat PIN', '']].filter(Boolean);
      ctx.el.innerHTML = '<div class="dg">' +
        '<div class="dg-sapa"><div><small>Assalamu\'alaikum,</small><h1>' + esc(typeof namaSapa === 'function' ? namaSapa(d.nama) : d.nama) + '</h1></div>' + (d.unit ? '<div class="dg-unit">' + String(d.unit).split(/,\s*/).map(function (u) { return '<span>' + esc(u) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="dg-kartu"><div class="dgk-motif" aria-hidden="true"></div>' +
          '<div class="dgk-atas"><span class="dgk-logo"><img src="./img/logo-putih.png" alt="">SITARA</span><span class="dgk-jenis">Dompet Guru</span></div>' +
          '<div class="dgk-saldo"><small>Saldo tersedia</small><div><b id="dgSaldo" class="' + (sb ? 'samar' : '') + '">' + (sb ? 'Rp ••••••' : rp(d.saldo)) + '</b><button class="dgk-mata" id="dgMata" aria-label="' + (sb ? 'Tampilkan saldo' : 'Sembunyikan saldo') + '" aria-pressed="' + sb + '">' + ikon('lihat', 'k') + '</button></div></div>' +
          '<div class="dgk-bawah"><div><small>Pemegang</small><b>' + esc(d.nama) + '</b></div><div class="dgk-kartu-no"><small>Kartu RFID</small><b>' + esc(d.kartu || 'Belum ada') + '</b></div><span class="dgk-chip" aria-hidden="true"></span></div>' +
        '</div>' +
        '<div class="dg-aksi" style="grid-template-columns:repeat(' + aksi.length + ',minmax(0,1fr))">' + aksi.map(function (a) { return '<button class="dga" data-dga="' + a[0] + '"' + (a[3] ? ' disabled title="' + a[3] + '"' : '') + '><span class="dga-ik">' + ikon(a[1]) + '</span><span>' + a[2] + '</span></button>'; }).join('') + '</div>' +
        '<div id="dpTunda"></div>' +
        (!d.punyaPin ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Buat PIN dulu.</b> PIN 6 angka dibutuhkan untuk belanja (kartu atau QR), tarik tunai, dan kirim saldo. <button class="btn kecil mt" data-dga="pin">Buat PIN sekarang</button></div></div>' : '') +
        (d.terkunci ? '<div class="alert gagal mb">' + ikon('peringatan') + '<div>PIN terkunci 15 menit karena 3 kali salah.</div></div>' : '') +
        (!d.kartu ? '<div class="alert info mb">' + ikon('info') + '<div>Belum punya kartu RFID? Tidak masalah: bayar di kasir dengan <b>Bayar QR</b>, atau minta Admin mendaftarkan kartu.</div></div>' : '') +
        '<div class="dg-ringkas"><div class="dgr-kepala"><b>Bulan ini</b><small>' + bulan + '</small></div><div class="dgr-isi">' +
          '<div class="dgr masuk"><small>Masuk</small><b>' + rp(d.bulan.masuk) + '</b><i style="width:' + Math.round(d.bulan.masuk / maks * 100) + '%"></i></div>' +
          '<div class="dgr keluar"><small>Keluar</small><b>' + rp(d.bulan.keluar) + '</b><i style="width:' + Math.round(d.bulan.keluar / maks * 100) + '%"></i></div>' +
          '<div class="dgr belanja"><small>Belanja</small><b>' + rp(d.bulan.belanja) + '</b><i style="width:' + Math.round(d.bulan.belanja / maks * 100) + '%"></i></div></div></div>' +
        '<div class="kartu dg-riwayat"><div class="dgr-kepala"><b>Riwayat</b><div class="dg-saring" role="tablist">' + ['semua', 'masuk', 'keluar'].map(function (k) { return '<button role="tab" data-saring="' + k + '" class="' + (k === saring ? 'aktif' : '') + '" aria-selected="' + (k === saring) + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div><div id="dgRiwayat">' + dgRiwayat(d.mutasi, saring) + '</div></div>' +
        '<div class="dg-tips">' + [['kamera', 'Pindai kasir', 'Pindai QR di layar kasir, lalu ketik PIN di HP Anda sendiri.'], ['qr', 'Belanja', 'Tempel kartu atau tunjukkan QR, lalu ketik PIN di kasir.'], ['loket', 'Tunai', 'Isi saldo atau tarik tunai di loket Staf Keuangan.'], ['gaji', 'Gaji', 'Gaji yang disetujui Kabag langsung masuk ke saldo ini.']].map(function (t) { return '<div>' + ikon(t[0], 'k') + '<span><b>' + t[1] + '</b>' + t[2] + '</span></div>'; }).join('') + '</div>' +
        '</div>';
      ctx.el.addEventListener('click', function (e) {
        var a = e.target.closest('[data-dga]');
        if (a) { var k = a.dataset.dga; if (k === 'pindai') return window.Pindai ? Pindai.bayarKasir({ cek: 'dompet.cekKasir', bayar: 'dompet.bayarKasir', bayarToko: 'dompet.bayarToko', dompet: 'Dompet Guru', qrSendiri: /^SITARA-G1\./, saatTutup: function () { Router.muatUlang(); } }) : UI.toast('Pemindai belum termuat. Muat ulang halaman.', 'gagal');
        return k === 'pin' ? Dompet.pin(d.punyaPin) : k === 'kirim' ? Dompet.kirim(d) : k === 'topup' ? Dompet.topup(d) : Dompet.qr(d); }
        if (e.target.closest('#dgMata')) {
          var sbx = !dgSembunyi(); try { localStorage.setItem(DG_SEMBUNYI, sbx ? '1' : '0'); } catch (x) { }
          var b = $('#dgSaldo', ctx.el); b.textContent = sbx ? 'Rp ••••••' : rp(d.saldo); b.classList.toggle('samar', sbx);
          var mb = $('#dgMata', ctx.el); mb.setAttribute('aria-pressed', sbx); mb.setAttribute('aria-label', sbx ? 'Tampilkan saldo' : 'Sembunyikan saldo'); return;
        }
        var sr = e.target.closest('[data-saring]');
        if (sr) { saring = sr.dataset.saring; if (window.HST) { HST.dompet = HST.dompet || {}; HST.dompet.saring = saring; } $$('[data-saring]', ctx.el).forEach(function (x) { var on = x.dataset.saring === saring; x.classList.toggle('aktif', on); x.setAttribute('aria-selected', on); }); $('#dgRiwayat', ctx.el).innerHTML = dgRiwayat(d.mutasi, saring); return; }
        var l = e.target.closest('[data-lanjut]'); if (l) return Dompet.lanjut(l.dataset.lanjut);
      });
      var cb = null; try { cb = sessionStorage.getItem('sitara_cek_bayar'); sessionStorage.removeItem('sitara_cek_bayar'); } catch (x) { }
      if (cb) Dompet.tunggu(cb);
      if (d.online) Q('dompet.topupInfo', {}).then(function (z) {
        if (ctx.basi()) return;
        var tunda = z.rows.filter(function (r) { return r.status === 'pending'; });
        var box = $('#dpTunda', ctx.el); if (!box || !tunda.length) return;
        box.innerHTML = tunda.map(function (r) { return '<div class="alert tunggu mb">' + ikon('jam') + '<div><b>Isi saldo ' + rp(r.nominal) + ' belum dibayar</b><small style="display:block">' + esc(r.metode_label) + ' · berlaku sampai ' + tgl(r.kedaluwarsa, true) + '</small><div class="aksi mt"><button class="btn kecil" data-lanjut="' + esc(r.id) + '">Lanjutkan bayar</button><button class="btn kecil dua" data-batalon="' + esc(r.id) + '">Batalkan</button></div></div></div>'; }).join('');
        box.addEventListener('click', function (e) {
          var b = e.target.closest('[data-batalon]'); if (!b) return;
          UI.konfirmasi('Batalkan pembayaran?', 'Transaksi isi saldo ini dibatalkan. Anda bisa membuat yang baru.', 'Batalkan', true).then(function (y) { if (y) UI.tombolSibuk(b, T('dompet.topupBatal', { id: b.dataset.batalon }).then(function (r) { UI.toast(r.pesan || 'Dibatalkan.'); Router.muatUlang(); })).catch(UI.galat); });
        });
      }).catch(function () { });
    });
  }
});
