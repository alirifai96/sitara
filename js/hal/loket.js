/* SITARA — Loket Staf Keuangan.
   Alur dipisah agar tidak salah input:
   1 Santri → 2 Tagihan (hanya pembayaran tagihan) → 3 Terima uang → Selesai.
   Setelah pembayaran tersimpan, baru ditawarkan "Titip uang saku" / "Setor tabungan" sebagai transaksi tersendiri
   (mode 'dana', kuitansi sendiri). Santri tanpa tunggakan langsung masuk mode 'dana'. */
var Loket = {
  L: null,
  baru: function () { this.L = { langkah: 1, mode: 'tagihan', dana: '', selesai: [], anak: [], tg: {}, pilih: {}, topup: {}, tabung: {}, q: '', id: 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hasil: null };
    if (this.kp()) this.L.mode = 'tarik';
    return this.L; },
  /* v2.0.38: Staf Keuangan menerima (tagihan, titip uang saku, setor tabungan); Manajer Kopontren hanya mencairkan tarik tunai. */
  kp: function () { return Sesi.is('MANAJER_KOPONTREN'); },
  ms: function () { return Sesi.is('MUSYRIF'); },   // v2.0.62: Musyrif hanya menerima titip uang saku & setor tabungan
  danaBoleh: function () { return this.kp() ? [] : ['topup', 'tabung']; },
  /** Buka Loket (dari halaman lain), opsional langsung dengan santri tertentu. */
  buka: function (idOrang, saku) {
    this.baru(); if (idOrang) this.L.awal = [idOrang]; if (saku) { this.L.mode = 'dana'; this.L.dana = 'topup'; }
    if (location.hash.indexOf('#/loket') === 0) Router.tampilkan(); else location.hash = '#/loket';
  },
  kunciBaru: function () { return 'sitara_loket_baru_' + ((Sesi.boot && Sesi.boot.me.id) || ''); },
  riwayat: function () { try { return JSON.parse(localStorage.getItem(this.kunciBaru()) || '[]'); } catch (e) { return []; } },
  catatRiwayat: function (anak, total) {
    try { var k = anak.join(','), r = this.riwayat().filter(function (x) { return x.anak.join(',') !== k; }); r.unshift({ anak: anak, t: Date.now(), total: total }); localStorage.setItem(this.kunciBaru(), JSON.stringify(r.slice(0, 8))); } catch (e) { }
  },
  noWa: function (n) { n = String(n || '').replace(/\D/g, ''); if (!n) return ''; if (n.charAt(0) === '0') n = '62' + n.slice(1); else if (n.charAt(0) === '8') n = '62' + n; return n.length >= 10 ? n : ''; },
  teksWa: function (k, wali) {
    var d = Struk.dataDari(k), jam = String(k.waktu || '').replace('T', ' ').slice(0, 16);
    return 'Assalamu\'alaikum ' + (wali && wali.nama ? 'Bapak/Ibu ' + wali.nama : 'Bapak/Ibu wali') + '.\n' +
      'Pembayaran di ' + (d.LEMBAGA || 'Pondok Pesantren An-Nur') + ' sudah kami terima:\n' +
      (k.rincian || []).map(function (r) { return '• ' + r.jenis + (r.periode && /^\d{4}-\d{2}/.test(r.periode) ? ' ' + periodeTeks(r.periode) : '') + ': ' + rp(r.nominal) + (r.sisa > 0 ? ' (sisa ' + rp(r.sisa) + ')' : ''); }).join('\n') +
      '\nTotal: ' + rp(k.total) + '\nNo. kuitansi: ' + k.no + '\nWaktu: ' + jam + '\nCek keaslian: ' + d.URL_VERIFIKASI + '\n\nTerima kasih. — ' + (k.petugas || 'Staf Keuangan');
  },
  linkWa: function (k, wali) { var n = this.noWa(wali && wali.no_wa); return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(this.teksWa(k, wali)) : ''; },
  /** Pecahan pembulatan ke atas untuk tombol uang cepat. */
  /** Satu pendengar keydown global; fungsi aktif diganti tiap kali langkah 1 digambar. Kembalikan false untuk melepas. */
  pasangTangkap: function (fn) {
    this._tangkap = fn;
    if (this._pasang) return; this._pasang = true;
    var self = this;
    document.addEventListener('keydown', function (e) { if (self._tangkap && self._tangkap(e) === false) self._tangkap = null; }, true);
  },
  uangCepat: function (t) {
    var c = []; [5000, 10000, 50000, 100000].forEach(function (u) { var v = u >= 50000 ? Math.floor(t / u) * u + u : Math.ceil(t / u) * u; if (v > t && c.indexOf(v) < 0) c.push(v); });
    var v2 = (Math.floor(t / 100000) + 2) * 100000; if (c.indexOf(v2) < 0 && t > 0) c.push(v2);
    return c.sort(function (a, b) { return a - b; }).slice(0, 4);
  }
};

Router.daftar('loket', {
  judul: 'Loket',
  muat: function () { return [['loket.data', {}]]; },
  render: function (ctx) {
    if (!Loket.kp() && Sesi.is('STAF', 'PETUGAS_UNIT', 'ADMIN')) OnlineBaru.mulai();   // v2.0.62: pemberitahuan pembayaran online
    if (OnlineBaru.hari && OnlineBaru.hari.length) setTimeout(function () { OnlineBaru.chip(); }, 0);   // v2.0.84: pasang lagi baris "Online hari ini" setelah halaman digambar ulang
    var L = Loket.L || Loket.baru(), KP = Loket.kp();
    if (KP && !L.hasil) L.mode = 'tarik';
    if (!KP && L.mode === 'tarik') { L.mode = 'tagihan'; L.dana = ''; }
    var MS = Loket.ms(); if (MS && !L.hasil && L.mode === 'tagihan') L.mode = 'pilih';
    return Q('loket.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var S = {}, W = {}; d.santri.forEach(function (s) { S[s.id] = s; }); d.wali.forEach(function (w) { W[w.id] = w; });
      var waliDari = function (id) { var s = S[id]; return s && s.id_wali ? W[s.id_wali] : null; };
      ctx.el.innerHTML = '<div class="loket"><div class="lk-utama">' +
        '<ol class="langkah-loket" id="lkLangkah" aria-label="Langkah loket"><li data-l="1">' + (KP ? 'Pilih' : 'Santri') + '</li><li data-l="2" id="lkL2">' + (KP ? 'Tarik tunai' : Loket.ms() ? 'Titipan' : 'Bayar') + '</li></ol>' +
        '<div id="lkIsi"></div></div><aside class="lk-samping desk" id="lkSamping" aria-label="Ringkasan loket"></aside></div>';
      var samping = $('#lkSamping', ctx.el), kasSaya = null;
      /* Panel kanan (layar lebar saja): langkah 1 = kas saya hari ini; langkah 2–3 = ringkasan pembayaran seperti struk. */
      function gambarSamping() {
        if (!samping || UI.hp()) return;
        if (L.hasil || L.langkah === 1 || KP) {
          if (L.hasil && !L._kasSegar) { L._kasSegar = true; kasSaya = null; }   // sesudah simpan: ambil ulang kas saya
          var k = kasSaya;
          samping.innerHTML = (KP ? '<div class="kartu lk-kas"><div class="lk-kas-kepala">' + ikon('kas', 'k') + ' Kas Kopontren</div>' +
            (k ? '<b class="lk-kas-n">' + rp(k.total) + '</b><small>Uang tunai untuk tarik tunai & pencairan</small>' : UI.sk(46)) +
            '<a class="btn dua kecil penuh" href="#/kopontren">' + ikon('kas', 'k') + ' Buka kas Kopontren</a></div>'
            : '<div class="kartu lk-kas"><div class="lk-kas-kepala">' + ikon('kas', 'k') + ' Kas saya</div>' +
            (k ? '<b class="lk-kas-n">' + rp(k.total) + '</b><small>' + k.item.length + ' transaksi tunai' + (k.dari ? ' sejak tutup kas ' + tgl(k.dari, true) : ' · belum pernah tutup kas') + '</small>' : UI.sk(46)) +
            '<a class="btn dua kecil penuh" href="#/kas">' + ikon('kas', 'k') + ' Tutup kas</a></div>') +
            (KP ? '<div class="kartu lk-tips"><b>Cara melayani</b><ul><li>' + ikon('cari', 'k') + '<span>Pilih santri, wali, guru, atau unit usaha, lalu cari namanya</span></li><li>' + ikon('gembok', 'k') + '<span>Santri: masukkan kode 6 angka dari wali. Wali & guru mengetik PIN sendiri</span></li><li>' + ikon('usaha', 'k') + '<span>Unit usaha: jumlah dihitung otomatis dari penjualan kasir</span></li></ul></div>' : '<div class="kartu lk-tips"><b>Pintasan</b><ul><li>' + ikon('cari', 'k') + '<span>Ketik nama santri' + (Loket.ms() ? '' : ' atau wali') + ', lalu <kbd>Enter</kbd></span></li><li>' + ikon('rfid', 'k') + '<span>Tempelkan kartu RFID kapan saja, langsung terbaca</span></li><li>' + ikon('qr', 'k') + '<span>Pindai QR NISN santri atau kartu NIY guru dengan kamera</span></li></ul></div>');
          if (!k && !kasSaya && KP) Q('kopontren.data', {}).then(function (x) { kasSaya = { total: x.posisi ? x.posisi.di_kopontren : 0 }; if (L.langkah === 1 || L.hasil) gambarSamping(); }).catch(function () { kasSaya = { total: 0 }; });
          else if (!k && !kasSaya) Q('kas.saya', {}).then(function (x) { kasSaya = x; if (L.langkah === 1 || L.hasil) gambarSamping(); }).catch(function () { kasSaya = { total: 0, item: [], dari: '' }; });
          return;
        }
        var rc = rincian(), tot = totalKeranjang().total, w = waliDari(L.anak[0]);
        samping.innerHTML = '<div class="kartu lk-struk"><div class="lk-struk-kepala"><small>Ringkasan</small><b>' + (L.mode === 'dana' ? (L.dana === 'tabung' ? 'Setor tabungan' : 'Titip uang saku') : 'Pembayaran tagihan') + '</b></div>' +
          '<div class="lk-struk-santri">' + L.anak.map(function (id) { var x = S[id]; return x ? '<div><span class="avatar">' + esc(inisial(x.nama)) + '</span><span><b>' + esc(x.nama) + '</b><small>' + esc([x.unit, x.kelas].filter(Boolean).join(' · ')) + '</small></span></div>' : ''; }).join('') + '</div>' +
          (rc.length ? '<div class="lk-struk-baris">' + rc.map(function (r) { return '<div><span>' + esc(r.teks) + '</span><b>' + rp(r.n) + '</b></div>'; }).join('') + '</div>' : '<p class="lk-struk-kosong">' + (L.mode === 'dana' ? 'Isi nominal di sebelah kiri.' : 'Centang tagihan yang dibayar.') + '</p>') +
          '<div class="lk-struk-total"><small>Total</small><b>' + rp(tot) + '</b></div>' +
          (w ? '<div class="lk-struk-wali">' + ikon('pengguna', 'k') + '<span>Wali: <b>' + esc(w.nama) + '</b>' + (Loket.noWa(w.no_wa) ? ' · WA tersedia' : ' · nomor WA belum ada') + '</span></div>' : '') + '</div>';
      }
      var isi = $('#lkIsi', ctx.el), PRA = {};
      ['pointerover', 'touchstart', 'focusin'].forEach(function (ev) {
        isi.addEventListener(ev, function (e) { var b = e.target.closest && e.target.closest('[data-pilih^="s:"], [data-kp^="s:"]'); if (b) praDetail((b.dataset.pilih || b.dataset.kp).slice(2)); }, { passive: true });
      });
      var praAtas = debounce(function () { var c = $$('[data-pilih^="s:"], [data-kp^="s:"]', isi); if (c.length && c.length <= 3) c.forEach(function (b) { praDetail((b.dataset.pilih || b.dataset.kp).slice(2)); }); }, 350);
      isi.addEventListener('input', praAtas);
      if (!MS) Data.prefetch([['waliDompet.daftar', {}], ['guru.list', {}]]);   // saat idle: cari wali & guru tanpa menunggu server

      function langkah(n) {
        Pindai.henti();
        if (MS && L.mode === 'tagihan') L.mode = 'pilih';
        L.langkah = n;
        var l2 = $('#lkL2', ctx.el); if (l2) l2.textContent = L.mode === 'tarik' ? 'Tarik tunai' : L.mode === 'dana' ? (L.dana === 'tabung' ? 'Setor tabungan' : 'Titip uang saku') : MS ? 'Titipan' : 'Bayar';
        $$('#lkLangkah li', ctx.el).forEach(function (li) { var l = Number(li.dataset.l); li.className = l < n ? 'selesai klik' : l === n ? 'kini' : ''; li.setAttribute('aria-current', l === n ? 'step' : 'false'); });
        if (n === 1) { if (KP) gambar1Kp(); else gambar1(); } else { gambar2(); bannerTarik(); }
        gambarSamping();
        window.scrollTo(0, 0);
      }

      /* ---------- Langkah 1: kenali santri ---------- */
      /* ---------- v2.0.42: Loket Kopontren — satu layanan untuk semua tarik tunai: santri, wali, guru, unit usaha ---------- */
      function gambar1Kp() {
        var jk = L.jenisKp || 'santri', PH = { santri: 'Nama santri, NIS, atau nama wali', wali: 'Nama wali, nama anak, atau 4 angka terakhir HP', guru: 'Nama guru atau NIP', usaha: 'Nama unit usaha' };
        var kini = new Date(), hariNm = kini.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
        isi.innerHTML = htmlSelesai() + '<div class="kartu p lk-cari"><div class="lk-sapa"><div><small>' + esc(hariNm) + '</small><b>Siapa yang menarik uang?</b></div><span class="lk-sapa-ik">' + ikon('penarikan') + '</span></div>' +
          '<div class="input-ik besar">' + ikon('cari') + '<input class="in" id="lkQ" placeholder="' + PH[jk] + '" autocomplete="off" enterkeyhint="search" value="' + esc(L.q || '') + '"></div>' +
          '<div class="seg penuh" style="margin-top:14px" role="tablist" aria-label="Jenis penarikan">' + [['santri', 'Santri'], ['wali', 'Wali'], ['guru', 'Guru'], ['usaha', 'Unit usaha']].map(function (x) { return '<button type="button" role="tab" aria-selected="' + (x[0] === jk) + '" data-jk="' + x[0] + '"' + (x[0] === jk ? ' class="aktif"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div>' +
          '<div id="lkHasil"></div>';
        var inp = $('#lkQ', isi), el = $('#lkHasil', isi), cariKe = 0, dataGuru = null, dataUsaha = null;
        $$('[data-jk]', isi).forEach(function (b) { b.addEventListener('click', function () { L.jenisKp = b.dataset.jk; L.q = ''; gambar1Kp(); }); });
        var baris = function (kode, o) { return '<button type="button" class="item-hp klik lk-item" data-kp="' + esc(kode) + '">' + UI.itemHp(o) + '</button>'; };
        var tampil = function (h) { el.innerHTML = h ? '<div class="kartu daftar-hp">' + h + '</div>' : UI.kosong('Tidak ditemukan', 'Periksa ejaan.', 'cari'); };
        function cari() {
          var q = inp.value.trim().toLowerCase(), no = ++cariKe; L.q = inp.value;
          if (jk === 'santri') {
            if (!q) { el.innerHTML = '<p class="lk-belum">' + ikon('info', 'k') + ' Ketik nama santri. Tarik tunai yang sudah disetujui langsung muncul setelah santri dipilih.</p>'; return; }
            tampil(d.santri.filter(function (x) { var w = x.id_wali && W[x.id_wali]; return (x.nama + ' ' + x.nis + ' ' + (w ? w.nama : '')).toLowerCase().indexOf(q) > -1; }).slice(0, 25)
              .map(function (x) { return baris('s:' + x.id, { av: inisial(x.nama), judul: x.nama, sub: [x.nis, x.unit, x.kelas].filter(Boolean).join(' · '), panah: true }); }).join(''));
          } else if (jk === 'wali') {
            if (q.length < 3) { el.innerHTML = '<p class="lk-belum">' + ikon('info', 'k') + ' Ketik minimal 3 huruf nama wali atau nama anak.</p>'; return; }
            cariWali(q).then(function (r) {
              if (no !== cariKe) return;
              if (!r.aktif) { el.innerHTML = '<div class="alert tunggu">' + ikon('peringatan') + '<div>Dompet wali belum dibuka. Admin dapat mengaktifkannya di Pengaturan.</div></div>'; return; }
              el._wali = r.rows;
              tampil(r.rows.map(function (w) { return baris('w:' + w.id, { ikon: 'pengguna', ikonWarna: 'emas', judul: w.nama || 'Wali', sub: w.anak ? 'Wali dari ' + w.anak : '', panah: true }); }).join(''));
            }).catch(UI.galat);
          } else if (jk === 'guru') {
            (dataGuru ? Promise.resolve(dataGuru) : Q('guru.list', {}).then(function (g) { dataGuru = g.guru.filter(function (x) { return x.aktif; }); return dataGuru; })).then(function (gs) {
              if (no !== cariKe) return;
              tampil(gs.filter(function (g) { return !q || (g.nama + ' ' + (g.nip || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 30)
                .map(function (g) { return baris('g:' + g.id, { av: inisial(g.nama), judul: g.nama, sub: [g.unit, g.nip ? 'NIP ' + g.nip : ''].filter(Boolean).join(' · '), panah: true }); }).join(''));
            }).catch(UI.galat);
          } else {
            (dataUsaha ? Promise.resolve(dataUsaha) : Q('pencairan.list', {}, { paksa: true }).then(function (x) { dataUsaha = x; return x; })).then(function (x) {
              if (no !== cariKe) return;
              tampil(x.unit.filter(function (u) { return u.aktif && (!q || u.nama.toLowerCase().indexOf(q) > -1); })
                .map(function (u) { return baris('u:' + u.id, { ikon: 'usaha', ikonWarna: 'emas', judul: u.nama, pil: u.menunggu ? '<span class="pil tunggu">Ada permintaan</span>' : '', sub: (u.trx ? u.trx + ' transaksi belum dicairkan' : 'Tidak ada penjualan baru') + ' · bagi hasil ' + u.persen + '%', kanan: rp(u.belum), kananSub: 'penjualan', panah: true }); }).join(''));
            }).catch(UI.galat);
          }
        }
        inp.addEventListener('input', debounce(cari, jk === 'usaha' ? 200 : 90)); cari();
        if (!UI.hp()) setTimeout(function () { inp.focus(); }, 60);
        el.addEventListener('click', function (e) {
          var b = e.target.closest('[data-kp]'); if (!b) return;
          var j = b.dataset.kp.charAt(0), id = b.dataset.kp.slice(2);
          if (j === 's') return pilihSantri(id);
          if (j === 'w') return isiDompetWali((el._wali || []).filter(function (w) { return w.id === id; })[0]);
          if (j === 'g') return Guru.tarik(dataGuru.filter(function (g) { return g.id === id; })[0]);
          var u = dataUsaha.unit.filter(function (x) { return x.id === id; })[0];
          if (u.menunggu) { var r = dataUsaha.rows.filter(function (x) { return x.id_usaha === id && (x.status === 'menunggu' || x.status === 'disetujui'); })[0]; if (r) return Pencairan.buka(r); }
          if (!u.belum) return UI.toast('Tidak ada penjualan ' + u.nama + ' yang belum dicairkan.', 'tunggu');
          Pencairan.langsung(u, dataUsaha.hari);
        });
      }
      function gambar1() {
        var kini = new Date(), hariNm = kini.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
        isi.innerHTML = htmlSelesai() + '<div class="kartu p lk-cari"><div class="lk-sapa"><div><small>' + esc(hariNm) + '</small><b>' + (MS ? 'Titip uang saku atau tabungan' : 'Siapa yang dilayani?') + '</b></div><span class="lk-sapa-ik">' + ikon('loket') + '</span></div><div class="input-ik besar">' + ikon('cari') + '<input class="in" id="lkQ" placeholder="' + ({ wali: 'Nama wali, nama anak, atau nomor HP wali', guru: 'Nama guru atau NIP' }[L.tabLk] || (MS ? 'Nama santri kamar Anda, NIS, atau NISN' : 'Nama santri, NIS, NISN, atau nama wali')) + '" autocomplete="off" enterkeyhint="search" value="' + esc(L.q) + '"></div>' +
          '<div class="lk-alat"><button type="button" class="btn dua" id="lkScan">' + ikon('qr', 'k') + (MS ? ' Pindai QR NISN' : ' Pindai QR') + '</button><span class="lk-ket desk">' + ikon('rfid', 'k') + ' Kartu RFID: tempelkan ke pembaca, langsung terbaca</span></div>' +
          /* v2.0.62: santri, saldo wali, dan saldo guru memakai kolom cari yang sama — cukup pindah tab */
          (MS ? '' : '<div class="seg penuh lk-tab" style="margin-top:12px" role="tablist" aria-label="Yang dicari">' + [['santri', 'Santri'], ['wali', 'Saldo wali'], ['guru', 'Saldo guru']].map(function (x) { var on = (L.tabLk || 'santri') === x[0]; return '<button type="button" role="tab" data-tablk="' + x[0] + '" aria-selected="' + on + '"' + (on ? ' class="aktif"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>') +
          '<div id="lkKam" hidden class="lk-kamera"><video id="lkVid" muted playsinline></video><div class="lk-bingkai"></div><button type="button" class="btn dua kecil" id="lkKamTutup">' + ikon('tutup', 'k') + ' Tutup kamera</button></div></div>' +
          '<div id="lkHasil"></div>';
        var inp = $('#lkQ', isi); pasangSelesai();
        $$('[data-tablk]', isi).forEach(function (b) { b.addEventListener('click', function () { if (L.tabLk === b.dataset.tablk) return; L.tabLk = b.dataset.tablk; L.q = ''; gambar1(); setTimeout(function () { var i = $('#lkQ', isi); if (i) i.focus(); }, 30); }); });
        var cari = function () { L.q = inp.value; hasil(); };
        inp.addEventListener('input', debounce(cari, 60));
        var enter = function () {
          var q = inp.value.trim().toLowerCase(); if (!q) return;
          if (L.tabLk === 'wali' || L.tabLk === 'guru') { L.q = inp.value; var c1 = $$('[data-pilih^="d:"], [data-pilih^="g:"]', isi); if (c1.length === 1) c1[0].click(); else hasil(); return; }
          var pas = d.santri.filter(function (s) { return (s.uid && s.uid.toLowerCase() === q) || s.nisn === q || String(s.nis).toLowerCase() === q; });
          if (pas.length === 1) { inp.value = ''; L.q = ''; return pilihSantri(pas[0].id); }
          L.q = inp.value; hasil();
          var c = $$('[data-pilih]', isi); if (c.length === 1) { inp.value = ''; L.q = ''; c[0].click(); }
        };
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); enter(); } });
        /* Kursor selalu aktif di kolom cari agar kartu RFID langsung terbaca.
           Di HP papan ketik layar disembunyikan (inputmode none) sampai kolom diketuk, supaya tidak menutupi layar. */
        var fokus = function () { if (inp.isConnected && L.langkah === 1 && !L.hasil && document.activeElement !== inp && !document.querySelector('.modal-latar, .modal')) inp.focus({ preventScroll: true }); };
        if (UI.hp()) {
          inp.setAttribute('inputmode', 'none');
          inp.addEventListener('pointerdown', function () { if (inp.getAttribute('inputmode') === 'none') { inp.setAttribute('inputmode', 'search'); if (document.activeElement === inp) { inp.blur(); setTimeout(function () { inp.focus(); }, 0); } } });
          inp.addEventListener('blur', function () { setTimeout(function () { if (inp.isConnected && document.activeElement !== inp) inp.setAttribute('inputmode', 'none'); }, 200); });
        }
        Loket.pasangTangkap(function (e) {
          if (!inp.isConnected || L.langkah !== 1 || L.hasil) return false;
          if (e.target === inp) return true;
          if (e.ctrlKey || e.metaKey || e.altKey) return true;
          var t = e.target, ketik = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
          if (ketik || document.querySelector('.modal-latar, .modal')) return true;
          if (e.key === 'Enter') { if (inp.value) { e.preventDefault(); enter(); } return true; }
          if (e.key.length !== 1) return true;
          e.preventDefault(); inp.focus({ preventScroll: true }); inp.value += e.key; L.q = inp.value; hasil(); return true;
        });
        $('#lkScan', isi).addEventListener('click', function () {
          var k = $('#lkKam', isi); k.hidden = false;
          Pindai.mulai($('#lkVid', isi), function (teks) {
            k.hidden = true;
            var mentah = String(teks || '').trim(), nisn = mentah.replace(/\D/g, ''), qg = mentah.match(/^SITARA-G1\.([A-Za-z0-9_-]+)\./);
            var s = qg ? null : d.santri.filter(function (x) { return x.nisn === nisn || String(x.nis) === nisn; })[0];
            if (s) return pilihSantri(s.id);
            if (MS) { inp.value = nisn; cari(); return UI.toast('NISN ' + nisn + ' tidak ditemukan di wewenang Anda.', 'tunggu'); }
            if (/^SITARA-W1\./.test(mentah)) return UI.toast('Ini QR dompet wali. Pilih tab Saldo wali lalu cari nama wali.', 'tunggu');
            // v2.0.62: QR kartu NIY guru / QR dompet guru → langsung buka setor saldo guru
            var nrm = function (v) { return String(v == null ? '' : v).trim().toUpperCase().replace(/\s+/g, ''); }, angka = function (v) { return String(v || '').replace(/\D/g, ''); };
            Q('guru.list', {}).then(function (g) {
              var gr = g.guru.filter(function (x) { return x.aktif && (qg ? x.id === qg[1] : x.nip && (nrm(x.nip) === nrm(mentah) || (nisn.length >= 4 && angka(x.nip) === nisn))); })[0];
              if (gr) { L.tabLk = 'guru'; guruRows = [gr]; return Guru.setor(gr); }
              inp.value = nisn; cari(); UI.toast('Kode ' + (qg ? 'QR guru' : mentah) + ' tidak cocok dengan NISN santri maupun NIY guru aktif.', 'tunggu');
            }).catch(UI.galat);
          }).catch(function (er) { k.hidden = true; UI.toast(er.message + ' Ketik nama atau NISN.', 'gagal'); });
        });
        $('#lkKamTutup', isi).addEventListener('click', function () { Pindai.henti(); $('#lkKam', isi).hidden = true; fokus(); });
        hasil();
        setTimeout(fokus, 50);
        window.addEventListener('focus', fokus);
        document.addEventListener('visibilitychange', function f() { if (!inp.isConnected) return document.removeEventListener('visibilitychange', f); if (!document.hidden) setTimeout(fokus, 50); });
      }
      function barisSantri(s, sub) {
        return '<button type="button" class="item-hp klik lk-item" data-pilih="s:' + esc(s.id) + '">' + UI.itemHp({ av: inisial(s.nama), judul: s.nama,
          sub: sub || [s.nis, s.unit, s.kelas].filter(Boolean).join(' · '), kanan: MS ? (s.kamar ? '<span class="pil abu">' + esc(s.kamar) + '</span>' : '') : s.tunggakan ? rp(s.tunggakan) : '<span class="pil ok">Lunas</span>', kananSub: !MS && s.tunggakan ? 'tunggakan' : '', panah: true }) + '</button>';
      }
      function hasil() {
        var el = $('#lkHasil', isi), q = L.q.trim().toLowerCase();
        if (!el) return;
        if (L.tabLk === 'wali') return hasilDompet(el, q);
        if (L.tabLk === 'guru') return hasilGuru(el, q);
        if (q.length < 2) {
          var r = Loket.riwayat().map(function (x) { return { anak: x.anak.filter(function (id) { return S[id]; }), t: x.t }; }).filter(function (x) { return x.anak.length; });
          el.innerHTML = r.length ? '<h3 class="judul-bagian-hp">Baru dilayani</h3><div class="kartu daftar-hp">' + r.map(function (x) {
            var n = x.anak.map(function (id) { return S[id].nama; });
            return '<button type="button" class="item-hp klik lk-item" data-pilih="r:' + esc(x.anak.join(',')) + '">' + UI.itemHp({ av: inisial(n[0]), judul: n.length > 1 ? n[0].split(' ')[0] + ' + ' + (n.length - 1) + ' saudara' : n[0],
              sub: (n.length > 1 ? n.join(', ') : [S[x.anak[0]].unit, S[x.anak[0]].kelas].filter(Boolean).join(' · ')) + ' · ' + jamSaja(new Date(x.t).toISOString()), panah: true }) + '</button>';
          }).join('') + '</div>' : '<p class="lk-belum">' + ikon('jam', 'k') + ' Santri yang baru dilayani akan muncul di sini.</p>';
          return;
        }
        var wl = d.wali.filter(function (w) { return w.anak.length > 1 && String(w.nama || '').toLowerCase().indexOf(q) > -1; }).slice(0, 5);
        var sl = d.santri.filter(function (s) {
          var w = s.id_wali && W[s.id_wali];
          return (s.nama + ' ' + s.nis + ' ' + s.nisn + ' ' + (w ? w.nama : '')).toLowerCase().indexOf(q) > -1 || (s.uid && s.uid.toLowerCase() === q);
        }).slice(0, 25);
        el.innerHTML = (wl.length || sl.length) ? '<div class="kartu daftar-hp">' +
          wl.map(function (w) { return '<button type="button" class="item-hp klik lk-item" data-pilih="w:' + esc(w.id) + '">' + UI.itemHp({ ikon: 'pengguna', ikonWarna: 'emas', judul: 'Wali: ' + w.nama, pil: '<span class="pil info">' + w.anak.length + ' anak</span>',
            sub: w.anak.map(function (id) { return S[id] ? S[id].nama.split(' ')[0] : ''; }).join(', '), kanan: rp(w.anak.reduce(function (a, id) { return a + (S[id] ? S[id].tunggakan : 0); }, 0)), kananSub: 'semua anak', panah: true }) + '</button>'; }).join('') +
          sl.map(function (s) { var w = s.id_wali && W[s.id_wali]; return barisSantri(s, [s.nis, s.unit, s.kelas].filter(Boolean).join(' · ') + (w ? ' · wali ' + w.nama : '')); }).join('') + '</div>'
          : UI.kosong('Tidak ditemukan', 'Periksa ejaan, atau santri berada di luar wewenang Anda.', 'cari');
      }
      var dompetKe = 0, dompetRows = [];
      function hasilDompet(el, q) {
        var no = ++dompetKe;
        if (q.length < 3) { el.innerHTML = '<p class="lk-belum">' + ikon('info', 'k') + ' Ketik minimal 3 huruf nama wali atau nama anak, atau nomor HP wali. Wali menitip uang tunai ke dompetnya di sini.</p>'; return; }
        cariWali(q).then(function (r) {
          if (no !== dompetKe || !el.isConnected) return;
          if (!r.aktif) { el.innerHTML = '<div class="alert tunggu">' + ikon('peringatan') + '<div>Dompet wali belum dibuka. Admin dapat mengaktifkannya di Pengaturan.</div></div>'; return; }
          dompetRows = r.rows;
          el.innerHTML = r.rows.length ? '<div class="kartu daftar-hp">' + r.rows.map(function (w) { return '<button type="button" class="item-hp klik lk-item" data-pilih="d:' + esc(w.id) + '">' + UI.itemHp({ ikon: 'pengguna', ikonWarna: 'emas', judul: w.nama || 'Wali', sub: [w.anak ? 'Wali dari ' + w.anak : '', w.wa].filter(Boolean).join(' · '), panah: true }) + '</button>'; }).join('') + '</div>'
            : UI.kosong('Tidak ditemukan', 'Periksa ejaan nama wali atau nama anak.', 'cari');
        }).catch(UI.galat);
      }
      var guruKe = 0, guruRows = [];
      function hasilGuru(el, q) {
        var no = ++guruKe;
        Q('guru.list', {}).then(function (g) {
          if (no !== guruKe || !el.isConnected) return;
          guruRows = g.guru.filter(function (x) { return x.aktif && (!q || (x.nama + ' ' + (x.nip || '')).toLowerCase().indexOf(q) > -1); }).slice(0, 30);
          el.innerHTML = guruRows.length ? '<div class="kartu daftar-hp">' + guruRows.map(function (x) { return '<button type="button" class="item-hp klik lk-item" data-pilih="g:' + esc(x.id) + '">' + UI.itemHp({ av: inisial(x.nama), judul: x.nama, sub: [x.unit, x.nip ? 'NIP ' + x.nip : ''].filter(Boolean).join(' · '), panah: true }) + '</button>'; }).join('') + '</div>'
            : UI.kosong(q ? 'Tidak ditemukan' : 'Belum ada guru aktif', q ? 'Periksa ejaan nama guru atau NIP.' : 'Admin menambahkan guru di menu Data Guru.', 'cari');
        }).catch(UI.galat);
      }
      isi.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pilih]'); if (!b) return;
        var v = b.dataset.pilih, jenis = v.charAt(0), id = v.slice(2);
        if (jenis === 'g') return Guru.setor(guruRows.filter(function (x) { return x.id === id; })[0]);
        if (jenis === 'd') return isiDompetWali(dompetRows.filter(function (w) { return w.id === id; })[0]);
        if (jenis === 's') pilihSantri(id); else if (jenis === 'w') pilihAnak(W[id].anak.slice()); else if (jenis === 'r') pilihAnak(id.split(','));
      });
      function pilihSantri(id) { pilihAnak([id]); }
      /* v2.0.62 (turbo2): tagihan santri diambil lebih dulu saat kursor/jari menyentuh hasil cari, atau saat hasil tinggal 1–3 santri.
         Hasil ambil-dulu hanya dipakai bila ≤ 20 detik dan belum ada transaksi tersimpan sesudahnya. */
      function praDetail(id) {
        var x = PRA[id]; if (!id || (x && Date.now() - x.t < 20000 && x.ep === Data.epoch)) return;
        var p = Data._antre('santri.detail', { id: id, ringkas: true }, true); PRA[id] = { t: Date.now(), ep: Data.epoch, p: p };
        p.catch(function () { delete PRA[id]; });
      }
      function ambilDetail(id) {
        var x = PRA[id]; delete PRA[id];
        if (x && Date.now() - x.t < 20000 && x.ep === Data.epoch) return x.p.catch(function () { return Q('santri.detail', { id: id, ringkas: true }, { paksa: true }); });
        return Q('santri.detail', { id: id, ringkas: true }, { paksa: true });
      }
      function pilihAnak(ids) {
        L.anak = ids; L.pilih = {}; L.topup = {}; L.tabung = {}; L.tg = {}; L.terakhir = null; L.diterima = 0; if (MS) L.mode = 'pilih';
        isi.innerHTML = UI.sk(220);
        muatTagihan(ids).then(function () { if (L.mode === 'tagihan' && !adaTagihan()) L.mode = 'pilih'; langkah(2); }).catch(function (er) { UI.galat(er); langkah(1); });
      }
      function muatTagihan(ids) {
        return Promise.all(ids.map(ambilDetail)).then(function (h) {
          h.forEach(function (det, i) {
            var id = ids[i], t = (det.tagihan || []).filter(function (x) { return x.status !== 'lunas' && x.total - x.terbayar > 0; });
            t.sort(function (a, b) { return String(a.periode || a.jatuh_tempo).localeCompare(String(b.periode || b.jatuh_tempo)); });
            L.tg[id] = t; L.siap = L.siap || {}; L.siap[id] = det.tarik_siap || [];
            if (t[0] && !L.fokusSaku && L.pilih[t[0].id] === undefined) L.pilih[t[0].id] = t[0].total - t[0].terbayar;     // tagihan tertua langsung dicentang
          });
        });
      }

      /* ---------- Langkah 2: keranjang ---------- */
      /** Penarikan yang sudah disetujui untuk santri ini: bisa langsung dicairkan di loket (kode dari wali). */
      function bannerTarik() {
        if (!KP) return;   // v2.0.37: tarik tunai dicairkan Manajer Kopontren
        var ada = []; L.anak.forEach(function (id) { ((L.siap || {})[id] || []).forEach(function (r) { ada.push(Object.assign({ santri: S[id].nama }, r)); }); });
        if (!ada.length || !isi) return;
        isi.insertAdjacentHTML('afterbegin', '<div class="lk-tarik">' + ada.map(function (r, i) { return '<div class="lk-tarik-it">' + ikon('penarikan', 'k') + '<span><b>Tarik tunai siap dicairkan</b><small>' + esc(r.santri.split(' ')[0]) + ' · ' + esc(r.sumber_label) + ' · ' + rp(r.nominal) + '</small></span><button type="button" class="btn kecil" data-cair-lk="' + i + '">Cairkan</button></div>'; }).join('') + '</div>');
        $$('[data-cair-lk]', isi).forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = ada[Number(b.dataset.cairLk)];
          Tarik.cairkan(r, function (x) { var id = L.anak.filter(function (a) { return S[a].nama === r.santri; })[0]; if (id) { L.siap[id] = L.siap[id].filter(function (y) { return y.id !== r.id; }); if (r.sumber === 'tabungan') S[id].tabungan = x.struk.saldo; else S[id].saldo = x.struk.saldo; } Data.setelahTulis(); langkah(2); }); }); });
      }
      function adaTagihan() { return L.anak.some(function (id) { return (L.tg[id] || []).length > 0; }); }
      /** Pindah ke transaksi dana (titip saku / setor tabungan) untuk santri yang sama, dengan kuitansi baru. */
      function mulaiDana(jenis) {
        var anak = L.anak.slice(), tg = L.tg, selesai = L.selesai || [];
        Loket.baru(); L = Loket.L; L.anak = anak; L.tg = tg; L.mode = 'dana'; L.dana = jenis; L.selesai = selesai;
        langkah(2);
      }
      function totalKeranjang() {
        var t = 0, n = 0;
        if (L.mode === 'tagihan') Object.keys(L.pilih).forEach(function (k) { if (L.pilih[k] > 0) { t += L.pilih[k]; n++; } });
        if (L.mode === 'dana' && L.dana === 'topup') Object.keys(L.topup).forEach(function (k) { if (L.topup[k] > 0 && L.anak.indexOf(k) > -1) { t += L.topup[k]; n++; } });
        if (L.mode === 'dana' && L.dana === 'tabung') Object.keys(L.tabung || {}).forEach(function (k) { if (L.tabung[k] > 0 && L.anak.indexOf(k) > -1) { t += L.tabung[k]; n++; } });
        return { total: t, n: n };
      }
      function gambar2() {
        if (L.mode === 'tarik') {   // v2.0.38: Loket Kopontren — hanya pencairan tarik tunai yang sudah disetujui
          var adaTarik = L.anak.some(function (id) { return ((L.siap || {})[id] || []).length; });
          isi.innerHTML = (adaTarik ? '' : UI.kosong('Tidak ada tarik tunai siap dicairkan', 'Santri ini belum punya pengajuan tarik tunai yang disetujui. Ajukan lewat menu Tarik Tunai, atau wali mengajukan dari Portal Wali.', 'penarikan')) +
            '<div class="lk-kaki"><div class="lk-kaki-tombol"><button type="button" class="btn dua" data-ke="1">' + ikon('kiri', 'k') + ' Ganti santri</button><a class="btn" href="#/penarikan">' + ikon('penarikan', 'k') + ' Buka menu Tarik Tunai</a></div></div>';
          return;
        }
        if (L.mode === 'pilih') return gambarPilihDana();
        if (L.mode === 'dana') return gambarDana();
        var w = waliDari(L.anak[0]), saudara = w ? w.anak.filter(function (id) { return L.anak.indexOf(id) < 0 && S[id]; }) : [];
        isi.innerHTML = (saudara.length ? '<div class="lk-saudara"><span>' + ikon('pengguna', 'k') + ' Saudara (wali ' + esc(w.nama) + '):</span>' + saudara.map(function (id) { return '<button type="button" class="btn dua kecil" data-tambah="' + esc(id) + '">' + ikon('tambah', 'k') + ' ' + esc(S[id].nama.split(' ').slice(0, 2).join(' ')) + '</button>'; }).join('') + '</div>' : '') +
          L.anak.map(function (id) {
            var s = S[id], t = L.tg[id] || [];
            return '<section class="kartu lk-anak" data-anak="' + esc(id) + '"><div class="lk-anak-kepala"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div class="lk-anak-nama"><b>' + esc(s.nama) + '</b><small>' + esc([s.nis, s.unit, s.kelas].filter(Boolean).join(' · ')) + ' · saldo ' + rp(s.saldo) + '</small></div>' +
              (t.length > 1 ? '<button type="button" class="btn hantu kecil lk-semua" data-semua="' + esc(id) + '">' + (t.every(function (x) { return L.pilih[x.id] > 0; }) ? 'Hapus centang' : 'Centang semua') + '</button>' : '') + (L.anak.length > 1 ? '<button type="button" class="btn hantu kecil" data-buang="' + esc(id) + '" aria-label="Keluarkan dari keranjang">' + ikon('tutup', 'k') + '</button>' : '') + '</div>' +
              (t.length ? '<div class="daftar-hp">' + t.map(function (x) {
                var sisa = x.total - x.terbayar, on = L.pilih[x.id] > 0;
                return '<label class="item-hp lk-tg' + (x.dimuka ? ' lk-tg-dimuka' : '') + '"><input type="checkbox" class="cek-hp" data-tg="' + esc(x.id) + '"' + (on ? ' checked' : '') + '><div class="lk-tg-teks"><b>' + esc(x.jenis) + (x.dimuka ? ' <span class="pil info">Di muka</span>' : '') + '</b><small>' + esc(x.periode ? periodeTeks(x.periode) : tgl(x.jatuh_tempo)) + ' · sisa ' + rp(sisa) + '</small></div>' +
                  '<div class="rp-in lk-nom"><input class="in" inputmode="numeric" data-nom="' + esc(x.id) + '" data-sisa="' + sisa + '" value="' + (on ? L.pilih[x.id] : sisa).toLocaleString('id-ID') + '"></div></label>';
              }).join('') + '</div>' : '<div class="alert ok" style="margin:0 14px 12px">' + ikon('centang') + '<div>Semua tagihan ' + esc(s.nama.split(' ')[0]) + ' sudah lunas.</div></div>') +
              '<div class="lk-dimuka-baris"><button type="button" class="btn hantu kecil" data-dimuka="' + esc(id) + '">' + ikon('tambah', 'k') + ' Bayar bulan berikutnya (di muka)</button></div></section>';
          }).join('') +
          '<p class="lk-lewati">Wali hanya titip uang saku atau tabungan? <button type="button" class="btn hantu kecil" data-mode="pilih">Lewati tagihan</button></p>' +
          htmlBayar();
        $$('[data-nom],[data-tuin]', isi).forEach(function (i) { UI.rpInput(i); });
        pasangBayar();
      }
      /** Pilihan setelah tagihan (atau bila tidak ada tunggakan): titip uang saku / setor tabungan. */
      function htmlPilihDana(judul, sub) {
        return '<section class="kartu p lk-pilih-dana"><h3>' + judul + '</h3>' + (sub ? '<p class="sub">' + sub + '</p>' : '') +
          '<div class="lk-dana-tombol">' + (Loket.danaBoleh().indexOf('topup') > -1 ? '<button type="button" class="lk-dana saku" data-dana="topup">' + ikon('uangsaku') + '<span><b>Titip uang saku</b><small>Masuk saldo jajan kantin/koperasi</small></span>' + ikon('kanan', 'k') + '</button>' : '') +
          (Loket.danaBoleh().indexOf('tabung') > -1 ? '<button type="button" class="lk-dana tabung" data-dana="tabung">' + ikon('tabungan') + '<span><b>Setor tabungan</b><small>Simpanan, tidak untuk jajan</small></span>' + ikon('kanan', 'k') + '</button>' : '') + '</div></section>';
      }
      function gambarPilihDana() {
        var nm = L.anak.map(function (id) { return S[id].nama.split(' ')[0]; }).join(', ');
        isi.innerHTML = (MS || adaTagihan() ? '' : '<div class="alert ok mb">' + ikon('centang') + '<div><b>' + esc(nm) + '</b> tidak punya tagihan yang belum lunas.</div></div>') +
          htmlPilihDana('Apa yang dititipkan wali?', 'Pilih salah satu. Masing-masing dicatat dengan kuitansi sendiri.') +
          (MS ? '' : '<section class="kartu p lk-pilih-dana mt"><button type="button" class="lk-dana dimuka" data-dimuka="' + esc(L.anak[0]) + '">' + ikon('tagihan') + '<span><b>Bayar tagihan bulan berikutnya</b><small>Di muka, sebelum tagihannya terbit</small></span>' + ikon('kanan', 'k') + '</button></section>') +
          '<div class="lk-kaki"><div class="lk-kaki-tombol"><button type="button" class="btn dua" data-ke="1">' + ikon('kiri', 'k') + ' Ganti santri</button>' + (!MS && adaTagihan() ? '<button type="button" class="btn dua" data-mode="tagihan">' + ikon('tagihan', 'k') + ' Kembali ke tagihan</button>' : '') + '</div></div>';
      }
      /** Langkah 2 mode dana: hanya satu jenis (titip saku ATAU tabungan) agar tidak tertukar dengan tagihan. */
      function gambarDana() {
        var saku = L.dana === 'topup';
        isi.innerHTML = '<div class="lk-dana-kepala ' + (saku ? 'saku' : 'tabung') + '">' + ikon(saku ? 'uangsaku' : 'tabungan') + '<div><b>' + (saku ? 'Titip uang saku' : 'Setor tabungan') + '</b><small>' + (saku ? 'Bukan pembayaran tagihan. Uang masuk ke saldo jajan santri.' : 'Bukan pembayaran tagihan. Uang masuk ke tabungan, tidak bisa dipakai jajan.') + '</small></div>' +
            (Loket.danaBoleh().length > 1 ? '<button type="button" class="btn hantu kecil" data-dana="' + (saku ? 'tabung' : 'topup') + '">Ganti ke ' + (saku ? 'tabungan' : 'uang saku') + '</button>' : '') + '</div>' +
          L.anak.map(function (id) {
            var s = S[id];
            return '<section class="kartu lk-anak" data-anak="' + esc(id) + '"><div class="lk-anak-kepala"><div class="avatar">' + esc(inisial(s.nama)) + '</div><div class="lk-anak-nama"><b>' + esc(s.nama) + '</b><small>' + esc([s.nis, s.unit, s.kelas].filter(Boolean).join(' · ')) + '</small></div></div>' + blokDana(L.dana, id, s) + '</section>';
          }).join('') +
          htmlBayar();
        $$('[data-tuin]', isi).forEach(function (i) { UI.rpInput(i); });
        $$('.lk-topup', isi).forEach(function (bl) { tandaiSaku(bl, bl.closest('[data-anak]').dataset.anak); });
        var i0 = $('[data-tuin]', isi); if (i0 && !UI.hp()) setTimeout(function () { i0.focus(); }, 60);
        pasangBayar();
      }
      /** Blok titip uang saku (biru) & setor tabungan (ungu): dipisah jelas dari tagihan. */
      function blokDana(k, id, s) {
        L.tabung = L.tabung || {};
        if (Sesi.is('PETUGAS_UNIT') && s.kategori === 'MUKIM') return '<p class="lk-topup-ket">Uang saku dan tabungan santri <b>mukim</b> dilayani di loket pusat.</p>';   // v2.0.15
        var saku = k === 'topup', pil = saku ? [20000, 50000, 100000, 200000] : [50000, 100000, 200000, 500000], v = L[k][id] || 0, nd = s.nama.split(' ')[0];
        return '<div class="lk-topup ' + (saku ? '' : 'tabung') + '" data-k="' + k + '" data-saldo="' + (saku ? s.saldo : s.tabungan || 0) + '"><div class="lk-topup-judul">' + ikon(saku ? 'uangsaku' : 'tabungan', 'k') + (saku ? ' Nominal titip uang saku' : ' Nominal setor tabungan') + '</div>' +
          '<p class="lk-topup-ket">' + (saku ? 'Uang jajan yang <b>dititipkan wali</b> untuk ' + esc(nd) + '. Masuk ke <b>saldo uang saku</b> (dipakai belanja di kantin/koperasi), <b>bukan</b> untuk membayar tagihan.'
            : 'Simpanan ' + esc(nd) + ' yang <b>tidak bisa dipakai jajan</b>. Hanya bisa diambil lewat Manajer Kopontren.') + '</p>' +
          '<div class="chip-hp lk-tu-pilih">' + pil.map(function (x) { return '<button type="button" data-tu="' + x + '" class="' + (v === x ? 'aktif' : '') + '">' + rp(x) + '</button>'; }).join('') +
          '</div><div class="rp-in"><input class="in" inputmode="numeric" data-tuin="' + esc(id) + '" placeholder="Nominal lain" value="' + (v ? v.toLocaleString('id-ID') : '') + '"></div><div class="lk-saldo" data-saldo-info></div></div>';
      }
      /** Sorot pilihan dan tampilkan saldo sesudahnya, agar jelas uang ini masuk ke mana. */
      function tandaiSaku(blok, id) {
        var k = blok.dataset.k, v = L[k][id] || 0, saldo = Number(blok.dataset.saldo) || 0, nm = k === 'topup' ? 'Saldo uang saku' : 'Saldo tabungan';
        blok.classList.toggle('isi', v > 0);
        $$('[data-tu]', blok).forEach(function (x) { x.classList.toggle('aktif', Number(x.dataset.tu) === v); });
        $('[data-saldo-info]', blok).innerHTML = v > 0 ? nm + ': ' + rp(saldo) + ' → <b>' + rp(saldo + v) + '</b>' : nm + ' sekarang: ' + rp(saldo);
      }
      function segarTotal() {
        var t = totalKeranjang(), el = $('#lkTotal', isi); if (!el) return;
        el.innerHTML = t.n ? '<span>' + (L.mode === 'dana' ? (L.dana === 'topup' ? 'Titip uang saku · ' : 'Setor tabungan · ') + t.n + ' santri' : t.n + ' tagihan · ' + L.anak.length + ' santri') + '</span><b>' + rp(t.total) + '</b>' : '<span>' + (L.mode === 'dana' ? 'Isi nominal' : 'Centang tagihan yang dibayar') + '</span><b>Rp 0</b>';
        segarBayar();
        gambarSamping();
      }
      isi.addEventListener('change', function (e) {
        var c = e.target.closest('[data-tg]'); if (!c) return;
        var nom = $('[data-nom="' + c.dataset.tg + '"]', isi);
        L.pilih[c.dataset.tg] = c.checked ? Math.min(angka(nom.value) || Number(nom.dataset.sisa), Number(nom.dataset.sisa)) : 0;
        segarTotal();
      });
      isi.addEventListener('input', function (e) {
        var n = e.target.closest('[data-nom]');
        if (n) { var v = angka(n.value), sisa = Number(n.dataset.sisa); if (v > sisa) { v = sisa; n.value = sisa.toLocaleString('id-ID'); UI.toast('Maksimal sisa tagihan ' + rp(sisa) + '.', 'tunggu'); } L.pilih[n.dataset.nom] = v; $('[data-tg="' + n.dataset.nom + '"]', isi).checked = v > 0; segarTotal(); return; }
        var u = e.target.closest('[data-tuin]');
        if (u) { var bl = u.closest('.lk-topup'); L[bl.dataset.k][u.dataset.tuin] = angka(u.value); tandaiSaku(bl, u.dataset.tuin); segarTotal(); }
      });
      isi.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-tu]'))) {
          var id = b.closest('[data-anak]').dataset.anak, v = Number(b.dataset.tu), blk = b.closest('.lk-topup');
          L[blk.dataset.k][id] = v; $('[data-tuin]', blk).value = v ? v.toLocaleString('id-ID') : '';
          tandaiSaku(blk, id); segarTotal(); return;
        }
        if ((b = e.target.closest('[data-dana]')) && !L.hasil) { if (L.mode === 'dana') { L.dana = b.dataset.dana; L.mode = 'dana'; return langkah(2); } return mulaiDana(b.dataset.dana); }
        if ((b = e.target.closest('[data-mode]'))) { L.mode = b.dataset.mode; return langkah(2); }
        if ((b = e.target.closest('[data-dimuka]'))) return pilihDimuka(L.anak.length > 1 && L.mode !== 'tagihan' ? L.anak : [b.dataset.dimuka]);
        if ((b = e.target.closest('[data-tambah]'))) { var ids = L.anak.concat([b.dataset.tambah]); isi.innerHTML = UI.sk(220); L.anak = ids; muatTagihan([b.dataset.tambah]).then(gambar2).catch(UI.galat); return; }
        if ((b = e.target.closest('[data-buang]'))) { var x = b.dataset.buang; L.anak = L.anak.filter(function (i) { return i !== x; }); (L.tg[x] || []).forEach(function (t) { delete L.pilih[t.id]; }); delete L.topup[x]; if (L.tabung) delete L.tabung[x]; gambar2(); return; }
        if ((b = e.target.closest('[data-ke]'))) { L.mode = 'tagihan'; L.dana = ''; L.topup = {}; L.tabung = {}; L.diterima = 0; langkah(1); return; }
        if ((b = e.target.closest('[data-semua]'))) { var tg = L.tg[b.dataset.semua] || [], semua = tg.every(function (x) { return L.pilih[x.id] > 0; }); tg.forEach(function (x) { L.pilih[x.id] = semua ? 0 : x.total - x.terbayar; }); gambar2(); return; }
      });
      $('#lkLangkah', ctx.el).addEventListener('click', function (e) { var li = e.target.closest('li.klik'); if (li && !L.hasil) langkah(Number(li.dataset.l)); });

      /** Bayar di muka: pilih bulan tagihan rutin yang belum terbit, lalu masuk keranjang seperti tagihan biasa. */
      function pilihDimuka(ids) {
        Promise.all(ids.map(function (id) { return Q('loket.dimuka', { id_orang: id }, { paksa: true }); })).then(function (h) {
          var ada = h.some(function (x) { return x.rows.length; });
          if (!ada) { UI.toast('Tidak ada tagihan rutin bulan berikutnya yang bisa dibayar di muka (semua sudah terbit, atau tarif belum diatur).', 'tunggu'); return; }
          UI.modal({ judul: 'Bayar bulan berikutnya (di muka)', sub: 'Tagihan rutin yang belum terbit, sampai ' + h[0].bulan + ' bulan ke depan', ok: 'Masukkan ke keranjang', lebar: true,
            isi: ids.map(function (id, i) { var rows = h[i].rows, jen = {}; rows.forEach(function (r) { (jen[r.jenis] = jen[r.jenis] || []).push(r); });
              return '<h4 class="lk-dm-nama">' + esc(S[id].nama) + '</h4>' + (rows.length ? Object.keys(jen).map(function (nm) { return '<div class="lk-dm-jenis"><b>' + esc(nm) + '</b><div class="lk-dm-bulan">' +
                jen[nm].map(function (r) { var k = r.kode + '|' + id, sdh = L.pilih[k] > 0; return '<label class="' + (sdh ? 'on' : '') + '"><input type="checkbox" data-dm="' + esc(k) + '" data-org="' + esc(id) + '"' + (sdh ? ' checked' : '') + '><span>' + esc(periodeTeks(r.periode)) + '</span><small>' + rp(r.total) + (r.potongan ? ' · pot. ' + rp(r.potongan) : '') + (r.separuh ? ' · ½' : '') + '</small></label>'; }).join('') + '</div></div>'; }).join('') : '<p class="sub">Tidak ada.</p>');
            }).join('') + '<div class="bantu info mt">' + ikon('info', 'k') + '<span>Tagihannya dibuat saat disimpan dengan nominal tarif sekarang, jadi tidak akan terbit dua kali pada bulannya. Boleh dicicil seperti tagihan biasa.</span></div>',
            siap: function (el) { el.addEventListener('change', function (e) { var c = e.target.closest('[data-dm]'); if (c) c.parentNode.classList.toggle('on', c.checked); }); },
            saatOk: function (el) {
              var map = {}; ids.forEach(function (id, i) { h[i].rows.forEach(function (r) { map[r.kode + '|' + id] = r; }); });
              $$('[data-dm]', el).forEach(function (c) {
                var k = c.dataset.dm, id = c.dataset.org, r = map[k]; L.tg[id] = L.tg[id] || [];
                L.tg[id] = L.tg[id].filter(function (t) { return t.id !== k; });
                if (c.checked) { L.tg[id].push({ id: k, jenis: r.jenis, periode: r.periode, total: r.total, terbayar: 0, dimuka: true, id_orang: id }); L.pilih[k] = r.total; } else delete L.pilih[k];
              });
              ids.forEach(function (id) { if (L.anak.indexOf(id) < 0) L.anak.push(id); });
              L.mode = 'tagihan'; langkah(2);
            } });
        }).catch(UI.galat);
      }
      /** Uang diterima kurang: bagi ke tagihan terpilih mulai dari yang paling lama (sisanya jadi cicilan). */
      function bagiUangKurang(uang) {
        var sisa = uang;
        L.anak.forEach(function (id) { (L.tg[id] || []).forEach(function (t) { if (!(L.pilih[t.id] > 0)) return; var n = Math.min(L.pilih[t.id], sisa); sisa -= n; if (n > 0) L.pilih[t.id] = n; else delete L.pilih[t.id]; }); });
        L.diterima = uang;
      }

      /* ---------- Langkah 3: terima uang ---------- */
      function rincian() {
        var r = [];
        L.anak.forEach(function (id) {
          var s = S[id], awal = L.anak.length > 1 ? s.nama.split(' ')[0] + ' · ' : '';
          if (L.mode === 'tagihan') (L.tg[id] || []).forEach(function (t) { if (L.pilih[t.id] > 0) r.push({ teks: awal + t.jenis + (t.periode ? ' ' + periodeTeks(t.periode) : ''), n: L.pilih[t.id] }); });
          if (L.mode === 'dana' && L.dana === 'topup' && L.topup[id] > 0) r.push({ saku: true, teks: s.nama.split(' ')[0] + ': saldo ' + rp(s.saldo) + ' → ' + rp(s.saldo + L.topup[id]), n: L.topup[id] });
          if (L.mode === 'dana' && L.dana === 'tabung' && L.tabung && L.tabung[id] > 0) r.push({ tab: true, teks: s.nama.split(' ')[0] + ': tabungan ' + rp(s.tabungan || 0) + ' → ' + rp((s.tabungan || 0) + L.tabung[id]), n: L.tabung[id] });
        });
        return r;
      }
      /* v2.0.84: terima uang langsung di bawah keranjang (tanpa layar terpisah). Uang diterima kosong = uang pas. */
      function htmlBayar() {
        var w = waliDari(L.anak[0]), bisaWa = !!(w && Loket.noWa(w.no_wa));
        var cetak = localStorage.getItem('sitara_loket_cetak') !== '0', kirimWa = bisaWa && localStorage.getItem('sitara_loket_wa') !== '0';
        return '<section class="kartu p lk-terima" id="lkBayar"><div class="lk-terima-kepala"><b>' + ikon('kas', 'k') + ' Terima uang</b><span class="lk-ket">Kosongkan bila uang pas</span></div>' +
          '<div class="lk-cepat" id="lkCepat"></div>' +
          '<div class="f"><label for="lkTerima">Uang diterima</label><div class="rp-in"><input class="in besar" id="lkTerima" inputmode="numeric" enterkeyhint="done" value="' + (L.diterima ? L.diterima.toLocaleString('id-ID') : '') + '"></div></div>' +
          '<div class="lk-kembali" id="lkKembali"></div>' +
          '<div class="lk-opsi"><label><input type="checkbox" id="lkCetak"' + (cetak ? ' checked' : '') + '> ' + ikon('cetak', 'k') + ' Cetak struk</label>' +
          '<label' + (bisaWa ? '' : ' class="mati" title="Nomor WA wali belum ada"') + '><input type="checkbox" id="lkWa"' + (kirimWa ? ' checked' : '') + (bisaWa ? '' : ' disabled') + '> ' + ikon('pesan', 'k') + ' Kirim ke WA wali' + (bisaWa ? '' : ' (nomor belum ada)') + '</label></div></section>' +
          '<div class="lk-kaki"><div class="total-hp" id="lkTotal"></div><div class="lk-kaki-tombol"><button type="button" class="btn dua" data-ke="1">' + ikon('kiri', 'k') + ' Ganti santri</button><button type="button" class="btn" id="lkSimpan">' + ikon('simpan', 'k') + ' Simpan</button></div></div>';
      }
      function pasangBayar() {
        var inp = $('#lkTerima', isi); UI.rpInput(inp);
        inp.addEventListener('input', function () { L.diterima = angka(inp.value); segarBayar(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = $('#lkSimpan', isi); if (b && !b.disabled) b.click(); } });
        $('#lkCepat', isi).addEventListener('click', function (e) { var b = e.target.closest('[data-uang]'); if (!b) return; var v = Number(b.dataset.uang); L.diterima = v; inp.value = v.toLocaleString('id-ID'); segarBayar(); });
        $('#lkKembali', isi).addEventListener('click', function (e) { var c = e.target.closest('[data-cicil]'); if (!c) return; bagiUangKurang(Number(c.dataset.cicil)); UI.toast('Dibagi ke tagihan terlama. Sisa tagihan tetap tercatat dan bisa dibayar lain waktu.'); gambar2(); });
        $('#lkCetak', isi).addEventListener('change', function () { localStorage.setItem('sitara_loket_cetak', this.checked ? '1' : '0'); });
        $('#lkWa', isi).addEventListener('change', function () { localStorage.setItem('sitara_loket_wa', this.checked ? '1' : '0'); });
        $('#lkSimpan', isi).addEventListener('click', simpan);
        segarTotal();
      }
      function segarBayar() {
        var inp = $('#lkTerima', isi); if (!inp) return;
        var t = totalKeranjang(), tot = t.total, dt = L.diterima || tot, k = dt - tot, cepat = $('#lkCepat', isi);
        var kunci = String(tot); if (cepat.dataset.tot !== kunci) { cepat.dataset.tot = kunci; cepat.innerHTML = tot ? '<button type="button" class="btn dua" data-uang="' + tot + '">Uang pas</button>' + Loket.uangCepat(tot).map(function (v) { return '<button type="button" class="btn dua" data-uang="' + v + '">' + rp(v) + '</button>'; }).join('') : ''; }
        $$('[data-uang]', cepat).forEach(function (b) { b.classList.toggle('aktif', Number(b.dataset.uang) === (L.diterima || 0) || (!L.diterima && Number(b.dataset.uang) === tot && b === cepat.firstChild)); });
        inp.placeholder = tot ? tot.toLocaleString('id-ID') : '0';
        $('#lkKembali', isi).innerHTML = !t.n ? '<small>Kembalian</small><b>Rp 0</b>' : k >= 0 ? '<small>Kembalian</small><b>' + rp(k) + '</b>' + (k === 0 ? '<em class="lk-pas">uang pas</em>' : '') : '<small class="merah">Uang kurang</small><b class="merah">' + rp(-k) + '</b>' +
          (L.mode === 'tagihan' && dt > 0 ? '<button type="button" class="btn kecil lk-cicil" data-cicil="' + dt + '">' + ikon('centang', 'k') + ' Bayar sebagian ' + rp(dt) + ', sisanya dicicil</button>' : '');
        var tt = $('#lkTotal', isi), kr = tt && $('.lk-kurang', tt); if (kr) kr.remove();
        if (tt && t.n && k < 0) tt.insertAdjacentHTML('beforeend', '<span class="lk-kurang">Uang diterima ' + rp(dt) + ' · kurang ' + rp(-k) + '</span>');
        else if (tt && t.n && k > 0 && UI.hp()) tt.insertAdjacentHTML('beforeend', '<span class="lk-kurang lk-kembali-hp">Uang diterima ' + rp(dt) + ' · kembali <b>' + rp(k) + '</b></span>');
        var s = $('#lkSimpan', isi); s.disabled = !t.n || k < 0;
        s.innerHTML = ikon('simpan', 'k') + (t.n && k > 0 && !UI.hp() ? ' Simpan · kembali ' + rp(k) : ' Simpan');
      }
      function simpan() {
        var btn = this, tot = totalKeranjang().total, items = [], topup = [], w = waliDari(L.anak[0]);
        Object.keys(L.pilih).forEach(function (k) { if (L.pilih[k] > 0) items.push({ id_tagihan: k, nominal: L.pilih[k], id_orang: k.indexOf('DM|') === 0 ? k.split('|')[3] : undefined }); });
        if (L.mode === 'dana' && L.dana === 'topup') Object.keys(L.topup).forEach(function (k) { if (L.topup[k] > 0 && L.anak.indexOf(k) > -1) topup.push({ id_orang: k, nominal: L.topup[k] }); });
        var tabungan = []; if (L.mode === 'dana' && L.dana === 'tabung') Object.keys(L.tabung || {}).forEach(function (k) { if (L.tabung[k] > 0 && L.anak.indexOf(k) > -1) tabungan.push({ id_orang: k, nominal: L.tabung[k] }); });
        if (L.mode !== 'tagihan') items = [];
        var waBuka = $('#lkWa', isi).checked, cetakOtomatis = $('#lkCetak', isi).checked, wadahWa = waBuka ? window.open('', '_blank') : null;   // dibuka di dalam klik agar tidak diblokir
        UI.tombolSibuk(btn, T('loket.bayar', { id: L.id, items: items, topup: topup, tabungan: tabungan, diterima: L.diterima || tot }).then(function (r) {
          Loket.catatRiwayat(L.anak, r.kuitansi.total);
          Object.keys(r.saldo || {}).forEach(function (id) { if (S[id]) S[id].saldo = r.saldo[id]; });
          Object.keys(r.tabungan || {}).forEach(function (id) { if (S[id]) S[id].tabungan = r.tabungan[id]; });
          if (L.mode === 'tagihan') L.anak.forEach(function (id) { if (S[id]) S[id].tunggakan = Math.max(0, (S[id].tunggakan || 0) - (L.tg[id] || []).reduce(function (a, t) { return a + (L.pilih[t.id] || 0); }, 0)); });
          var link = Loket.linkWa(r.kuitansi, r.wali || w);
          if (wadahWa) { if (link) wadahWa.location.href = link; else wadahWa.close(); }
          /* v2.0.84: langsung kembali ke kolom cari; hasil (kembalian, cetak ulang, WA, titipan lain) tampil sebagai kartu di atasnya */
          var terakhir = { hasil: r, anak: L.anak.slice(), tg: L.tg, selesai: (L.selesai || []).concat([L.mode === 'dana' ? L.dana : 'tagihan']), jenis: L.mode === 'dana' ? L.dana : 'tagihan', wali: r.wali || w };
          Loket.baru(); L = Loket.L; L.terakhir = terakhir; kasSaya = null;
          langkah(1);
          if (cetakOtomatis) Struk.cetakLangsung(r.kuitansi, 'KUITANSI PEMBAYARAN');
        })).catch(function (er) { if (wadahWa) wadahWa.close(); UI.galat(er); });
      }

      /* ---------- Selesai ---------- */
      function htmlSelesai() {
        var T0 = L.terakhir; if (!T0) return '';
        var k = T0.hasil.kuitansi, link = Loket.linkWa(k, T0.wali), tawar = KP ? [] : Loket.danaBoleh().filter(function (x) { return T0.selesai.indexOf(x) < 0; });
        var judul = T0.jenis === 'topup' ? 'Titip uang saku tersimpan' : T0.jenis === 'tabung' ? 'Setoran tabungan tersimpan' : 'Pembayaran tersimpan', sisa = (k.rincian || []).filter(function (x) { return x.sisa > 0; });
        return '<section class="kartu lk-hasil" id="lkHasilBayar" aria-live="polite"><div class="lk-hasil-atas"><span class="lk-hasil-ik">' + ikon('centang') + '</span><div class="lk-hasil-teks"><b>' + judul + ' · ' + rp(k.total) + '</b><small>' + esc(k.no) + ' · ' + esc(k.santri) + '</small></div>' +
          '<div class="lk-hasil-kembali' + (k.kembali ? ' ada' : '') + '"><small>Kembalian</small><b>' + rp(k.kembali || 0) + '</b></div><button type="button" class="btn hantu ikon kecil" id="lkHasilTutup" aria-label="Tutup">' + ikon('tutup', 'k') + '</button></div>' +
          (sisa.length ? '<div class="lk-hasil-sisa">' + ikon('info', 'k') + '<span>Sisa dicicil: ' + sisa.map(function (x) { return esc(x.jenis) + (x.periode && /^\d{4}-\d{2}/.test(x.periode) ? ' ' + esc(periodeTeks(x.periode)) : '') + ' <b>' + rp(x.sisa) + '</b>'; }).join(', ') + '</span></div>' : '') +
          '<div class="lk-hasil-aksi"><button type="button" class="btn dua kecil" id="lkCetakUlang">' + ikon('cetak', 'k') + ' Cetak struk</button>' +
          (link ? '<a class="btn dua kecil" href="' + esc(link) + '" target="_blank" rel="noopener">' + ikon('pesan', 'k') + ' WA wali</a>' : '') +
          tawar.map(function (d) { return '<button type="button" class="btn dua kecil lk-hasil-dana ' + (d === 'topup' ? 'saku' : 'tabung') + '" data-lagi="' + d + '">' + ikon(d === 'topup' ? 'uangsaku' : 'tabungan', 'k') + (d === 'topup' ? ' Titip uang saku' : ' Setor tabungan') + '</button>'; }).join('') + '</div></section>';
      }
      function pasangSelesai() {
        var el = $('#lkHasilBayar', isi); if (!el) return;
        var T0 = L.terakhir;
        $('#lkHasilTutup', el).addEventListener('click', function () { L.terakhir = null; el.remove(); });
        $('#lkCetakUlang', el).addEventListener('click', function () { Struk.pratinjau(T0.hasil.kuitansi, 'KUITANSI PEMBAYARAN'); });
        $$('[data-lagi]', el).forEach(function (b) { b.addEventListener('click', function () { L.anak = T0.anak.slice(); L.tg = T0.tg; L.selesai = T0.selesai; L.terakhir = null; mulaiDana(b.dataset.lagi); }); });
      }

      if (L.awal) { var awal = L.awal.filter(function (id) { return S[id]; }); delete L.awal; if (awal.length) return pilihAnak(awal); UI.toast('Santri ini di luar wewenang Loket Anda.', 'tunggu'); }
      langkah(L.langkah > 1 && L.anak.length ? 2 : 1);
    });
  }
});

/* ---------- v2.0.1: isi Dompet Wali tunai di loket ---------- */
/* v2.0.62 (turbo2): cari wali di perangkat dari daftar ringkas yang di-cache (0 panggilan server per ketikan).
   Cari per nomor HP tetap ke server (nomor utuh tidak dikirim ke perangkat). Server lama tanpa waliDompet.daftar → cari ke server. */
var _waliLama = false;
function cariWali(q) {
  q = String(q || '').trim().toLowerCase();
  var keServer = function () { return API.panggil('waliDompet.cari', { q: q }, { diam: true }); };
  if (_waliLama || /^[\d\s+\-]+$/.test(q)) return keServer();
  return Q('waliDompet.daftar', {}).then(function (r) {
    if (!r || !r.rows) return keServer();
    return { aktif: r.aktif, rows: r.rows.filter(function (w) { if (w._k == null) w._k = ((w.nama || '') + ' ' + (w.anak || '')).toLowerCase(); return w._k.indexOf(q) > -1; }).slice(0, 15) };
  }, function () { _waliLama = true; return keServer(); });
}
function isiDompetWali(preset) {
  var pilih = preset && preset.id ? preset : null, cariKe = 0, tarik = Loket.kp();   // v2.0.62: event klik bukan wali   // v2.0.41: di Loket Kopontren = tarik tunai dompet wali (PIN wali)
  var m = UI.modal({ judul: tarik ? 'Tarik tunai dompet wali' : 'Isi dompet wali (tunai)', sub: tarik ? 'Wali mengetik PIN dompetnya di perangkat ini' : 'Saldo milik wali untuk belanja di koperasi & kirim ke anak', ok: tarik ? 'Tarik & serahkan uang' : 'Terima uang & isi saldo', lebar: 560,
    isi: '<div class="f"><label>Cari wali</label><div class="input-ik">' + ikon('cari') + '<input class="in" id="dwQ" placeholder="Nama wali, nama anak, atau 4 angka terakhir HP" autocomplete="off"></div></div><div id="dwHasil" class="dw-hasil"></div>' +
      '<div id="dwForm" hidden><div class="f"><label>' + (tarik ? 'Uang yang ditarik' : 'Uang yang diterima') + ' <span class="wajib">*</span></label><div class="rp-in"><input class="in besar" name="nominal" inputmode="numeric" placeholder="0"></div></div>' + Guru.chipNominal() +
      (tarik ? '<div class="f"><label for="dwPin">PIN dompet wali <span class="wajib">*</span></label><input class="in" id="dwPin" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></div><p class="bantu">' + ikon('info', 'k') + '<span>Uang keluar dari kas Kopontren.</span></p></div>'
        : '<p class="bantu">' + ikon('info', 'k') + '<span>Uang ini masuk Kas Harian Anda sebagai titipan dan ikut disetor saat tutup kas. Penarikan tunai dompet wali dilayani Manajer Kopontren.</span></p></div>'),
    siap: function (el) {
      Guru.pasangCepat(el);
      var q = $('#dwQ', el), hasil = $('#dwHasil', el);
      if (pilih) { q.closest('.f').hidden = true; hasil.innerHTML = '<div class="alert info">' + ikon('pengguna') + '<div><b>' + esc(pilih.nama || 'Wali') + '</b>' + (pilih.wa ? ' · HP ' + esc(pilih.wa) : '') + '</div></div>'; $('#dwForm', el).hidden = false; setTimeout(function () { $('[name=nominal]', el).focus(); }, 60); return; }
      var cari = debounce(function () {
        var v = q.value.trim(), no = ++cariKe;
        if (v.length < 3) { hasil.innerHTML = '<p class="sub">Ketik minimal 3 huruf.</p>'; return; }
        cariWali(v).then(function (r) {
          if (no !== cariKe) return;
          if (!r.aktif) { hasil.innerHTML = '<div class="alert tunggu">' + ikon('peringatan') + '<div>Dompet wali belum dibuka. Admin dapat mengaktifkannya di Pengaturan.</div></div>'; return; }
          hasil.innerHTML = r.rows.length ? r.rows.map(function (w) { return '<button type="button" class="dw-w' + (pilih && pilih.id === w.id ? ' aktif' : '') + '" data-dw="' + esc(w.id) + '"><span><b>' + esc(w.nama || 'Wali') + '</b><small>' + esc((w.anak ? 'Wali dari ' + w.anak : '') + (w.wa ? ' · HP ' + w.wa : '')) + '</small></span></button>'; }).join('') : UI.kosong('Wali tidak ditemukan', 'Coba nama anak atau nomor HP.', 'cari');
          hasil._rows = r.rows;
        }).catch(UI.galat);
      }, 250);
      q.addEventListener('input', cari); setTimeout(function () { q.focus(); }, 60);
      hasil.addEventListener('click', function (e) {
        var b = e.target.closest('[data-dw]'); if (!b) return;
        pilih = (hasil._rows || []).filter(function (w) { return w.id === b.dataset.dw; })[0];
        $$('[data-dw]', hasil).forEach(function (x) { x.classList.toggle('aktif', x === b); });
        $('#dwForm', el).hidden = false; $('[name=nominal]', el).focus();
      });
    },
    saatOk: function (el) {
      if (!pilih) { UI.toast('Pilih wali dulu.', 'tunggu'); return false; }
      var n = angka($('[name=nominal]', el).value); if (n < 1000) { UI.toast('Isi nominal minimal Rp1.000.', 'tunggu'); return false; }
      if (tarik) { var pin = $('#dwPin', el).value.trim(); if (pin.length < 6) { UI.toast('Wali mengetik PIN 6 angka.', 'tunggu'); return false; }
        return T('waliDompet.tarik', { id_wali: pilih.id, nominal: n, pin: pin }).then(function (r) { if (!r.ok) { UI.toast(r.pesan, 'gagal'); $('#dwPin', el).value = ''; return false; } UI.toast(r.pesan); Guru.struk(r, 'BUKTI TARIK DOMPET WALI'); }); }
      return T('waliDompet.setor', { id_wali: pilih.id, nominal: n }).then(function (r) { UI.toast(r.pesan); Guru.struk(r, 'STRUK ISI DOMPET WALI'); });
    } });
  return m;
}

/* ---------- v2.0.62: pemberitahuan pembayaran online di Loket (cek tiap 1 menit selama Loket terbuka & terlihat) */
var OnlineBaru = {
  jalan: null, sejak: '', awal: true, hari: [],
  mulai: function () {
    var self = this; if (this.jalan) return;
    this.cek();
    this.jalan = setInterval(function () { self.cek(); }, 60000);
  },
  berhenti: function () { clearInterval(this.jalan); this.jalan = null; },
  cek: function () {
    var self = this;
    if (!/^#\/loket/.test(location.hash || '#/loket') || !Sesi.me) return this.berhenti();
    if (document.hidden) return;
    API.panggil('online.baru', { sejak: this.sejak }, { diam: true }).then(function (d) {
      var baru = d.rows || [];
      if (baru.length) self.sejak = baru[baru.length - 1].waktu;
      else if (!self.sejak) self.sejak = d.sekarang;
      baru.forEach(function (r) { if (!self.hari.some(function (x) { return x.no === r.no; })) self.hari.push(r); });
      if (!self.awal && baru.length) {
        Object.keys(Data.c).forEach(function (k) { if (/^(loket|santri\.detail|tagihan|pembayaran)/.test(k)) Data.c[k].basi = true; });   // tagihan yang baru lunas ikut diperbarui
        baru.forEach(function (r) { self.tampil(r); });
      }
      self.awal = false; self.chip();
    }).catch(function () { });
  },
  tampil: function (r) {
    var w = document.getElementById('onlBaru'); if (!w) { w = document.createElement('div'); w.id = 'onlBaru'; w.className = 'onl-baru'; w.setAttribute('aria-live', 'polite'); document.body.appendChild(w); }
    var el = document.createElement('div'); el.className = 'onl-item';
    el.innerHTML = '<div class="onl-ik">' + ikon('bank') + '</div><div><b>Pembayaran online baru</b><div>' + esc(r.santri) + (r.kelas ? ' (' + esc(r.kelas) + ')' : '') + ' · ' + esc(r.isi.join(', ')) + '</div><div class="sub">' + rp(r.total) + ' · ' + esc(r.metode || 'online') + ' · ' + jamSaja(r.waktu) + ' · ' + esc(r.no) + '</div></div><button class="btn ikon" aria-label="Tutup">' + ikon('tutup') + '</button>';
    el.querySelector('button').addEventListener('click', function () { el.remove(); });
    w.appendChild(el); setTimeout(function () { el.remove(); }, window.innerWidth <= 900 ? 8000 : 30000);   // v2.0.84: di HP cukup 8 detik, rinciannya tetap di baris "Online hari ini"
  },
  chip: function () {
    var c = document.getElementById('onlChip'), n = this.hari.length;
    if (!n) { if (c) c.remove(); return; }
    if (!c) { c = document.createElement('button'); c.id = 'onlChip'; c.type = 'button'; c.className = 'onl-chip'; c.addEventListener('click', function () { OnlineBaru.daftar(); }); }
    c.innerHTML = ikon('bank', 'k') + ' Online hari ini: <b>' + n + '</b>' + (window.innerWidth <= 900 ? '<span class="onl-chip-lihat">Lihat</span>' : '');
    var diLoket = /^#\/loket/.test(location.hash || '#/loket');
    // v2.0.84: di HP/tablet chip tidak lagi melayang (menutupi tombol Simpan/Bayar); tampil sebagai baris di atas halaman Loket
    if (window.innerWidth <= 900) { var hal = document.querySelector('#isi .isi-hal'); c.classList.add('sebaris'); if (diLoket && hal && c.parentNode !== hal) hal.insertBefore(c, hal.firstChild); if (!diLoket && c.parentNode) c.remove(); }
    else { c.classList.remove('sebaris'); if (c.parentNode !== document.body) document.body.appendChild(c); }
    c.hidden = !diLoket;
  },
  daftar: function () {
    var t = this.hari.reduce(function (a, r) { return a + r.total; }, 0);
    UI.modal({ judul: 'Pembayaran online hari ini', sub: this.hari.length + ' kuitansi · ' + rp(t), kaki: '<button class="btn" data-tutup>Tutup</button>',
      isi: '<p class="sub">Tagihan ini sudah lunas; tidak perlu diterima di loket.</p><div class="daftar-hp">' + this.hari.slice().reverse().map(function (r) {
        return '<div class="item-hp">' + UI.itemHp({ ikon: 'bank', judul: esc(r.santri) + (r.kelas ? ' · ' + esc(r.kelas) : ''), sub: esc(r.isi.join(', ')) + ' · ' + esc(r.metode || 'online') + ' · ' + jamSaja(r.waktu), kanan: rp(r.total) }) + '</div>';
      }).join('') + '</div>' });
  }
};
window.addEventListener('hashchange', function () { var c = document.getElementById('onlChip'); if (c) c.hidden = !/^#\/loket/.test(location.hash); });
