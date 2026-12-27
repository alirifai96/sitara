/* SITARA — integrasi.js: halaman "Notifikasi & Integrasi" (F18, F20, F21, F30).
 * Admin: WhatsApp (token, saklar per jenis, template, antrean) + Integrasi (SIDAYA, Kedisiplinan, kunci API SITARA).
 * Kabag & Bendahara: hanya tab Integrasi (status, kirim, cek kecocokan SIDAYA), tanpa URL/kunci.
 */
var PIL_ANTRE = { antre: ['tunggu', 'Antre'], terkirim: ['ok', 'Terkirim'], gagal: ['gagal', 'Gagal'], batal: ['abu', 'Dibatalkan'], kedaluwarsa: ['abu', 'Kedaluwarsa'], manual: ['ok', 'Dikirim manual'], latihan: ['emas', 'Latihan (tidak dikirim)'] };
function pilAntre(s) { var x = PIL_ANTRE[s] || ['abu', s]; return '<span class="pil ' + x[0] + '">' + x[1] + '</span>'; }
function waMe(no, isi) { var n = String(no || '').replace(/\D/g, '').replace(/^0/, '62'); return 'https://wa.me/' + n + '?text=' + encodeURIComponent(isi || ''); }

Router.daftar('notifikasi', {
  judul: 'Notifikasi & Integrasi',
  muat: function () { return [[Sesi.is('ADMIN') ? 'notif.status' : 'integrasi.status', {}]]; },   // v2.0.22
  render: function (ctx) {
    var admin = Sesi.is('ADMIN'), st = ctx.st; st.tab = admin ? (st.tab || 'wa') : 'integrasi';
    var muat = st.tab === 'wa' ? Q('notif.status', {}) : Q('integrasi.status', {});
    return muat.then(function (d) {
      if (ctx.basi()) return;
      var tab = admin ? '<div class="tab mb"><button data-tab="wa" class="' + (st.tab === 'wa' ? 'aktif' : '') + '">WhatsApp</button><button data-tab="integrasi" class="' + (st.tab === 'integrasi' ? 'aktif' : '') + '">Integrasi aplikasi</button></div>' : '';
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Notifikasi & Integrasi</h1><p>' + (admin ? 'Pesan WhatsApp ke wali dan pengiriman data ke SIDAYA serta Sistem Kedisiplinan.' : 'Status pengiriman data ke SIDAYA dan Sistem Kedisiplinan.') + '</p></div></div>' + tab + '<div id="ntIsi"></div>';
      var el = $('#ntIsi', ctx.el);
      if (st.tab === 'wa') halWa(el, d, st); else halIntegrasi(el, d, admin);
      ctx.el.addEventListener('click', function (e) { var t = e.target.closest('[data-tab]'); if (t && t.closest('.tab')) { st.tab = t.dataset.tab; Router.tampilkan({ diam: true }); } });
    });
  }
});

function kartuManual(m) {
  if (!m.length) return '<div class="alert ok mb">' + ikon('centang') + '<div><b>Kirim manual:</b> tidak ada pesan yang menunggu. Pesan baru (tagihan terbit, pengingat tanggal penagihan, dll.) akan muncul di sini.</div></div>';
  var r = m[0];
  return '<div class="kartu p mb nm-kartu"><div class="nm-kepala"><div><span class="pil tunggu">Kirim manual · 1 dari ' + m.length + '</span><h3>' + esc(r.santri || r.no_wa) + '</h3><small>' + esc(r.label) + ' · ' + esc(r.no_wa) + ' · ' + tgl(r.waktu, true) + '</small></div></div>' +
    '<div class="nm-isi">' + esc(r.isi) + '</div>' +
    '<div class="baris-aksi nm-aksi"><a class="btn" target="_blank" rel="noopener" data-manual="' + esc(r.id) + '" href="' + esc(waMe(r.no_wa, r.isi)) + '">' + ikon('pesan', 'k') + ' Buka WhatsApp & tandai terkirim</a>' +
    '<button class="btn hantu" id="nmLewat" data-id="' + esc(r.id) + '">Lewati</button></div>' +
    '<p class="sub nm-cat">WhatsApp terbuka dengan pesan siap kirim, tinggal tekan <b>Kirim</b>. Kembali ke halaman ini untuk pesan berikutnya.</p></div>';
}
function halWa(el, d, st) {
  var baru = !!d.tunggakan;                                                    // backend ≥ v2.0.8 (pengingat tagihan & kirim manual)
  d.tunggakan = d.tunggakan || { santri: 0, total: 0, tanpa_wa: 0 }; d.tgl_tagih = d.tgl_tagih || 20;
  var h = d.hitung, manual = baru && d.aktif && !d.token.ada, siap = baru && d.aktif, m = d.manual || [];
  el.innerHTML = (baru ? '' : '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Backend belum diperbarui.</b> Pengingat tagihan dan kirim manual butuh <code>Integrasi.gs</code>, <code>Keuangan.gs</code>, <code>Admin.gs</code>, dan <code>Kode.gs</code> terbaru. Tempel di Apps Script, lalu Deploy → Kelola deployment → <b>Versi baru</b>.</div></div>') + (manual ? kartuManual(m) : '') + '<div class="grid g4 mb">' + kpiKartu('Status', !d.aktif ? 'Nonaktif' : manual ? 'Manual' : 'Otomatis', !d.aktif ? 'Saklar utama mati' : manual ? 'Tanpa WA gateway: dikirim dari WhatsApp Anda' : (d.jam_tenang ? 'Jam tenang: dikirim mulai 06.00' : 'Dikirim bertahap tiap menit'), 'pesan', d.aktif ? '' : 'emas') +
      kpiKartu(manual ? 'Menunggu dikirim' : 'Dalam antrean', manual ? m.length : h.antre, manual ? 'Kirim satu per satu di atas' : 'Maks 15 pesan per menit', 'jam', 'biru') + kpiKartu('Terkirim hari ini', h.terkirim_hari, '', 'centang') + kpiKartu('Gagal', h.gagal, h.gagal ? '<span class="pil gagal">Perlu dicek</span>' : 'Tidak ada', 'peringatan', 'merah') + '</div>' +
    '<div class="grid g-5-7 mb nt-atas">' +
      '<div class="kartu p"><h3>WA gateway (Fonnte)</h3><p class="sub">Token dari dashboard fonnte.com → Device → Token. Disimpan di Script Properties dan hanya tampil tersamar.</p>' +
        '<div class="f"><label for="ntTok">Token ' + (d.token.ada ? '<span class="pil ok">Terisi</span>' : '<span class="pil tunggu">Belum diisi</span>') + '</label><div class="baris-aksi"><input class="in" id="ntTok" type="password" autocomplete="off" placeholder="' + esc(d.token.samar || 'Tempel token') + '" style="flex:1;min-width:0"><button class="btn" id="ntTokSimpan">Simpan</button></div></div>' +
        '<div class="f"><label for="ntUji">Kirim pesan uji</label><div class="baris-aksi"><input class="in" id="ntUji" inputmode="tel" placeholder="08xxxxxxxxxx" style="flex:1;min-width:0"><button class="btn dua" id="ntUjiB"' + (d.token.ada ? '' : ' disabled') + '>Kirim uji</button></div></div>' +
        '<label class="nt-saklar"><input type="checkbox" id="ntAktif"' + (d.aktif ? ' checked' : '') + '><span><b>Kirim notifikasi WhatsApp</b><small>Mati = tidak ada pesan yang diantrekan.' + (d.token.ada ? '' : ' Tanpa token, pesan diantrekan lalu Anda kirim manual lewat WhatsApp sendiri.') + '</small></span></label></div>' +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Jenis pesan & template</h3><small>Penanda: {wali} {santri} {nominal} {no} {tempo} {rincian} {saldo} {tanggal} {keputusan} {catatan} {jam} {jenis} {kembali} {lembaga} {portal}</small></div></div>' +
        '<div class="nt-jenis">' + d.jenis.map(function (j) {
          return '<details class="nt-j"><summary>' + (j.id === 'tagihan_santri' ? '<span class="nt-cek" title="Dikirim manual dari halaman santri">' + ikon('pesan', 'k') + '</span>' : '<label class="nt-cek" onclick="event.stopPropagation()"><input type="checkbox" data-j="' + j.id + '"' + (j.aktif ? ' checked' : '') + '></label>') + '<b>' + esc(j.label) + '</b>' + (j.tpl !== j.bawaan ? ' <span class="pil garis">diubah</span>' : '') + ikon('bawah', 'k') + '</summary>' +
            '<textarea class="in" rows="3" data-tpl="' + j.id + '" maxlength="900">' + esc(j.tpl) + '</textarea><button class="btn hantu kecil" type="button" data-bawaan="' + j.id + '" data-isi="' + esc(j.bawaan) + '">Kembalikan bawaan</button></details>';
        }).join('') + '</div><div style="padding:4px 16px 16px"><button class="btn" id="ntSimpan">' + ikon('simpan', 'k') + ' Simpan pengaturan</button></div></div></div>' +
    '<div class="kartu p mb nt-tagih"><div class="nt-tagih-isi"><div><h3>Pengingat tagihan ke wali</h3>' +
        '<p class="sub"><b>Saat tagihan terbit</b>: wali otomatis menerima rincian tagihan (jenis "Tagihan baru terbit"). ' +
        '<b>Setiap tanggal ' + d.tgl_tagih + ' pukul 07.00</b>: wali yang masih punya tagihan jatuh tempo belum lunas menerima satu pesan berisi rincian & totalnya (jenis "Tagihan belum dibayar"). Santri berdispensasi dilewati; tiap santri sekali per bulan.</p>' +
        '<p class="sub">Bila dikirim hari ini: <b>' + d.tunggakan.santri + ' santri</b> · ' + rp(d.tunggakan.total) + (d.tunggakan.tanpa_wa ? ' · <span style="color:#B45309">' + d.tunggakan.tanpa_wa + ' santri tanpa nomor wali</span>' : '') + '</p></div></div>' +
      '<div class="nt-tagih-aksi"><div class="f"><label for="ntTgl">Tanggal penagihan</label><input class="in" id="ntTgl" type="number" min="1" max="31" value="' + d.tgl_tagih + '"></div>' +
        '<button class="btn dua" id="ntTagih"' + (siap && d.tunggakan.santri ? '' : ' disabled') + '>' + ikon('kirim', 'k') + ' Kirim pengingat sekarang</button></div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Antrean pesan</h3><small>300 pesan terakhir. Satu kejadian dikirim sekali; gagal dicoba ulang maks 3 kali.</small></div><div class="kanan">' + (h.gagal ? '<button class="btn dua kecil" id="ntUlangSemua">Ulang semua yang gagal</button>' : '') + (d.token.ada ? '<button class="btn kecil" id="ntKirim">' + ikon('kirim', 'k') + ' Kirim sekarang</button>' : '') + '</div></div>' +
      '<div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="ntCari" placeholder="Cari santri, nomor, isi…"></div><select class="in" id="ntSt">' + UI.pilihan(Object.keys(PIL_ANTRE).map(function (k) { return { v: k, l: PIL_ANTRE[k][1] }; }), '', 'Semua status') + '</select></div><div id="ntTbl"></div></div>';
  var t = new Tabel({ el: $('#ntTbl', el), cari: ['santri', 'no_wa', 'isi', 'label'], kosong: 'Belum ada pesan',
    kartu: function (r) { return UI.itemHp({ ikon: 'pesan', ikonWarna: r.status === 'gagal' ? 'merah' : r.status === 'antre' ? 'emas' : '', judul: r.santri || r.no_wa, pil: pilAntre(r.status), sub: r.label + ' · ' + tgl(r.waktu, true), subHtml: '<div class="sb nt-isi">' + esc(r.isi) + '</div>' + (r.galat ? '<div class="sb" style="color:#B91C1C">' + esc(r.galat) + '</div>' : '') + aksiPesan(r) }); },
    kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Jenis', isi: function (r) { return esc(r.label); } }, { judul: 'Santri / nomor', isi: function (r) { return '<b>' + esc(r.santri) + '</b><div class="sub">' + esc(r.no_wa) + '</div>'; } },
      { judul: 'Isi pesan', isi: function (r) { return '<div class="nt-isi">' + esc(r.isi) + '</div>' + (r.galat ? '<div class="sub" style="color:#B91C1C">' + esc(r.galat) + ' (' + r.percobaan + '×)</div>' : ''); } },
      { judul: 'Status', isi: function (r) { return pilAntre(r.status); } }, { judul: '', isi: aksiPesan }] });
  t.pasangCari($('#ntCari', el)); t.pasangSaring($('#ntSt', el), 'status'); t.isi(d.antrean);
  function aksiPesan(r) { return r.status === 'gagal' || r.status === 'antre' ? '<div class="baris-aksi nt-aksi">' + (r.status === 'gagal' ? '<button class="btn dua kecil" data-ulang="' + esc(r.id) + '">Ulang</button>' : '<button class="btn hantu kecil" data-batal="' + esc(r.id) + '">Batal</button>') + '<a class="btn hantu kecil" target="_blank" rel="noopener" data-manual="' + esc(r.id) + '" href="' + esc(waMe(r.no_wa, r.isi)) + '">' + (manual ? 'Kirim manual' : 'wa.me') + '</a></div>' : ''; }
  var segar = function (r) { if (r && r.pesan) UI.toast(r.pesan); Router.muatUlang(); };
  $('#ntTgl', el).addEventListener('change', function () { var n = Math.round(Number(this.value)); if (n >= 1 && n <= 31) $('#ntSimpan', el).click(); else UI.toast('Tanggal penagihan harus 1–31.'); });
  el.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-manual]');
    if (a) { T('notif.tandai', { id: a.dataset.manual }).then(segar).catch(UI.galat); return; }      // tautan wa.me tetap terbuka (tab baru / aplikasi WhatsApp)
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'nmLewat') return UI.tombolSibuk(b, T('notif.batal', { id: b.dataset.id }).then(segar)).catch(UI.galat);
    if (b.id === 'ntTokSimpan') { var v = $('#ntTok', el).value.trim(); if (!v) return UI.toast('Tempel token dulu.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v }).then(segar)).catch(UI.galat); }
    if (b.id === 'ntUjiB') return UI.tombolSibuk(b, T('notif.uji', { no_wa: $('#ntUji', el).value }).then(function (r) { UI.toast(r.pesan); })).catch(UI.galat);
    if (b.id === 'ntSimpan') {
      var tpl = {}; $$('[data-tpl]', el).forEach(function (x) { tpl[x.dataset.tpl] = x.value; });
      return UI.tombolSibuk(b, T('notif.simpan', { aktif: $('#ntAktif', el).checked, jenis_aktif: $$('[data-j]:checked', el).map(function (x) { return x.dataset.j; }), tpl: tpl, tgl_tagih: $('#ntTgl', el).value }).then(segar)).catch(UI.galat);
    }
    if (b.dataset.bawaan) { $('[data-tpl="' + b.dataset.bawaan + '"]', el).value = b.dataset.isi; return; }
    if (b.id === 'ntTagih') return UI.konfirmasi('Kirim pengingat tagihan sekarang?', '<b>' + d.tunggakan.santri + ' wali</b> akan menerima rincian tagihan yang belum dibayar (' + rp(d.tunggakan.total) + '). Wali yang sudah diingatkan bulan ini tidak dikirimi lagi.', 'Kirim').then(function (y) { if (y) return UI.tombolSibuk(b, T('notif.tagihSekarang', {}).then(segar)); }).catch(UI.galat);
    if (b.id === 'ntKirim') return UI.tombolSibuk(b, T('notif.kirimSekarang', {}).then(segar)).catch(UI.galat);
    if (b.id === 'ntUlangSemua') return UI.tombolSibuk(b, T('notif.ulang', { semua: true }).then(segar)).catch(UI.galat);
    if (b.dataset.ulang) return UI.tombolSibuk(b, T('notif.ulang', { id: b.dataset.ulang }).then(segar)).catch(UI.galat);
    if (b.dataset.batal) return UI.tombolSibuk(b, T('notif.batal', { id: b.dataset.batal }).then(segar)).catch(UI.galat);
  });
}

var NAMA_TUJUAN = { ADAYA: 'SIDAYA', KEDISIPLINAN: 'Kedisiplinan', BUKU_INDUK: 'SINAYA' };
function namaTujuan(t) { return NAMA_TUJUAN[t] || t; }
function halIntegrasi(el, d, admin) {
  var kartu = function (id, judul, sub, x, isiKiri, tambahan) {
    return '<div class="kartu p ig-kartu"><div class="ig-kepala"><span class="ikon-hp ' + (x.tersambung ? '' : 'emas') + '">' + ikon(id === 'adaya' ? 'bank' : 'masjid') + '</span><div><h3>' + judul + '</h3><small>' + sub + '</small></div>' + (x.tersambung ? '<span class="pil ok">Tersambung</span>' : '<span class="pil tunggu">Belum disambungkan</span>') + '</div>' +
      '<div class="ig-angka">' + isiKiri + '<div><small>Terakhir berhasil</small><b>' + (x.terakhir ? tgl(x.terakhir, true) : '—') + '</b></div>' + (tambahan && tambahan.tanpaGagal ? '' : '<div><small>Gagal</small><b class="' + (x.gagal ? 'merah' : '') + '">' + x.gagal + '</b></div>') + '</div>' +
      (admin ? '<details class="ig-set"' + (x.tersambung ? '' : ' open') + '><summary>Sambungan (URL & kunci API)</summary>' +
        '<div class="f"><label>URL /exec Web App</label><div class="baris-aksi"><input class="in" data-rh="' + id.toUpperCase() + '_API_URL" placeholder="' + esc(x.url || 'https://script.google.com/macros/s/…/exec') + '" style="flex:1;min-width:0"><button class="btn dua" data-simpan="' + id.toUpperCase() + '_API_URL">Simpan</button></div></div>' +
        '<div class="f"><label>Kunci API (sama dengan yang diisi di aplikasi tujuan)</label><div class="baris-aksi"><input class="in" type="password" autocomplete="off" data-rh="' + id.toUpperCase() + '_API_KEY" placeholder="' + esc(x.kunci || 'Belum diisi') + '" style="flex:1;min-width:0"><button class="btn dua" data-simpan="' + id.toUpperCase() + '_API_KEY">Simpan</button></div></div>' + ((tambahan && tambahan.atur) || '') + '</details>' : '') +
      '<div class="baris-aksi"><button class="btn ' + (x.tersambung ? '' : 'dua') + '" data-kirim="' + id.toUpperCase() + '"' + (x.tersambung ? '' : ' disabled') + '>' + ikon('kirim', 'k') + ' Kirim sekarang</button>' + ((tambahan && tambahan.tombol) || '') + '</div></div>';
  };
  el.innerHTML = '<div class="grid g2 mb ig-grid">' +
    kartu('adaya', 'SIDAYA', 'Setoran tunai per tutup kas, pembayaran online yang cair, koreksi, dan pengeluaran kas per unit (kecuali unit yang dikelola penuh di SITARA). Otomatis tiap malam 23.00.', d.adaya,
      '<div><small>Belum terkirim</small><b>' + d.adaya.belum + '</b></div><div><small>Ditolak SIDAYA</small><b class="' + (d.adaya.ditolak ? 'merah' : '') + '">' + (d.adaya.ditolak || 0) + '</b></div>',
      { atur: admin ? '<div class="f"><label>Kirim data mulai tanggal (kosong = semua data)</label><div class="baris-aksi"><input class="in" type="date" id="igMulai" value="' + esc(d.adaya.mulai || '') + '" style="flex:1;min-width:0"></div></div>' +
          '<div class="f"><label>Nama tahun anggaran di SIDAYA</label><select class="in" id="igTahun"><option value="ajaran"' + (d.adaya.formatTahun !== 'kalender' ? ' selected' : '') + '>Tahun ajaran (mis. 2026/2027, Juli–Juni)</option><option value="kalender"' + (d.adaya.formatTahun === 'kalender' ? ' selected' : '') + '>Tahun kalender (mis. 2026)</option></select></div>' +
          '<div class="f"><label>Unit yang <b>tidak</b> dikirim ke SIDAYA (dikelola penuh di SITARA)</label><div class="cek-baris" style="flex-wrap:wrap;gap:4px 16px">' + (d.adaya.unitPilihan || []).map(function (u) { return '<label class="cek"><input type="checkbox" data-utk="' + esc(u) + '"' + ((d.adaya.unitTidak || []).indexOf(u) > -1 ? ' checked' : '') + '> ' + esc(u) + '</label>'; }).join(' ') + '</div><small>Setoran, pembayaran online, koreksi, dan pengeluaran unit yang dicentang tidak dikirim. Data yang sudah terlanjur terkirim tidak ditarik kembali.</small></div>' +
          '<button class="btn dua" id="igMulaiSimpan">Simpan pengaturan SIDAYA</button>' +
          '<div class="f mt"><label>Database SIDAYA dikosongkan?</label><button class="btn dua" id="igUlangAdaya">' + ikon('segar', 'k') + ' Kirim ulang semua ke SIDAYA</button></div>' : '',
        tanpaGagal: true, tombol: d.adaya.tersambung ? '<button class="btn dua" id="igCek">' + ikon('centang', 'k') + ' Cek kecocokan setoran</button>' : '' }) +
    kartu('kedisiplinan', 'Sistem Kedisiplinan', 'Terlambat kembali & alpa absensi. Otomatis begitu ada data (coba ulang maks 3 kali).', d.kedisiplinan, '<div><small>Menunggu dikirim</small><b>' + d.kedisiplinan.antre + '</b></div>') + '</div>' +
    (admin ? '<div class="kartu p mb"><div class="ig-kepala"><span class="ikon-hp biru">' + ikon('gembok') + '</span><div><h3>Kunci API SITARA</h3><small>Dipakai SINAYA dan aplikasi raport untuk mengecek status lunas santri (aksi <code>api.ceklunas</code>).</small></div>' + (d.api.ada ? '<span class="pil ok">Ada</span>' : '<span class="pil tunggu">Belum ada</span>') + '</div>' +
      '<div class="baris-aksi"><span class="angka ig-kunci">' + esc(d.api.kunci || '—') + '</span><button class="btn dua" id="igKunci">Buat kunci baru</button></div></div>' : '') +
    '<div class="kartu"><div class="kartu-kepala"><div><h3>Riwayat pengiriman</h3><small>200 catatan terakhir</small></div>' + (admin && (d.kedisiplinan.gagal || (d.bukuInduk && d.bukuInduk.gagal)) ? '<div class="kanan"><button class="btn dua kecil" id="igUlang">Kirim ulang yang gagal (' + (d.kedisiplinan.gagal + ((d.bukuInduk && d.bukuInduk.gagal) || 0)) + ')</button></div>' : '') + '</div><div id="igTbl"></div></div>';
  var t = new Tabel({ el: $('#igTbl', el), cari: ['santri', 'ref', 'jenis'], kosong: 'Belum ada pengiriman',
    kartu: function (r) { return UI.itemHp({ ikon: r.tujuan === 'ADAYA' ? 'bank' : r.tujuan === 'BUKU_INDUK' ? 'akunwali' : 'masjid', ikonWarna: r.status === 'gagal' ? 'merah' : '', judul: namaTujuan(r.tujuan) + ' · ' + (r.santri || r.ref), pil: pilAntre(r.status), sub: r.jenis + ' · ' + tgl(r.waktu, true), subHtml: r.galat ? '<div class="sb" style="color:#B91C1C">' + esc(r.galat) + '</div>' : '' }); },
    kolom: [{ judul: 'Waktu', isi: function (r) { return tgl(r.waktu, true); } }, { judul: 'Tujuan', isi: function (r) { return namaTujuan(r.tujuan); } }, { judul: 'Jenis', isi: function (r) { return esc(r.jenis); } },
      { judul: 'Data', isi: function (r) { return esc(r.santri || r.ref); } }, { judul: 'Status', isi: function (r) { return pilAntre(r.status) + (r.galat ? '<div class="sub" style="color:#B91C1C">' + esc(r.galat) + '</div>' : ''); } }] });
  t.isi(d.log);
  el.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var segar = function (r) { UI.toast(r.pesan, r.ok === false ? 'gagal' : 'ok'); Router.muatUlang(); };
    if (b.dataset.simpan) { var i = $('[data-rh="' + b.dataset.simpan + '"]', el), v = i.value.trim(); if (!v) return UI.toast('Isi dulu kolomnya.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: b.dataset.simpan, nilai: v }).then(function (r) { i.value = ''; segar(r); })).catch(UI.galat); }
    if (b.id === 'igUlangAdaya') return T('integrasi.ulangAdaya', { hitung: true }).then(function (h) {
      UI.modal({ judul: 'Kirim ulang semua ke SIDAYA?', ok: 'Tandai kirim ulang',
        isi: '<p>' + h.jumlah + ' data yang sudah pernah diterima SIDAYA akan dikirim lagi. Pakai ini <b>hanya bila database SIDAYA sudah dikosongkan</b>. Bila SIDAYA masih berisi data lama, setoran akan tercatat dua kali.</p>' +
          '<div class="f"><label>Ketik <b>KIRIM ULANG</b> untuk melanjutkan</label><input class="in" id="iuKonf" autocomplete="off"></div>',
        saatOk: function (m) { return T('integrasi.ulangAdaya', { konfirmasi: $('#iuKonf', m).value }).then(segar); } });
    }).catch(UI.galat);
    if (b.dataset.kirim) return UI.tombolSibuk(b, T('integrasi.kirim', { tujuan: b.dataset.kirim }).then(segar)).catch(UI.galat);
    if (b.id === 'igMulaiSimpan') return UI.tombolSibuk(b, T('pengaturan.simpan', { nilai: { ADAYA_MULAI: $('#igMulai', el).value || '', ADAYA_TAHUN: $('#igTahun', el).value, ADAYA_UNIT_TIDAK: $$('[data-utk]', el).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.utk; }).join(',') || '-' } }).then(function () { segar({ pesan: 'Pengaturan SIDAYA disimpan.' }); })).catch(UI.galat);
    if (b.id === 'igCek') return UI.tombolSibuk(b, T('integrasi.cekAdaya', {}).then(function (r) {
      var baris = (r.rekap || []).map(function (x) { return '<tr><td>' + esc(x.tanggal) + '</td><td>' + esc(x.kode_unit) + '</td><td class="kanan">' + rp(x.total_sitara) + '</td><td class="kanan">' + rp(x.total_adaya) + '</td><td>' + (x.cocok ? '<span class="pil ok">Cocok</span>' : '<span class="pil gagal">Beda</span>') + '</td></tr>'; }).join('');
      UI.modal({ judul: 'Kecocokan setoran tunai dengan ADAYA', kaki: '<button class="btn" data-tutup>Tutup</button>',
        isi: '<div class="alert ' + (r.beda ? 'tunggu' : 'ok') + ' mb">' + ikon(r.beda ? 'peringatan' : 'centang') + '<div>' + esc(r.pesan) + '</div></div>' + (baris ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Tanggal</th><th>Unit</th><th class="kanan">SITARA</th><th class="kanan">SIDAYA</th><th></th></tr></thead><tbody>' + baris + '</tbody></table></div>' : '') });
    })).catch(UI.galat);
    if (b.id === 'igUlang') return UI.tombolSibuk(b, T('integrasi.ulang', { semua: true }).then(segar)).catch(UI.galat);
    if (b.id === 'igKunci') return UI.konfirmasi('Buat kunci API baru', 'Kunci lama langsung tidak berlaku. SINAYA dan aplikasi raport harus diisi kunci baru.', 'Buat kunci baru', true).then(function (y) {
      if (!y) return;
      T('integrasi.kunciApi', {}).then(function (r) {
        UI.modal({ judul: 'Kunci API SITARA baru', kaki: '<button class="btn" data-tutup>Sudah saya salin</button>', isi: '<div class="alert tunggu">' + ikon('peringatan') + '<div>Salin sekarang. Kunci ini <b>hanya ditampilkan sekali</b>.</div></div><div class="ig-baru angka">' + esc(r.kunci) + '</div><button class="btn dua penuh" id="igSalin">Salin kunci</button>',
          siap: function (m) { $('#igSalin', m).addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(r.kunci).then(function () { UI.toast('Kunci disalin.'); }); }); }, saatTutup: function () { Router.muatUlang(); } });
      }).catch(UI.galat);
    });
  });
}
