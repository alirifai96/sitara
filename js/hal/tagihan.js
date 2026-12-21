/* Halaman: Tarif, Jenis Tagihan, Kalender (F31) & Tagihan Unit (F15). */
Router.daftar('tagihan', {
  judul: 'Tarif & Tagihan',
  muat: function () { return [['tarif.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = ctx.q.batch ? 'unit' : (st.tab || (Sesi.is('KABAG') ? 'unit' : 'kalender'));
    var ta = st.ta || '';
    return Promise.all([Q('tarif.data', ta ? { ta: ta } : {}), st.tab === 'unit' ? Q('tagihan.batch', {}) : Promise.resolve(null)]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], batch = h[1]; st.ta = d.ta;
      var namaJ = {}; d.jenis.forEach(function (j) { namaJ[j.id] = j; });
      var tabs = { jenis: 'Jenis Tagihan', tarif: 'Tarif', kalender: 'Kalender Tagihan', unit: 'Tagihan Insidental / Unit' };
      var y0 = Number(d.ta.slice(0, 4)), bulan = ['07', '08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06'].map(function (m) { return (Number(m) >= 7 ? y0 : y0 + 1) + '-' + m; });
      var isi = {
        jenis: function () {
          return '<div class="kartu-kepala"><h3>Jenis Tagihan</h3><div class="kanan">' + (d.boleh.ubah ? '<button class="btn kecil" data-jenis="">' + ikon('tambah', 'k') + ' Jenis Tagihan</button>' : '') + '</div></div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Unit</th><th>Nama</th><th>Tipe</th><th>Potongan berlaku</th><th>Status</th><th></th></tr></thead><tbody>' +
            (d.jenis.length ? d.jenis.map(function (j) { return '<tr><td><span class="tbl">' + esc(j.unit) + '</span></td><td><b>' + esc(j.nama) + '</b></td><td>' + (j.tipe === 'rutin' ? 'Rutin bulanan' : 'Insidental') + '</td><td>' + (j.berlaku_potongan ? 'Ya' : 'Tidak') + '</td><td>' + UI.pilStatus(j.aktif ? 'aktif' : 'nonaktif') + '</td><td class="n">' + (d.boleh.ubah ? '<button class="btn ikon" data-jenis="' + esc(j.id) + '">' + ikon('ubah', 'k') + '</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="6">' + UI.kosong('Belum ada jenis tagihan', 'Tambahkan SPP, syahriah, uang makan, dll.', 'tagihan') + '</td></tr>') + '</tbody></table></div>';
        },
        tarif: function () {
          return '<div class="kartu-kepala"><div><h3>Tarif</h3><small>Tarif paling spesifik (kelas → jenjang → umum) yang dipakai.</small></div><div class="kanan">' + (d.boleh.ubah ? '<button class="btn kecil" data-tarif="">' + ikon('tambah', 'k') + ' Tarif</button>' : '') + '</div></div><div class="tabel-bungkus"><table class="t"><thead><tr><th>Jenis</th><th>Unit</th><th>Jenjang</th><th>Kelas</th><th class="n">Nominal</th><th>Status</th><th></th></tr></thead><tbody>' +
            (d.tarif.length ? d.tarif.map(function (t) { return '<tr><td><b>' + esc((namaJ[t.id_jenis] || {}).nama || t.id_jenis) + '</b></td><td><span class="tbl">' + esc(t.unit) + '</span></td><td>' + esc(t.jenjang || 'Semua') + '</td><td>' + esc(t.kelas || 'Semua') + '</td><td class="n"><b>' + rp(t.nominal) + '</b></td><td>' + UI.pilStatus(t.aktif ? 'aktif' : 'nonaktif') + '</td><td class="n">' + (d.boleh.ubah ? '<button class="btn ikon" data-tarif="' + esc(t.id) + '">' + ikon('ubah', 'k') + '</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="7">' + UI.kosong('Belum ada tarif', '', 'tagihan') + '</td></tr>') + '</tbody></table></div>';
        },
        kalender: function () {
          var rutin = d.jenis.filter(function (j) { return j.tipe === 'rutin'; });
          return '<div class="saring" style="align-items:center"><select class="in" id="pTa" style="max-width:220px">' + UI.pilihan([y0 - 1, y0, y0 + 1].map(function (y) { return { v: y + '/' + (y + 1), l: 'Tahun Ajaran ' + y + '/' + (y + 1) }; }), d.ta) + '</select>' +
            '<div class="legenda" style="flex:3"><span><i style="background:#1B4332"></i>Penuh (100%)</span><span><i style="background:#D4A017"></i>Separuh (50%)</span><span><i style="background:#E5E7EB"></i>Tidak ditagih</span>' + (d.boleh.kalender ? '<span>· Klik sel untuk mengubah</span>' : '') + '</div></div>' +
            '<div class="tabel-bungkus"><table class="t matriks"><thead><tr><th>Jenis tagihan</th>' + bulan.map(function (b) { return '<th style="text-align:center">' + BULAN[Number(b.slice(5)) - 1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
            (rutin.length ? rutin.map(function (j) { var tf = d.tarif.filter(function (t) { return t.id_jenis === j.id; })[0]; return '<tr><td><b>' + esc(j.nama) + '</b><div class="sub">Unit ' + esc(j.unit) + (tf ? ' · ' + rp(tf.nominal) + '/bln' : '') + '</div></td>' + bulan.map(function (b) { var v = d.kalender[j.id + '|' + b] || 'penuh'; return '<td style="text-align:center;padding:8px 4px"><button class="pil ' + (v === 'penuh' ? 'mukim' : v === 'separuh' ? '' : 'abu') + '" style="border:0;cursor:' + (d.boleh.kalender ? 'pointer' : 'default') + ';' + (v === 'separuh' ? 'background:#D4A017;color:#1B4332' : '') + '" data-sel="' + esc(j.id) + '|' + b + '" data-v="' + v + '">' + (v === 'penuh' ? 'Penuh' : v === 'separuh' ? 'Separuh' : 'Tidak') + '</button></td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="13">' + UI.kosong('Belum ada jenis tagihan rutin', '', 'tagihan') + '</td></tr>') + '</tbody></table></div>' +
            '<div class="kartu-kepala" style="border-top:1px solid var(--garis);border-bottom:0;flex-wrap:wrap"><div><h3>Ringkasan proyeksi tagihan per bulan</h3><small>Estimasi dari tarif × santri aktif sasaran</small></div><div class="kanan">' + (d.boleh.kalender ? '<button class="btn dua kecil" id="kalReset">Reset</button><button class="btn kecil" id="kalSimpan">' + ikon('simpan', 'k') + ' Simpan Kalender</button>' : '') + '</div></div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px;padding:0 20px 20px">' + d.proyeksi.map(function (p) { return '<div style="background:#F6F7F5;border-radius:10px;padding:10px 12px"><div style="font-size:12px;color:var(--teks-2)">' + BULAN[Number(p.periode.slice(5)) - 1] + ' ' + p.periode.slice(0, 4) + '</div><b class="angka">' + rp(p.total) + '</b></div>'; }).join('') + '</div>' +
            (Sesi.is('ADMIN') ? '<div class="alert info" style="margin:0 20px 20px">' + ikon('info') + '<div style="flex:1">Tagihan rutin terbit otomatis tiap tanggal 1. Untuk menerbitkan sekarang (aman diulang, tidak dobel):</div><button class="btn kecil" id="terbitRutin">Terbitkan bulan ini</button></div>' : '');
        },
        unit: function () {
          var fokus = ctx.q.batch || '';
          return '<div class="kartu-kepala"><div><h3>Tagihan Insidental / Unit</h3><small>' + (Sesi.is('ADMIN_UNIT') ? 'Draf → ajukan → disetujui Kabag Keuangan → tampil di portal wali.' : Sesi.is('KABAG') ? 'Tinjau tagihan yang diajukan Admin Unit.' : 'Admin dapat menerbitkan langsung.') + '</small></div><div class="kanan">' + (Sesi.is('ADMIN', 'ADMIN_UNIT') ? '<button class="btn kecil" id="insBaru">' + ikon('tambah', 'k') + ' Tagihan Insidental</button>' : '') + '</div></div>' +
            (batch && batch.length ? '<div class="tabel-bungkus"><table class="t"><thead><tr><th>Dibuat</th><th>Unit</th><th>Jenis</th><th>Jatuh tempo</th><th class="n">Santri</th><th class="n">Total</th><th>Status</th><th>Oleh</th><th></th></tr></thead><tbody>' +
              batch.map(function (b) { var aksi = '';
                if (Sesi.is('KABAG') && b.status === 'diajukan') aksi = '<button class="btn kecil" data-putus="' + esc(b.batch) + '|1">Setujui</button> <button class="btn bahaya kecil" data-putus="' + esc(b.batch) + '|0">Kembalikan</button>';
                if (Sesi.is('ADMIN_UNIT') && (b.status === 'draf' || b.status === 'dikembalikan')) aksi = '<button class="btn kecil" data-ajukan="' + esc(b.batch) + '">Ajukan</button> <button class="btn ikon" data-hapus="' + esc(b.batch) + '" title="Batalkan draf">' + ikon('hapus', 'k') + '</button>';
                return '<tr class="' + (fokus === b.batch ? 'pilih' : '') + '"><td>' + tgl(b.dibuat, true) + '</td><td><span class="tbl">' + esc(b.unit) + '</span></td><td><b>' + esc(b.jenis) + '</b>' + (b.keterangan ? '<div class="sub">' + esc(b.keterangan) + '</div>' : '') + (b.catatan ? '<div class="sub" style="color:#DC2626">Catatan Kabag: ' + esc(b.catatan) + '</div>' : '') + '</td><td>' + tgl(b.jatuh_tempo) + '</td><td class="n">' + b.jumlah + '</td><td class="n"><b>' + rp(b.total) + '</b></td><td>' + UI.pilStatus(b.status) + '</td><td>' + esc(b.oleh) + '</td><td><div class="aksi-sel">' + aksi + '</div></td></tr>'; }).join('') + '</tbody></table></div>'
              : UI.kosong('Belum ada tagihan insidental', 'Contoh: ujian semester, seragam, study tour.', 'tagihan'));
        }
      };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Tarif, Jenis Tagihan & Kalender</h1><p>Kelola jenis tagihan, nominal tarif per unit, dan jadwal penagihan bulanan santri.' + (d.unit ? ' Unit: <b>' + esc(d.unit) + '</b>' : '') + '</p></div></div>' +
        '<div class="tab mb">' + Object.keys(tabs).map(function (k) { return '<button data-tab="' + k + '" class="' + (st.tab === k ? 'aktif' : '') + '">' + tabs[k] + '</button>'; }).join('') + '</div><div class="kartu">' + isi[st.tab]() + '</div>';
      var ubahKal = {};
      ctx.el.addEventListener('click', function (e) {
        var t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; if (ctx.q.batch) location.hash = '#/tagihan'; else Router.tampilkan({ diam: true }); return; }
        var sel = e.target.closest('[data-sel]');
        if (sel && d.boleh.kalender) { var urut = ['penuh', 'separuh', 'tidak'], v = urut[(urut.indexOf(sel.dataset.v) + 1) % 3]; sel.dataset.v = v; ubahKal[sel.dataset.sel] = v; sel.textContent = v === 'penuh' ? 'Penuh' : v === 'separuh' ? 'Separuh' : 'Tidak'; sel.className = 'pil ' + (v === 'penuh' ? 'mukim' : v === 'separuh' ? '' : 'abu'); sel.style.background = v === 'separuh' ? '#D4A017' : ''; sel.style.color = v === 'separuh' ? '#1B4332' : ''; return; }
        var j = e.target.closest('[data-jenis]'); if (j) return formJenis(d, j.dataset.jenis);
        var tr = e.target.closest('[data-tarif]'); if (tr) return formTarif(d, tr.dataset.tarif);
        var p = e.target.closest('[data-putus]'); if (p) { var x = p.dataset.putus.split('|'); return putuskan(x[0], x[1] === '1'); }
        var a = e.target.closest('[data-ajukan]'); if (a) return UI.tombolSibuk(a, T('tagihan.ajukan', { batch: a.dataset.ajukan }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat);
        var hp = e.target.closest('[data-hapus]'); if (hp) return UI.konfirmasi('Batalkan draf', 'Draf tagihan ini akan dibatalkan.', 'Batalkan', true).then(function (y) { if (y) T('tagihan.hapusDraf', { batch: hp.dataset.hapus }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat); });
        if (e.target.closest('#insBaru')) return formInsidental(d);
        if (e.target.closest('#kalReset')) { ubahKal = {}; return Router.tampilkan({ diam: true }); }
        var ks = e.target.closest('#kalSimpan'); if (ks) { var sel2 = Object.keys(ubahKal).map(function (k) { var b = k.split('|'); return { id_jenis: b[0], bulan: b[1], ditagih: ubahKal[k] }; }); if (!sel2.length) return UI.toast('Belum ada perubahan.', 'info'); return UI.tombolSibuk(ks, T('kalender.simpan', { ta: d.ta, sel: sel2 }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); })).catch(UI.galat); }
        var tb = e.target.closest('#terbitRutin'); if (tb) return T('tagihan.terbitRutin', { pratinjau: true }).then(function (pr) {
          return UI.konfirmasi('Terbitkan tagihan rutin', '<b>' + pr.jumlah + '</b> tagihan baru senilai <b>' + rp(pr.total) + '</b> akan terbit untuk ' + periodeTeks(pr.periode) + '.' + (pr.jumlah ? '' : ' Semua tagihan bulan ini sudah terbit.'), 'Terbitkan').then(function (y) { if (y && pr.jumlah) return T('tagihan.terbitRutin', {}).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); });
        }).catch(UI.galat);
      });
      var pta = $('#pTa', ctx.el); if (pta) pta.addEventListener('change', function () { st.ta = pta.value; Router.tampilkan({ diam: true }); });
    });
  }
});
function formJenis(d, id) {
  var j = d.jenis.filter(function (x) { return x.id === id; })[0] || { unit: d.unit || Sesi.boot.me.unit || 'SMP', tipe: 'rutin', berlaku_potongan: true, aktif: true };
  UI.modal({ judul: id ? 'Ubah Jenis Tagihan' : 'Jenis Tagihan Baru',
    isi: '<div class="grid g2"><div class="f"><label>Unit <span class="wajib">*</span></label><select class="in" name="unit"' + (Sesi.is('ADMIN_UNIT') ? ' disabled' : '') + '>' + UI.pilihan(Sesi.boot.unit, j.unit) + '</select></div><div class="f"><label>Tipe</label><select class="in" name="tipe">' + UI.pilihan([{ v: 'rutin', l: 'Rutin bulanan' }, { v: 'insidental', l: 'Insidental' }], j.tipe) + '</select></div></div>' +
      '<div class="f"><label>Nama <span class="wajib">*</span></label><input class="in" name="nama" value="' + esc(j.nama || '') + '" placeholder="mis. SPP Bulanan SMK"></div>' +
      '<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="berlaku_potongan"' + (j.berlaku_potongan ? ' checked' : '') + '> Potongan yatim/dhuafa/beasiswa berlaku</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="aktif"' + (j.aktif ? ' checked' : '') + '> Aktif</label>',
    saatOk: function (el) { var f = UI.form(el); if (Sesi.is('ADMIN_UNIT')) f.unit = Sesi.boot.me.unit; f.id = id || ''; return T('jenis.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
function formTarif(d, id) {
  var t = d.tarif.filter(function (x) { return x.id === id; })[0] || { aktif: true };
  UI.modal({ judul: id ? 'Ubah Tarif' : 'Tarif Baru',
    isi: '<div class="f"><label>Jenis tagihan <span class="wajib">*</span></label><select class="in" name="id_jenis">' + UI.pilihan(d.jenis.map(function (j) { return { v: j.id, l: j.unit + ' · ' + j.nama }; }), t.id_jenis) + '</select></div>' +
      '<div class="grid g2"><div class="f"><label>Jenjang</label><input class="in" name="jenjang" value="' + esc(t.jenjang || '') + '" placeholder="Kosong = semua"></div><div class="f"><label>Kelas</label><input class="in" name="kelas" value="' + esc(t.kelas || '') + '" placeholder="Kosong = semua"></div></div>' +
      '<div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in" name="nominal" inputmode="numeric" value="' + (t.nominal ? Number(t.nominal).toLocaleString('id-ID') : '') + '"></div></div><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="aktif"' + (t.aktif ? ' checked' : '') + '> Aktif</label>',
    siap: function (el) { UI.rpInput($('[name=nominal]', el)); },
    saatOk: function (el) { var f = UI.form(el); f.id = id || ''; f.nominal = angka(f.nominal); return T('tarif.simpan', f).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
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
    saatOk: function (el) { var f = UI.form(el); return T('tagihan.insidental', { id_jenis: f.id_jenis, nominal: angka(f.nominal), jatuh_tempo: f.jatuh_tempo, keterangan: f.keterangan, ajukan: !!f.ajukan, sasaran: { mode: el._mode(), kelas: (f.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(String) } }).then(function (r) { UI.toast(r.pesan); HST.tagihan.tab = 'unit'; Router.muatUlang(); }); } });
}
function putuskan(batch, setuju) {
  UI.modal({ judul: setuju ? 'Setujui tagihan unit' : 'Kembalikan ke Admin Unit', ok: setuju ? 'Setujui & Terbitkan' : 'Kembalikan',
    isi: (setuju ? '<p>Tagihan langsung terbit dan tampil di portal wali.</p>' : '') + '<div class="f"><label>Catatan' + (setuju ? '' : ' <span class="wajib">*</span>') + '</label><textarea class="in" name="catatan"></textarea></div>',
    saatOk: function (el) { var c = UI.form(el).catatan; if (!setuju && !c.trim()) { UI.toast('Isi catatan pengembalian.', 'tunggu'); return false; } return T('tagihan.putuskan', { batch: batch, setuju: setuju, catatan: c }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }); } });
}
