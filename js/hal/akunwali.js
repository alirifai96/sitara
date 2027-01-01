/* SITARA — Akun Wali (F13): wali masuk Portal Wali dengan NOMOR HP + PIN.
   PIN awal = 4 angka terakhir nomor HP; saat pertama masuk wali wajib membuat PIN 6 angka.
   Admin cukup mengumumkan cara masuk, me-reset PIN yang lupa, membuka kunci, atau menonaktifkan akun. */
var AkunWali = {
  STATUS: { belum: ['tunggu', 'Belum pernah masuk'], aktif: ['ok', 'Aktif'], terkunci: ['gagal', 'Terkunci'], nonaktif: ['abu', 'Nonaktif'], tanpa_hp: ['gagal', 'Tanpa nomor HP'] },
  pil: function (s) { var m = this.STATUS[s] || ['abu', s]; return '<span class="pil ' + m[0] + '">' + m[1] + '</span>'; },
  urlPortal: function () { return CFG.PORTAL_WALI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'wali.html'); },
  samar: function (hp) { hp = String(hp || ''); return hp.length > 6 ? hp.slice(0, 4) + '•••' + hp.slice(-4) : hp; },
  pesanWa: function (a, reset) {
    return 'Assalamu\'alaikum Bapak/Ibu ' + a.nama + '.\n' +
      (reset ? 'PIN *Portal Wali SITARA* Bapak/Ibu sudah kami reset.\n\n' : 'Bapak/Ibu dapat memantau tagihan, uang saku, dan tabungan ' + (a.anak || []).join(', ') + ' lewat *Portal Wali SITARA*.\n\n') +
      'Alamat: ' + this.urlPortal() + '\nNomor HP: nomor WhatsApp ini\nPIN awal: 4 angka terakhir nomor HP ini\n\n' +
      'Setelah masuk, Bapak/Ibu diminta membuat PIN baru 6 angka. Mohon jangan beritahukan PIN kepada siapa pun, termasuk anak.';
  },
  linkWa: function (a, reset) { var n = String(a.no_wa || '').replace(/\D/g, ''); if (n.charAt(0) === '0') n = '62' + n.slice(1); return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(this.pesanWa(a, reset)) : ''; },
  /** Lembar A4 info cara masuk (tanpa rahasia), dibagikan saat rapat wali. */
  cetakKartu: function (list) {
    var self = this, lb = (Sesi.boot && Sesi.boot.lembaga) || {};
    Struk.muatQr().catch(function () { }).then(function () {
      Struk.cetakA4('<div class="kartu-akun-lembar"><h2>Cara masuk Portal Wali SITARA</h2><div class="kartu-akun-grid">' + list.map(function (a) {
        return '<div class="kartu-akun"><div class="ka-kepala"><img src="./img/logo-ikon.png" alt=""><div><b>Portal Wali SITARA</b><small>' + esc(lb.nama || 'Pondok Pesantren An-Nur') + '</small></div></div>' +
          '<div class="ka-isi"><div><small>Wali dari</small><b>' + esc((a.anak || []).map(function (x) { return x.nama || x; }).join(', ')) + '</b></div><div><small>Nama wali</small>' + esc(a.nama) + '</div>' +
          '<div><small>Nomor HP</small><code>' + esc(self.samar(a.no_wa)) + '</code></div><div><small>PIN awal</small><b>4 angka terakhir nomor HP</b></div></div>' +
          '<div class="ka-kaki"><div>' + Struk.qrSvg(self.urlPortal(), 76) + '</div><small>Pindai atau buka:<br><b>' + esc(self.urlPortal().replace(/^https?:\/\//, '')) + '</b><br>Setelah masuk, buat PIN baru 6 angka.</small></div></div>';
      }).join('') + '</div></div>');
    });
  },
  /** Setelah reset: tombol kirim WA per wali. */
  hasilReset: function (r) {
    var self = this;
    UI.modal({ judul: 'PIN ' + r.akun.length + ' wali direset', sub: 'Kembali ke PIN awal: 4 angka terakhir nomor HP', kaki: '<button class="btn" data-tutup>Selesai</button>',
      isi: '<div class="alert info">' + ikon('info') + '<div>Beri tahu wali bahwa PIN-nya kembali ke <b>4 angka terakhir nomor HP</b>. Saat masuk, wali akan diminta membuat PIN baru.</div></div>' +
        '<div class="kartu daftar-hp aw-hasil">' + r.akun.map(function (a, i) { var l = self.linkWa(a, true);
          return '<div class="aw-baris"><div class="aw-info"><b>' + esc(a.nama) + '</b><small>' + esc((a.anak || []).join(', ')) + (a.no_wa ? ' · ' + esc(a.no_wa) : '') + '</small></div>' +
            (l ? '<a class="btn kecil wa" data-wa="' + i + '" href="' + esc(l) + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Kirim WA</a>' : '<span class="pil abu">Tanpa no. HP</span>') + '</div>'; }).join('') + '</div>',
      siap: function (el) { el.addEventListener('click', function (e) { var w = e.target.closest('[data-wa]'); if (w) { w.classList.add('dua'); w.innerHTML = ikon('centang', 'k') + ' Terkirim'; } }); } });
  }
};

Router.daftar('akunwali', {
  judul: 'Akun Wali',
  muat: function () { return [['waliakun.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua'; st.pilih = st.pilih || {};
    return Q('waliakun.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var masalah = function (w) { return ['terkunci', 'nonaktif', 'tanpa_hp'].indexOf(w.status) > -1; };
      var hit = { semua: d.length, belum: 0, aktif: 0, masalah: 0, tinjau: 0 };
      d.forEach(function (w) { if (w.status === 'belum' || w.status === 'aktif') hit[w.status]++; if (masalah(w)) hit.masalah++; if (w.ganjil) hit.tinjau++; });
      var F = { semua: 'Semua', belum: 'Belum pernah masuk', aktif: 'Sudah aktif', masalah: 'Perlu bantuan', tinjau: 'Data perlu dirapikan' };
      var cocok = function (w) {
        var q = (st.q || '').toLowerCase();
        if (q && (w.nama + ' ' + w.no_wa + ' ' + w.anak.map(function (a) { return a.nama + ' ' + a.nis + ' ' + a.kelas + ' ' + a.kamar; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
        if (st.f === 'masalah') return masalah(w);
        if (st.f === 'tinjau') return !!w.ganjil;
        return st.f === 'semua' || w.status === st.f;
      };
      var list = d.filter(cocok), dipilih = d.filter(function (w) { return st.pilih[w.id]; });
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Akun Wali</h1><p>Wali masuk Portal Wali dengan <b>nomor HP</b> yang tercatat di SINAYA dan <b>PIN awal 4 angka terakhir nomor HP</b>. Saat pertama masuk, wali wajib membuat PIN baru 6 angka. Akun tidak perlu dibuat satu per satu.</p></div>' +
          '<div class="aksi"><a class="btn dua" href="#/daftarwali">' + ikon('pengguna1', 'k') + ' Pengajuan nomor wali</a><button type="button" class="btn dua" id="awCetak">' + ikon('cetak', 'k') + ' Cetak kartu cara masuk</button></div></div>' +
        '<div class="aw-ringkas">' + [['belum', 'Belum pernah masuk', 'emas'], ['aktif', 'Sudah aktif', 'hijau'], ['masalah', 'Perlu bantuan', 'merah'], ['tinjau', 'Data perlu dirapikan', 'abu']].map(function (x) {
          return '<button type="button" data-f="' + x[0] + '" class="' + x[2] + (st.f === x[0] ? ' aktif' : '') + '"><b>' + (hit[x[0]] || 0) + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div>' +
        (hit.tinjau ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>' + hit.tinjau + ' wali belum bisa masuk</b> karena nomor HP kosong atau dipakai wali lain. Perbaiki nomornya di SINAYA, lalu tekan Sinkron. <button class="btn hantu kecil" data-f="tinjau">Lihat</button></div></div>' : '') +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="awCari" placeholder="Cari wali, nomor HP, anak, NIS, kelas, atau kamar…" value="' + esc(st.q || '') + '"></div>' +
          '<select class="in" id="awF">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (st.f === k ? ' selected' : '') + '>' + F[k] + ' (' + (hit[k] || 0) + ')</option>'; }).join('') + '</select></div>' +
          '<div class="aw-alat"><label class="cek-baris"><input type="checkbox" id="awSemua"' + (list.length && list.every(function (w) { return st.pilih[w.id]; }) ? ' checked' : '') + '> Pilih semua yang tampil (' + list.length + ')</label></div>' +
          (list.length ? '<div class="daftar-hp aw-daftar">' + list.map(function (w) {
            var l = AkunWali.linkWa(w, false);
            return '<div class="aw-item' + (st.pilih[w.id] ? ' pilih' : '') + '"><label class="aw-cek"><input type="checkbox" data-pilih="' + esc(w.id) + '"' + (st.pilih[w.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(w.nama) + '"></label>' +
              '<div class="aw-info"><div class="aw-nama"><b>' + esc(w.nama) + '</b>' + AkunWali.pil(w.status) + '</div>' +
              '<small>' + (w.no_wa ? 'HP ' + esc(w.no_wa) : '<span class="merah">Nomor HP belum tercatat</span>') + '</small>' +
              '<div class="aw-anak">' + w.anak.map(function (a) { return '<span>' + esc(a.nama) + ' <i>' + esc([a.unit, a.kelas].filter(Boolean).join(' ')) + '</i></span>'; }).join('') + '</div>' +
              (w.ganjil ? '<div class="aw-ganjil">' + ikon('peringatan', 'k') + ' ' + esc(w.ganjil) + '</div>' : '') + '</div>' +
              '<div class="aw-tombol-baris">' + (l && w.status === 'belum' ? '<a class="btn ikon wa-ik" href="' + esc(l) + '" target="_blank" rel="noopener" title="Kirim cara masuk lewat WA" aria-label="Kirim cara masuk lewat WhatsApp ke ' + esc(w.nama) + '">' + ikon('pesan', 'k') + '</a>' : '') +
                '<button type="button" class="btn ikon" data-menu-w="' + esc(w.id) + '" aria-label="Tindakan untuk ' + esc(w.nama) + '">' + ikon('menu', 'k') + '</button></div></div>';
          }).join('') + '</div>' : UI.kosong('Tidak ada wali', 'Ubah pencarian atau filter.', 'akunwali')) + '</div>' +
        (dipilih.length ? '<div class="kal-simpan aw-aksi"><span><b>' + dipilih.length + '</b> wali dipilih' + (dipilih.length > 100 ? ' · maks 100 per proses' : '') + '</span><button type="button" class="btn dua kecil" id="awBatal">Batal</button>' +
          '<button type="button" class="btn dua kecil" id="awCetakPilih">' + ikon('cetak', 'k') + ' Cetak</button><button type="button" class="btn kecil" id="awReset">' + ikon('segar', 'k') + ' Reset PIN</button></div>' : '');
      var cari = $('#awCari', ctx.el);
      cari.addEventListener('input', debounce(function () { st.q = cari.value; Router.tampilkan({ diam: true }); setTimeout(function () { var c = $('#awCari'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 0); }, 250));
      $('#awF', ctx.el).addEventListener('change', function () { st.f = this.value; Router.tampilkan({ diam: true }); });
      $('#awSemua', ctx.el).addEventListener('change', function () { var on = this.checked; list.forEach(function (w) { st.pilih[w.id] = on; }); Router.tampilkan({ diam: true }); });
      ctx.el.addEventListener('change', function (e) { var c = e.target.closest('[data-pilih]'); if (c) { st.pilih[c.dataset.pilih] = c.checked; Router.tampilkan({ diam: true }); } });
      var reset = function (ids, tombol) {
        return UI.konfirmasi('Reset PIN wali', 'PIN <b>' + ids.length + ' wali</b> kembali ke <b>4 angka terakhir nomor HP</b>, kunci dibuka, dan sesi lama diakhiri. Wali diminta membuat PIN baru saat masuk.', 'Reset PIN').then(function (y) {
          if (!y) return;
          var j = T('waliakun.reset', { ids: ids }).then(function (r) { st.pilih = {}; Router.muatUlang(); AkunWali.hasilReset(r); });
          return tombol ? UI.tombolSibuk(tombol, j) : j;
        }).catch(UI.galat);
      };
      ctx.el.addEventListener('click', function (e) {
        var f = e.target.closest('[data-f]'); if (f) { st.f = st.f === f.dataset.f ? 'semua' : f.dataset.f; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#awBatal')) { st.pilih = {}; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#awCetak')) return AkunWali.cetakKartu(list.filter(function (w) { return w.no_wa && !w.ganjil; }));
        if (e.target.closest('#awCetakPilih')) return AkunWali.cetakKartu(dipilih.filter(function (w) { return w.no_wa; }));
        var b = e.target.closest('#awReset'); if (b) return reset(dipilih.slice(0, 100).map(function (w) { return w.id; }), b);
        var m = e.target.closest('[data-menu-w]');
        if (m) {
          var w = d.filter(function (x) { return x.id === m.dataset.menuW; })[0], l = AkunWali.linkWa(w, false);
          UI.modal({ judul: w.nama, sub: w.no_wa ? 'HP ' + w.no_wa : 'Nomor HP belum tercatat', kaki: false,
            isi: '<div class="kartu daftar-hp">' +
              (l ? '<a class="item-hp klik aw-tombol" href="' + esc(l) + '" target="_blank" rel="noopener">' + UI.itemHp({ ikon: 'pesan', ikonWarna: 'hijau', judul: 'Kirim cara masuk lewat WA', sub: 'Alamat portal + PIN awal 4 angka terakhir HP' }) + '</a>' : '') +
              '<button type="button" class="item-hp klik aw-tombol" data-ak="reset">' + UI.itemHp({ ikon: 'segar', judul: 'Reset PIN', sub: 'Kembali ke 4 angka terakhir nomor HP' }) + '</button>' +
              (w.pinDompet ? '<button type="button" class="item-hp klik aw-tombol" data-ak="pindompet">' + UI.itemHp({ ikon: 'gembok', judul: 'Atur ulang PIN dompet', sub: (w.dompetTerkunci ? 'Terkunci karena 3 kali salah. ' : '') + 'Wali lupa PIN belanja/kirim. Saldo tidak berubah.' }) + '</button>' : '') +
              (w.status === 'terkunci' ? '<button type="button" class="item-hp klik aw-tombol" data-ak="buka">' + UI.itemHp({ ikon: 'gembok', judul: 'Buka kunci saja', sub: 'Akun terkunci karena 5 kali PIN salah' }) + '</button>' : '') +
              (w.status === 'nonaktif' ? '<button type="button" class="item-hp klik aw-tombol" data-ak="aktif">' + UI.itemHp({ ikon: 'centang', judul: 'Aktifkan kembali' }) + '</button>'
                : '<button type="button" class="item-hp klik aw-tombol" data-ak="nonaktif">' + UI.itemHp({ ikon: 'blokir', ikonWarna: 'merah', judul: 'Nonaktifkan akun', sub: 'Wali tidak bisa masuk sampai diaktifkan lagi' }) + '</button>') + '</div>',
            siap: function (el, tutup) {
              el.addEventListener('click', function (ev) {
                var a = ev.target.closest('[data-ak]'); if (!a) return; tutup();
                if (a.dataset.ak === 'reset') return reset([w.id]);
                if (a.dataset.ak === 'pindompet') return UI.konfirmasi('Atur ulang PIN dompet', 'PIN dompet <b>' + esc(w.nama) + '</b> akan dihapus. Saldo dompet tidak berubah. Sampai wali membuat PIN baru di Portal Wali → Dompet, dompetnya belum bisa dipakai belanja, bayar, atau kirim ke anak. Pastikan yang meminta benar-benar wali ini.', 'Hapus PIN dompet').then(function (y) {
                  if (y) T('waliakun.resetPinDompet', { id: w.id }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
                });
                T('waliakun.status', { id: w.id, aksi: a.dataset.ak }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
              });
            } });
        }
      });
    });
  }
});
