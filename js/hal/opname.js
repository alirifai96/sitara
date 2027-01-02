/* SITARA — opname.js: opname kas akhir bulan (F35). Hitung per pecahan → selisih otomatis → disahkan orang kedua → berita acara ber-QR.
 * v2.0.20: juga kas Kopontren (#/opname?kas=kopontren). Manajer Kopontren ↔ Bendahara. */
var Opname = (function () {
  var ST = { menunggu: ['Menunggu pengesahan', 'tunggu'], sah: ['Sah', 'ok'], ditolak: ['Ditolak', 'gagal'] };
  function pil(s) { var l = ST[s] || [s, 'abu']; return '<span class="pil ' + l[1] + '">' + l[0] + '</span>'; }
  function pecTeks(n) { return n >= 1000 ? (n / 1000) + 'rb' : String(n); }

  function cetak(id) {
    T('opname.detail', { id: id }).then(function (d) {
      return Struk.muatQr().then(function () { return d; });
    }).then(function (d) {
      var w = window.open('', '_blank'); if (!w) { UI.toast('Izinkan pop-up untuk mencetak.', 'tunggu'); return; }
      var baris = Object.keys(d.pecahan).map(Number).sort(function (a, b) { return b - a; }).map(function (n) { return '<tr><td>Rp' + n.toLocaleString('id-ID') + '</td><td class="n">' + d.pecahan[n] + '</td><td class="n">Rp' + (n * d.pecahan[n]).toLocaleString('id-ID') + '</td></tr>'; }).join('');
      var qr = d.qr ? Struk.qrSvg((CFG.VERIFIKASI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'verifikasi.html')) + '#' + encodeURIComponent(d.qr), 110) : '';
      w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Berita Acara Opname ' + esc(d.id) + '</title><style>@page{size:A4;margin:18mm}body{font:12px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111}' +
        'h1{font-size:16px;text-align:center;margin:6px 0 2px}.c{text-align:center}.kop{text-align:center;border-bottom:2px solid #1B4332;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #ccc;padding:5px 8px}th{background:#F1F5F3;text-align:left}.n{text-align:right;font-variant-numeric:tabular-nums}' +
        '.ring td{font-weight:700}.ttd{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:28px;text-align:center}.ttd div{min-height:90px}.qr{display:flex;gap:12px;align-items:center;margin-top:20px;font-size:10px;color:#555}' +
        '.cap{display:inline-block;border:2px solid ' + (d.status === 'sah' ? '#166534' : '#B45309') + ';color:' + (d.status === 'sah' ? '#166534' : '#B45309') + ';padding:2px 10px;border-radius:6px;font-weight:700;letter-spacing:.06em}</style></head><body>' +
        '<div class="kop"><b style="font-size:15px">' + esc(d.lembaga.nama) + '</b><br>' + esc(d.lembaga.sub) + '</div><h1>BERITA ACARA OPNAME KAS</h1><div class="c">Nomor ' + esc(d.id) + ' · Periode ' + esc(periodeTeks(d.periode)) + '</div>' +
        '<p>Pada ' + tgl(d.waktu, true) + ' telah dilakukan penghitungan uang tunai ' + (d.kas === 'kopontren' ? 'di ' + esc(d.tempat) + ' (dana titipan santri, guru & wali)' : 'di brankas Bagian Keuangan') + ' dengan rincian:</p>' +
        '<table><thead><tr><th>Pecahan</th><th class="n">Jumlah lembar/keping</th><th class="n">Nilai</th></tr></thead><tbody>' + (baris || '<tr><td colspan="3">Tidak ada uang fisik</td></tr>') + '</tbody>' +
        '<tfoot><tr class="ring"><td colspan="2">Total uang fisik</td><td class="n">Rp' + d.fisik.toLocaleString('id-ID') + '</td></tr><tr><td colspan="2">Saldo ' + esc(d.tempat) + ' (sistem)</td><td class="n">Rp' + d.sistem.toLocaleString('id-ID') + '</td></tr>' +
        '<tr class="ring"><td colspan="2">Selisih (fisik − sistem)</td><td class="n">' + (d.selisih > 0 ? '+' : '') + 'Rp' + d.selisih.toLocaleString('id-ID') + '</td></tr></tfoot></table>' +
        (d.keterangan ? '<p><b>Keterangan selisih:</b> ' + esc(d.keterangan) + '</p>' : '') +
        (d.status === 'sah' && d.selisih ? '<p>Selisih telah dibukukan sebagai koreksi di ' + esc(d.tempat) + ' sehingga saldo sistem sama dengan uang fisik.</p>' : '') +
        '<p>Status: <span class="cap">' + (ST[d.status] || [d.status])[0].toUpperCase() + '</span>' + (d.catatan ? ' — ' + esc(d.catatan) : '') + '</p>' +
        '<div class="ttd"><div>Yang menghitung,<br>' + esc(d.peran_pembuat) + '<br><br><br><b>' + esc(d.pembuat) + '</b></div><div>Yang mengesahkan,<br>' + esc(d.peran_pengesah || d.menunggu || 'Bendahara') + '<br><br><br><b>' + esc(d.pengesah || '..............................') + '</b>' + (d.waktu_sah ? '<br><small>' + tgl(d.waktu_sah, true) + '</small>' : '') + '</div></div>' +
        (qr ? '<div class="qr">' + qr + '<div>Pindai QR untuk memeriksa keaslian berita acara ini.<br>' + esc(d.id) + '</div></div>' : '') +
        '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>');
      w.document.close();
    }).catch(UI.galat);
  }

  function buka(r) {
    var kaki = '<button class="btn dua" data-tutup>Tutup</button><button class="btn dua" data-op="cetak">' + ikon('cetak', 'k') + ' Cetak / PDF</button>';
    if (r.boleh_sahkan) kaki += '<button class="btn dua" data-op="tolak">Tolak</button><button class="btn" data-op="sah">' + ikon('centang', 'k') + ' Sahkan</button>';
    var pec = Object.keys(r.pecahan).map(Number).sort(function (a, b) { return b - a; });
    var m = UI.modal({ judul: 'Hitung ' + (r.kas === 'kopontren' ? r.tempat : 'kas') + ' ' + periodeTeks(r.periode), sub: r.id, kaki: kaki,
      isi: '<div class="op-angka"><div><small>Uang fisik</small><b>' + rp(r.fisik) + '</b></div><div><small>Saldo sistem</small><b>' + rp(r.sistem) + '</b></div><div class="' + (r.selisih ? 'merah' : 'hijau') + '"><small>Selisih</small><b>' + (r.selisih > 0 ? '+' : '') + rp(r.selisih) + '</b></div></div>' +
        (pec.length ? '<div class="op-rinci">' + pec.map(function (n) { return '<span>' + rp(n) + ' × ' + r.pecahan[n] + '</span>'; }).join('') + '</div>' : '') +
        '<div class="iz-detail"><div class="iz-baris"><span>Dihitung</span><b>' + esc(r.pembuat) + ' (' + esc(r.peran_pembuat) + ') · ' + tgl(r.waktu, true) + '</b></div>' +
        (r.keterangan ? '<div class="iz-baris"><span>Keterangan</span><b>' + esc(r.keterangan) + '</b></div>' : '') +
        '<div class="iz-baris"><span>Status</span><b>' + pil(r.status) + (r.menunggu ? ' menunggu ' + esc(r.menunggu) : r.pengesah ? ' · ' + esc(r.pengesah) + ' (' + esc(r.peran_pengesah) + ')' : '') + '</b></div>' +
        (r.catatan ? '<div class="iz-baris"><span>Catatan</span><b>' + esc(r.catatan) + '</b></div>' : '') + '</div>' +
        (r.boleh_sahkan && r.selisih ? '<div class="bantu info">' + ikon('info', 'k') + '<span>Bila disahkan, selisih ' + rp(r.selisih) + ' dibukukan sebagai koreksi di ' + esc(r.tempat) + '.</span></div>' : '') });
    $('.modal-kaki', m.el).classList.add('kw-kaki');
    $('.modal-kaki', m.el).addEventListener('click', function (e) {
      var b = e.target.closest('[data-op]'); if (!b) return; var a = b.dataset.op;
      if (a === 'cetak') return cetak(r.id);
      m.tutup();
      if (a === 'sah') UI.konfirmasi('Sahkan opname', 'Sahkan berita acara <b>' + esc(r.id) + '</b>?' + (r.selisih ? ' Selisih <b>' + rp(r.selisih) + '</b> akan dibukukan di ' + esc(r.tempat) + '.' : ''), 'Sahkan').then(function (y) { if (y) T('opname.putuskan', { id: r.id, keputusan: 'sah' }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); }).catch(UI.galat); });
      else UI.modal({ judul: 'Tolak opname', ok: 'Tolak', isi: '<div class="f"><label for="opCat">Alasan</label><textarea class="in" id="opCat" rows="3" maxlength="200" placeholder="mis. Hitung ulang pecahan Rp50.000"></textarea></div>',
        saatOk: function (el) { var c = $('#opCat', el).value.trim(); if (c.length < 3) { UI.toast('Tulis alasan.', 'gagal'); return false; } return T('opname.putuskan', { id: r.id, keputusan: 'tolak', catatan: c }).then(function (x) { UI.toast(x.pesan); Router.muatUlang(); }); } });
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-opname]'); if (!b) return; e.preventDefault(); location.hash = '#/opname'; });
  return { buka: buka, cetak: cetak, pil: pil, pecTeks: pecTeks };
})();

Router.daftar('opname', {
  judul: 'Hitung Kas',
  muat: function (q) { return [['opname.list', Sesi.is('ADMIN', 'BENDAHARA') && q && q.kas === 'kopontren' ? { kas: 'kopontren' } : {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.jml = st.jml || {};
    if (ctx.q && ctx.q.kas) st.kas = ctx.q.kas === 'kopontren' ? 'kopontren' : 'pondok'; else if (ctx.q && !ctx.q.kas && st.kas) st.kas = 'pondok';
    var arg = Sesi.is('ADMIN', 'BENDAHARA') && st.kas === 'kopontren' ? { kas: 'kopontren' } : {};
    return Q('opname.list', arg).then(function (d) {
      if (ctx.basi()) return;
      var kp = d.kas === 'kopontren';
      var total = function () { return d.pecahan.reduce(function (a, n) { return a + n * (st.jml[n] || 0); }, 0); };
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + (kp ? 'Hitung Kas ' + esc(d.tempat) : 'Hitung Kas') + '</h1><p>' + (kp ? 'Cocokkan uang tunai dana titipan yang dipegang Manajer dengan saldo kas Kopontren, minimal tiap akhir bulan. Bendahara boleh melakukan opname mendadak.' : 'Cocokkan uang fisik di brankas dengan saldo Buku Kas tiap akhir bulan.') + '</p></div></div>' +
        (d.pilih_kas ? '<div class="seg mb" role="tablist"><button type="button" role="tab" data-kas="pondok" class="' + (kp ? '' : 'aktif') + '">Kas pondok</button><button type="button" role="tab" data-kas="kopontren" class="' + (kp ? 'aktif' : '') + '">Kas Kopontren</button></div>' : '') +
        '<div class="grid g2 op-grid">' +
          '<div class="kartu p"><div class="kartu-kepala" style="padding:0 0 10px"><h3>Hitung uang fisik</h3><div class="kanan"><input class="in" type="month" id="opPer" value="' + esc(st.periode || d.periode) + '"></div></div>' +
            (d.berjalan ? '<div class="alert info mb">' + ikon('info') + '<div>Ada berita acara yang menunggu pengesahan. Sahkan atau tolak dulu sebelum membuat yang baru.</div></div>' : '') +
            '<div class="op-pec">' + d.pecahan.map(function (n) { return '<label class="op-baris"><span class="op-nom">' + rp(n) + '<small>' + (n >= 1000 ? 'lembar' : 'keping') + '</small></span><input class="in" type="number" min="0" step="1" inputmode="numeric" data-pec="' + n + '" value="' + (st.jml[n] || '') + '" placeholder="0"><b data-sub="' + n + '">' + rp(n * (st.jml[n] || 0)) + '</b></label>'; }).join('') + '</div>' +
            '<div class="op-angka mt"><div><small>Uang fisik</small><b id="opFisik"></b></div><div><small>Saldo ' + esc(d.tempat) + '</small><b>' + rp(d.saldo) + '</b></div><div id="opSelK"><small>Selisih</small><b id="opSel"></b></div></div>' +
            '<div class="f mt"><label for="opKet">Keterangan selisih</label><input class="in" id="opKet" maxlength="300" placeholder="Wajib diisi bila ada selisih"></div>' +
            '<button class="btn penuh mt" id="opSimpan"' + (d.berjalan || !d.boleh_buat ? ' disabled' : '') + '>' + ikon('simpan', 'k') + ' Simpan berita acara</button>' +
            '<p class="sub mt desk">' + (d.boleh_buat ? 'Berita acara disahkan oleh ' + esc(d.pengesah) + ' (bukan pembuat). Selisih dibukukan sebagai koreksi ' + esc(d.tempat) + '.' : 'Anda hanya dapat melihat riwayat opname ini.') + '</p></div>' +
          '<div class="kartu"><div class="kartu-kepala"><h3>Riwayat hitung kas</h3></div><div id="opRiw"></div></div></div>';
      var segar = function () {
        var f = total(), sel = f - d.saldo;
        $('#opFisik', ctx.el).textContent = rp(f); $('#opSel', ctx.el).textContent = (sel > 0 ? '+' : '') + rp(sel);
        $('#opSelK', ctx.el).className = sel ? 'merah' : 'hijau';
      };
      $$('[data-pec]', ctx.el).forEach(function (i) { i.addEventListener('input', function () { var n = Number(i.dataset.pec); st.jml[n] = Math.max(0, Math.floor(Number(i.value) || 0)); $('[data-sub="' + n + '"]', ctx.el).textContent = rp(n * st.jml[n]); segar(); }); });
      segar();
      $('#opPer', ctx.el).addEventListener('change', function () { st.periode = this.value; });
      var t = new Tabel({ el: $('#opRiw', ctx.el), kosong: 'Belum ada hitung kas', klik: function (r) { Opname.buka(r); },
        kartu: function (r) { return UI.itemHp({ ikon: 'kas', ikonWarna: r.selisih ? 'merah' : '', judul: periodeTeks(r.periode), pil: Opname.pil(r.status), sub: r.id + ' · ' + esc(r.pembuat) + (r.menunggu ? ' · menunggu ' + r.menunggu : ''), kanan: rp(r.fisik), kananSub: r.selisih ? 'selisih ' + rp(r.selisih) : 'cocok', panah: true }); },
        kolom: [{ judul: 'Periode', isi: function (r) { return '<b>' + esc(periodeTeks(r.periode)) + '</b><div class="sub">' + esc(r.id) + '</div>'; } }, { judul: 'Fisik', n: 1, isi: function (r) { return rp(r.fisik); } },
          { judul: 'Selisih', n: 1, isi: function (r) { return r.selisih ? '<span style="color:#DC2626">' + rp(r.selisih) + '</span>' : rp(0); } }, { judul: 'Status', isi: function (r) { return Opname.pil(r.status) + (r.menunggu ? '<div class="sub">menunggu ' + esc(r.menunggu) + '</div>' : ''); } }] });
      t.isi(d.rows);
      $$('[data-kas]', ctx.el).forEach(function (b) { b.addEventListener('click', function () { if (b.dataset.kas === d.kas) return; st.kas = b.dataset.kas; st.jml = {}; location.hash = '#/opname' + (st.kas === 'kopontren' ? '?kas=kopontren' : ''); }); });
      $('#opSimpan', ctx.el).addEventListener('click', function () {
        var f = total(), sel = f - d.saldo, ket = $('#opKet', ctx.el).value.trim(), btn = this;
        if (sel && ket.length < 3) { UI.toast('Ada selisih ' + rp(sel) + '. Isi keterangan.', 'gagal'); $('#opKet', ctx.el).focus(); return; }
        UI.konfirmasi('Simpan berita acara', 'Uang fisik <b>' + rp(f) + '</b>, saldo ' + esc(d.tempat) + ' <b>' + rp(d.saldo) + '</b>, selisih <b>' + rp(sel) + '</b>. Simpan dan kirim untuk disahkan?', 'Simpan').then(function (y) {
          if (!y) return;
          UI.tombolSibuk(btn, T('opname.buat', { kas: d.kas, periode: $('#opPer', ctx.el).value, pecahan: st.jml, keterangan: ket }).then(function (x) { UI.toast(x.pesan); st.jml = {}; Router.muatUlang(); }));
        });
      });
    });
  }
});
