/* SITARA — tarik.js: tarik tunai & pengembalian saldo (F29).
 * Tarik.form(idOrang)  : ajukan penarikan (staf/Kabag/Admin).
 * Tarik.buka(id)       : detail + Setujui/Tolak (Manajer Kopontren/Bendahara) atau Batalkan.
 * Tarik.cairkan(row)   : Manajer Kopontren (v2.0.37) memasukkan kode 6 angka dari wali → uang diserahkan + bukti dicetak.
 * Tarik.penyelesaian(id): daftar tunggakan & sisa saldo santri keluar/lulus.
 */
var Tarik = (function () {
  var LBL = { menunggu: ['Menunggu persetujuan', 'tunggu'], disetujui: ['Siap dicairkan', 'info'], dicairkan: ['Dicairkan', 'ok'], ditolak: ['Ditolak', 'gagal'], batal: ['Dibatalkan', 'abu'], kedaluwarsa: ['Kedaluwarsa', 'abu'] };
  function pil(st) { var l = LBL[st] || [st, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function selesai(r) { UI.toast(r.pesan); Router.muatUlang(); }

  /** Pilih santri lewat pencarian (daftar santri sesuai wewenang). */
  function pilihSantri(judul, lanjut) {
    var m = UI.modal({ judul: judul, sub: 'Cari santri', kaki: false,
      isi: '<div class="input-ik">' + ikon('cari') + '<input class="in" id="trQ" placeholder="Nama, NIS, atau NISN" autocomplete="off"></div><div id="trHasil" class="tr-hasil">' + UI.sk(48) + UI.sk(48) + '</div>' });
    Q('santri.list', {}).then(function (rows) {
      var q = $('#trQ', m.el), el = $('#trHasil', m.el);
      var gambar = function () {
        var k = q.value.trim().toLowerCase(), h = rows.filter(function (s) { return !k || (s.nama + ' ' + s.nis + ' ' + (s.nisn || '')).toLowerCase().indexOf(k) > -1; }).slice(0, 20);
        el.innerHTML = h.length ? '<div class="daftar-hp">' + h.map(function (s) { return '<button type="button" class="item-hp klik lk-item" data-s="' + esc(s.id) + '">' + UI.itemHp({ av: inisial(s.nama), judul: s.nama, sub: [s.nis, s.unit, s.kelas].filter(Boolean).join(' · '), kanan: rp(s.saldo || 0), kananSub: 'uang saku', panah: true }) + '</button>'; }).join('') + '</div>' : UI.kosong('Tidak ditemukan', '', 'cari');
      };
      q.addEventListener('input', debounce(gambar, 100)); gambar();
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-s]'); if (b) { m.tutup(); lanjut(b.dataset.s); } });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }

  function form(idOrang, keluar) {
    if (!idOrang) return pilihSantri('Ajukan tarik tunai', function (id) { form(id, keluar); });
    Q('tarik.penyelesaian', { id_orang: idOrang }, { paksa: true }).then(function (d) {
      var bebasSaku = Math.max(0, d.saku - d.saku_ditahan), bebasTab = Math.max(0, d.tabungan - d.tabungan_ditahan);
      UI.modal({ judul: keluar ? 'Pengembalian saldo santri keluar' : 'Ajukan tarik tunai', sub: d.santri.nama + ' · ' + d.santri.nis, ok: 'Kirim pengajuan',
        isi: '<div class="f"><label>Ambil dari</label><div class="tr-sumber">' +
            '<label class="tr-src saku"><input type="radio" name="sumber" value="saku"' + (bebasSaku || !bebasTab ? ' checked' : '') + '><span><b>Uang saku</b><small>Bisa ditarik ' + rp(bebasSaku) + (d.saku_ditahan ? ' · ditahan ' + rp(d.saku_ditahan) : '') + '</small></span></label>' +
            '<label class="tr-src tabung"><input type="radio" name="sumber" value="tabungan"' + (!bebasSaku && bebasTab ? ' checked' : '') + '><span><b>Tabungan</b><small>Bisa ditarik ' + rp(bebasTab) + (d.tabungan_ditahan ? ' · ditahan ' + rp(d.tabungan_ditahan) : '') + '</small></span></label></div></div>' +
          '<div class="f"><label for="trNom">Nominal</label><div class="rp-in"><input class="in besar" id="trNom" name="nominal" inputmode="numeric" placeholder="0"></div><button type="button" class="btn hantu kecil mt" id="trSemua">Tarik semua</button></div>' +
          '<div class="f"><label for="trAls">Alasan</label><input class="in" id="trAls" name="alasan" maxlength="200" placeholder="' + (keluar ? 'mis. Lulus / pindah sekolah' : 'mis. Ongkos pulang liburan') + '" value="' + (keluar ? 'Santri keluar / lulus' : '') + '"></div>' +
          (d.total_tunggakan ? '<div class="bantu gagal">' + ikon('peringatan', 'k') + '<span>Masih ada tunggakan <b>' + rp(d.total_tunggakan) + '</b>. Sebaiknya diselesaikan dulu di loket sebelum saldo dikembalikan.</span></div>' : '') +
          '<div class="bantu info">' + ikon('info', 'k') + '<span>Saldo langsung <b>ditahan</b> (tidak bisa dibelanjakan) sampai Manajer Kopontren memutuskan. Setelah disetujui, wali mendapat kode 6 angka di Portal Wali untuk mengambil uang di loket.</span></div>',
        siap: function (el) {
          var nom = $('#trNom', el); UI.rpInput(nom);
          $('#trSemua', el).addEventListener('click', function () { var tab = $('[name=sumber]:checked', el).value === 'tabungan'; nom.value = (tab ? bebasTab : bebasSaku).toLocaleString('id-ID'); });
          if (keluar) $('#trSemua', el).click();
        },
        saatOk: function (el) {
          var f = UI.form(el);
          if (!angka(f.nominal)) { UI.toast('Isi nominal.', 'gagal'); return false; }
          return T('tarik.ajukan', { id_orang: idOrang, sumber: f.sumber, nominal: angka(f.nominal), alasan: f.alasan, jenis: keluar ? 'keluar' : 'tarik' }).then(selesai);
        } });
    }).catch(UI.galat);
  }

  function isiDetail(r) {
    var langkah = r.butuh === 2 ? ['Manajer Kopontren', 'Bendahara'] : ['Manajer Kopontren'];
    return '<div class="kw-atas"><div><div class="kw-total">' + rp(r.nominal) + '</div><div class="sub">' + esc(r.santri) + ' · ' + esc(r.sumber_label) + (r.jenis === 'keluar' ? ' · santri keluar/lulus' : '') + '</div></div>' + pil(r.status) + '</div>' +
      '<div class="iz-detail"><div class="iz-baris"><span>Alasan</span><b>' + esc(r.alasan) + '</b></div><div class="iz-baris"><span>Diajukan</span><b>' + esc(r.pengaju) + ' · ' + tgl(r.waktu, true) + '</b></div>' +
      (r.setuju.length ? '<div class="iz-baris"><span>Disetujui</span><b>' + esc(r.setuju.join(', ')) + '</b></div>' : '') +
      (r.status === 'disetujui' ? '<div class="iz-baris"><span>Kode berlaku</span><b>s.d. ' + tgl(r.kode_sampai, true) + '</b></div>' : '') +
      (r.status === 'dicairkan' ? '<div class="iz-baris"><span>Dicairkan</span><b>' + tgl(r.dicairkan, true) + ' · ' + esc(r.kasir) + ' · ' + esc(r.no) + '</b></div>' : '') +
      (r.catatan ? '<div class="iz-baris"><span>Catatan</span><b>' + esc(r.catatan) + '</b></div>' : '') + '</div>' +
      (r.status === 'menunggu' ? '<div class="kw-langkah">' + langkah.map(function (l, i) { var s = r.setuju[i]; return '<span class="' + (s ? 'ok' : '') + '">' + (s ? ikon('centang', 'k') + ' ' + esc(s) : esc(i === 1 && r.kurang ? r.kurang : l)) + '</span>'; }).join('') + '</div>' +
        '<p class="sub">' + (r.butuh === 2 ? 'Nominal mencapai ambang: perlu Manajer Kopontren dan Bendahara. ' : '') + 'Saldo ditahan selama menunggu. Kedaluwarsa otomatis setelah 7 hari.</p>' : '');
  }
  function buka(id, rows) {
    var cari = rows ? Promise.resolve(rows) : Q('tarik.list', {}, { paksa: true }).then(function (d) { return d.rows; });
    cari.then(function (list) {
      var r = list.filter(function (x) { return x.id === id; })[0];
      if (!r) return UI.toast('Pengajuan tidak ditemukan.', 'gagal');
      var kaki = '<button class="btn dua" data-tutup>Tutup</button>';
      if ((r.status === 'menunggu' || r.status === 'disetujui') && (r.mine || Sesi.is('MANAJER_KOPONTREN', 'BENDAHARA'))) kaki += '<button class="btn dua" data-tr="batal">Batalkan</button>';
      if (r.boleh_putus) kaki += '<button class="btn dua" data-tr="tolak">Tolak</button><button class="btn" data-tr="setuju">' + ikon('centang', 'k') + ' Setujui</button>';
      if (r.status === 'disetujui' && Sesi.is('MANAJER_KOPONTREN')) kaki += '<button class="btn" data-tr="cairkan">' + ikon('uangsaku', 'k') + ' Cairkan</button>';
      var m = UI.modal({ judul: 'Tarik tunai ' + r.id, isi: isiDetail(r), kaki: kaki });
      $('.modal-kaki', m.el).classList.add('kw-kaki');
      $('.modal-kaki', m.el).addEventListener('click', function (e) {
        var b = e.target.closest('[data-tr]'); if (!b) return; var a = b.dataset.tr; m.tutup();
        if (a === 'setuju') UI.konfirmasi('Setujui tarik tunai', (r.butuh === 2 && !r.setuju.length ? 'Anda penyetuju pertama. Kode pencairan baru terbit setelah ' + (Sesi.is('MANAJER_KOPONTREN') ? 'Bendahara' : 'Manajer Kopontren') + ' juga menyetujui.' : 'Kode pencairan 6 angka akan dikirim ke wali, berlaku 3 hari.') + '<br><br><b>' + esc(r.santri) + '</b> · ' + esc(r.sumber_label) + ' · <b>' + rp(r.nominal) + '</b>', 'Setujui').then(function (y) { if (y) T('tarik.putuskan', { id: r.id, keputusan: 'setuju' }).then(selesai).catch(UI.galat); });
        else if (a === 'tolak') UI.modal({ judul: 'Tolak tarik tunai', sub: r.santri + ' · ' + rp(r.nominal), ok: 'Tolak', isi: '<div class="f"><label for="trCat">Alasan penolakan</label><textarea class="in" id="trCat" rows="3" maxlength="200"></textarea></div><div class="bantu">' + ikon('info', 'k') + '<span>Saldo yang ditahan dilepas kembali.</span></div>',
          saatOk: function (el) { var c = $('#trCat', el).value.trim(); if (c.length < 3) { UI.toast('Tulis alasan penolakan.', 'gagal'); return false; } return T('tarik.putuskan', { id: r.id, keputusan: 'tolak', catatan: c }).then(selesai); } });
        else if (a === 'batal') UI.konfirmasi('Batalkan pengajuan', 'Batalkan pengajuan tarik tunai ' + rp(r.nominal) + ' untuk ' + esc(r.santri) + '? Saldo dilepas kembali.', 'Batalkan', true).then(function (y) { if (y) T('tarik.batal', { id: r.id }).then(selesai).catch(UI.galat); });
        else if (a === 'cairkan') cairkan(r);
      });
    }).catch(UI.galat);
  }

  /** Pencairan di loket. r: {id, nominal, santri?, sumber_label}. */
  function cairkan(r, setelah) {
    UI.modal({ judul: 'Cairkan tarik tunai', sub: (r.santri ? r.santri + ' · ' : '') + r.sumber_label + ' · ' + rp(r.nominal), ok: 'Cairkan & cetak bukti',
      isi: '<div class="tr-cair-nom"><small>Serahkan uang</small><b>' + rp(r.nominal) + '</b></div>' +
        '<div class="f"><label for="trKode">Kode pencairan dari wali (6 angka)</label><input class="in besar tr-kode" id="trKode" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>Minta wali menunjukkan kode di Portal Wali (menu Uang saku → Tarik tunai). Kode berlaku 3 hari dan hanya bisa dipakai sekali. Salah 5 kali = dikunci.</span></div>',
      siap: function (el) { var k = $('#trKode', el); k.addEventListener('input', function () { k.value = k.value.replace(/\D/g, '').slice(0, 6); }); setTimeout(function () { k.focus(); }, 60); },
      saatOk: function (el) {
        var kode = $('#trKode', el).value;
        if (!/^\d{6}$/.test(kode)) { UI.toast('Kode harus 6 angka.', 'gagal'); return false; }
        return T('tarik.cairkan', { id: r.id, kode: kode }).then(function (x) {
          UI.toast(x.pesan); Struk.pratinjau(x.struk, 'BUKTI PENARIKAN');
          if (setelah) setelah(x); else Router.muatUlang();
        });
      } });
  }

  function penyelesaian(idOrang) {
    if (!idOrang) return pilihSantri('Penyelesaian santri keluar', penyelesaian);
    Q('tarik.penyelesaian', { id_orang: idOrang }, { paksa: true }).then(function (d) {
      var sisa = d.saku + d.tabungan;
      var m = UI.modal({ judul: 'Penyelesaian santri keluar / lulus', sub: d.santri.nama + ' · ' + [d.santri.nis, d.santri.unit, d.santri.kelas].filter(Boolean).join(' · '), lebar: true,
        isi: '<div class="tr-py">' +
            '<div class="tr-py-k ' + (d.total_tunggakan ? 'merah' : 'hijau') + '"><small>Tunggakan</small><b>' + rp(d.total_tunggakan) + '</b><span>' + (d.tunggakan.length ? d.tunggakan.length + ' tagihan belum lunas' : 'Tidak ada tunggakan') + '</span></div>' +
            '<div class="tr-py-k biru"><small>Uang saku</small><b>' + rp(d.saku) + '</b><span>' + (d.saku_ditahan ? 'ditahan ' + rp(d.saku_ditahan) : 'tidak ada yang ditahan') + '</span></div>' +
            '<div class="tr-py-k ungu"><small>Tabungan</small><b>' + rp(d.tabungan) + '</b><span>' + (d.tabungan_ditahan ? 'ditahan ' + rp(d.tabungan_ditahan) : 'tidak ada yang ditahan') + '</span></div></div>' +
          (d.tunggakan.length ? '<h4 class="tr-h4">Tagihan belum lunas</h4><div class="daftar-hp kartu">' + d.tunggakan.map(function (t) { return '<div class="item-hp">' + UI.itemHp({ judul: t.jenis, sub: t.unit + ' · ' + (/^\d{4}-\d{2}$/.test(t.periode) ? periodeTeks(t.periode) : t.periode), kanan: rp(t.sisa) }) + '</div>'; }).join('') + '</div>' : '') +
          (d.penarikan.length ? '<h4 class="tr-h4">Riwayat penarikan</h4><div class="daftar-hp kartu">' + d.penarikan.map(function (r) { return '<div class="item-hp">' + UI.itemHp({ ikon: 'penarikan', judul: r.sumber_label + ' · ' + rp(r.nominal), sub: tgl(r.waktu, true) + ' · ' + r.alasan, kananSub: pil(r.status), kanan: '' }) + '</div>'; }).join('') + '</div>' : '') +
          '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Langkah: 1) lunasi tunggakan di Loket, 2) ajukan pengembalian sisa uang saku dan tabungan, 3) setelah Kabag menyetujui, wali mengambil uang dengan kode pencairan.</span></div>',
        kaki: '<button class="btn dua" data-tutup>Tutup</button>' + (d.total_tunggakan && Sesi.is('STAF', 'PETUGAS_UNIT') ? '<button class="btn dua" data-py="loket">' + ikon('loket', 'k') + ' Bayar tunggakan</button>' : '') +
          (sisa > 0 ? '<button class="btn" data-py="kembali">' + ikon('penarikan', 'k') + ' Ajukan pengembalian saldo</button>' : '') });
      $('.modal-kaki', m.el).classList.add('kw-kaki');
      $('.modal-kaki', m.el).addEventListener('click', function (e) {
        var b = e.target.closest('[data-py]'); if (!b) return; m.tutup();
        if (b.dataset.py === 'loket') Loket.buka(idOrang); else form(idOrang, true);
      });
    }).catch(UI.galat);
  }

  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tarik]'); if (!b) return; e.preventDefault(); buka(b.dataset.tarik); });
  return { form: form, buka: buka, cairkan: cairkan, penyelesaian: penyelesaian, pil: pil, LBL: LBL };
})();

/* Halaman: Tarik Tunai */
Router.daftar('penarikan', {
  judul: 'Tarik Tunai',
  muat: function () { return [['tarik.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'aktif';
    return Q('tarik.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkas, boleh = d.boleh;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Tarik Tunai</h1><p>Penarikan uang saku & tabungan, pengembalian saldo santri keluar/lulus.</p></div><div class="aksi">' +
          '<button class="btn dua" id="trPy">' + ikon('santri', 'k') + ' Santri keluar</button><button class="btn" id="trBaru">' + ikon('tambah', 'k') + ' Ajukan</button></div></div>' +
        '<div class="grid g4 mb">' + kpiKartu('Menunggu persetujuan', String(r.menunggu), 'pengajuan', 'jam', r.menunggu ? 'emas' : '') + kpiKartu('Siap dicairkan', String(r.disetujui), 'kode sudah terbit', 'centang', 'biru') +
          kpiKartu('Saldo ditahan', rp(r.ditahan), 'belum bisa dibelanjakan', 'gembok', '') + kpiKartu('Dicairkan bulan ini', rp(r.cairBulan), '', 'uangsaku', 'hijau') + '</div>' +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="trCari" placeholder="Cari santri atau nomor…"></div>' +
          '<select class="in" id="trF">' + UI.pilihan([{ v: 'aktif', l: 'Berjalan (menunggu & siap)' }, { v: 'menunggu', l: 'Menunggu persetujuan' }, { v: 'disetujui', l: 'Siap dicairkan' }, { v: 'dicairkan', l: 'Dicairkan' }, { v: 'ditolak', l: 'Ditolak' }, { v: 'semua', l: 'Semua status' }], st.f) + '</select></div><div id="trTbl"></div></div>';
      var t = new Tabel({ el: $('#trTbl', ctx.el), cari: ['santri', 'id', 'alasan'], klik: function (x) { Tarik.buka(x.id, d.rows); }, kosong: 'Belum ada pengajuan',
        kartu: function (x) { return UI.itemHp({ ikon: 'penarikan', ikonWarna: x.status === 'menunggu' ? 'emas' : x.status === 'disetujui' ? 'biru' : '', judul: x.santri, pil: Tarik.pil(x.status), sub: x.sumber_label + ' · ' + tgl(x.waktu, true) + ' · ' + x.alasan, kanan: rp(x.nominal), panah: true }); },
        kolom: [{ judul: 'Waktu', urut: 'waktu', isi: function (x) { return tgl(x.waktu, true); } }, { judul: 'No.', isi: function (x) { return '<span class="tbl">' + esc(x.id) + '</span>'; } },
          { judul: 'Santri', urut: 'santri', isi: function (x) { return '<b>' + esc(x.santri) + '</b><div class="sub">' + esc(x.pengaju) + '</div>'; } }, { judul: 'Dari', isi: function (x) { return esc(x.sumber_label) + (x.jenis === 'keluar' ? '<div class="sub">santri keluar</div>' : ''); } },
          { judul: 'Alasan', isi: function (x) { return '<span class="sub">' + esc(x.alasan) + '</span>'; } }, { judul: 'Nominal', n: 1, urut: 'nominal', isi: function (x) { return '<b>' + rp(x.nominal) + '</b>'; } },
          { judul: 'Status', isi: function (x) { return Tarik.pil(x.status) + (x.kurang ? '<div class="sub">menunggu ' + esc(x.kurang) + '</div>' : ''); } },
          { judul: '', isi: function (x) { return x.boleh_putus ? '<button class="btn kecil" data-tarik="' + esc(x.id) + '">Tinjau</button>' : x.status === 'disetujui' && boleh.cairkan ? '<button class="btn kecil dua" data-cair="' + esc(x.id) + '">Cairkan</button>' : ''; } }] });
      t.saring.status = function (x) { return st.f === 'semua' || (st.f === 'aktif' ? (x.status === 'menunggu' || x.status === 'disetujui') : x.status === st.f); };
      t.pasangCari($('#trCari', ctx.el)); t.isi(d.rows);
      $('#trF', ctx.el).addEventListener('change', function () { st.f = this.value; t.hal = 1; t.gambar(); });
      $('#trBaru', ctx.el).addEventListener('click', function () { Tarik.form(); });
      $('#trPy', ctx.el).addEventListener('click', function () { Tarik.penyelesaian(); });
      ctx.el.addEventListener('click', function (e) { var c = e.target.closest('[data-cair]'); if (c) { e.stopPropagation(); Tarik.cairkan(d.rows.filter(function (x) { return x.id === c.dataset.cair; })[0]); } });
    });
  }
});
