/* Halaman: Tarif, Jenis Tagihan, Kalender (F31) & Tagihan Unit (F15). */
Router.daftar('tagihan', {
  judul: 'Tarif & Tagihan',
  muat: function (q) { return [['tarif.data', {}]].concat((q && q.batch) || (Sesi.is('KABAG') && !(q && q.tab)) ? [['tagihan.batch', {}]] : []); },   // v2.0.22: sama dengan tab bawaan render
  render: function (ctx) {
    var st = ctx.st, bolehUbahTab = Sesi.is('ADMIN', 'KABAG', 'ADMIN_UNIT'); st.tab = ctx.q.batch ? 'unit' : ctx.q.tab === 'ubah' && bolehUbahTab ? 'ubah' : (st.tab === 'tarif' ? 'jenis' : st.tab || (Sesi.is('KABAG') ? 'unit' : 'jenis'));
    if (st.tab === 'ubah' && !bolehUbahTab) st.tab = 'jenis';
    st.ubahKal = st.ubahKal || {};
    var ta = st.ta || '';
    return Promise.all([Q('tarif.data', ta ? { ta: ta } : {}), st.tab === 'unit' ? Q('tagihan.batch', {}) : Promise.resolve(null), st.tab === 'ubah' ? Q('ubahTagihan.list', {}) : Promise.resolve(null)]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], batch = h[1], ubahData = h[2];   // v2.0.22: st.ta hanya diisi saat tahun dipilih, agar kunci cache sama dengan muat()
      var hp = UI.hp(), ubahKal = st.ubahKal;
      var namaJ = {}; d.jenis.forEach(function (j) { namaJ[j.id] = j; });
      var tabs = { jenis: 'Jenis & tarif', kalender: 'Kalender', unit: 'Insidental' }; if (bolehUbahTab) tabs.ubah = 'Perubahan';
      var y0 = Number(d.ta.slice(0, 4)), bulan = ['07', '08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06'].map(function (m) { return (Number(m) >= 7 ? y0 : y0 + 1) + '-' + m; });
      var bulanKini = bulanIniTeks(), proyKini = (d.proyeksi.filter(function (p) { return p.periode === bulanKini; })[0] || {}).total;
      var tarifDari = function (id) { return d.tarif.filter(function (t) { return t.id_jenis === id; }).sort(function (a, b) { return lingkup(a) - lingkup(b) || String(a.jenjang + a.kelas).localeCompare(b.jenjang + b.kelas); }); };
      var NILAI = { penuh: ['Penuh', 'penuh'], separuh: ['½', 'separuh'], tidak: ['—', 'tidak'] };
      var nilaiSel = function (id, b) { var k = id + '|' + b; return ubahKal[k] || d.kalender[k] || 'penuh'; };
      var sel = function (id, b, besar) {
        var v = nilaiSel(id, b), ubah = ubahKal[id + '|' + b] ? ' diubah' : '';
        return '<button type="button" class="kal-sel ' + NILAI[v][1] + ubah + '" data-sel="' + esc(id) + '|' + b + '" data-v="' + v + '"' + (d.boleh.kalender ? '' : ' disabled') + ' aria-label="' + esc(namaJ[id].nama) + ' ' + periodeTeks(b) + ': ' + v + '">' +
          (besar ? '<small>' + BULAN[Number(b.slice(5)) - 1] + '</small>' : '') + '<b>' + NILAI[v][0] + '</b></button>';
      };
      var isi = {
        ubah: function () { return isiTabUbah(ctx, ubahData); },
        jenis: function () {
          var unitList = []; d.jenis.forEach(function (j) { if (unitList.indexOf(j.unit) < 0) unitList.push(j.unit); });
          var fu = st.unit && unitList.indexOf(st.unit) > -1 ? st.unit : '';
          var daftar = d.jenis.filter(function (j) { return !fu || j.unit === fu; }).sort(function (a, b) { return (b.aktif - a.aktif) || (a.tipe === 'rutin' ? 0 : 1) - (b.tipe === 'rutin' ? 0 : 1) || a.unit.localeCompare(b.unit); });
          return (unitList.length > 1 ? '<div class="chip-hp mb">' + [''].concat(unitList).map(function (u) { return '<button type="button" data-unit="' + esc(u) + '" class="' + (fu === u ? 'aktif' : '') + '">' + (u || 'Semua unit') + '</button>'; }).join('') + '</div>' : '') +
            (daftar.length ? '<div class="jt-grid">' + daftar.map(function (j) {
              var tf = tarifDari(j.id), rutin = j.tipe === 'rutin';
              return '<section class="kartu jt' + (j.aktif ? '' : ' mati') + '"><div class="jt-kepala"><div class="jt-judul"><b>' + esc(j.nama) + '</b><div class="jt-pil"><span class="tbl">' + esc(j.unit) + '</span>' +
                  '<span class="pil ' + (rutin ? 'info' : 'abu') + '">' + (rutin ? 'Rutin bulanan' : 'Insidental') + '</span>' + (j.aktif ? '' : UI.pilStatus('nonaktif')) + '</div></div>' +
                  (d.boleh.ubah ? '<button type="button" class="btn ikon" data-jenis="' + esc(j.id) + '" aria-label="Ubah ' + esc(j.nama) + '">' + ikon('ubah', 'k') + '</button>' : '') + '</div>' +
                '<div class="jt-ket">' + ikon(j.berlaku_potongan ? 'centang' : 'tutup', 'k') + (j.berlaku_potongan ? 'Potongan yatim/dhuafa/beasiswa berlaku' : 'Tanpa potongan') + '</div>' +
                (rutin ? (tf.length ? '<div class="jt-tarif">' + tf.map(function (t) {
                    return '<button type="button" class="jt-baris' + (t.aktif ? '' : ' mati') + '" data-tarif="' + esc(t.id) + '"' + (d.boleh.ubah ? '' : ' disabled') + '><span><b>' + esc(labelLingkup(t, j)) + '</b>' + (t.aktif ? '' : ' <small>nonaktif</small>') + '</span><b class="nl">' + rp(t.nominal) + '<small>/bln</small></b>' + (d.boleh.ubah ? ikon('kanan', 'k') : '') + '</button>';
                  }).join('') + '</div>' : '<div class="alert tunggu jt-kosong">' + ikon('peringatan') + '<div>Belum ada tarif. Tagihan rutin <b>tidak akan terbit</b> untuk jenis ini.</div></div>') +
                  (d.boleh.ubah ? '<button type="button" class="btn dua kecil jt-tambah desk" data-tarif="" data-untuk="' + esc(j.id) + '">' + ikon('tambah', 'k') + (tf.length ? ' Tarif khusus jenjang/kelas' : ' Isi tarif') + '</button>' : '')
                  : '<div class="jt-ket abu">Nominal diisi saat membuat tagihan insidental.</div>') +
                '</section>';
            }).join('') + '</div>' : '<div class="kartu">' + UI.kosong('Belum ada jenis tagihan', 'Tambahkan SPP, syahriah, uang makan, dll.', 'tagihan') + '</div>');
        },
        kalender: function () {
          var rutin = d.jenis.filter(function (j) { return j.tipe === 'rutin' && j.aktif; });
          var n = Object.keys(ubahKal).length;
          return '<div class="kartu p kal-atas"><select class="in" id="pTa">' + UI.pilihan([y0 - 1, y0, y0 + 1].map(function (y) { return { v: y + '/' + (y + 1), l: 'Tahun ajaran ' + y + '/' + (y + 1) }; }), d.ta) + '</select>' +
              '<div class="kal-legenda"><span><i class="kal-sel penuh"><b>Penuh</b></i> ditagih 100%</span><span><i class="kal-sel separuh"><b>½</b></i> separuh</span><span><i class="kal-sel tidak"><b>—</b></i> libur, tidak ditagih</span></div>' +
              (d.boleh.kalender ? '<p class="kal-petunjuk">' + ikon('info', 'k') + ' Ketuk bulan untuk mengganti: Penuh → ½ → Libur.</p>' : '') + '</div>' +
            (!rutin.length ? '<div class="kartu">' + UI.kosong('Belum ada jenis tagihan rutin', 'Buat di tab Jenis & tarif.', 'tagihan') + '</div>'
              : hp ? rutin.map(function (j) {
                  var tf = tarifDari(j.id)[0];
                  return '<section class="kartu kal-kartu"><div class="kal-kepala"><div><b>' + esc(j.nama) + '</b><small>' + esc(j.unit) + (tf ? ' · ' + rp(tf.nominal) + '/bln' : '') + '</small></div>' +
                    (d.boleh.kalender ? '<button type="button" class="btn hantu kecil" data-penuh="' + esc(j.id) + '">Semua penuh</button>' : '') + '</div>' +
                    '<div class="kal-bulan">' + bulan.map(function (b) { return sel(j.id, b, true); }).join('') + '</div></section>';
                }).join('')
              : '<div class="kartu"><div class="tabel-bungkus"><table class="t matriks kal-matriks"><thead><tr><th>Jenis tagihan</th>' + bulan.map(function (b) { return '<th>' + BULAN[Number(b.slice(5)) - 1] + '<small>' + b.slice(2, 4) + '</small></th>'; }).join('') + (d.boleh.kalender ? '<th></th>' : '') + '</tr></thead><tbody>' +
                  rutin.map(function (j) { var tf = tarifDari(j.id)[0]; return '<tr><td><b>' + esc(j.nama) + '</b><div class="sub">' + esc(j.unit) + (tf ? ' · ' + rp(tf.nominal) + '/bln' : '') + '</div></td>' + bulan.map(function (b) { return '<td>' + sel(j.id, b) + '</td>'; }).join('') + (d.boleh.kalender ? '<td><button type="button" class="btn hantu kecil" data-penuh="' + esc(j.id) + '">Semua penuh</button></td>' : '') + '</tr>'; }).join('') +
                '</tbody></table></div></div>') +
            '<div class="kartu"><div class="kartu-kepala"><div><h3>Perkiraan tagihan per bulan</h3><small>Tarif × santri aktif sasaran, setelah aturan kalender</small></div></div>' +
              '<div class="proyeksi">' + d.proyeksi.map(function (p) { return '<div class="' + (p.periode === bulanKini ? 'kini' : '') + '"><small>' + BULAN[Number(p.periode.slice(5)) - 1] + ' ' + p.periode.slice(0, 4) + '</small><b>' + (p.total ? 'Rp ' + rpSingkat(p.total) : '—') + '</b></div>'; }).join('') + '</div></div>' +
            (n ? '<div class="kal-simpan"><span><b>' + n + '</b> bulan diubah, belum disimpan</span><button type="button" class="btn dua kecil" id="kalReset">Batal</button><button type="button" class="btn kecil" id="kalSimpan">' + ikon('simpan', 'k') + ' Simpan</button></div>' : '');
        },
        unit: function () {
          var fokus = ctx.q.batch || '';
          var aksiDari = function (b) {
            if (Sesi.is('KABAG') && b.status === 'diajukan') return '<button class="btn kecil" data-putus="' + esc(b.batch) + '|1">Setujui</button><button class="btn bahaya kecil" data-putus="' + esc(b.batch) + '|0">Kembalikan</button>';
            if (Sesi.is('ADMIN_UNIT') && (b.status === 'draf' || b.status === 'dikembalikan')) return '<button class="btn kecil" data-ajukan="' + esc(b.batch) + '">Ajukan</button><button class="btn ikon" data-hapus="' + esc(b.batch) + '" title="Batalkan draf" aria-label="Batalkan draf">' + ikon('hapus', 'k') + '</button>';
            return '';
          };
          var info = Sesi.is('ADMIN_UNIT') ? 'Draf → ajukan → disetujui Kabag Keuangan → tampil di portal wali.' : Sesi.is('KABAG') ? 'Tinjau tagihan yang diajukan Admin Unit.' : 'Bendahara menerbitkan langsung; Admin Unit mengajukan ke Kabag.';
          return '<div class="kartu"><div class="kartu-kepala"><div><h3>Tagihan insidental</h3><small>' + info + '</small></div><div class="kanan">' + (Sesi.is('BENDAHARA', 'ADMIN_UNIT') ? '<button class="btn kecil" id="insBaru">' + ikon('tambah', 'k') + ' Buat tagihan</button>' : '') + '</div></div>' +
            (!(batch && batch.length) ? UI.kosong('Belum ada tagihan insidental', 'Contoh: ujian semester, seragam, study tour.', 'tagihan')
              : hp ? '<div class="daftar-hp">' + batch.map(function (b) { var a = aksiDari(b);
                  return '<div class="ins-item' + (fokus === b.batch ? ' pilih' : '') + '"><div class="ins-atas"><div><b>' + esc(b.jenis) + '</b><small>' + esc(b.unit) + ' · jatuh tempo ' + tgl(b.jatuh_tempo) + '</small></div>' + UI.pilStatus(b.status) + '</div>' +
                    (b.keterangan ? '<p>' + esc(b.keterangan) + '</p>' : '') + (b.catatan ? '<p class="merah">Catatan Kabag: ' + esc(b.catatan) + '</p>' : '') +
                    '<div class="ins-angka"><span>' + b.jumlah + ' santri</span><b>' + rp(b.total) + '</b></div><small class="ins-oleh">Dibuat ' + tgl(b.dibuat, true) + ' · ' + esc(b.oleh) + '</small>' + (a ? '<div class="ins-aksi">' + a + '</div>' : '') + '</div>'; }).join('') + '</div>'
              : '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Dibuat</th><th>Unit</th><th>Jenis</th><th>Jatuh tempo</th><th class="n">Santri</th><th class="n">Total</th><th>Status</th><th>Oleh</th><th></th></tr></thead><tbody>' +
                batch.map(function (b) { return '<tr class="' + (fokus === b.batch ? 'pilih' : '') + '"><td>' + tgl(b.dibuat, true) + '</td><td><span class="tbl">' + esc(b.unit) + '</span></td><td><b>' + esc(b.jenis) + '</b>' + (b.keterangan ? '<div class="sub">' + esc(b.keterangan) + '</div>' : '') + (b.catatan ? '<div class="sub" style="color:#DC2626">Catatan Kabag: ' + esc(b.catatan) + '</div>' : '') + '</td><td>' + tgl(b.jatuh_tempo) + '</td><td class="n">' + b.jumlah + '</td><td class="n"><b>' + rp(b.total) + '</b></td><td>' + UI.pilStatus(b.status) + '</td><td>' + esc(b.oleh) + '</td><td><div class="aksi-sel">' + aksiDari(b) + '</div></td></tr>'; }).join('') + '</tbody></table></div>') + '</div>';
        }
      };
      var rutinAktif = d.jenis.filter(function (j) { return j.tipe === 'rutin' && j.aktif; }).length;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Tarif & Tagihan</h1><p>Atur jenis tagihan, nominal tarif, dan bulan yang ditagih.' + (d.unit ? ' Unit: <b>' + esc(d.unit) + '</b>' : '') + '</p></div>' +
          '<div class="aksi">' + (d.boleh.ubah && st.tab === 'jenis' ? '<button class="btn" data-jenis="">' + ikon('tambah', 'k') + ' Jenis tagihan</button>' : '') + '</div></div>' +
        '<div class="tg-ringkas"><div><small>Tagihan rutin ' + esc(periodeTeks(bulanKini)) + '</small><b>' + (proyKini ? rp(proyKini) : '—') + '</b><span>' + rutinAktif + ' jenis rutin aktif · terbit otomatis tiap tanggal 1</span></div>' +
          (Sesi.is('BENDAHARA') ? '<button class="btn dua kecil" id="terbitRutin">' + ikon('kirim', 'k') + ' Terbitkan sekarang</button>' : '') + '</div>' +
        '<div class="seg tg-tab mb" role="tablist">' + Object.keys(tabs).map(function (k) { return '<button type="button" role="tab" data-tab="' + k + '" class="' + (st.tab === k ? 'aktif' : '') + '" aria-selected="' + (st.tab === k) + '">' + tabs[k] + '</button>'; }).join('') + '</div>' + isi[st.tab]();
      ctx.el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; if (ctx.q.batch || ctx.q.tab) location.hash = '#/tagihan'; else Router.tampilkan({ diam: true }); return; }
        var fu = e.target.closest('[data-fubah]'); if (fu) { st.fUbah = fu.dataset.fubah; Router.tampilkan({ diam: true }); return; }
        var up = e.target.closest('[data-ut-putus]'); if (up) { var z = up.dataset.utPutus.split('|'); return UbahTg.putuskan(z[0], z[1], z[2] === '1'); }
        var ub = e.target.closest('[data-ut-batal]'); if (ub) { var z2 = ub.dataset.utBatal.split('|'); if (z2[0] === 'tarif') return UbahTg.hentikan({ id: z2[1], status: 'diajukan', jenis: '' }); return UbahTg.batalUbah(z2[1]); }
        var uh = e.target.closest('[data-ut-henti]'); if (uh) { var rr = ubahData.tarif.filter(function (x) { return x.id === uh.dataset.utHenti; })[0]; return UbahTg.hentikan(rr); }
        var u = e.target.closest('[data-unit]'); if (u) { st.unit = u.dataset.unit; Router.tampilkan({ diam: true }); return; }
        var s = e.target.closest('[data-sel]');
        if (s && d.boleh.kalender) { var urut = ['penuh', 'separuh', 'tidak'], v = urut[(urut.indexOf(s.dataset.v) + 1) % 3], k = s.dataset.sel; if (v === (d.kalender[k] || 'penuh')) delete ubahKal[k]; else ubahKal[k] = v; Router.tampilkan({ diam: true }); return; }
        var pn = e.target.closest('[data-penuh]'); if (pn) { bulan.forEach(function (b) { var k = pn.dataset.penuh + '|' + b; if ((d.kalender[k] || 'penuh') === 'penuh') delete ubahKal[k]; else ubahKal[k] = 'penuh'; }); Router.tampilkan({ diam: true }); return; }
        var j = e.target.closest('[data-jenis]'); if (j) return formJenis(d, j.dataset.jenis);
        var tr = e.target.closest('[data-tarif]'); if (tr) return formTarif(d, tr.dataset.tarif, tr.dataset.untuk);
        var p = e.target.closest('[data-putus]'); if (p) { var x = p.dataset.putus.split('|'); return putuskan(x[0], x[1] === '1'); }
        var a = e.target.closest('[data-ajukan]'); if (a) return UI.tombolSibuk(a, T('tagihan.ajukan', { batch: a.dataset.ajukan }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat);
        var hps = e.target.closest('[data-hapus]'); if (hps) return UI.konfirmasi('Batalkan draf', 'Draf tagihan ini akan dibatalkan.', 'Batalkan', true).then(function (y) { if (y) T('tagihan.hapusDraf', { batch: hps.dataset.hapus }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
        if (e.target.closest('#insBaru')) return formInsidental(d);
        if (e.target.closest('#kalReset')) { st.ubahKal = {}; return Router.tampilkan({ diam: true }); }
        var ks = e.target.closest('#kalSimpan'); if (ks) { var sel2 = Object.keys(ubahKal).map(function (k) { var b = k.split('|'); return { id_jenis: b[0], bulan: b[1], ditagih: ubahKal[k] }; }); if (!sel2.length) return; return UI.tombolSibuk(ks, T('kalender.simpan', { ta: d.ta, sel: sel2 }).then(function (r) { st.ubahKal = {}; UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat); }
        var tb = e.target.closest('#terbitRutin'); if (tb) return T('tagihan.terbitRutin', { pratinjau: true }).then(function (pr) {
          return UI.konfirmasi('Terbitkan tagihan rutin', '<b>' + pr.jumlah + '</b> tagihan baru senilai <b>' + rp(pr.total) + '</b> akan terbit untuk ' + periodeTeks(pr.periode) + '.' + (pr.jumlah ? '' : ' Semua tagihan bulan ini sudah terbit.'), 'Terbitkan').then(function (y) { if (y && pr.jumlah) return T('tagihan.terbitRutin', {}).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); });
        }).catch(UI.galat);
      });
      var pta = $('#pTa', ctx.el); if (pta) pta.addEventListener('change', function () { if (Object.keys(st.ubahKal).length && !confirm('Perubahan kalender yang belum disimpan akan dibuang. Lanjut?')) { pta.value = d.ta; return; } st.ubahKal = {}; st.ta = pta.value; Router.tampilkan({ diam: true }); });
    });
  }
});
function bulanIniTeks() { var n = new Date(); return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2); }
function lingkup(t) { return t.kelas ? 2 : t.jenjang ? 1 : 0; }
function labelLingkup(t, j) { return t.kelas ? 'Kelas ' + t.kelas : t.jenjang ? 'Jenjang ' + t.jenjang : 'Semua santri ' + ((j && j.unit) || t.unit || ''); }
function formJenis(d, id) {
  var j = d.jenis.filter(function (x) { return x.id === id; })[0] || { unit: d.unit || Sesi.boot.me.unit || 'SMP', tipe: 'rutin', berlaku_potongan: true, aktif: true };
  UI.modal({ judul: id ? 'Ubah Jenis Tagihan' : 'Jenis Tagihan Baru',
    isi: '<div class="grid g2"><div class="f"><label>Unit <span class="wajib">*</span></label><select class="in" name="unit"' + (Sesi.is('ADMIN_UNIT') ? ' disabled' : '') + '>' + UI.pilihan((Sesi.boot.unitTagihan || Sesi.boot.unit).map(function (u) { return { v: u, l: u === 'PONDOK' ? 'PONDOK (santri mukim)' : u }; }), j.unit) + '</select></div><div class="f"><label>Tipe</label><select class="in" name="tipe">' + UI.pilihan([{ v: 'rutin', l: 'Rutin bulanan' }, { v: 'insidental', l: 'Insidental' }], j.tipe) + '</select></div></div>' +
      '<div class="f"><label>Nama <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(j.nama || '') + '" placeholder="mis. SPP Bulanan SMK"></div>' +
      '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="berlaku_potongan"' + (j.berlaku_potongan ? ' checked' : '') + '> Potongan yatim/dhuafa/beasiswa berlaku</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="aktif"' + (j.aktif ? ' checked' : '') + '> Aktif</label>',
    saatOk: function (el) {
      var f = UI.form(el); if (Sesi.is('ADMIN_UNIT')) f.unit = Sesi.boot.me.unit; f.id = id || '';
      if (id && j.unit && f.unit !== j.unit && Sesi.is('BENDAHARA')) return pindahUnit(j, f.unit);   // v2.0.31
      return T('jenis.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
    } });
}
/** v2.0.31: pindahkan jenis tagihan beserta tagihan, pembayaran, kas online, dan koreksi SIDAYA ke unit lain (mis. PONDOK). */
function pindahUnit(j, unit) {
  return T('tagihan.pindahUnit', { id_jenis: j.id, unit: unit, hitung: true }).then(function (h) {
    setTimeout(function () {
      UI.modal({ judul: 'Pindahkan ' + j.nama + ' ke ' + unit + '?', ok: 'Pindahkan', bahaya: true,
        sub: unit === 'PONDOK' ? 'Mulai sekarang tagihan ini untuk semua santri mukim dan tercatat sebagai pendapatan pondok.' : '',
        isi: '<table class="t"><tbody>' +
          '<tr><td>Unit</td><td class="kanan"><b>' + esc(h.dari) + ' → ' + esc(h.ke) + '</b></td></tr>' +
          '<tr><td>Tagihan dipindah</td><td class="kanan">' + h.tagihan + '</td></tr>' +
          '<tr><td>Pembayaran dipindah</td><td class="kanan">' + h.pembayaran + ' (' + rp(h.nominal) + ')</td></tr>' +
          '<tr><td>Catatan rekening online</td><td class="kanan">' + (h.kas_online + h.buku_bank) + '</td></tr></tbody></table>' +
          '<div class="alert tunggu mt">' + ikon('peringatan') + '<div>Uang yang sudah diterima SIDAYA dikoreksi otomatis: dikurangi dari ' + esc(h.dari) + ' dan dikirim ke ' + esc(h.ke) + '.' + (unit === 'PONDOK' ? ' Tambahkan dulu unit berkode <b>PONDOK</b> di SIDAYA.' : '') + '</div></div>' +
          '<div class="f mt"><label>Ketik <b>PINDAHKAN</b> untuk melanjutkan</label><input class="in" id="puKonf" autocomplete="off"></div>',
        saatOk: function (el) { return T('tagihan.pindahUnit', { id_jenis: j.id, unit: unit, konfirmasi: $('#puKonf', el).value }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
    }, 0);
  });
}
function formTarif(d, id, untuk) {
  var t = d.tarif.filter(function (x) { return x.id === id; })[0] || { aktif: true, id_jenis: untuk || '' };
  var rutin = d.jenis.filter(function (j) { return j.tipe === 'rutin' || j.id === t.id_jenis; });
  var j0 = d.jenis.filter(function (j) { return j.id === t.id_jenis; })[0];
  var mode = t.kelas ? 'kelas' : t.jenjang ? 'jenjang' : 'semua';
  UI.modal({ judul: id ? 'Ubah tarif' : 'Tarif baru', sub: j0 ? j0.nama + ' · ' + j0.unit : '',
    isi: (j0 ? '<input type="hidden" name="id_jenis" value="' + esc(j0.id) + '">' : '<div class="f"><label>Jenis tagihan <span class="wajib">*</span></label><select class="in" name="id_jenis">' + UI.pilihan(rutin.map(function (j) { return { v: j.id, l: j.unit + ' · ' + j.nama }; }), t.id_jenis) + '</select></div>') +
      '<div class="f"><label>Nominal per bulan <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" value="' + (t.nominal ? Number(t.nominal).toLocaleString('id-ID') : '') + '" placeholder="0"></div></div>' +
      '<div class="f"><label>Berlaku untuk</label><div class="seg penuh"><button type="button" data-lk="semua">Semua</button><button type="button" data-lk="jenjang">Jenjang</button><button type="button" data-lk="kelas">Kelas</button></div></div>' +
      '<div class="f" data-isi="jenjang"><label>Jenjang <span class="wajib">*</span></label><input class="in" name="jenjang" list="dlJenjang" value="' + esc(t.jenjang || '') + '" placeholder="mis. 7, VII, atau Tsanawiyah" autocomplete="off"><datalist id="dlJenjang"></datalist></div>' +
      '<div class="f" data-isi="kelas"><label>Kelas <span class="wajib">*</span></label><input class="in" name="kelas" list="dlKelas" value="' + esc(t.kelas || '') + '" placeholder="mis. IX-A" autocomplete="off"><datalist id="dlKelas"></datalist></div>' +
      '<p class="bantu">' + ikon('info', 'k') + '<span>Bila santri cocok dengan beberapa tarif, yang dipakai yang paling khusus: <b>kelas</b>, lalu <b>jenjang</b>, lalu <b>semua santri</b>.</span></p>' +
      '<label class="cek-baris"><input type="checkbox" name="aktif"' + (t.aktif ? ' checked' : '') + '> Tarif aktif</label>',
    siap: function (el) {
      UI.rpInput($('[name=nominal]', el));
      var atur = function (m) { mode = m; $$('[data-lk]', el).forEach(function (b) { b.classList.toggle('aktif', b.dataset.lk === m); }); $('[data-isi="jenjang"]', el).hidden = m !== 'jenjang'; $('[data-isi="kelas"]', el).hidden = m !== 'kelas'; };
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-lk]'); if (b) atur(b.dataset.lk); });
      atur(mode);
      Q('santri.list', {}).then(function (s) {        // saran jenjang & kelas dari data santri unit ini
        var unit = j0 ? j0.unit : '', jj = {}, kk = {};
        s.forEach(function (x) { if (!unit || x.unit === unit) { if (x.jenjang) jj[x.jenjang] = 1; if (x.kelas) kk[x.kelas] = 1; } });
        $('#dlJenjang', el).innerHTML = Object.keys(jj).sort().map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
        $('#dlKelas', el).innerHTML = Object.keys(kk).sort().map(function (v) { return '<option value="' + esc(v) + '">'; }).join('');
      }).catch(function () { });
      if (!id) setTimeout(function () { $('[name=nominal]', el).focus(); }, 80);
    },
    saatOk: function (el) {
      var f = UI.form(el); f.id = id || ''; f.nominal = angka(f.nominal);
      if (!f.nominal) { UI.toast('Isi nominal tarif.', 'tunggu'); return false; }
      if (mode !== 'jenjang') f.jenjang = ''; if (mode !== 'kelas') f.kelas = '';
      if (mode === 'jenjang' && !String(f.jenjang).trim()) { UI.toast('Isi jenjang.', 'tunggu'); return false; }
      if (mode === 'kelas' && !String(f.kelas).trim()) { UI.toast('Isi kelas.', 'tunggu'); return false; }
      return T('tarif.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
    } });
}
function formInsidental(d) {
  var jenis = d.jenis.filter(function (j) { return j.aktif; });
  UI.modal({ judul: 'Tagihan Insidental' + (Sesi.is('ADMIN_UNIT') ? ' – ' + Sesi.boot.me.unit : ''), lebar: true, ok: Sesi.is('BENDAHARA') ? 'Terbitkan' : 'Simpan Draf',
    isi: '<div class="grid g3"><div class="f"><label>Jenis tagihan <span class="wajib">*</span></label><select class="in" name="id_jenis">' + UI.pilihan(jenis.map(function (j) { return { v: j.id, l: j.unit + ' · ' + j.nama }; }), '') + '</select></div><div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in" name="nominal" inputmode="numeric"></div></div><div class="f"><label>Jatuh tempo <span class="wajib">*</span></label><input class="in" type="date" name="jatuh_tempo"></div></div>' +
      '<div class="f"><label>Keterangan</label><input class="in" name="keterangan" placeholder="mis. Ujian Akhir Semester Ganjil"></div>' +
      '<div class="f"><label>Sasaran</label><div class="seg"><button type="button" class="aktif" data-mode="semua">Semua santri aktif unit</button><button type="button" data-mode="kelas">Kelas tertentu</button><button type="button" data-mode="pilih">Pilih santri</button></div></div><div id="pilKelas" hidden class="f"><label>Kelas (pisahkan koma)</label><input class="in" name="kelas" placeholder="mis. IX-A, IX-B"></div>' +
      '<div id="pilSantri" hidden class="f ins-pil"><label>Pilih santri <span class="abu" id="insJml">· 0 dipilih</span></label><div class="row"><input class="in" id="insCari" placeholder="Cari nama, NIS, atau kelas…" autocomplete="off"><button type="button" class="btn dua kecil" data-pil="semua">Pilih yang tampil</button><button type="button" class="btn dua kecil" data-pil="kosong">Kosongkan</button></div><div class="ins-daftar" id="insDaftar"><div class="abu">Pilih jenis tagihan dulu.</div></div><small class="abu">Tip: centang santri yang nominalnya sama, terbitkan, lalu ulangi untuk nominal berikutnya.</small></div>' +
      '<div class="alert info" id="insRingkas">' + ikon('info') + '<div>Pilih jenis dan nominal untuk melihat jumlah santri sasaran.</div></div>' +
      (Sesi.is('ADMIN_UNIT') ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="ajukan" checked> Langsung ajukan ke Kabag Keuangan</label>' : ''),
    siap: function (el) {
      var mode = 'semua'; UI.rpInput($('[name=nominal]', el));
      var dipilih = {}, semuaSantri = null, tampil = [];
      var jenisIni = function () { var id = $('[name=id_jenis]', el).value; return jenis.filter(function (j) { return j.id === id; })[0]; };
      var sasaranCocok = function (j, s) { if (j.unit === 'PONDOK') return s.kategori === 'MUKIM'; return j.unit === s.unit || (j.unit === 'MADIN' && s.madin); };
      var gambarDaftar = function () {
        var box = $('#insDaftar', el), j = jenisIni();
        $('#insJml', el).textContent = '· ' + Object.keys(dipilih).length + ' dipilih';
        if (!j) { box.innerHTML = '<div class="abu">Pilih jenis tagihan dulu.</div>'; tampil = []; return; }
        if (!semuaSantri) { box.innerHTML = '<div class="abu">Memuat daftar santri…</div>'; return; }
        var q = ($('#insCari', el).value || '').trim().toLowerCase();
        tampil = semuaSantri.filter(function (s) { return s.status === 'aktif' && sasaranCocok(j, s) && (!q || (s.nama + ' ' + (s.nis || '') + ' ' + (s.kelas || '')).toLowerCase().indexOf(q) > -1); });
        box.innerHTML = tampil.length ? tampil.slice(0, 300).map(function (s) { return '<label class="ins-s"><input type="checkbox" data-sid="' + esc(s.id) + '"' + (dipilih[s.id] ? ' checked' : '') + '><span><b>' + esc(s.nama) + '</b><small>' + esc([s.nis, s.kelas, s.kamar].filter(Boolean).join(' · ')) + '</small></span></label>'; }).join('') + (tampil.length > 300 ? '<div class="abu">+' + (tampil.length - 300) + ' santri lagi, persempit pencarian.</div>' : '') : '<div class="abu">Tidak ada santri yang cocok di unit ' + esc(j.unit) + '.</div>';
      };
      var muatSantri = function () { gambarDaftar(); if (semuaSantri) return; Q('santri.list', {}).then(function (rows) { semuaSantri = rows || []; gambarDaftar(); }).catch(UI.galat); };
      $('#insCari', el).addEventListener('input', function (e) { e.stopPropagation(); gambarDaftar(); });
      $('[name=id_jenis]', el).addEventListener('change', function () { dipilih = {}; if (mode === 'pilih') gambarDaftar(); });
      $('#insDaftar', el).addEventListener('change', function (e) { var c = e.target.closest('[data-sid]'); if (!c) return; if (c.checked) dipilih[c.dataset.sid] = 1; else delete dipilih[c.dataset.sid]; $('#insJml', el).textContent = '· ' + Object.keys(dipilih).length + ' dipilih'; });
      el._dipilih = function () { return Object.keys(dipilih); };
      var hitung = debounce(function () { var f = UI.form(el); if (!f.id_jenis || !angka(f.nominal) || !f.jatuh_tempo) return; if (mode === 'pilih' && !Object.keys(dipilih).length) { $('#insRingkas div', el).textContent = 'Centang santri yang akan ditagih.'; return; } T('tagihan.hitung', { id_jenis: f.id_jenis, nominal: angka(f.nominal), jatuh_tempo: f.jatuh_tempo, sasaran: { mode: mode, ids: Object.keys(dipilih), kelas: (f.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(String) } }).then(function (r) { $('#insRingkas', el).innerHTML = ikon('santri') + '<div>Sasaran: <b>' + r.jumlah + ' santri</b> · Total <b>' + rp(r.total) + '</b></div>'; }).catch(function (er) { $('#insRingkas', el).innerHTML = ikon('peringatan') + '<div>' + esc(er.message) + '</div>'; }); }, 500);
      el.addEventListener('input', hitung); el.addEventListener('change', hitung);
      el.addEventListener('click', function (e) { var m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; $$('[data-mode]', el).forEach(function (x) { x.classList.toggle('aktif', x === m); }); $('#pilKelas', el).hidden = mode !== 'kelas'; $('#pilSantri', el).hidden = mode !== 'pilih'; if (mode === 'pilih') muatSantri(); hitung(); }
        var pb = e.target.closest('[data-pil]'); if (pb) { if (pb.dataset.pil === 'kosong') dipilih = {}; else tampil.slice(0, 300).forEach(function (s) { dipilih[s.id] = 1; }); gambarDaftar(); hitung(); } });
      el._mode = function () { return mode; };
    },
    saatOk: function (el) { var f = UI.form(el); if (el._mode() === 'pilih' && !el._dipilih().length) { UI.toast('Centang minimal satu santri.', 'tunggu'); return false; } return T('tagihan.insidental', { id_jenis: f.id_jenis, nominal: angka(f.nominal), jatuh_tempo: f.jatuh_tempo, keterangan: f.keterangan, ajukan: !!f.ajukan, sasaran: { mode: el._mode(), ids: el._dipilih(), kelas: (f.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(String) } }).then(function (r) { UI.toast(r.pesan); HST.tagihan = HST.tagihan || {}; HST.tagihan.tab = 'unit'; Router.muatUlang(); }); } });
}
function putuskan(batch, setuju) {
  UI.modal({ judul: setuju ? 'Setujui tagihan unit' : 'Kembalikan ke Admin Unit', ok: setuju ? 'Setujui & Terbitkan' : 'Kembalikan',
    isi: (setuju ? '<p>Tagihan langsung terbit dan tampil di portal wali.</p>' : '') + '<div class="f"><label>Catatan' + (setuju ? '' : ' <span class="wajib">*</span>') + '</label><textarea class="in" name="catatan"></textarea></div>',
    saatOk: function (el) { var c = UI.form(el).catatan; if (!setuju && !c.trim()) { UI.toast('Isi catatan pengembalian.', 'tunggu'); return false; } return T('tagihan.putuskan', { batch: batch, setuju: setuju, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}

/* ================= v1.7.0 — Ubah tagihan per santri & tarif khusus ================= */
var UbahTg = {
  /* Form ubah satu tagihan yang sudah terbit. t: {id, jenis, periode, jatuh_tempo, nominal, potongan, total, terbayar} */
  formUbah: function (t, namaSantri, langsung) {
    UI.modal({ judul: 'Ubah jumlah tagihan', sub: namaSantri + ' · ' + t.jenis + ' ' + (t.periode ? periodeTeks(t.periode) : 'jatuh tempo ' + tgl(t.jatuh_tempo)), ok: langsung ? 'Simpan perubahan' : 'Ajukan ke Kabag',
      isi: '<div class="ut-lama"><div><small>Sekarang</small><b>' + rp(t.total) + '</b>' + (t.potongan ? '<span>nominal ' + rp(t.nominal) + ' − potongan ' + rp(t.potongan) + '</span>' : '') + '</div><div><small>Sudah dibayar</small><b>' + (t.terbayar ? rp(t.terbayar) : '–') + '</b></div></div>' +
        '<div class="grid g2"><div class="f"><label>Nominal baru <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" value="' + Number(t.nominal).toLocaleString('id-ID') + '"></div></div>' +
        '<div class="f"><label>Potongan</label><div class="rp-in"><input class="in" name="potongan" inputmode="numeric" value="' + (t.potongan ? Number(t.potongan).toLocaleString('id-ID') : '') + '" placeholder="0"></div></div></div>' +
        '<div class="ut-hasil" id="utHasil"></div>' +
        '<div class="f"><label>Alasan <span class="wajib">*</span></label><input class="in" name="alasan" maxlength="200" placeholder="mis. Keringanan karena orang tua sakit"></div>' +
        (langsung ? '<p class="bantu">' + ikon('info', 'k') + '<span>Perubahan langsung berlaku dan tercatat di log.</span></p>' : '<p class="bantu">' + ikon('info', 'k') + '<span>Tagihan tetap seperti sekarang sampai disetujui Kabag Keuangan.</span></p>'),
      siap: function (el) {
        UI.rpInput($('[name=nominal]', el)); UI.rpInput($('[name=potongan]', el));
        var hitung = function () {
          var n = angka($('[name=nominal]', el).value), p = angka($('[name=potongan]', el).value), tot = n - p, sel = tot - t.total;
          var salah = p > n ? 'Potongan lebih besar dari nominal.' : tot < t.terbayar ? 'Total baru kurang dari yang sudah dibayar (' + rp(t.terbayar) + ').' : '';
          $('#utHasil', el).className = 'ut-hasil' + (salah ? ' salah' : '');
          $('#utHasil', el).innerHTML = salah ? ikon('peringatan', 'k') + '<span>' + salah + '</span>' : '<span>Total baru</span><b>' + rp(tot) + '</b>' + (sel ? '<em class="' + (sel < 0 ? 'turun' : 'naik') + '">' + (sel < 0 ? '−' : '+') + rp(Math.abs(sel)) + '</em>' : '') +
            (t.terbayar ? '<small>Sisa ' + rp(Math.max(0, tot - t.terbayar)) + (tot === t.terbayar ? ' · menjadi lunas' : '') + '</small>' : '');
        };
        el.addEventListener('input', hitung); hitung();
        setTimeout(function () { var i = $('[name=nominal]', el); i.focus(); i.select(); }, 80);
      },
      saatOk: function (el) {
        var f = UI.form(el), n = angka(f.nominal), p = angka(f.potongan);
        if (p > n || n - p < t.terbayar) { UI.toast('Periksa nominal dan potongan.', 'tunggu'); return false; }
        if (n === t.nominal && p === (t.potongan || 0)) { UI.toast('Nominal belum diubah.', 'tunggu'); return false; }
        if (String(f.alasan).trim().length < 5) { UI.toast('Tulis alasan perubahan.', 'tunggu'); $('[name=alasan]', el).focus(); return false; }
        return T('ubahTagihan.ajukan', { id_tagihan: t.id, nominal: n, potongan: p, alasan: f.alasan }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
      } });
  },
  /* Form tarif khusus per santri. s: santri, u: data d.ubah dari santri.detail */
  formTarif: function (s, u) {
    var jenis = u.jenis_rutin, kini = bulanIniTeks();
    UI.modal({ judul: 'Tarif khusus santri', sub: s.nama, lebar: true, ok: u.langsung ? 'Aktifkan' : 'Ajukan ke Kabag',
      isi: '<div class="f"><label>Jenis tagihan rutin <span class="wajib">*</span></label><select class="in" name="id_jenis">' + UI.pilihan(jenis.map(function (j) { return { v: j.id, l: j.unit + ' · ' + j.nama + ' (biasa ' + rp(j.tarif) + ')' }; }), jenis[0] && jenis[0].id) + '</select></div>' +
        '<div class="grid g3"><div class="f"><label>Nominal per bulan <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div><span class="bantu">Isi 0 bila dibebaskan.</span></div>' +
        '<div class="f"><label>Mulai bulan <span class="wajib">*</span></label><input class="in" type="month" name="mulai" value="' + kini + '"></div>' +
        '<div class="f"><label>Sampai bulan</label><input class="in" type="month" name="sampai"><span class="bantu">Kosongkan bila tanpa batas.</span></div></div>' +
        '<label class="cek-baris" id="tsPotBaris"><input type="checkbox" name="pakai_potongan"> Potongan ' + esc(s.kategori_potongan || '') + ' tetap dihitung dari nominal ini</label>' +
        '<label class="cek-baris"><input type="checkbox" name="sesuaikan" checked> Sesuaikan juga tagihan yang sudah terbit mulai bulan tersebut</label>' +
        '<div class="ts-pratinjau" id="tsPra"></div>' +
        '<div class="f"><label>Alasan <span class="wajib">*</span></label><input class="in" name="alasan" maxlength="200" placeholder="mis. Anak guru, SPP setengah"></div>' +
        (u.langsung ? '' : '<p class="bantu">' + ikon('info', 'k') + '<span>Berlaku setelah disetujui Kabag Keuangan.</span></p>'),
      siap: function (el) {
        UI.rpInput($('[name=nominal]', el));
        var potBaris = $('#tsPotBaris', el);
        var pra = debounce(function () {
          var f = UI.form(el), j = jenis.filter(function (x) { return x.id === f.id_jenis; })[0];
          potBaris.hidden = !(j && j.potongan);
          if (!f.sesuaikan || !f.mulai || f.nominal === '') { $('#tsPra', el).innerHTML = ''; return; }
          API.panggil('tarifSantri.pratinjau', { id_orang: s.id, id_jenis: f.id_jenis, nominal: angka(f.nominal), mulai: f.mulai, sampai: f.sampai || '', pakai_potongan: !!f.pakai_potongan }, { diam: true }).then(function (r) {
            var h = r.ubah.length ? '<b>' + r.ubah.length + ' tagihan terbit ikut berubah:</b> ' + r.ubah.map(function (x) { return periodeTeks(x.periode) + ' ' + rp(x.total_lama) + ' → ' + rp(x.total_baru); }).join(', ') : 'Belum ada tagihan terbit yang perlu disesuaikan.';
            if (r.lewati.length) h += '<br><span class="merah">Tidak bisa disesuaikan: ' + r.lewati.map(function (x) { return periodeTeks(x.periode) + ' (' + x.alasan + ')'; }).join(', ') + '</span>';
            $('#tsPra', el).innerHTML = ikon('info', 'k') + '<div>' + h + '</div>';
          }).catch(function () { });
        }, 400);
        el.addEventListener('input', pra); el.addEventListener('change', pra); pra();
        setTimeout(function () { $('[name=nominal]', el).focus(); }, 80);
      },
      saatOk: function (el) {
        var f = UI.form(el);
        if (f.nominal === '' || f.nominal == null) { UI.toast('Isi nominal per bulan (0 bila dibebaskan).', 'tunggu'); return false; }
        if (!f.mulai) { UI.toast('Pilih bulan mulai.', 'tunggu'); return false; }
        if (f.sampai && f.sampai < f.mulai) { UI.toast('Bulan selesai harus setelah bulan mulai.', 'tunggu'); return false; }
        if (String(f.alasan).trim().length < 5) { UI.toast('Tulis alasan tarif khusus.', 'tunggu'); return false; }
        return T('tarifSantri.simpan', { id_orang: s.id, id_jenis: f.id_jenis, nominal: angka(f.nominal), mulai: f.mulai, sampai: f.sampai || '', pakai_potongan: !!f.pakai_potongan, sesuaikan: !!f.sesuaikan, alasan: f.alasan })
          .then(function (r) { UI.toast(r.pesan); Router.muatUlang(); });
      } });
  },
  putuskan: function (jenis, id, setuju) {
    var aksi = jenis === 'tarif' ? 'tarifSantri.putuskan' : 'ubahTagihan.putuskan';
    UI.modal({ judul: setuju ? 'Setujui perubahan' : 'Tolak perubahan', ok: setuju ? 'Setujui' : 'Tolak',
      isi: (setuju ? '<p>' + (jenis === 'tarif' ? 'Tarif khusus langsung aktif untuk tagihan berikutnya.' : 'Jumlah tagihan langsung berubah dan tampil di portal wali.') + '</p>' : '') +
        '<div class="f"><label>Catatan' + (setuju ? '' : ' <span class="wajib">*</span>') + '</label><textarea class="in" name="catatan" maxlength="200"></textarea></div>',
      saatOk: function (el) { var c = UI.form(el).catatan; if (!setuju && !String(c).trim()) { UI.toast('Isi alasan penolakan.', 'tunggu'); return false; } return T(aksi, { id: id, setuju: setuju, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
  },
  hentikan: function (r) {
    var ajuan = r.status === 'diajukan';
    UI.konfirmasi(ajuan ? 'Batalkan pengajuan' : 'Hentikan tarif khusus', ajuan ? 'Pengajuan tarif khusus ' + esc(r.jenis) + ' dibatalkan.' : 'Tarif khusus ' + esc(r.jenis) + ' untuk ' + esc(r.santri) + ' berhenti. Tagihan mulai bulan depan kembali ke tarif biasa; tagihan yang sudah terbit tidak berubah.', ajuan ? 'Batalkan' : 'Hentikan', true)
      .then(function (y) { if (y) T('tarifSantri.hentikan', { id: r.id }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); }).catch(UI.galat); });
  },
  batalUbah: function (id) {
    UI.konfirmasi('Batalkan pengajuan', 'Pengajuan perubahan tagihan ini dibatalkan.', 'Batalkan', true).then(function (y) { if (y) T('ubahTagihan.batal', { id: id }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); }).catch(UI.galat); });
  },
  labelTarif: function (r) { return rp(r.nominal) + '/bln · ' + periodeTeks(r.mulai) + (r.sampai ? ' s.d. ' + periodeTeks(r.sampai) : ' dst.') + (r.pakai_potongan ? ' · potongan tetap' : ''); }
};

/* Tab "Perubahan" di halaman Tarif & Tagihan */
function isiTabUbah(ctx, x) {
  var st = ctx.st, f = st.fUbah || 'tunggu', hp = UI.hp(), me = x.me, fokus = ctx.q.ref || '';
  var tunggu = function (r) { return r.status === 'diajukan'; };
  var nT = x.ubah.filter(tunggu).length + x.tarif.filter(tunggu).length;
  var ubah = f === 'tunggu' ? x.ubah.filter(tunggu) : f === 'tarif' ? [] : x.ubah;
  var tarif = f === 'tunggu' ? x.tarif.filter(tunggu) : f === 'ubah' ? [] : x.tarif;
  var aksi = function (r, jenis) {
    if (r.status === 'diajukan' && x.boleh.putuskan && r.id_pengaju !== me) return '<button class="btn kecil" data-ut-putus="' + jenis + '|' + esc(r.id) + '|1">Setujui</button><button class="btn bahaya kecil" data-ut-putus="' + jenis + '|' + esc(r.id) + '|0">Tolak</button>';
    if (r.status === 'diajukan' && r.id_pengaju === me) return '<button class="btn hantu kecil" data-ut-batal="' + jenis + '|' + esc(r.id) + '">Batalkan</button>';
    if (jenis === 'tarif' && x.boleh.hentikan && (r.status === 'aktif' || r.status === 'terjadwal')) return '<button class="btn hantu kecil" data-ut-henti="' + esc(r.id) + '">Hentikan</button>';
    return '';
  };
  var kartuUbah = function (r) { var a = aksi(r, 'ubah');
    return '<div class="ut-item' + (fokus === r.id ? ' pilih' : '') + '"><div class="ut-atas"><div><span class="pil garis">Ubah tagihan</span> <a href="#/santri/' + esc(r.id_orang) + '"><b>' + esc(r.santri) + '</b></a><small>' + esc(r.jenis) + ' ' + esc(r.periode ? periodeTeks(r.periode) : '') + ' · ' + esc(r.unit) + '</small></div>' + UI.pilStatus(r.status) + '</div>' +
      '<div class="ut-angka"><s>' + rp(r.total_lama) + '</s>' + ikon('kanan', 'k') + '<b>' + rp(r.total_baru) + '</b>' + (r.potongan_baru ? '<small>(nominal ' + rp(r.nominal_baru) + ' − potongan ' + rp(r.potongan_baru) + ')</small>' : '') + '</div>' +
      '<p class="ut-alasan">' + esc(r.alasan) + '</p>' + (r.catatan ? '<p class="ut-cat">Catatan: ' + esc(r.catatan) + '</p>' : '') +
      '<small class="ut-oleh">' + (r.otomatis ? 'Otomatis dari tarif khusus' : 'Diajukan ' + esc(r.oleh)) + ' · ' + tgl(r.waktu, true) + (r.penyetuju && r.status !== 'diajukan' ? ' · diputus ' + esc(r.penyetuju) : '') + '</small>' + (a ? '<div class="ut-aksi">' + a + '</div>' : '') + '</div>'; };
  var kartuTarif = function (r) { var a = aksi(r, 'tarif');
    return '<div class="ut-item' + (fokus === r.id ? ' pilih' : '') + '"><div class="ut-atas"><div><span class="pil info">Tarif khusus</span> <a href="#/santri/' + esc(r.id_orang) + '"><b>' + esc(r.santri) + '</b></a><small>' + esc(r.jenis) + ' · ' + esc(r.unit) + '</small></div>' + UI.pilStatus(r.status) + '</div>' +
      '<div class="ut-angka"><b>' + esc(UbahTg.labelTarif(r)) + '</b></div><p class="ut-alasan">' + esc(r.alasan) + '</p>' + (r.catatan ? '<p class="ut-cat">Catatan: ' + esc(r.catatan) + '</p>' : '') +
      '<small class="ut-oleh">Diajukan ' + esc(r.oleh) + ' · ' + tgl(r.waktu, true) + (r.sesuaikan ? ' · tagihan terbit ikut disesuaikan' : '') + '</small>' + (a ? '<div class="ut-aksi">' + a + '</div>' : '') + '</div>'; };
  var semua = tarif.map(function (r) { return { w: r.waktu, h: kartuTarif(r) }; }).concat(ubah.map(function (r) { return { w: r.waktu, h: kartuUbah(r) }; })).sort(function (a, b) { return String(b.w).localeCompare(String(a.w)); });
  return '<div class="kartu"><div class="kartu-kepala"><div><h3>Perubahan tagihan per santri</h3><small>' + (Sesi.is('ADMIN_UNIT') ? 'Pengajuan Anda disetujui Kabag Keuangan sebelum berlaku.' : x.boleh.putuskan ? 'Tinjau pengajuan dari Admin Unit. Untuk mengubah, buka detail santri → tab Tagihan.' : '') + '</small></div></div>' +
    '<div class="chip-hp mb">' + [['tunggu', 'Menunggu (' + nT + ')'], ['ubah', 'Ubah tagihan'], ['tarif', 'Tarif khusus'], ['semua', 'Semua']].map(function (c) { return '<button type="button" data-fubah="' + c[0] + '" class="' + (f === c[0] ? 'aktif' : '') + '">' + c[1] + '</button>'; }).join('') + '</div>' +
    (semua.length ? '<div class="ut-daftar">' + semua.map(function (z) { return z.h; }).join('') + '</div>' : UI.kosong(f === 'tunggu' ? 'Tidak ada yang menunggu' : 'Belum ada perubahan', 'Ubah jumlah tagihan atau atur tarif khusus dari halaman detail santri.', 'tagihan')) + '</div>';
}
