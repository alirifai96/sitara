/* SITARA — integrasi.js: halaman "Notifikasi & Integrasi" (F18, F20, F21, F30).
 * Admin: WhatsApp (token, saklar per jenis, template, antrean) + Integrasi (ADAYA, Kedisiplinan, kunci API SITARA).
 * Kabag: hanya tab Integrasi (status & tombol kirim), tanpa URL/kunci.
 */
var PIL_ANTRE = { antre: ['tunggu', 'Antre'], terkirim: ['ok', 'Terkirim'], gagal: ['gagal', 'Gagal'], batal: ['abu', 'Dibatalkan'], kedaluwarsa: ['abu', 'Kedaluwarsa'] };
function pilAntre(s) { var x = PIL_ANTRE[s] || ['abu', s]; return '<span class="pil ' + x[0] + '">' + x[1] + '</span>'; }
function waMe(no, isi) { var n = String(no || '').replace(/\D/g, '').replace(/^0/, '62'); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(isi || ''); }

Router.daftar('notifikasi', {
  judul: 'Notifikasi & Integrasi',
  render: function (ctx) {
    var admin = Sesi.is('ADMIN'), st = ctx.st; st.tab = admin ? (st.tab || 'wa') : 'integrasi';
    var muat = st.tab === 'wa' ? Q('notif.status', {}) : Q('integrasi.status', {});
    return muat.then(function (d) {
      if (ctx.basi()) return;
      var tab = admin ? '<div class="tab mb"><button data-tab="wa" class="' + (st.tab === 'wa' ? 'aktif' : '') + '">WhatsApp</button><button data-tab="integrasi" class="' + (st.tab === 'integrasi' ? 'aktif' : '') + '">Integrasi aplikasi</button></div>' : '';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Notifikasi & Integrasi</h1><p>' + (admin ? 'Pesan WhatsApp ke wali dan pengiriman data ke ADAYA serta Sistem Kedisiplinan.' : 'Status pengiriman data ke ADAYA dan Sistem Kedisiplinan.') + '</p></div></div>' + tab + '<div id="ntIsi"></div>';
      var el = $('#ntIsi', ctx.el);
      if (st.tab === 'wa') halWa(el, d, st); else halIntegrasi(el, d, admin);
      ctx.el.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t && t.closest('.tab')) { st.tab = t.dataset.tab; Router.tampilkan({ diam: true }); } });
    });
  }
});

function halWa(el, d, st) {
  var h = d.hitung, siap = d.token.ada && d.aktif;
  el.innerHTML = '<div class="grid g4 mb">' + kpiKartu('Status', siap ? 'Aktif' : 'Nonaktif', siap ? (d.jam_tenang ? 'Jam tenang: dikirim mulai 06.00' : 'Dikirim bertahap tiap menit') : (!d.token.ada ? 'Token Fonnte belum diisi' : 'Saklar utama mati'), 'pesan', siap ? '' : 'emas') +
      kpiKartu('Dalam antrean', h.antre, 'Maks 15 pesan per menit', 'jam', 'biru') + kpiKartu('Terkirim hari ini', h.terkirim_hari, '', 'centang') + kpiKartu('Gagal', h.gagal, h.gagal ? '<span class="pil gagal">Perlu dicek</span>' : 'Tidak ada', 'peringatan', 'merah') + '</div>' +
    '<div class="grid g-5-7 mb nt-atas">' +
      '<div class="kartu p"><h3>WA gateway (Fonnte)</h3><p class="sub">Token dari dashboard fonnte.com → Device → Token. Disimpan di Script Properties dan hanya tampil tersamar.</p>' +
        '<div class="f"><label for="ntTok">Token ' + (d.token.ada ? '<span class="pil ok">Terisi</span>' : '<span class="pil tunggu">Belum diisi</span>') + '</label><div class="baris-aksi"><input class="in" id="ntTok" type="password" autocomplete="off" placeholder="' + esc(d.token.samar || 'Tempel token') + '" style="flex:1;min-width:0"><button class="btn" id="ntTokSimpan">Simpan</button></div></div>' +
        '<div class="f"><label for="ntUji">Kirim pesan uji</label><div class="baris-aksi"><input class="in" id="ntUji" inputmode="tel" placeholder="08xxxxxxxxxx" style="flex:1;min-width:0"><button class="btn dua" id="ntUjiB"' + (d.token.ada ? '' : ' disabled') + '>Kirim uji</button></div></div>' +
        '<label class="nt-saklar"><input type="checkbox" id="ntAktif"' + (d.aktif ? ' checked' : '') + '><span><b>Kirim notifikasi WhatsApp</b><small>Mati = tidak ada pesan yang diantrekan.</small></span></label></div>' +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Jenis pesan & template</h3><small>Penanda: {wali} {santri} {nominal} {no} {tempo} {rincian} {saldo} {tanggal} {keputusan} {catatan} {jam} {jenis} {kembali} {lembaga} {portal}</small></div></div>' +
        '<div class="nt-jenis">' + d.jenis.map(function (j) {
          return '<details class="nt-j"><summary><label class="nt-cek" onclick="event.stopPropagation()"><input type="checkbox" data-j="' + j.id + '"' + (j.aktif ? ' checked' : '') + '></label><b>' + esc(j.label) + '</b>' + (j.tpl !== j.bawaan ? ' <span class="pil garis">diubah</span>' : '') + ikon('bawah', 'k') + '</summary>' +
            '<textarea class="in" rows="3" data-tpl="' + j.id + '" maxlength="900">' + esc(j.tpl) + '</textarea><button class="btn hantu kecil" type="button" data-bawaan="' + j.id + '" data-isi="' + esc(j.bawaan) + '">Kembalikan bawaan</button></details>';
        }).join('') + '</div><div style="padding:4px 16px 16px"><button class="btn" id="ntSimpan">' + ikon('simpan', 'k') + ' Simpan pengaturan</button></div></div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Antrean pesan</h3><small>300 pesan terakhir. Satu kejadian dikirim sekali; gagal dicoba ulang maks 3 kali.</small></div><div class="kanan">' + (h.gagal ? '<button class="btn dua kecil" id="ntUlangSemua">Ulang semua yang gagal</button>' : '') + '<button class="btn kecil" id="ntKirim">' + ikon('kirim', 'k') + ' Kirim sekarang</button></div></div>' +
      '<div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="ntCari" placeholder="Cari santri, nomor, isi…"></div><select class="in" id="ntSt">' + UI.pilihan(Object.keys(PIL_ANTRE).map(function (k) { return { v: k, l: PIL_ANTRE[k][1] }; }), '', 'Semua status') + '</select></div><div id="ntTbl"></div></div>';
  var t = new Tabel({ el: $('#ntTbl', el), cari: ['santri', 'no_wa', 'isi', 'label'], kosong: 'Belum ada pesan',
    kartu: function (r) { return UI.itemHp({ ikon: 'pesan', ikonWarna: r.status === 'gagal' ? 'merah' : r.status === 'antre' ? 'emas' : '', judul: r.santri || r.no_wa, pil: pilAntre(r.status), sub: r.label + ' · ' + tgl(r.waktu, true), subHtml: '<div class="sb nt-isi">' + esc(r.isi) + '</div>' + (r.galat ? '<div class="sb" style="color:#B91C1C">' + esc(r.galat) + '</div>' : '') + aksiPesan(r) }); },
    kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Jenis', isi: function (r) { return esc(r.label); } }, { judul: 'Santri / nomor', isi: function (r) { return '<b>' + esc(r.santri) + '</b><div class="sub">' + esc(r.no_wa) + '</div>'; } },
      { judul: 'Isi pesan', isi: function (r) { return '<div class="nt-isi">' + esc(r.isi) + '</div>' + (r.galat ? '<div class="sub" style="color:#B91C1C">' + esc(r.galat) + ' (' + r.percobaan + '×)</div>' : ''); } },
      { judul: 'Status', isi: function (r) { return pilAntre(r.status); } }, { judul: '', isi: aksiPesan }] });
  t.pasangCari($('#ntCari', el)); t.pasangSaring($('#ntSt', el), 'status'); t.isi(d.antrean);
  function aksiPesan(r) { return r.status === 'gagal' || r.status === 'antre' ? '<div class="baris-aksi nt-aksi">' + (r.status === 'gagal' ? '<button class="btn dua kecil" data-ulang="' + esc(r.id) + '">Ulang</button>' : '<button class="btn hantu kecil" data-batal="' + esc(r.id) + '">Batal</button>') + '<a class="btn hantu kecil" target="_blank" rel="noopener" href="' + esc(waMe(r.no_wa, r.isi)) + '">wa.me</a></div>' : ''; }
  var segar = function (r) { if (r && r.pesan) UI.toast(r.pesan); Router.muatUlang(); };
  el.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'ntTokSimpan') { var v = $('#ntTok', el).value.trim(); if (!v) return UI.toast('Tempel token dulu.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v }).then(segar)).catch(UI.galat); }
    if (b.id === 'ntUjiB') return UI.tombolSibuk(b, T('notif.uji', { no_wa: $('#ntUji', el).value }).then(function (r) { UI.toast(r.pesan); })).catch(UI.galat);
    if (b.id === 'ntSimpan') {
      var tpl = {}; $$('[data-tpl]', el).forEach(function (x) { tpl[x.dataset.tpl] = x.value; });
      return UI.tombolSibuk(b, T('notif.simpan', { aktif: $('#ntAktif', el).checked, jenis_aktif: $$('[data-j]:checked', el).map(function (x) { return x.dataset.j; }), tpl: tpl }).then(segar)).catch(UI.galat);
    }
    if (b.dataset.bawaan) { $('[data-tpl="' + b.dataset.bawaan + '"]', el).value = b.dataset.isi; return; }
    if (b.id === 'ntKirim') return UI.tombolSibuk(b, T('notif.kirimSekarang', {}).then(segar)).catch(UI.galat);
    if (b.id === 'ntUlangSemua') return UI.tombolSibuk(b, T('notif.ulang', { semua: true }).then(segar)).catch(UI.galat);
    if (b.dataset.ulang) return UI.tombolSibuk(b, T('notif.ulang', { id: b.dataset.ulang }).then(segar)).catch(UI.galat);
    if (b.dataset.batal) return UI.tombolSibuk(b, T('notif.batal', { id: b.dataset.batal }).then(segar)).catch(UI.galat);
  });
}

function halIntegrasi(el, d, admin) {
  var kartu = function (id, judul, sub, x, isiKiri) {
    return '<div class="kartu p ig-kartu"><div class="ig-kepala"><span class="ikon-hp ' + (x.tersambung ? '' : 'emas') + '">' + ikon(id === 'adaya' ? 'bank' : 'masjid') + '</span><div><h3>' + judul + '</h3><small>' + sub + '</small></div>' + (x.tersambung ? '<span class="pil ok">Tersambung</span>' : '<span class="pil tunggu">Belum disambungkan</span>') + '</div>' +
      '<div class="ig-angka">' + isiKiri + '<div><small>Terakhir berhasil</small><b>' + (x.terakhir ? tgl(x.terakhir, true) : '—') + '</b></div><div><small>Gagal</small><b class="' + (x.gagal ? 'merah' : '') + '">' + x.gagal + '</b></div></div>' +
      (admin ? '<details class="ig-set"' + (x.tersambung ? '' : ' open') + '><summary>Sambungan (URL & kunci API)</summary>' +
        '<div class="f"><label>URL /exec Web App</label><div class="baris-aksi"><input class="in" data-rh="' + id.toUpperCase() + '_API_URL" placeholder="' + esc(x.url || 'https://script.google.com/macros/s/…/exec') + '" style="flex:1;min-width:0"><button class="btn dua" data-simpan="' + id.toUpperCase() + '_API_URL">Simpan</button></div></div>' +
        '<div class="f"><label>Kunci API (sama dengan yang diisi di aplikasi tujuan)</label><div class="baris-aksi"><input class="in" type="password" autocomplete="off" data-rh="' + id.toUpperCase() + '_API_KEY" placeholder="' + esc(x.kunci || 'Belum diisi') + '" style="flex:1;min-width:0"><button class="btn dua" data-simpan="' + id.toUpperCase() + '_API_KEY">Simpan</button></div></div></details>' : '') +
      '<button class="btn ' + (x.tersambung ? '' : 'dua') + '" data-kirim="' + id.toUpperCase() + '"' + (x.tersambung ? '' : ' disabled') + '>' + ikon('kirim', 'k') + ' Kirim sekarang</button></div>';
  };
  el.innerHTML = '<div class="grid g2 mb ig-grid">' +
    kartu('adaya', 'ADAYA', 'Baris Buku Kas + rekap penerimaan harian per unit. Otomatis tiap malam 23.00.', d.adaya, '<div><small>Baris kas belum terkirim</small><b>' + d.adaya.belum + '</b></div>') +
    kartu('kedisiplinan', 'Sistem Kedisiplinan', 'Terlambat kembali & alpa absensi. Otomatis begitu ada data (coba ulang maks 3 kali).', d.kedisiplinan, '<div><small>Menunggu dikirim</small><b>' + d.kedisiplinan.antre + '</b></div>') + '</div>' +
    (admin ? '<div class="kartu p mb"><div class="ig-kepala"><span class="ikon-hp biru">' + ikon('gembok') + '</span><div><h3>Kunci API SITARA</h3><small>Dipakai Buku Induk dan aplikasi raport untuk mengecek status lunas santri (aksi <code>api.ceklunas</code>).</small></div>' + (d.api.ada ? '<span class="pil ok">Ada</span>' : '<span class="pil tunggu">Belum ada</span>') + '</div>' +
      '<div class="baris-aksi"><span class="angka ig-kunci">' + esc(d.api.kunci || '—') + '</span><button class="btn dua" id="igKunci">Buat kunci baru</button></div></div>' : '') +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Riwayat pengiriman</h3><small>200 catatan terakhir</small></div>' + (admin && d.kedisiplinan.gagal ? '<div class="kanan"><button class="btn dua kecil" id="igUlang">Ulang Kedisiplinan yang gagal</button></div>' : '') + '</div><div id="igTbl"></div></div>';
  var t = new Tabel({ el: $('#igTbl', el), cari: ['santri', 'ref', 'jenis'], kosong: 'Belum ada pengiriman',
    kartu: function (r) { return UI.itemHp({ ikon: r.tujuan === 'ADAYA' ? 'bank' : 'masjid', ikonWarna: r.status === 'gagal' ? 'merah' : '', judul: (r.tujuan === 'ADAYA' ? 'ADAYA · ' : 'Kedisiplinan · ') + (r.santri || r.ref), pil: pilAntre(r.status), sub: r.jenis + ' · ' + tgl(r.waktu, true), subHtml: r.galat ? '<div class="sb" style="color:#B91C1C">' + esc(r.galat) + '</div>' : '' }); },
    kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Tujuan', isi: function (r) { return r.tujuan === 'ADAYA' ? 'ADAYA' : 'Kedisiplinan'; } }, { judul: 'Jenis', isi: function (r) { return esc(r.jenis); } },
      { judul: 'Data', isi: function (r) { return esc(r.santri || r.ref); } }, { judul: 'Status', isi: function (r) { return pilAntre(r.status) + (r.galat ? '<div class="sub" style="color:#B91C1C">' + esc(r.galat) + '</div>' : ''); } }] });
  t.isi(d.log);
  el.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var segar = function (r) { UI.toast(r.pesan, r.ok === false ? 'gagal' : 'ok'); Router.muatUlang(); };
    if (b.dataset.simpan) { var i = $('[data-rh="' + b.dataset.simpan + '"]', el), v = i.value.trim(); if (!v) return UI.toast('Isi dulu kolomnya.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: b.dataset.simpan, nilai: v }).then(function (r) { i.value = ''; segar(r); })).catch(UI.galat); }
    if (b.dataset.kirim) return UI.tombolSibuk(b, T('integrasi.kirim', { tujuan: b.dataset.kirim }).then(segar)).catch(UI.galat);
    if (b.id === 'igUlang') return UI.tombolSibuk(b, T('integrasi.ulang', { semua: true }).then(segar)).catch(UI.galat);
    if (b.id === 'igKunci') return UI.konfirmasi('Buat kunci API baru', 'Kunci lama langsung tidak berlaku. Buku Induk dan aplikasi raport harus diisi kunci baru.', 'Buat kunci baru', true).then(function (y) {
      if (!y) return;
      T('integrasi.kunciApi', {}).then(function (r) {
        UI.modal({ judul: 'Kunci API SITARA baru', kaki: '<button class="btn" data-tutup>Sudah saya salin</button>', isi: '<div class="alert tunggu">' + ikon('peringatan') + '<div>Salin sekarang. Kunci ini <b>hanya ditampilkan sekali</b>.</div></div><div class="ig-baru angka">' + esc(r.kunci) + '</div><button class="btn dua penuh" id="igSalin">Salin kunci</button>',
          siap: function (m) { $('#igSalin', m).addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(r.kunci).then(function () { UI.toast('Kunci disalin.'); }); }); }, saatTutup: function () { Router.muatUlang(); } });
      }).catch(UI.galat);
    });
  });
}
