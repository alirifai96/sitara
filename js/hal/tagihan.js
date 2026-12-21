/* Halaman: Tarif, Jenis Tagihan, Kalender (F31) & Tagihan Unit (F15). */
Router.daftar('tagihan', {
  judul: 'Tarif & Tagihan',
  muat: function () { return [['tarif.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = ctx.q.batch ? 'unit' : (st.tab === 'tarif' ? 'jenis' : st.tab || (Sesi.is('KABAG') ? 'unit' : 'jenis'));
    st.ubahKal = st.ubahKal || {};
    var ta = st.ta || '';
    return Promise.all([Q('tarif.data', ta ? { ta: ta } : {}), st.tab === 'unit' ? Q('tagihan.batch', {}) : Promise.resolve(null)]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], batch = h[1]; st.ta = d.ta;
      var hp = UI.hp(), ubahKal = st.ubahKal;
      var namaJ = {}; d.jenis.forEach(function (j) { namaJ[j.id] = j; });
      var tabs = { jenis: 'Jenis & tarif', kalender: 'Kalender', unit: 'Insidental' };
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
                  (d.boleh.ubah ? '<button type="button" class="btn dua kecil jt-tambah" data-tarif="" data-untuk="' + esc(j.id) + '">' + ikon('tambah', 'k') + (tf.length ? ' Tarif khusus jenjang/kelas' : ' Isi tarif') + '</button>' : '')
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
          var info = Sesi.is('ADMIN_UNIT') ? 'Draf → ajukan → disetujui Kabag Keuangan → tampil di portal wali.' : Sesi.is('KABAG') ? 'Tinjau tagihan yang diajukan Admin Unit.' : 'Admin dapat menerbitkan langsung.';
          return '<div class="kartu"><div class="kartu-kepala"><div><h3>Tagihan insidental</h3><small>' + info + '</small></div><div class="kanan">' + (Sesi.is('ADMIN', 'ADMIN_UNIT') ? '<button class="btn kecil" id="insBaru">' + ikon('tambah', 'k') + ' Buat tagihan</button>' : '') + '</div></div>' +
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
          (Sesi.is('ADMIN') ? '<button class="btn dua kecil" id="terbitRutin">' + ikon('kirim', 'k') + ' Terbitkan sekarang</button>' : '') + '</div>' +
        '<div class="seg tg-tab mb" role="tablist">' + Object.keys(tabs).map(function (k) { return '<button type="button" role="tab" data-tab="' + k + '" class="' + (st.tab === k ? 'aktif' : '') + '" aria-selected="' + (st.tab === k) + '">' + tabs[k] + '</button>'; }).join('') + '</div>' + isi[st.tab]();
      ctx.el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; if (ctx.q.batch) location.hash = '#/tagihan'; else Router.tampilkan({ diam: true }); return; }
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
    isi: '<div class="grid g2"><div class="f"><label>Unit <span class="wajib">*</span></label><select class="in" name="unit"' + (Sesi.is('ADMIN_UNIT') ? ' disabled' : '') + '>' + UI.pilihan(Sesi.boot.unit, j.unit) + '</select></div><div class="f"><label>Tipe</label><select class="in" name="tipe">' + UI.pilihan([{ v: 'rutin', l: 'Rutin bulanan' }, { v: 'insidental', l: 'Insidental' }], j.tipe) + '</select></div></div>' +
      '<div class="f"><label>Nama <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(j.nama || '') + '" placeholder="mis. SPP Bulanan SMK"></div>' +
      '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="berlaku_potongan"' + (j.berlaku_potongan ? ' checked' : '') + '> Potongan yatim/dhuafa/beasiswa berlaku</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="aktif"' + (j.aktif ? ' checked' : '') + '> Aktif</label>',
    saatOk: function (el) { var f = UI.form(el); if (Sesi.is('ADMIN_UNIT')) f.unit = Sesi.boot.me.unit; f.id = id || ''; return T('jenis.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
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
  UI.modal({ judul: 'Tagihan Insidental' + (Sesi.is('ADMIN_UNIT') ? ' – ' + Sesi.boot.me.unit : ''), lebar: true, ok: Sesi.is('ADMIN') ? 'Terbitkan' : 'Simpan Draf',
    isi: '<div class="grid g3"><div class="f"><label>Jenis tagihan <span class="wajib">*</span></label><select class="in" name="id_jenis">' + UI.pilihan(jenis.map(function (j) { return { v: j.id, l: j.unit + ' · ' + j.nama }; }), '') + '</select></div><div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in" name="nominal" inputmode="numeric"></div></div><div class="f"><label>Jatuh tempo <span class="wajib">*</span></label><input class="in" type="date" name="jatuh_tempo"></div></div>' +
      '<div class="f"><label>Keterangan</label><input class="in" name="keterangan" placeholder="mis. Ujian Akhir Semester Ganjil"></div>' +
      '<div class="f"><label>Sasaran</label><div class="seg"><button type="button" class="aktif" data-mode="semua">Semua santri aktif unit</button><button type="button" data-mode="kelas">Kelas tertentu</button></div></div><div id="pilKelas" hidden class="f"><label>Kelas (pisahkan koma)</label><input class="in" name="kelas" placeholder="mis. IX-A, IX-B"></div>' +
      '<div class="alert info" id="insRingkas">' + ikon('info') + '<div>Pilih jenis dan nominal untuk melihat jumlah santri sasaran.</div></div>' +
      (Sesi.is('ADMIN_UNIT') ? '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="ajukan" checked> Langsung ajukan ke Kabag Keuangan</label>' : ''),
    siap: function (el) {
      var mode = 'semua'; UI.rpInput($('[name=nominal]', el));
      var hitung = debounce(function () { var f = UI.form(el); if (!f.id_jenis || !angka(f.nominal) || !f.jatuh_tempo) return; T('tagihan.hitung', { id_jenis: f.id_jenis, nominal: angka(f.nominal), jatuh_tempo: f.jatuh_tempo, sasaran: { mode: mode, kelas: (f.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(String) } }).then(function (r) { $('#insRingkas', el).innerHTML = ikon('santri') + '<div>Sasaran: <b>' + r.jumlah + ' santri</b> · Total <b>' + rp(r.total) + '</b></div>'; }).catch(function (er) { $('#insRingkas', el).innerHTML = ikon('peringatan') + '<div>' + esc(er.message) + '</div>'; }); }, 500);
      el.addEventListener('input', hitung); el.addEventListener('change', hitung);
      el.addEventListener('click', function (e) { var m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; $$('[data-mode]', el).forEach(function (x) { x.classList.toggle('aktif', x === m); }); $('#pilKelas', el).hidden = mode !== 'kelas'; hitung(); } });
      el._mode = function () { return mode; };
    },
    saatOk: function (el) { var f = UI.form(el); return T('tagihan.insidental', { id_jenis: f.id_jenis, nominal: angka(f.nominal), jatuh_tempo: f.jatuh_tempo, keterangan: f.keterangan, ajukan: !!f.ajukan, sasaran: { mode: el._mode(), kelas: (f.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(String) } }).then(function (r) { UI.toast(r.pesan); HST.tagihan = HST.tagihan || {}; HST.tagihan.tab = 'unit'; Router.muatUlang(); }); } });
}
function putuskan(batch, setuju) {
  UI.modal({ judul: setuju ? 'Setujui tagihan unit' : 'Kembalikan ke Admin Unit', ok: setuju ? 'Setujui & Terbitkan' : 'Kembalikan',
    isi: (setuju ? '<p>Tagihan langsung terbit dan tampil di portal wali.</p>' : '') + '<div class="f"><label>Catatan' + (setuju ? '' : ' <span class="wajib">*</span>') + '</label><textarea class="in" name="catatan"></textarea></div>',
    saatOk: function (el) { var c = UI.form(el).catatan; if (!setuju && !c.trim()) { UI.toast('Isi catatan pengembalian.', 'tunggu'); return false; } return T('tagihan.putuskan', { batch: batch, setuju: setuju, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
