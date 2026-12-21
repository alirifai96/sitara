/* SITARA — komponen bersama: pencari santri, modal bayar tunai, modal top up. */
var Pilih = {
  /** Kotak cari santri (memakai santri.list yang sudah di-cache — instan). */
  santri: function (wadah, saatPilih, o) {
    o = o || {};
    wadah.innerHTML = '<div class="input-ik">' + ikon('cari') + '<input class="in" placeholder="Cari nama, NIS, atau NISN…" autocomplete="off"></div><div class="kartu" style="display:none;max-height:280px;overflow:auto;margin-top:6px" data-hasil></div>';
    var inp = $('input', wadah), hasil = $('[data-hasil]', wadah), data = [];
    Q('santri.list', {}).then(function (d) { data = d; if (o.awal) { var s = d.filter(function (x) { return x.id === o.awal; })[0]; if (s) pilih(s); } });
    function pilih(s) { inp.value = s.nama + ' · ' + s.nis; hasil.style.display = 'none'; saatPilih(s); }
    inp.addEventListener('input', debounce(function () {
      var q = inp.value.trim().toLowerCase(); if (q.length < 2) { hasil.style.display = 'none'; return; }
      var c = data.filter(function (s) { return (s.nama + ' ' + s.nis + ' ' + s.nisn).toLowerCase().indexOf(q) > -1; }).slice(0, 12);
      hasil.innerHTML = c.length ? c.map(function (s, i) { return '<div data-i="' + i + '" style="padding:10px 14px;border-bottom:1px solid var(--garis-2);cursor:pointer;display:flex;gap:10px;align-items:center"><div class="avatar" style="width:30px;height:30px;font-size:11px">' + esc(inisial(s.nama)) + '</div><div style="flex:1"><b>' + esc(s.nama) + '</b><div style="font-size:12px;color:var(--teks-2)">' + esc(s.nis) + ' · ' + esc(s.unit) + ' ' + esc(s.kelas) + '</div></div>' + UI.pilKategori(s.kategori) + '</div>'; }).join('') : '<div style="padding:14px;color:var(--teks-2)">Tidak ditemukan dalam wewenang Anda.</div>';
      hasil.style.display = 'block'; hasil._c = c;
    }, 80));
    hasil.addEventListener('click', function (e) { var r = e.target.closest('[data-i]'); if (r) pilih(hasil._c[Number(r.dataset.i)]); });
    if (!o.awal) setTimeout(function () { inp.focus(); }, 60);
  }
};

var Bayar = {
  /** Modal catat pembayaran tunai (F5): pilih santri → centang tagihan → boleh mencicil → kuitansi. */
  buka: function (idOrang) {
    var pilihan = null, tagihan = [];
    UI.modal({ judul: 'Catat Pembayaran Tunai', sub: Sesi.is('PETUGAS_UNIT') ? 'Hanya siswa NONMUKIM unit ' + Sesi.boot.me.unit : 'Pilih santri lalu tagihan yang dibayar', lebar: true, ok: 'Simpan & Cetak Kuitansi',
      isi: '<div id="bySantri"></div><div id="byTagihan"></div><div class="grid g3" id="byRingkas" hidden><div class="f"><label>Total dibayar</label><div class="in" style="display:flex;align-items:center;font-weight:700;font-size:18px" id="byTotal">Rp 0</div></div>' +
        '<div class="f"><label>Uang diterima</label><div class="rp-in"><input class="in" id="byTerima" inputmode="numeric"></div></div><div class="f"><label>Kembalian</label><div class="in" style="display:flex;align-items:center" id="byKembali">Rp 0</div></div></div>',
      siap: function (el) {
        var kaki = $('.modal-kaki', el), okB = $('[data-ok]', el), tk = document.createElement('div'); tk.className = 'total-hp'; kaki.prepend(tk);
        var total = function () { var t = 0, n = 0; $$('[data-tg]', el).forEach(function (r) { if ($('input[type=checkbox]', r).checked) { t += angka($('.nom', r).value); n++; } }); $('#byTotal', el).textContent = rp(t); var d = angka($('#byTerima', el).value); $('#byKembali', el).textContent = rp(Math.max(0, d - t));
          tk.innerHTML = n ? '<span>' + n + ' tagihan dipilih</span><b>' + rp(t) + '</b>' : ''; okB.textContent = n ? 'Bayar ' + rp(t) + ' & cetak' : 'Simpan & Cetak Kuitansi'; return t; };
        UI.rpInput($('#byTerima', el)); $('#byTerima', el).addEventListener('input', total);
        Pilih.santri($('#bySantri', el), function (s) {
          pilihan = s; $('#byTagihan', el).innerHTML = UI.sk(120);
          Q('santri.detail', { id: s.id }).then(function (d) {
            tagihan = d.tagihan.filter(function (t) { return t.status !== 'lunas'; });
            tagihan.sort(function (a, b) { return String(a.periode || a.jatuh_tempo).localeCompare(String(b.periode || b.jatuh_tempo)); });
            $('#byTagihan', el).innerHTML = tagihan.length && UI.hp() ? '<div class="kartu daftar-hp">' + tagihan.map(function (t, i) { var sisa = t.total - t.terbayar; return '<label class="item-hp" data-tg="' + esc(t.id) + '"><input type="checkbox" class="cek-hp"' + (i === 0 ? ' checked' : '') + '><div class="utama"><div class="jd">' + esc(t.jenis) + '</div><div class="sb">' + esc(t.periode ? periodeTeks(t.periode) : 'Jatuh tempo ' + tgl(t.jatuh_tempo)) + ' · ' + esc(t.unit) + (t.terbayar ? ' · sisa dari ' + rp(t.total) : '') + '</div></div><div class="rp-in" style="width:128px;flex:none"><input class="in nom" inputmode="numeric" value="' + sisa.toLocaleString('id-ID') + '" data-maks="' + sisa + '" aria-label="Nominal dibayar"></div></label>'; }).join('') + '</div><p style="color:var(--teks-2);font-size:12.5px;margin:6px 2px 0">Ubah nominal bila wali mencicil.</p>'
              : tagihan.length ? '<div class="kartu"><table class="t"><thead><tr><th></th><th>Tagihan</th><th>Periode</th><th class="n">Sisa</th><th class="n" style="width:180px">Bayar</th></tr></thead><tbody>' +
              tagihan.map(function (t) { var sisa = t.total - t.terbayar; return '<tr data-tg="' + esc(t.id) + '"><td><input type="checkbox"' + (t === tagihan[0] ? ' checked' : '') + '></td><td><b>' + esc(t.jenis) + '</b><div class="sub">' + esc(t.unit) + '</div></td><td>' + esc(t.periode ? periodeTeks(t.periode) : tgl(t.jatuh_tempo)) + '</td><td class="n">' + rp(sisa) + '</td><td><div class="rp-in"><input class="in nom" inputmode="numeric" value="' + sisa.toLocaleString('id-ID') + '" data-maks="' + sisa + '"></div></td></tr>'; }).join('') + '</tbody></table></div>'
              : '<div class="alert ok">' + ikon('centang') + '<div>Semua tagihan ' + esc(s.nama) + ' sudah lunas.</div></div>';
            $('#byRingkas', el).hidden = !tagihan.length;
            $$('.nom', el).forEach(function (i) { UI.rpInput(i); i.addEventListener('input', function () { $('input[type=checkbox]', i.closest('[data-tg]')).checked = angka(i.value) > 0; total(); }); });
            $$('[data-tg] input[type=checkbox]', el).forEach(function (c) { c.addEventListener('change', total); }); total();
          }).catch(UI.galat);
        }, { awal: idOrang });
      },
      saatOk: function (el) {
        if (!pilihan) { UI.toast('Pilih santri dulu.', 'tunggu'); return false; }
        var items = $$('[data-tg]', el).filter(function (r) { return $('input[type=checkbox]', r).checked; }).map(function (r) { return { id_tagihan: r.dataset.tg, nominal: angka($('.nom', r).value) }; });
        if (!items.length) { UI.toast('Centang minimal satu tagihan.', 'tunggu'); return false; }
        return T('bayar.tunai', { id_orang: pilihan.id, items: items, diterima: angka($('#byTerima', el).value) }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); Struk.pratinjau(r.kuitansi, 'KUITANSI PEMBAYARAN'); });
      } });
  }
};

var Topup = {
  buka: function (idOrang) {
    var pilihan = null;
    UI.modal({ judul: 'Top Up Uang Saku (Tunai)', sub: 'Uang tunai masuk ke kas Anda dan wajib disetor saat tutup kas', ok: 'Simpan & Cetak Struk',
      isi: '<div id="tuSantri"></div><div id="tuInfo"></div><div class="f"><label>Nominal <span class="wajib">*</span></label><div class="rp-in"><input class="in" id="tuNom" inputmode="numeric"></div></div><div class="chips">' +
        [20000, 50000, 100000, 200000].map(function (n) { return '<button type="button" class="chip" data-n="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div><div class="f"><label>Keterangan</label><input class="in" id="tuKet" placeholder="Opsional"></div>',
      siap: function (el) {
        UI.rpInput($('#tuNom', el));
        el.addEventListener('click', function (e) { var c = e.target.closest('[data-n]'); if (c) $('#tuNom', el).value = Number(c.dataset.n).toLocaleString('id-ID'); });
        Pilih.santri($('#tuSantri', el), function (s) { pilihan = s; $('#tuInfo', el).innerHTML = '<div class="alert info">' + ikon('uangsaku') + '<div>Saldo ' + esc(s.nama) + ' saat ini <b>' + rp(s.saldo) + '</b></div></div>'; }, { awal: idOrang });
      },
      saatOk: function (el) {
        if (!pilihan) { UI.toast('Pilih santri dulu.', 'tunggu'); return false; }
        return T('uangsaku.topup', { id_orang: pilihan.id, nominal: angka($('#tuNom', el).value), keterangan: $('#tuKet', el).value }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); Struk.pratinjau(r.struk, 'STRUK TOP UP'); });
      } });
  }
};
