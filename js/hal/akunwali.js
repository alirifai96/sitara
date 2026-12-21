/* SITARA — Akun Wali (F13): buat akun massal, bagikan lewat WA / cetak kartu / CSV, reset, nonaktifkan.
   Sandi sementara hanya ada di layar saat dibuat — server menyimpan hash saja. */
var AkunWali = {
  STATUS: { belum: ['abu', 'Belum punya akun'], sementara: ['tunggu', 'Sandi sementara'], aktif: ['ok', 'Aktif'], kedaluwarsa: ['gagal', 'Sandi kedaluwarsa'], terkunci: ['gagal', 'Terkunci'], nonaktif: ['abu', 'Nonaktif'] },
  pil: function (s) { var m = this.STATUS[s] || ['abu', s]; return '<span class="pil ' + m[0] + '">' + m[1] + '</span>'; },
  urlPortal: function () { return CFG.PORTAL_WALI_URL || (location.origin + location.pathname.replace(/[^\/]*$/, '') + 'wali.html'); },
  tglPendek: function (w) { return w ? tgl(String(w).slice(0, 10)) : ''; },
  pesanWa: function (a) {
    return 'Assalamu\'alaikum Bapak/Ibu ' + a.nama + '.\n' +
      'Berikut akun *Portal Wali SITARA* ' + ((Sesi.boot && Sesi.boot.lembaga.nama) || 'Pondok Pesantren An-Nur') + ' untuk memantau ' + (a.anak || []).join(', ') + ':\n\n' +
      'Alamat: ' + this.urlPortal() + '\nUsername: ' + a.username + '\nSandi sementara: ' + a.sandi + '\nBerlaku sampai: ' + this.tglPendek(a.berlaku) + '\n\n' +
      'Saat masuk pertama kali, Bapak/Ibu diminta membuat sandi baru. Mohon jangan bagikan sandi kepada siapa pun.';
  },
  linkWa: function (a) { var n = String(a.no_wa || '').replace(/\D/g, ''); if (n.charAt(0) === '0') n = '62' + n.slice(1); return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(this.pesanWa(a)) : ''; },
  /** Lembar A4 berisi kartu akun (dipotong & dibagikan saat rapat wali). */
  cetakKartu: function (akun, judul) {
    var self = this, lb = (Sesi.boot && Sesi.boot.lembaga) || {};
    Struk.muatQr().catch(function () { }).then(function () {
      Struk.cetakA4('<div class="kartu-akun-lembar"><h2>' + esc(judul || 'Kartu Akun Portal Wali') + '</h2><div class="kartu-akun-grid">' + akun.map(function (a) {
        return '<div class="kartu-akun"><div class="ka-kepala"><img src="./img/logo-ikon.png" alt=""><div><b>Portal Wali SITARA</b><small>' + esc(lb.nama || 'Pondok Pesantren An-Nur') + '</small></div></div>' +
          '<div class="ka-isi"><div><small>Wali dari</small><b>' + esc((a.anak || []).join(', ')) + '</b></div><div><small>Nama wali</small>' + esc(a.nama) + '</div>' +
          '<div><small>Username</small><code>' + esc(a.username) + '</code></div><div><small>Sandi sementara</small><code>' + esc(a.sandi) + '</code></div>' +
          '<div><small>Berlaku sampai</small>' + esc(self.tglPendek(a.berlaku)) + '</div></div>' +
          '<div class="ka-kaki"><div>' + Struk.qrSvg(self.urlPortal(), 76) + '</div><small>Pindai atau buka:<br><b>' + esc(self.urlPortal().replace(/^https?:\/\//, '')) + '</b><br>Masuk pertama: buat sandi baru.</small></div></div>';
      }).join('') + '</div></div>');
    });
  },
  unduhCsv: function (akun) {
    Ekspor.csv('akun-wali', [['Nama wali', 'nama'], ['No WA', 'no_wa'], ['Anak', function (a) { return (a.anak || []).join(', '); }], ['Username', 'username'], ['Sandi sementara', 'sandi'], ['Berlaku sampai', function (a) { return AkunWali.tglPendek(a.berlaku); }]], akun);
  },
  /** Tampilkan hasil pembuatan (sandi tampil sekali). */
  hasil: function (r) {
    var self = this, akun = r.akun, dikirim = {};
    UI.modal({ judul: akun.length + ' akun wali siap', sub: 'Sandi sementara hanya tampil sekarang · berlaku ' + r.hari + ' hari', lebar: true, kaki: '<button class="btn dua" data-csv>' + ikon('unduh', 'k') + ' Unduh CSV</button><button class="btn dua" data-cetak>' + ikon('cetak', 'k') + ' Cetak kartu</button><button class="btn" data-selesai>Selesai</button>',
      isi: '<div class="alert tunggu">' + ikon('peringatan') + '<div><b>Bagikan sekarang.</b> Setelah jendela ini ditutup, sandi tidak bisa dilihat lagi. Bila terlewat, gunakan <b>Reset sandi</b>.</div></div>' +
        '<div class="kartu daftar-hp aw-hasil">' + akun.map(function (a, i) {
          var l = self.linkWa(a);
          return '<div class="aw-baris"><div class="aw-info"><b>' + esc(a.nama) + '</b><small>' + esc((a.anak || []).join(', ')) + '</small><div class="aw-kred"><span>Username <code>' + esc(a.username) + '</code></span><span>Sandi <code>' + esc(a.sandi) + '</code></span></div></div>' +
            (l ? '<a class="btn kecil wa" data-wa="' + i + '" href="' + esc(l) + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' Kirim WA</a>' : '<span class="pil abu">Tanpa no. WA</span>') + '</div>';
        }).join('') + '</div>',
      siap: function (el, tutup) {
        el.addEventListener('click', function (e) {
          var w = e.target.closest('[data-wa]'); if (w) { dikirim[w.dataset.wa] = 1; w.classList.add('dua'); w.innerHTML = ikon('centang', 'k') + ' Terkirim'; return; }
          if (e.target.closest('[data-cetak]')) return self.cetakKartu(akun);
          if (e.target.closest('[data-csv]')) return self.unduhCsv(akun);
          if (e.target.closest('[data-selesai]')) {
            var sisa = akun.filter(function (a, i) { return a.no_wa && !dikirim[i]; }).length;
            if (!sisa) return tutup();
            UI.konfirmasi('Tutup daftar sandi?', sisa + ' akun belum dikirim lewat WA. Sandi tidak bisa dilihat lagi setelah ditutup.', 'Tutup').then(function (y) { if (y) tutup(); });
          }
        });
      } });
  }
};

Router.daftar('akunwali', {
  judul: 'Akun Wali',
  muat: function () { return [['waliakun.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua'; st.pilih = st.pilih || {};
    return Q('waliakun.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var hit = { semua: d.length, belum: 0, sementara: 0, aktif: 0, masalah: 0, tinjau: 0 };
      d.forEach(function (w) { hit[w.status] = (hit[w.status] || 0) + 1; if (['kedaluwarsa', 'terkunci', 'nonaktif'].indexOf(w.status) > -1) hit.masalah++; if (w.ganjil) hit.tinjau++; });
      var F = { semua: 'Semua', belum: 'Belum punya akun', sementara: 'Belum masuk', aktif: 'Aktif', masalah: 'Perlu bantuan', tinjau: 'Perlu ditinjau' };
      var cocok = function (w) {
        var q = (st.q || '').toLowerCase();
        if (q && (w.nama + ' ' + w.no_wa + ' ' + w.anak.map(function (a) { return a.nama + ' ' + a.nis + ' ' + a.kelas + ' ' + a.kamar; }).join(' ')).toLowerCase().indexOf(q) < 0) return false;
        if (st.f === 'masalah') return ['kedaluwarsa', 'terkunci', 'nonaktif'].indexOf(w.status) > -1;
        if (st.f === 'tinjau') return !!w.ganjil;
        return st.f === 'semua' || w.status === st.f;
      };
      var list = d.filter(cocok), nPilih = Object.keys(st.pilih).filter(function (id) { return st.pilih[id]; }).length;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>Akun Wali</h1><p>Buat akun Portal Wali sekaligus, lalu bagikan lewat WhatsApp atau cetak kartu. Satu akun untuk semua anak dari wali yang sama.</p></div></div>' +
        '<div class="aw-ringkas">' + [['belum', 'Belum punya akun', 'abu'], ['sementara', 'Belum masuk', 'emas'], ['aktif', 'Sudah aktif', 'hijau'], ['masalah', 'Perlu bantuan', 'merah']].map(function (x) {
          return '<button type="button" data-f="' + x[0] + '" class="' + x[2] + (st.f === x[0] ? ' aktif' : '') + '"><b>' + (hit[x[0]] || 0) + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div>' +
        (hit.tinjau ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>' + hit.tinjau + ' wali perlu ditinjau</b> (nomor WA dipakai wali lain, atau tanpa anak aktif). Periksa datanya di Buku Induk sebelum dibuatkan akun. <button class="btn hantu kecil" data-f="tinjau">Lihat</button></div></div>' : '') +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="awCari" placeholder="Cari wali, anak, NIS, kelas, atau kamar…" value="' + esc(st.q || '') + '"></div>' +
          '<select class="in" id="awF">' + Object.keys(F).map(function (k) { return '<option value="' + k + '"' + (st.f === k ? ' selected' : '') + '>' + F[k] + ' (' + (hit[k] || 0) + ')</option>'; }).join('') + '</select></div>' +
          '<div class="aw-alat"><label class="cek-baris"><input type="checkbox" id="awSemua"' + (list.length && list.every(function (w) { return st.pilih[w.id]; }) ? ' checked' : '') + '> Pilih semua yang tampil (' + list.length + ')</label>' +
            '<button type="button" class="btn hantu kecil" id="awBelum">Pilih semua yang belum punya akun</button></div>' +
          (list.length ? '<div class="daftar-hp aw-daftar">' + list.map(function (w) {
            return '<div class="aw-item' + (st.pilih[w.id] ? ' pilih' : '') + '"><label class="aw-cek"><input type="checkbox" data-pilih="' + esc(w.id) + '"' + (st.pilih[w.id] ? ' checked' : '') + ' aria-label="Pilih ' + esc(w.nama) + '"></label>' +
              '<div class="aw-info"><div class="aw-nama"><b>' + esc(w.nama) + '</b>' + AkunWali.pil(w.status) + '</div>' +
              '<small>' + (w.no_wa ? esc(w.no_wa) : '<span class="merah">Tanpa nomor WA</span>') + (w.username ? ' · username <code>' + esc(w.username) + '</code>' : '') + (w.status === 'sementara' && w.berlaku ? ' · sandi s.d. ' + AkunWali.tglPendek(w.berlaku) : '') + '</small>' +
              '<div class="aw-anak">' + w.anak.map(function (a) { return '<span>' + esc(a.nama) + ' <i>' + esc([a.unit, a.kelas].filter(Boolean).join(' ')) + '</i></span>'; }).join('') + '</div>' +
              (w.ganjil ? '<div class="aw-ganjil">' + ikon('peringatan', 'k') + ' ' + esc(w.ganjil) + '</div>' : '') + '</div>' +
              (w.status !== 'belum' ? '<button type="button" class="btn ikon" data-menu-w="' + esc(w.id) + '" aria-label="Tindakan untuk ' + esc(w.nama) + '">' + ikon('menu', 'k') + '</button>' : '') + '</div>';
          }).join('') + '</div>' : UI.kosong('Tidak ada wali', st.f === 'belum' ? 'Semua wali sudah punya akun.' : 'Ubah pencarian atau filter.', 'akunwali')) + '</div>' +
        (nPilih ? '<div class="kal-simpan aw-aksi"><span><b>' + nPilih + '</b> wali dipilih' + (nPilih > 100 ? ' · maks 100 per proses' : '') + '</span><button type="button" class="btn dua kecil" id="awBatal">Batal</button><button type="button" class="btn kecil" id="awBuat">' + ikon('gembok', 'k') + ' Buat / reset akun</button></div>' : '');
      var cari = $('#awCari', ctx.el);
      cari.addEventListener('input', debounce(function () { st.q = cari.value; Router.tampilkan({ diam: true }); setTimeout(function () { var c = $('#awCari'); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 0); }, 250));
      $('#awF', ctx.el).addEventListener('change', function () { st.f = this.value; Router.tampilkan({ diam: true }); });
      $('#awSemua', ctx.el).addEventListener('change', function () { var on = this.checked; list.forEach(function (w) { st.pilih[w.id] = on; }); Router.tampilkan({ diam: true }); });
      ctx.el.addEventListener('change', function (e) { var c = e.target.closest('[data-pilih]'); if (c) { st.pilih[c.dataset.pilih] = c.checked; Router.tampilkan({ diam: true }); } });
      ctx.el.addEventListener('click', function (e) {
        var f = e.target.closest('[data-f]'); if (f) { st.f = st.f === f.dataset.f ? 'semua' : f.dataset.f; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#awBelum')) { st.pilih = {}; d.forEach(function (w) { if (w.status === 'belum' && !w.ganjil) st.pilih[w.id] = true; }); st.f = 'belum'; Router.tampilkan({ diam: true }); return; }
        if (e.target.closest('#awBatal')) { st.pilih = {}; Router.tampilkan({ diam: true }); return; }
        var b = e.target.closest('#awBuat');
        if (b) {
          var ids = Object.keys(st.pilih).filter(function (id) { return st.pilih[id]; }).slice(0, 100), ada = d.filter(function (w) { return ids.indexOf(w.id) > -1 && w.status !== 'belum'; }).length;
          var ganjil = d.filter(function (w) { return ids.indexOf(w.id) > -1 && w.ganjil; }).length;
          return UI.konfirmasi('Buat akun wali', 'Buat akun untuk <b>' + ids.length + ' wali</b>.' + (ada ? '<br><b>' + ada + '</b> sudah punya akun: sandinya akan <b>direset</b> dan sesi lamanya diakhiri.' : '') + (ganjil ? '<br><span class="merah">' + ganjil + ' wali bertanda perlu ditinjau.</span>' : ''), 'Buat akun').then(function (y) {
            if (!y) return;
            return UI.tombolSibuk(b, T('waliakun.buat', { ids: ids }).then(function (r) { st.pilih = {}; Router.muatUlang(); AkunWali.hasil(r); }));
          }).catch(UI.galat);
        }
        var m = e.target.closest('[data-menu-w]');
        if (m) {
          var w = d.filter(function (x) { return x.id === m.dataset.menuW; })[0];
          UI.modal({ judul: w.nama, sub: 'Username ' + w.username, kaki: false,
            isi: '<div class="kartu daftar-hp">' +
              '<button type="button" class="item-hp klik aw-tombol" data-ak="reset">' + UI.itemHp({ ikon: 'gembok', judul: 'Reset sandi', sub: 'Buat sandi sementara baru, lalu kirim ke wali' }) + '</button>' +
              (w.status === 'terkunci' ? '<button type="button" class="item-hp klik aw-tombol" data-ak="buka">' + UI.itemHp({ ikon: 'gembok', judul: 'Buka kunci', sub: 'Akun terkunci karena 5 kali salah sandi' }) + '</button>' : '') +
              (w.status === 'nonaktif' ? '<button type="button" class="item-hp klik aw-tombol" data-ak="aktif">' + UI.itemHp({ ikon: 'centang', judul: 'Aktifkan kembali' }) + '</button>'
                : '<button type="button" class="item-hp klik aw-tombol" data-ak="nonaktif">' + UI.itemHp({ ikon: 'blokir', ikonWarna: 'merah', judul: 'Nonaktifkan akun', sub: 'Wali tidak bisa masuk sampai diaktifkan lagi' }) + '</button>') + '</div>',
            siap: function (el, tutup) {
              el.addEventListener('click', function (ev) {
                var a = ev.target.closest('[data-ak]'); if (!a) return; tutup();
                if (a.dataset.ak === 'reset') return T('waliakun.buat', { ids: [w.id] }).then(function (r) { Router.muatUlang(); AkunWali.hasil(r); }).catch(UI.galat);
                T('waliakun.status', { id: w.id, aksi: a.dataset.ak }).then(function (r) { UI.toast(r.pesan); Router.muatUlang(); }).catch(UI.galat);
              });
            } });
        }
      });
    });
  }
});
