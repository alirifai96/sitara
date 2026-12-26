/* SITARA — wali-dompet.js (v2.0.1): tab "Dompet" di Portal Wali.
 * Dompet milik wali: isi saldo (online / tunai di loket), bayar di koperasi dengan QR + PIN dompet,
 * kirim ke uang saku atau tabungan anak. Memakai gaya kartu dompet (dg-*) yang sama dengan Dompet Guru.
 */
(function () {
  'use strict';
  var SEMBUNYI = 'sitara_wd_sembunyi' + (window.SITARA_AKHIRAN || '');
  var sembunyi = function () { try { return localStorage.getItem(SEMBUNYI) === '1'; } catch (e) { return false; } };
  var pinInput = function (nama, label) { return '<div class="f"><label>' + label + '</label><input class="in besar pin-wd" name="' + nama + '" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div>'; };
  var rapikanPin = function (el) { $$('.pin-wd', el).forEach(function (i) { i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); }); }); };
  var nb = new Date(), BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  Wali.gambarDompet = function (el) {
    var self = this;
    el.innerHTML = UI.sk(190) + UI.sk(80) + UI.sk(160);
    return Q('waliDompet.saya', {}).then(function (d) {
      if (self.tab !== 'dompet' || !$('#wlIsi')) return;
      self.dw = d;
      if (!d.aktif) { el.innerHTML = '<div class="kartu p">' + UI.kosong('Dompet wali belum dibuka', 'Pondok belum mengaktifkan dompet wali. Isi uang saku anak tetap bisa lewat menu Uang saku.', 'uangsaku') + '</div>'; return; }
      var sb = sembunyi(), maks = Math.max(1, d.bulan.masuk, d.bulan.keluar), saring = self.wdSaring || 'semua';
      var aksi = [['topup', 'tambah', 'Isi saldo', ''], ['pindai', 'kamera', 'Pindai kasir', d.punyaPin ? '' : 'Buat PIN dulu'], ['qr', 'qr', 'QR saya', d.punyaPin ? '' : 'Buat PIN dulu'], ['kirim', 'kirim', 'Kirim ke anak', d.punyaPin && d.anak.length ? '' : (!d.punyaPin ? 'Buat PIN dulu' : 'Belum ada data anak')], ['tagihan', 'tagihan', 'Bayar tagihan', d.punyaPin && d.anak.length ? '' : 'Buat PIN dulu'], ['pin', 'gembok', d.punyaPin ? 'Ganti PIN' : 'Buat PIN', '']];
      el.innerHTML = '<div class="dg wd">' +
        '<div class="dg-kartu wd-kartu"><div class="dgk-motif" aria-hidden="true"></div>' +
          '<div class="dgk-atas"><span class="dgk-logo"><img src="./img/logo-putih.png" alt="">SITARA</span><span class="dgk-jenis">Dompet Wali</span></div>' +
          '<div class="dgk-saldo"><small>Saldo tersedia</small><div><b id="wdSaldo" class="' + (sb ? 'samar' : '') + '">' + (sb ? 'Rp ••••••' : rp(d.saldo)) + '</b><button class="dgk-mata" id="wdMata" aria-label="' + (sb ? 'Tampilkan saldo' : 'Sembunyikan saldo') + '" aria-pressed="' + sb + '">' + ikon('lihat', 'k') + '</button></div></div>' +
          '<div class="dgk-bawah"><div><small>Pemegang</small><b>' + esc(d.nama || 'Wali santri') + '</b></div><div class="dgk-kartu-no"><small>Untuk</small><b>Koperasi & kiriman anak</b></div><span class="dgk-chip" aria-hidden="true"></span></div>' +
        '</div>' +
        '<div class="dg-aksi">' + aksi.map(function (a) { return '<button class="dga" data-wda="' + a[0] + '"' + (a[3] ? ' disabled title="' + a[3] + '"' : '') + '><span class="dga-ik">' + ikon(a[1]) + '</span><span>' + a[2] + '</span></button>'; }).join('') + '</div>' +
        (d.riwayat.filter(function (r) { return r.status === 'pending'; }).map(function (r) { return '<div class="alert tunggu mb">' + ikon('jam') + '<div><b>Isi saldo ' + rp(r.nominal) + ' belum dibayar.</b> <button class="btn kecil mt" data-wdlanjut="' + r.id + '">Lanjutkan pembayaran</button></div></div>'; }).join('')) +
        (!d.punyaPin ? '<div class="alert tunggu mb">' + ikon('peringatan') + '<div><b>Buat PIN dompet dulu.</b> PIN 6 angka dipakai saat membayar di koperasi dan saat mengirim ke anak. PIN ini berbeda dengan PIN masuk Portal Wali. <button class="btn kecil mt" data-wda="pin">Buat PIN sekarang</button></div></div>' : '') +
        (d.terkunci ? '<div class="alert gagal mb">' + ikon('peringatan') + '<div>PIN dompet terkunci 15 menit karena 3 kali salah.</div></div>' : '') +
        (d.anak.length ? '<div class="wd-anak">' + d.anak.map(function (a) { return '<div class="wd-a"><b>' + esc(a.nama.split(' ').slice(0, 2).join(' ')) + '</b><small>' + esc([a.unit, a.kelas].filter(Boolean).join(' · ')) + '</small><div><span>Uang saku <b>' + rp(a.saku) + '</b></span><span>Tabungan <b>' + rp(a.tabungan) + '</b></span></div></div>'; }).join('') + '</div>' : '') +
        '<div id="wdKartu"></div>' +
        '<div class="dg-ringkas"><div class="dgr-kepala"><b>Bulan ini</b><small>' + BULAN_PANJANG[nb.getMonth()] + ' ' + nb.getFullYear() + '</small></div><div class="dgr-isi">' +
          '<div class="dgr masuk"><small>Masuk</small><b>' + rp(d.bulan.masuk) + '</b><i style="width:' + Math.round(d.bulan.masuk / maks * 100) + '%"></i></div>' +
          '<div class="dgr keluar"><small>Keluar</small><b>' + rp(d.bulan.keluar) + '</b><i style="width:' + Math.round(d.bulan.keluar / maks * 100) + '%"></i></div>' +
          '<div class="dgr belanja"><small>Belanja</small><b>' + rp(d.bulan.belanja) + '</b><i style="width:' + Math.round(d.bulan.belanja / maks * 100) + '%"></i></div></div></div>' +
        '<div class="kartu dg-riwayat"><div class="dgr-kepala"><b>Riwayat</b><div class="dg-saring" role="tablist">' + ['semua', 'masuk', 'keluar'].map(function (k) { return '<button role="tab" data-wds="' + k + '" class="' + (k === saring ? 'aktif' : '') + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div><div id="wdRiwayat">' + riwayat(d.mutasi, saring) + '</div></div>' +
        '<div class="dg-tips">' + [['kamera', 'Pindai kasir', 'Pindai QR di layar kasir, lalu ketik PIN di HP Anda sendiri.'], ['qr', 'QR saya', 'Atau tunjukkan QR Anda ke kasir, lalu ketik PIN dompet.'], ['kartu', 'Kartu keluarga', 'Kartu mahram ayah/ibu bisa dipakai belanja dengan PIN & batas harian sendiri.'], ['loket', 'Tunai', 'Isi saldo tunai di loket Staf Keuangan pondok.'], ['kirim', 'Ke anak', 'Kirim ke uang saku untuk jajan, atau ke tabungan.'], ['tagihan', 'Tagihan', 'Bayar SPP & tagihan anak langsung dari saldo, tanpa biaya layanan.']].map(function (t) { return '<div>' + ikon(t[0], 'k') + '<span><b>' + t[1] + '</b> ' + t[2] + '</span></div>'; }).join('') + '</div>' +
        '</div>';
      self.wdIsiKartu();
    }).catch(function (er) { el.innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message) + '</div></div>'; });
  };
  function riwayat(rows, saring) {
    var r = rows.filter(function (x) { return saring === 'semua' || (saring === 'masuk' ? x.masuk > 0 : x.keluar > 0); });
    if (!r.length) return UI.kosong('Belum ada transaksi', 'Isi saldo untuk mulai memakai dompet.', 'uangsaku');
    var grup = '', h = '';
    r.forEach(function (x) {
      var g = tgl(x.waktu); if (g !== grup) { grup = g; h += '<div class="dg-tgl">' + esc(g) + '</div>'; }
      var masuk = x.masuk > 0, ik = x.jenis === 'kirim_anak' ? 'tukar' : /tagihan|batal_bayar/.test(x.jenis) ? 'tagihan' : x.jenis === 'belanja' ? 'usaha' : /online/.test(x.jenis) ? 'bank' : masuk ? 'tambah' : 'penarikan';
      h += '<div class="dg-baris"><span class="dg-bik ' + (masuk ? 'masuk' : 'keluar') + ' j-' + esc(x.jenis) + '">' + ikon(ik, 'k') + '</span><div class="dg-bisi"><b>' + esc(x.label) + '</b><small>' + esc(x.ket || '') + '</small></div>' +
        '<div class="dg-bn ' + (masuk ? 'masuk' : '') + '"><b>' + (masuk ? '+' + rp(x.masuk) : '−' + rp(x.keluar)) + '</b><small>' + String(x.waktu || '').slice(11, 16) + '</small></div></div>';
    });
    return h;
  }

  Wali.wdKlik = function (e) {
    var self = this, d = this.dw; if (!d) return false;
    var a = e.target.closest('[data-wda]');
    if (a && !a.disabled) { var k = a.dataset.wda; if (k === 'pin') self.wdPin(); else if (k === 'qr') self.wdQr(); else if (k === 'pindai') self.wdPindai(); else if (k === 'kirim') self.wdKirim(); else if (k === 'tagihan') self.wdTagihan(); else self.wdTopup(); return true; }
    if (e.target.closest('#wdMata')) {
      var s = !sembunyi(); try { localStorage.setItem(SEMBUNYI, s ? '1' : '0'); } catch (x) { }
      var b = $('#wdSaldo'); b.textContent = s ? 'Rp ••••••' : rp(d.saldo); b.classList.toggle('samar', s); $('#wdMata').setAttribute('aria-pressed', s); return true;
    }
    var sr = e.target.closest('[data-wds]');
    if (sr) { self.wdSaring = sr.dataset.wds; $$('[data-wds]').forEach(function (x) { x.classList.toggle('aktif', x === sr); }); $('#wdRiwayat').innerHTML = riwayat(d.mutasi, self.wdSaring); return true; }
    var kb = e.target.closest('[data-wdkartu]');
    if (kb) { var mr = (self.mhDompet || { rows: [] }).rows.filter(function (x) { return x.id === kb.dataset.wdkartu; })[0]; if (mr) self.wdKartuAtur(mr); return true; }
    var l = e.target.closest('[data-wdlanjut]');
    if (l) { var r = d.riwayat.filter(function (x) { return x.id === l.dataset.wdlanjut; })[0]; if (r && r.token) self.bukaSnap({ id: r.id, token: r.token, url: r.url, client_key: d.client_key, sandbox: d.sandbox }); return true; }
    return false;
  };
  Wali.wdSegarkan = function () { var el = $('#wlIsi'); if (el && this.tab === 'dompet') this.gambarDompet(el); };

  Wali.wdPin = function () {
    var self = this, ganti = this.dw.punyaPin;
    UI.modal({ judul: ganti ? 'Ganti PIN dompet' : 'Buat PIN dompet', sub: '6 angka, berbeda dengan PIN masuk Portal Wali', ok: 'Simpan PIN',
      isi: (ganti ? pinInput('lama', 'PIN lama') : '') + pinInput('baru', 'PIN baru') + pinInput('ulang', 'Ulangi PIN baru') + '<p class="bantu">' + ikon('gembok', 'k') + '<span>Jangan beri tahu PIN ini kepada siapa pun, termasuk petugas. Hindari 123456 atau tanggal lahir.</span></p>',
      siap: function (el) { rapikanPin(el); setTimeout(function () { var i = $('.pin-wd', el); if (i) i.focus(); }, 60); },
      saatOk: function (el) {
        var f = UI.form(el);
        if (!/^\d{6}$/.test(f.baru || '')) { UI.toast('PIN harus 6 angka.', 'tunggu'); return false; }
        if (f.baru !== f.ulang) { UI.toast('Ulangi PIN belum sama.', 'tunggu'); return false; }
        return T('waliDompet.buatPin', { lama: f.lama, baru: f.baru }).then(function (r) { UI.toast(r.pesan); self.wdSegarkan(); });
      } });
  };
  Wali.wdTopup = function () {
    var self = this, d = this.dw, biaya = function (m, n) { return !m ? 0 : m.tipe === 'rp' ? Math.round(m.nilai) : Math.ceil(n * m.nilai / 100); };
    if (!d.online) {
      UI.modal({ judul: 'Isi saldo dompet', kaki: '<button class="btn" data-tutup>Mengerti</button>', isi: '<div class="wl-tunggu"><span class="wl-centang" style="background:#FEF3C7;color:#B45309">' + ikon('loket') + '</span><p><b>Isi tunai di loket pondok</b></p><small>Datang ke loket Staf Keuangan, sebutkan nama Anda atau nama anak. Saldo langsung masuk dan Anda menerima struk. Isi online belum dibuka pondok.</small></div>' });
      return;
    }
    UI.modal({ judul: 'Isi saldo dompet', sub: 'Saldo sekarang ' + rp(d.saldo) + (d.sandbox ? ' · MODE UJI COBA' : ''), ok: 'Lanjut bayar',
      isi: '<div class="f"><label for="wdTopN">Nominal</label><div class="chip-hp wl-chip-nom">' + [50000, 100000, 200000, 500000].map(function (n) { return '<button type="button" class="chip" data-nom="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div>' +
          '<div class="rp-in"><input class="in besar" id="wdTopN" name="nominal" inputmode="numeric" placeholder="0"></div><small class="sub">Minimal Rp10.000' + (d.maks ? ', maksimal ' + rp(d.maks) : '') + ', kelipatan Rp1.000. Bisa juga isi tunai di loket pondok.</small></div>' +
        '<div class="f"><label>Metode pembayaran</label><div class="wl-metode">' + d.metode.map(function (m, i) { return '<label><input type="radio" name="metode" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(m.label) + '</b><small>' + esc(m.sub) + ' · biaya ' + (m.tipe === 'rp' ? rp(m.nilai) : String(m.nilai).replace('.', ',') + '%') + '</small></span></label>'; }).join('') + '</div></div>' +
        '<div class="wl-rincian" id="wdRinci"></div><p class="bantu">' + ikon('info', 'k') + '<span>Saldo bertambah otomatis begitu pembayaran diterima. Biaya layanan dibayar terpisah.</span></p>',
      siap: function (el) {
        var nom = $('#wdTopN', el); UI.rpInput(nom);
        var hitung = function () {
          var n = angka(nom.value), mid = ($('[name=metode]:checked', el) || {}).value, m = d.metode.filter(function (x) { return x.id === mid; })[0], b = n ? biaya(m, n) : 0;
          $('#wdRinci', el).innerHTML = '<div><span>Saldo diisi</span><b>' + rp(n) + '</b></div><div><span>Biaya layanan</span><b>' + rp(b) + '</b></div><div class="tot"><span>Total dibayar</span><b>' + rp(n + b) + '</b></div>';
          $$('[data-nom]', el).forEach(function (c) { c.classList.toggle('aktif', Number(c.dataset.nom) === n); });
          var ok = $('[data-ok]', el); if (ok) ok.textContent = n ? 'Bayar ' + rp(n + b) : 'Isi nominal';
        };
        $$('[data-nom]', el).forEach(function (c) { c.addEventListener('click', function () { nom.value = Number(c.dataset.nom).toLocaleString('id-ID'); hitung(); }); });
        el.addEventListener('input', hitung); el.addEventListener('change', hitung); hitung();
      },
      saatOk: function (el) {
        var f = UI.form(el), n = angka(f.nominal);
        if (n < 10000) { UI.toast('Nominal minimal Rp10.000.', 'tunggu'); return false; }
        if (d.maks && n > d.maks) { UI.toast('Nominal maksimal ' + rp(d.maks) + '.', 'tunggu'); return false; }
        if (n % 1000) { UI.toast('Bulatkan nominal ke ribuan.', 'tunggu'); return false; }
        self.bayarMidtrans('waliDompet.topupBuat', { nominal: n, metode: f.metode }); return true;
      } });
  };
  Wali.wdKirim = function () {
    var self = this, d = this.dw;
    UI.modal({ judul: 'Kirim ke anak', sub: 'Saldo dompet ' + rp(d.saldo), ok: 'Kirim',
      isi: '<div class="f"><label>Anak</label><div class="tr-sumber">' + d.anak.map(function (a, i) { return '<label class="tr-src saku"><input type="radio" name="anak" value="' + esc(a.id) + '"' + (i === 0 ? ' checked' : '') + '><span><b>' + esc(a.nama) + '</b><small>' + esc([a.unit, a.kelas].filter(Boolean).join(' · ')) + '</small></span></label>'; }).join('') + '</div></div>' +
        '<div class="f"><label>Masuk ke</label><div class="tr-sumber"><label class="tr-src saku"><input type="radio" name="tujuan" value="saku" checked><span><b>Uang saku</b><small>Untuk jajan di kantin & koperasi</small></span></label><label class="tr-src tabung"><input type="radio" name="tujuan" value="tabungan"><span><b>Tabungan</b><small>Tidak bisa dipakai jajan</small></span></label></div></div>' +
        '<div class="f"><label for="wdKirN">Nominal</label><div class="chip-hp wl-chip-nom">' + [20000, 50000, 100000, 200000].map(function (n) { return '<button type="button" class="chip" data-nom="' + n + '">' + rp(n) + '</button>'; }).join('') + '</div><div class="rp-in"><input class="in besar" id="wdKirN" name="nominal" inputmode="numeric" placeholder="0"></div><small class="sub">Maksimal ' + rp(Math.min(d.saldo, d.maksKirim || d.saldo)) + ' sekali kirim.</small></div>' +
        pinInput('pin', 'PIN dompet'),
      siap: function (el) {
        var nom = $('#wdKirN', el); UI.rpInput(nom); rapikanPin(el);
        $$('[data-nom]', el).forEach(function (c) { c.addEventListener('click', function () { nom.value = Number(c.dataset.nom).toLocaleString('id-ID'); $$('[data-nom]', el).forEach(function (x) { x.classList.toggle('aktif', x === c); }); }); });
      },
      saatOk: function (el) {
        var f = UI.form(el), n = angka(f.nominal);
        if (n < 1000) { UI.toast('Nominal minimal Rp1.000.', 'tunggu'); return false; }
        if (n > d.saldo) { UI.toast('Saldo dompet tidak cukup.', 'tunggu'); return false; }
        if (!/^\d{6}$/.test(f.pin || '')) { UI.toast('Ketik 6 angka PIN dompet.', 'tunggu'); return false; }
        return T('waliDompet.kirim', { id_orang: f.anak, tujuan: f.tujuan, nominal: n, pin: f.pin }).then(function (r) {
          if (!r.ok) { UI.toast(r.pesan, 'gagal'); var p = $('[name=pin]', el); if (p) { p.value = ''; p.focus(); } return false; }
          UI.toast(r.pesan); self.wdSegarkan();
        });
      } });
  };
  /** Bayar tagihan anak dari dompet. Dipanggil dari tab Dompet (semua anak) atau tab Tagihan (anak yang sedang dibuka). */
  Wali.wdTagihan = function (hanyaAnak) {
    var self = this;
    var muat = hanyaAnak ? Promise.resolve([{ santri: this.d.santri, tagihan: this.d.tagihan }]) : Promise.all((this.dw ? this.dw.anak : []).map(function (a) { return Q('wali.anak', { id: a.id }); }));
    Promise.all([muat, Q('waliDompet.saya', {}), Q('wali.bayarInfo', {}).catch(function () { return {}; })]).then(function (h) {
      var dw = h[1], tunda = (h[2] && h[2].tertunda) || {}, rows = [];
      self.dw = dw;
      if (!dw.punyaPin) { UI.toast('Buat PIN dompet dulu di tab Dompet.', 'tunggu'); return; }
      h[0].forEach(function (x) { (x.tagihan || []).forEach(function (t) { var s = t.total - t.terbayar; if (t.status !== 'lunas' && s > 0) rows.push({ t: t, s: s, nama: x.santri.nama, kunci: !!tunda[t.id] }); }); });
      if (!rows.length) { UI.toast('Tidak ada tagihan yang perlu dibayar.', 'info'); return; }
      var banyak = h[0].length > 1;
      UI.modal({ judul: 'Bayar tagihan dari dompet', sub: 'Saldo dompet ' + rp(dw.saldo), ok: 'Bayar',
        isi: '<div class="f"><label>Tagihan yang dibayar</label><div class="wl-pil-tg">' + rows.map(function (r) {
            return '<label class="' + (r.kunci ? 'mati' : '') + '"><input type="checkbox" name="tg" value="' + esc(r.t.id) + '" data-n="' + r.s + '"' + (r.kunci ? ' disabled' : '') + '><span><b>' + esc(r.t.jenis) + (banyak ? ' · ' + esc(r.nama.split(' ')[0]) : '') + '</b><small>' + esc(r.t.periode ? periodeTeks(r.t.periode) : 'Jatuh tempo ' + tgl(r.t.jatuh_tempo)) + (r.kunci ? ' · sedang menunggu pembayaran online' : '') + '</small></span><em>' + rp(r.s) + '</em></label>'; }).join('') + '</div></div>' +
          '<div class="wl-rincian" id="wdTgR"></div>' + pinInput('pin', 'PIN dompet') +
          '<p class="bantu">' + ikon('info', 'k') + '<span>Tanpa biaya layanan. Tagihan langsung lunas dan kuitansi muncul di tab Tagihan.</span></p>',
        siap: function (el) {
          rapikanPin(el);
          var cb = $$('[name=tg]:not([disabled])', el), sisa = dw.saldo;
          cb.forEach(function (x) { if (Number(x.dataset.n) <= sisa) { x.checked = true; sisa -= Number(x.dataset.n); } });   // centang otomatis sebanyak saldo cukup
          var hitung = function () {
            var n = $$('[name=tg]:checked', el).reduce(function (a, x) { return a + Number(x.dataset.n); }, 0), kurang = n > dw.saldo;
            $('#wdTgR', el).innerHTML = '<div><span>Total tagihan</span><b>' + rp(n) + '</b></div><div><span>Saldo dompet</span><b>' + rp(dw.saldo) + '</b></div><div class="tot"><span>' + (kurang ? 'Saldo kurang' : 'Sisa saldo') + '</span><b style="' + (kurang ? 'color:#DC2626' : '') + '">' + rp(Math.abs(dw.saldo - n)) + '</b></div>';
            var ok = $('[data-ok]', el); if (ok) { ok.textContent = !n ? 'Pilih tagihan' : kurang ? 'Saldo kurang' : 'Bayar ' + rp(n); ok.disabled = !n || kurang; }
          };
          el.addEventListener('change', hitung); hitung();
        },
        saatOk: function (el) {
          var ids = $$('[name=tg]:checked', el).map(function (x) { return x.value; }), pin = ($('[name=pin]', el) || {}).value || '';
          if (!ids.length) { UI.toast('Pilih minimal satu tagihan.', 'tunggu'); return false; }
          if (!/^\d{6}$/.test(pin)) { UI.toast('Ketik 6 angka PIN dompet.', 'tunggu'); return false; }
          return T('waliDompet.bayarTagihan', { items: ids, pin: pin }).then(function (r) {
            if (!r.ok) { UI.toast(r.pesan, 'gagal'); var p = $('[name=pin]', el); if (p) { p.value = ''; p.focus(); } return false; }
            UI.toast(r.pesan); self.segarkan();
            T('wali.kuitansi', { no: r.no }, { diam: true }).then(function (k) { Struk.pratinjau(k, 'KUITANSI PEMBAYARAN'); }).catch(function () { });
          });
        } });
    }).catch(function (er) { self.tangani(er); });
  };
  Wali.a_bayarDompet = function () { this.wdTagihan(true); };

  Wali.wdQr = function () {
    var self = this, d = this.dw, habis = 0, putar = null, tutup = false, muat = false;
    var m = UI.modal({ judul: 'Bayar dengan QR', sub: 'Tunjukkan ke kasir koperasi atau kantin', kaki: false,
      isi: '<div class="dq"><div class="dq-kartu wd-qr"><div class="dq-kepala"><span>' + ikon('qr', 'k') + ' QR Dompet Wali</span><b id="wqWaktu">--:--</b></div><div class="dq-qr" id="wqQr">' + UI.sk(220) + '</div>' +
        '<div class="dq-nama"><b>' + esc(d.nama || 'Wali santri') + '</b><small>Saldo <span id="wqSaldo">' + rp(d.saldo) + '</span></small></div></div>' +
        '<ol class="dq-langkah"><li>Kasir memilih <b>QR</b> lalu memindai layar ini.</li><li>Ketik <b>PIN dompet</b> Anda di perangkat kasir.</li></ol>' +
        '<p class="bantu">' + ikon('gembok', 'k') + '<span>QR berganti otomatis dan hanya berlaku beberapa menit. Tanpa PIN dompet, tidak ada yang bisa membayar atas nama Anda.</span></p>' +
        '<button class="btn dua penuh" id="wqUlang">' + ikon('segar', 'k') + ' Perbarui QR</button></div>',
      saatTutup: function () { tutup = true; clearInterval(putar); self.wdSegarkan(); } });
    var el = m.el;
    var ambil = function () {
      if (tutup) return; muat = true;
      Promise.all([API.panggil('waliDompet.qr', {}, { diam: true }), Struk.muatQr()]).then(function (h) {
        muat = false; if (tutup) return;
        var r = h[0]; habis = r.berlaku;
        $('#wqQr', el).classList.remove('basi'); $('#wqQr', el).innerHTML = Struk.qrSvg(r.kode, 240); $('#wqSaldo', el).textContent = rp(r.saldo); detak();
      }).catch(function (er) { muat = false; if (tutup) return; $('#wqQr', el).innerHTML = '<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(er.message || 'QR gagal dimuat. Periksa internet.') + '</div></div>'; });
    };
    var detak = function () {
      var s = Math.max(0, Math.round((habis - Date.now()) / 1000)), w = $('#wqWaktu', el);
      if (w) { w.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); w.classList.toggle('hampir', s < 60); }
      if (s <= 0) { var q = $('#wqQr', el); if (q) q.classList.add('basi'); }
      if (habis && habis - Date.now() < 8 * 60000 && !muat) ambil();
    };
    $('#wqUlang', el).addEventListener('click', function () { habis = 0; ambil(); });
    ambil(); putar = setInterval(detak, 1000);
  };
})();

/* ===== v2.0.25: kartu bayar keluarga & bayar dengan memindai QR kasir ===== */
(function () {
  var pinIn = function (nama, label, ph) { return '<div class="f"><label>' + label + '</label><input class="in besar pin-wd" name="' + nama + '" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="' + (ph || '6 angka') + '"></div>'; };
  var rapikan = function (el) { $$('.pin-wd', el).forEach(function (i) { i.addEventListener('input', function () { i.value = i.value.replace(/\D/g, '').slice(0, 6); }); }); };

  /** Daftar kartu mahram milik wali di tab Dompet, dengan status kartu bayar. */
  Wali.wdIsiKartu = function () {
    var self = this;
    return Q('mahram.saya', {}).then(function (m) {
      var box = $('#wdKartu'); if (!box || self.tab !== 'dompet') return;
      self.mhDompet = m;
      if (!m.siap || !m.dompet || !m.dompet.siap) { box.innerHTML = ''; return; }
      var rows = m.rows.filter(function (r) { return r.berlaku; });
      box.innerHTML = '<div class="kartu wd-kk"><div class="dgr-kepala"><b>Kartu bayar keluarga</b><small>Kartu mahram</small></div>' +
        (rows.length ? rows.map(function (r) {
          var b = r.bayar || {}, sisa = Math.max(0, (b.batas || 0) - (b.terpakai || 0));
          return '<button type="button" class="wd-kk-baris" data-wdkartu="' + esc(r.id) + '"><span class="wd-kk-ik ' + (b.aktif ? 'on' : '') + '">' + ikon('kartu', 'k') + '</span><span class="wd-kk-isi"><b>' + esc(r.nama) + ' <small>· ' + esc(r.hubungan) + '</small></b>' +
            '<small>' + (b.aktif ? 'Bisa bayar · sisa hari ini ' + rp(sisa) + ' dari ' + rp(b.batas) : 'Belum bisa dipakai membayar') + '</small></span><span class="pil ' + (b.aktif ? 'ok' : 'abu') + '">' + (b.aktif ? 'Aktif' : 'Mati') + '</span></button>';
        }).join('') : '<p class="wd-kk-kosong">Daftarkan ayah, ibu, atau keluarga lain di <b>Izin → Kartu mahram</b>. Setelah disetujui dan dicetak, kartunya bisa diaktifkan untuk belanja di koperasi & kantin.</p>') +
        '</div>';
    }).catch(function () { var box = $('#wdKartu'); if (box) box.innerHTML = ''; });
  };

  /** Atur kartu bayar: nyala/mati, batas harian, PIN kartu. Konfirmasi dengan PIN Dompet Wali. */
  Wali.wdKartuAtur = function (r) {
    var self = this, b = r.bayar || {}, mh = this.mhDompet || {}, maks = (mh.dompet && mh.dompet.batas_maks) || 1000000;
    if (mh.dompet && !mh.dompet.punyaPin) return UI.toast('Buat PIN Dompet Wali dulu di menu Dompet.', 'tunggu');
    var m = UI.modal({ judul: 'Kartu bayar · ' + r.nama, sub: r.hubungan + ' · ' + r.kode, ok: 'Simpan',
      isi: '<label class="wd-kk-sakelar"><input type="checkbox" id="kkAktif"' + (b.aktif ? ' checked' : '') + '><span><b>Bisa dipakai membayar</b><small>Belanja di koperasi & kantin dengan kartu ini. Saldo diambil dari Dompet Wali Anda.</small></span></label>' +
        '<div id="kkRinci"><div class="f"><label for="kkBatas">Batas belanja per hari</label><div class="chip-hp wl-chip-nom">' + [50000, 100000, 200000, 500000].map(function (n) { return '<button type="button" class="chip' + ((b.batas || 100000) === n ? ' aktif' : '') + '" data-bt="' + n + '">' + rpSingkat(n) + '</button>'; }).join('') + '</div>' +
          '<input class="in mt" id="kkBatas" inputmode="numeric" value="' + (b.batas || 100000).toLocaleString('id-ID') + '"><small class="wd-kk-ket">Minimal Rp10.000, maksimal ' + rp(maks) + '. Hari ini sudah terpakai ' + rp(b.terpakai || 0) + '.</small></div>' +
          pinIn('pin_baru', b.punyaPin ? 'PIN kartu baru <small class="wl-abu">(kosongkan bila tidak diganti)</small>' : 'Buat PIN kartu <span class="wajib">*</span>', b.punyaPin ? 'Biarkan kosong' : '6 angka, untuk ' + r.nama) +
          '<p class="bantu">' + ikon('info', 'k') + '<span>Berikan PIN kartu hanya kepada ' + esc(r.nama) + '. PIN kartu harus berbeda dengan PIN Dompet Anda.</span></p></div>' +
        '<hr class="wd-kk-garis">' + pinIn('pin_dompet', 'PIN Dompet Wali Anda <span class="wajib">*</span>', 'Untuk konfirmasi'),
      siap: function (el) {
        rapikan(el);
        var bt = $('#kkBatas', el), rinci = function () { $('#kkRinci', el).classList.toggle('redup', !$('#kkAktif', el).checked); };
        bt.addEventListener('input', function () { var v = angka(bt.value); bt.value = v ? v.toLocaleString('id-ID') : ''; $$('[data-bt]', el).forEach(function (c) { c.classList.toggle('aktif', Number(c.dataset.bt) === v); }); });
        $$('[data-bt]', el).forEach(function (c) { c.addEventListener('click', function () { bt.value = Number(c.dataset.bt).toLocaleString('id-ID'); $$('[data-bt]', el).forEach(function (x) { x.classList.toggle('aktif', x === c); }); }); });
        $('#kkAktif', el).addEventListener('change', rinci); rinci();
      },
      saatOk: function (el) {
        var aktif = $('#kkAktif', el).checked, pb = $('[name=pin_baru]', el).value, pd = $('[name=pin_dompet]', el).value;
        if (aktif && !b.punyaPin && pb.length !== 6) { UI.toast('Buat PIN kartu 6 angka.', 'gagal'); return false; }
        if (pb && pb.length !== 6) { UI.toast('PIN kartu harus 6 angka.', 'gagal'); return false; }
        if (pd.length !== 6) { UI.toast('Ketik PIN Dompet Wali Anda untuk konfirmasi.', 'gagal'); return false; }
        return T('mahram.bayarAtur', { id: r.id, aktif: aktif, batas: angka($('#kkBatas', el).value), pin_baru: pb, pin_dompet: pd }).then(function (x) { UI.toast(x.pesan); self.wdIsiKartu(); if (self.tab === 'izin' && self.isiMahram) self.isiMahram(); });
      } });
    return m;
  };

  /** Pindai QR tagihan di layar kasir → periksa rincian → PIN dompet di HP sendiri. */
  Wali.wdPindai = function () {
    var self = this, tutup = false, kode = '';
    if (!window.Pindai) return UI.toast('Pemindai belum termuat. Muat ulang halaman.', 'gagal');
    var m = UI.modal({ judul: 'Pindai QR kasir', sub: 'Arahkan kamera ke QR di layar kasir', kaki: false,
      isi: '<div class="wp" id="wpIsi"><div class="wp-kamera"><video id="wpVid" playsinline muted></video><span class="wp-bingkai" aria-hidden="true"></span></div><p class="wp-ket" id="wpKet">' + ikon('kamera', 'k') + ' Menyalakan kamera…</p></div>',
      saatTutup: function () { tutup = true; Pindai.henti(); self.wdSegarkan(); } });
    var el = m.el, isi = function (h) { var x = $('#wpIsi', el); if (x) x.innerHTML = h; };
    var gagal = function (pesan, ulang) {
      isi('<div class="alert gagal">' + ikon('peringatan') + '<div>' + esc(pesan) + '</div></div>' + (ulang ? '<button class="btn dua penuh mt" id="wpUlang">' + ikon('kamera', 'k') + ' Pindai lagi</button>' : ''));
      var u = $('#wpUlang', el); if (u) u.addEventListener('click', function () { m.tutup(); self.wdPindai(); });
    };
    var tampil = function (d) {
      isi('<div class="wp-tagih"><small>' + esc(d.usaha) + (d.kasir ? ' · kasir ' + esc(d.kasir) : '') + '</small><b class="angka">' + rp(d.nominal) + '</b><span>' + esc(d.kategori) + '</span></div>' +
        '<div class="wp-saldo"><span>Saldo Dompet Wali</span><b>' + rp(d.saldo) + '</b></div>' +
        (d.cukup ? '' : '<div class="alert gagal">' + ikon('peringatan') + '<div>Saldo tidak cukup. Isi saldo dulu, lalu minta kasir membuat QR baru.</div></div>') +
        (d.cukup ? pinIn('pin', 'PIN Dompet Wali', 'Ketik di HP Anda') + '<div class="wp-pesan" id="wpPesan"></div><button class="btn penuh" id="wpBayar">' + ikon('gembok', 'k') + ' Bayar ' + rp(d.nominal) + '</button>' : '') +
        '<button class="btn hantu penuh" id="wpBatal">Batal</button>');
      rapikan(el);
      var pin = $('[name=pin]', el); if (pin) setTimeout(function () { pin.focus(); }, 80);
      $('#wpBatal', el).addEventListener('click', function () { m.tutup(); });
      var bb = $('#wpBayar', el); if (!bb) return;
      var bayar = function () {
        if (pin.value.length !== 6) { $('#wpPesan', el).textContent = 'PIN dompet 6 angka.'; return; }
        UI.tombolSibuk(bb, T('waliDompet.bayarKasir', { kode: kode, pin: pin.value }).then(function (x) {
          if (!x.ok) { pin.value = ''; $('#wpPesan', el).textContent = x.pesan; if (!/PIN/.test(x.pesan)) setTimeout(function () { gagal(x.pesan); }, 900); return; }
          if (navigator.vibrate) navigator.vibrate([40, 40, 40]);
          isi('<div class="hasil-ok wp-ok"><div class="bulat">' + ikon('centang', 'b') + '</div><b class="angka">' + rp(x.nominal) + '</b><span>' + esc(x.usaha) + ' · ' + esc(x.kategori) + '</span><small>' + esc(x.no) + ' · ' + esc(String(x.waktu || '').slice(11, 16)) + '</small>' +
            '<div class="wp-saldo"><span>Sisa saldo</span><b>' + rp(x.saldo) + '</b></div></div><button class="btn penuh" id="wpSelesai">Selesai</button>');
          $('#wpSelesai', el).addEventListener('click', function () { m.tutup(); });
        })).catch(function (er) { $('#wpPesan', el).textContent = er.message; });
      };
      bb.addEventListener('click', bayar);
      pin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); bayar(); } });
    };
    Pindai.mulai($('#wpVid', el), function (teks) {
      if (tutup) return;
      teks = String(teks || '').trim();
      if (!/^SITARA-K1\./.test(teks)) { Pindai.henti(); return gagal(/^SITARA-W1\./.test(teks) ? 'Itu QR Dompet Wali Anda sendiri. Pindai QR yang tampil di layar kasir.' : 'Ini bukan QR tagihan kasir SITARA.', true); }
      Pindai.henti(); kode = teks;
      var sub = el.querySelector('.modal-kepala small, .modal-sub, .sub-modal'); if (sub) sub.textContent = 'Periksa rincian, lalu ketik PIN dompet';
      if (navigator.vibrate) navigator.vibrate(60);
      isi(UI.sk(120) + UI.sk(60));
      API.panggil('waliDompet.cekKasir', { kode: kode }).then(function (d) { if (!tutup) tampil(d); }, function (er) { if (!tutup) gagal(er.message, true); });
    }).then(function () { var k = $('#wpKet', el); if (k) k.innerHTML = ikon('qr', 'k') + ' Arahkan ke QR tagihan di layar kasir'; }, function (er) {
      gagal(er && er.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser.' : (er && er.message) || 'Kamera tidak bisa dibuka.');
    });
  };
})();
