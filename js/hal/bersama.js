/* SITARA — komponen bersama: pencari santri. */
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
      hasil.innerHTML = c.length ? c.map(function (s, i) { return '<div data-i="' + i + '" style="padding:10px 14px;border-bottom:1px solid var(--garis-2);cursor:pointer;display:flex;gap:10px;align-items:center"><div class="avatar" style="width:30px;height:30px;font-size:12px">' + esc(inisial(s.nama)) + '</div><div style="flex:1"><b>' + esc(s.nama) + '</b><div style="font-size:12px;color:var(--teks-2)">' + esc(s.nis) + ' · ' + esc(s.unit) + ' ' + esc(s.kelas) + '</div></div>' + UI.pilKategori(s.kategori) + '</div>'; }).join('') : '<div style="padding:14px;color:var(--teks-2)">Tidak ditemukan dalam wewenang Anda.</div>';
      hasil.style.display = 'block'; hasil._c = c;
    }, 80));
    hasil.addEventListener('click', function (e) { var r = e.target.closest('[data-i]'); if (r) pilih(hasil._c[Number(r.dataset.i)]); });
    if (!o.awal) setTimeout(function () { inp.focus(); }, 60);
  }
};


