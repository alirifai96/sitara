/* Halaman: Data Santri (salinan Buku Induk) + Detail Santri. */
Router.daftar('santri', {
  judul: 'Data Santri', judulAnak: 'Detail Santri',
  muat: function (q) { return [['santri.list', {}]]; },
  render: function (ctx) { return ctx.arg[0] ? detailSantri(ctx, ctx.arg[0]) : daftarSantri(ctx); }
});

function daftarSantri(ctx) {
  return Q('santri.list', {}).then(function (data) {
    if (ctx.basi()) return;
    var st = ctx.st, unit = {}, kelas = {}, kamar = {};
    data.forEach(function (s) { unit[s.unit] = 1; kelas[s.kelas] = 1; if (s.kamar) kamar[s.kamar] = 1; });
    ctx.el.innerHTML = '<div class="kepala"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><h1>Data Santri</h1><span class="pil info">' + ikon('info', 'k') + ' Data dari Buku Induk — ubah di Buku Induk</span></div>' +
      '<div class="aksi">' + (Sesi.is('ADMIN') ? '<button class="btn dua" id="sinkBtn">' + ikon('segar', 'k') + ' Sinkron sekarang</button>' : '') + '</div></div>' +
      '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="sCari" placeholder="Cari nama, NIS, atau NISN…" value="' + esc(st.cari || '') + '"></div>' +
      '<select class="in" id="sUnit">' + UI.pilihan(Object.keys(unit).sort(), st.unit || '', 'Unit: Semua') + '</select>' +
      '<select class="in" id="sKelas">' + UI.pilihan(Object.keys(kelas).sort(), st.kelas || '', 'Kelas: Semua') + '</select>' +
      '<select class="in" id="sKamar">' + UI.pilihan(Object.keys(kamar).sort(), st.kamar || '', 'Kamar: Semua') + '</select>' +
      '<select class="in" id="sKat">' + UI.pilihan(['MUKIM', 'NONMUKIM'], st.kategori || '', 'Kategori: Semua') + '</select>' +
      '<select class="in" id="sTung">' + UI.pilihan([{ v: 'ya', l: 'Bertunggakan' }, { v: 'tidak', l: 'Lunas' }], st.tung || '', 'Tunggakan: Semua') + '</select></div><div id="tblSantri"></div></div>';
    var t = new Tabel({ el: $('#tblSantri', ctx.el), cari: ['nama', 'nis', 'nisn'], urut: 'nama', klik: function (s) { location.hash = '#/santri/' + s.id; }, kosong: 'Santri tidak ditemukan',
      kartu: function (s) { return UI.itemHp({ av: inisial(s.nama), judul: s.nama, pil: UI.pilKategori(s.kategori) + (s.ditahan ? ' <span class="pil gagal">Ditahan</span>' : ''), sub: [s.unit + (s.madin ? '+Madin' : ''), s.kelas, s.kamar].filter(Boolean).join(' · '), kanan: s.tunggakan ? rp(s.tunggakan) : rp(s.saldo), kananSub: s.tunggakan ? 'tunggakan' : 'saldo saku', warna: s.tunggakan ? '#B91C1C' : '', panah: true }); },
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
      ] });
    t.cari = st.cari || '';
    [['#sUnit', 'unit'], ['#sKelas', 'kelas'], ['#sKat', 'kategori']].forEach(function (x) { var s = $(x[0], ctx.el); t.saring[x[1]] = s.value; s.addEventListener('change', function () { st[x[1]] = s.value; }); t.pasangSaring(s, x[1]); });
    var km = $('#sKamar', ctx.el); t.saring.kamar = km.value; km.addEventListener('change', function () { st.kamar = km.value; }); t.pasangSaring(km, 'kamar');
    var tg = $('#sTung', ctx.el), fTung = function () { st.tung = tg.value; t.saring.tung = tg.value === 'ya' ? function (s) { return s.tunggakan > 0; } : tg.value === 'tidak' ? function (s) { return !s.tunggakan; } : ''; t.hal = 1; t.gambar(); };
    tg.addEventListener('change', fTung);
    var ci = $('#sCari', ctx.el); t.pasangCari(ci); ci.addEventListener('input', function () { st.cari = ci.value; });
    t.isi(data); if (st.tung) fTung();
    var sb = $('#sinkBtn', ctx.el);
    if (sb) sb.addEventListener('click', function () { UI.tombolSibuk(sb, T('sinkron.sekarang', {}).then(function (h) { UI.toast(h.pesan, h.ok ? 'ok' : 'gagal'); Router.muatUlang(); })).catch(UI.galat); });
  });
}

function detailSantri(ctx, id) {
  return Q('santri.detail', { id: id }).then(function (d) {
    if (ctx.basi()) return;
    var s = d.santri, tab = ctx.st.tab || 'tagihan';
    var grup = {}; d.tagihan.forEach(function (t) { (grup[t.unit] = grup[t.unit] || []).push(t); });
    var isiTab = {
      tagihan: function () {
        if (!d.tagihan.length) return UI.kosong('Belum ada tagihan', '', 'tagihan');
        return Object.keys(grup).map(function (u) {
          var g = grup[u], belum = g.reduce(function (a, t) { return a + (t.total - t.terbayar); }, 0);
          return '<div class="blok-unit"><div class="kep"><b>' + esc(u) + '</b><span style="color:var(--teks-2)">· ' + g.length + ' item tagihan</span><span style="margin-left:auto;color:var(--teks-2)">Subtotal belum lunas: <b style="color:var(--teks);font-size:16px">' + rp(belum) + '</b></span>' +
            (d.boleh.bayar && belum ? '<button class="btn kecil" data-bayar>' + ikon('pembayaran', 'k') + ' Bayar di loket</button>' : '') + '</div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Komponen</th><th>Periode</th><th class="n">Nominal</th><th class="n">Potongan</th><th class="n">Terbayar</th><th>Status</th></tr></thead><tbody>' +
            g.map(function (t) { return '<tr><td><b>' + esc(t.jenis) + '</b></td><td>' + esc(t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + '</td><td class="n">' + rp(t.nominal) + '</td><td class="n">' + (t.potongan ? rp(t.potongan) : '–') + '</td><td class="n">' + rp(t.terbayar) + '</td><td>' + UI.pilStatus(t.status) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
        }).join('');
      },
      uangsaku: function () {
        return '<div class="grid g3 mb"><div class="kartu kpi"><div class="lbl">Saldo uang saku</div><div class="nil">' + rp(d.saldo) + '</div></div><div class="kartu kpi"><div class="lbl">Belanja hari ini</div><div class="nil">' + rp(d.belanja_hari_ini) + '</div></div><div class="kartu kpi"><div class="lbl">Batas jajan harian</div><div class="nil">' + (s.batas_efektif ? rp(s.batas_efektif) : 'Tanpa batas') + '</div><div class="ket">' + (s.batas_jajan_wali ? 'Diatur wali' : s.batas_jajan_harian ? 'Diatur admin' : 'Bawaan pondok') + '</div></div></div>' +
          (d.boleh.bayar ? '<div class="mb"><button class="btn dua" data-topup>' + ikon('uangsaku', 'k') + ' Titip uang saku di loket</button></div>' : '') +
          (d.mutasi.length ? '<div class="kartu"><table class="t"><thead><tr><th>Waktu</th><th>Jenis</th><th class="n">Masuk</th><th class="n">Keluar</th><th class="n">Saldo</th><th>Ref</th></tr></thead><tbody>' + d.mutasi.map(function (m) { return '<tr><td>' + tgl(m.waktu, true) + '</td><td>' + esc(labelMutasi(m.jenis)) + '</td><td class="n" style="color:#166534">' + (m.masuk ? rp(m.masuk) : '–') + '</td><td class="n" style="color:#DC2626">' + (m.keluar ? rp(m.keluar) : '–') + '</td><td class="n"><b>' + rp(m.saldo) + '</b></td><td><span class="tbl">' + esc(m.ref) + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada mutasi', '', 'uangsaku'));
      },
      belanja: function () {
        return d.belanja.length ? '<div class="kartu"><table class="t"><thead><tr><th>Waktu</th><th>Unit usaha</th><th>Kategori</th><th>Cara</th><th class="n">Nominal</th><th>Status</th></tr></thead><tbody>' + d.belanja.map(function (b) { return '<tr><td>' + tgl(b.waktu, true) + '</td><td>' + esc(b.usaha) + '</td><td>' + esc(b.kategori) + '</td><td><span class="pil garis">' + esc(String(b.cara).toUpperCase()) + '</span>' + (b.mode === 'offline' ? ' <span class="pil tunggu">offline</span>' : '') + '</td><td class="n">' + rp(b.nominal) + '</td><td>' + UI.pilStatus(b.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada belanja', '', 'usaha');
      },
      kartu: function () {
        return '<div class="kartu p"><div style="display:flex;gap:20px;flex-wrap:wrap;align-items:center"><div><div style="color:var(--teks-2);font-size:13px">Kartu RFID aktif</div><div style="font-size:20px;font-weight:700" class="angka">' + esc(s.kartu || 'Belum ada') + '</div><div style="margin-top:6px">' + UI.pilStatus(s.status_kartu) + ' ' + (s.punya_pin ? '<span class="pil ok">PIN aktif</span>' : '<span class="pil tunggu">PIN belum diatur</span>') + '</div></div>' +
          '<div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap">' + (d.boleh.resetPin ? '<button class="btn dua" data-kartu>' + ikon('rfid', 'k') + ' ' + (s.kartu ? 'Ganti kartu' : 'Daftarkan kartu') + '</button>' + (s.kartu ? '<button class="btn bahaya" data-nonaktif>' + ikon('blokir', 'k') + ' Kartu hilang</button>' : '') : '') + '</div></div>' +
          '<div class="alert info mt">' + ikon('qr') + '<div>QR NISN untuk transaksi kasir berisi <b class="angka">' + esc(s.nisn || '—') + '</b>. Kasir tetap meminta PIN santri.</div></div></div>';
      }
    };
    var labelTab = { tagihan: 'Tagihan', uangsaku: 'Uang Saku', belanja: 'Belanja', kartu: 'Kartu & QR' };
    ctx.el.innerHTML = '<div class="kartu mb"><div class="profil"><div class="avatar besar">' + esc(inisial(s.nama)) + '</div><div style="flex:1;min-width:240px"><h2>' + esc(s.nama) + ' ' + UI.pilKategori(s.kategori) + (s.madin ? ' <span class="pil abu">Ikut MADIN</span>' : '') + (s.status !== 'aktif' ? ' ' + UI.pilStatus('nonaktif') : '') + '</h2>' +
      '<div class="meta">NIS ' + esc(s.nis) + ' · NISN ' + esc(s.nisn) + '</div><div class="chips"><span class="pil garis">' + esc(s.unit) + '</span><span class="pil garis">' + esc(s.kelas) + '</span>' + (s.kamar ? '<span class="pil garis">Kamar ' + esc(s.kamar) + '</span>' : '') + '</div></div>' +
      '<div style="text-align:right"><div style="color:var(--teks-2);font-size:13px">Wali Santri</div><b>' + esc(d.wali ? d.wali.nama : '-') + '</b>' + (d.wali && d.wali.no_wa ? '<div class="mt"><a class="btn dua kecil" target="_blank" rel="noopener" href="https://wa.me/' + esc(d.wali.no_wa) + '">' + ikon('pesan', 'k') + ' Hubungi WhatsApp</a></div>' : '') + '</div></div></div>' +
      '<div class="grid g-8-4"><div class="kartu"><div class="tab" style="padding:0 16px">' + Object.keys(labelTab).map(function (k) { return '<button data-tab="' + k + '" class="' + (tab === k ? 'aktif' : '') + '">' + labelTab[k] + '</button>'; }).join('') + '</div><div style="padding:18px">' + isiTab[tab]() + '</div></div>' +
      '<div class="kartu p" style="align-self:start"><h3>Pengaturan Lokal</h3><p style="color:var(--teks-2);font-size:13px;margin:4px 0 14px">Kolom khusus SITARA, tidak ditimpa sinkron Buku Induk.</p>' +
      '<div class="grid"><div class="f"><label>Kategori potongan</label><select class="in" id="lPot"' + (d.boleh.ubahLokal ? '' : ' disabled') + '>' + UI.pilihan([{ v: 'yatim', l: 'Yatim' }, { v: 'dhuafa', l: 'Dhuafa' }, { v: 'beasiswa', l: 'Beasiswa' }], s.kategori_potongan, 'Tidak ada') + '</select></div>' +
      '<div class="f"><label>Batas jajan harian (admin)</label><div class="rp-in"><input class="in" id="lBatas" inputmode="numeric" value="' + (s.batas_jajan_harian ? Number(s.batas_jajan_harian).toLocaleString('id-ID') : '') + '"' + (d.boleh.ubahLokal ? '' : ' disabled') + ' placeholder="Bawaan"></div><span class="bantu">Batas dari wali (bila ada) lebih diutamakan.</span></div>' +
      (d.boleh.ubahLokal ? '<button class="btn" id="lSimpan">' + ikon('simpan', 'k') + ' Simpan</button>' : '') +
      (d.boleh.resetPin ? '<button class="btn dua" id="lPin">' + ikon('segar', 'k') + ' Reset PIN Santri</button>' : '') + '</div>' +
      '<div class="sd-lain"><div><small>Tabungan</small><b>' + rp(d.tabungan || 0) + '</b></div><div><small>Akun portal wali</small><b>' + esc({ belum: 'Belum dibuat', sementara: 'Belum masuk', aktif: 'Aktif', kedaluwarsa: 'Sandi kedaluwarsa', terkunci: 'Terkunci', nonaktif: 'Nonaktif' }[d.akun_wali] || '—') + '</b></div>' +
        '<div class="sd-disp"><small>Surat bebas administrasi</small>' + (d.dispensasi ? '<b>Dispensasi s.d. ' + tgl(d.dispensasi.sampai) + '</b><span>' + esc(d.dispensasi.keterangan) + '</span>' : d.tunggakan ? '<b>Belum bisa terbit</b><span>Tunggakan ' + rp(d.tunggakan) + '</span>' : '<b>Bisa diterbitkan wali</b>') +
        (d.boleh.dispensasi ? (d.dispensasi ? '<button class="btn hantu kecil" id="dsCabut">Cabut dispensasi</button>' : d.tunggakan ? '<button class="btn dua kecil" id="dsBeri">' + ikon('centang', 'k') + ' Beri dispensasi</button>' : '') : '') + '</div></div></div></div>';
    UI.rpInput($('#lBatas', ctx.el));
    ctx.el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]'); if (t) { ctx.st.tab = t.dataset.tab; Router.tampilkan({ diam: true }); return; }
      if (e.target.closest('[data-bayar]')) Loket.buka(s.id);
      if (e.target.closest('[data-topup]')) Loket.buka(s.id, true);
      if (e.target.closest('#dsCabut')) return UI.konfirmasi('Cabut dispensasi', 'Wali tidak bisa menerbitkan surat bebas sampai tagihan lunas.', 'Cabut', true).then(function (y) { if (y) T('dispensasi.cabut', { id_orang: s.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
      if (e.target.closest('#dsBeri')) return UI.modal({ judul: 'Dispensasi surat bebas', sub: s.nama, ok: 'Beri dispensasi',
        isi: '<p class="bantu">Wali boleh menerbitkan surat bebas administrasi walau masih ada tunggakan ' + rp(d.tunggakan) + '.</p><div class="f"><label>Alasan <span class="wajib">*</span></label><input class="in" name="keterangan" placeholder="mis. Diangsur sampai Februari"></div><div class="f"><label>Berlaku (hari)</label><input class="in" name="hari" inputmode="numeric" value="30"></div>',
        saatOk: function (el) { var f = UI.form(el); if (!String(f.keterangan).trim()) { UI.toast('Isi alasan dispensasi.', 'tunggu'); return false; } return T('dispensasi.simpan', { id_orang: s.id, keterangan: f.keterangan, hari: angka(f.hari) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
      if (e.target.closest('[data-kartu]')) daftarKartu(s);
      if (e.target.closest('[data-nonaktif]')) UI.konfirmasi('Kartu hilang', 'Nonaktifkan kartu ' + esc(s.kartu) + ' milik ' + esc(s.nama) + '? Kartu langsung ditolak di kasir dan pos.', 'Nonaktifkan', true).then(function (y) { if (y) T('kartu.nonaktif', { id_orang: s.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
    });
    var sim = $('#lSimpan', ctx.el); if (sim) sim.addEventListener('click', function () { UI.tombolSibuk(sim, T('santri.setLokal', { id: s.id, kategori_potongan: $('#lPot', ctx.el).value, batas_jajan_harian: angka($('#lBatas', ctx.el).value) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat); });
    var pin = $('#lPin', ctx.el); if (pin) pin.addEventListener('click', function () {
      UI.konfirmasi('Reset PIN', 'Buat PIN 6 digit baru untuk ' + esc(s.nama) + '? PIN lama langsung tidak berlaku.', 'Buat PIN baru').then(function (y) {
        if (y) T('santri.resetPin', { id: s.id }).then(function (r) { UI.modal({ judul: 'PIN Baru', isi: '<p>Serahkan PIN ini ke santri/wali. PIN tidak ditampilkan lagi.</p><div style="font-size:44px;font-weight:800;letter-spacing:.3em;text-align:center;color:var(--hijau)" class="angka">' + esc(r.pin) + '</div>', kaki: '<button class="btn" data-tutup>Sudah dicatat</button>' }); Router.muatUlang(); }).catch(UI.galat);
      });
    });
  });
}
function labelMutasi(j) { return { topup_tunai: 'Top up tunai', topup_online: 'Top up online', belanja: 'Belanja', batal_belanja: 'Pembatalan belanja', saldo_awal: 'Saldo awal', tarik_tunai: 'Tarik tunai', bayar_tagihan: 'Bayar tagihan dari saldo' }[j] || j; }
function daftarKartu(s) {
  UI.modal({ judul: s.kartu ? 'Ganti Kartu RFID' : 'Daftarkan Kartu RFID', sub: s.nama, ok: 'Simpan Kartu',
    isi: '<div style="text-align:center;padding:10px 0"><div style="width:110px;height:110px;border-radius:50%;background:var(--hijau-muda);color:var(--hijau);display:grid;place-items:center;margin:0 auto 12px">' + ikon('rfid', 'b') + '</div><b>Tempelkan kartu baru ke pembaca</b><p style="color:var(--teks-2)">Pembaca RFID USB mengetik UID otomatis ke kotak di bawah.</p></div>' +
      '<div class="f"><label>UID kartu</label><input class="in" id="uid" autocomplete="off" style="font-size:20px;text-align:center;letter-spacing:.08em"></div>' + (s.kartu ? '<div class="alert info">' + ikon('info') + '<div>Saldo, PIN, dan batas jajan tetap. Kartu lama otomatis tidak berlaku.</div></div>' : ''),
    siap: function (el) { $('#uid', el).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('[data-ok]', el).click(); } }); },
    saatOk: function (el) { var u = $('#uid', el).value.trim(); if (!u) { UI.toast('Tempelkan kartu dulu.', 'tunggu'); return false; } return T('kartu.daftar', { id_orang: s.id, uid: u }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
