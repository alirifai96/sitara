/* SITARA — online.js: pengaturan & pemantauan pembayaran online Midtrans (Admin/Kabag). */
Router.daftar('online', {
  judul: 'Pembayaran Online',
  muat: function () { return [['online.list', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.f = st.f || 'semua';
    return Q('online.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkas, s = d.setelan, admin = Sesi.is('ADMIN'), webhook = urlNotifMidtrans(), finishUrl = location.origin + location.pathname.replace(/[^/]*$/, '') + 'wali.html';
      var PIL = { pending: ['tunggu', 'Menunggu bayar'], lunas: ['ok', 'Lunas'], kedaluwarsa: ['abu', 'Kedaluwarsa'], batal: ['abu', 'Dibatalkan'], gagal: ['gagal', 'Gagal'], perlu_cek: ['gagal', 'Perlu dicek'] };
      var pil = function (x) { var p = PIL[x] || ['abu', x]; return '<span class="pil ' + p[0] + '">' + p[1] + '</span>'; };
      var kop = !!d.kopontren; if (kop) { s = { server: {}, biaya: [] }; admin = false; }   // v2.0.82: Manajer Kopontren melihat dana titipan saja, tanpa setelan
      var siap = !kop && s.server.ada && s.aktif;
      ctx.el.innerHTML = '<div class="kepala"><div><h1>' + (kop ? 'Titipan Masuk Online' : 'Pembayaran Online') + '</h1><p>' + (kop ? 'Isi uang saku, tabungan, Dompet Wali, dan saldo guru yang dibayar lewat Midtrans. Saldo bertambah otomatis saat lunas.' : 'Wali membayar tagihan lewat Midtrans (VA, QRIS, GoPay, ShopeePay). Pelunasan otomatis.') + '</p></div></div>' +
        '<div class="grid ' + (kop ? 'g3' : 'g4') + ' mb">' + kpiKartu(kop ? 'Titipan masuk bulan ini' : 'Diterima bulan ini', rp(r.lunasBulan), r.jumlah + ' transaksi', 'bank', '') + kpiKartu('Biaya layanan bulan ini', rp(r.biayaBulan), 'dibayar wali, di luar ' + (kop ? 'saldo' : 'tagihan'), 'info', 'biru') +
          kpiKartu('Menunggu bayar', String(r.pending), 'transaksi', 'jam', r.pending ? 'emas' : '') + (kop ? '' : kpiKartu('Status', siap ? 'Aktif' : 'Nonaktif', s.produksi ? 'Midtrans Production' : 'Midtrans Sandbox (uji coba)', siap ? 'centang' : 'peringatan', siap ? '' : 'merah')) + '</div>' +
        (admin ? '<div class="bantu info hp-saja mb">' + ikon('info', 'k') + '<span>Pengaturan Midtrans dan biaya layanan dibuka di laptop/komputer.</span></div><div class="grid g2 mb on-grid desk"><div class="kartu p on-set"><h3>Sambungan Midtrans</h3>' +
            '<div class="f"><label for="onKey">Server Key</label><div class="baris-aksi"><input class="in" type="password" id="onKey" autocomplete="off" placeholder="' + esc(s.server.ada ? s.server.samar : 'SB-Mid-server-… / Mid-server-…') + '"><button class="btn dua" id="onKeyS">Simpan</button></div><small class="sub">Dari dashboard Midtrans → Settings → Access Keys. Disimpan di Script Properties, tidak pernah ditampilkan utuh.</small></div>' +
            '<div class="f"><label for="onCk">Client Key</label><input class="in" id="onCk" autocomplete="off" value="' + esc(s.client_key) + '" placeholder="SB-Mid-client-… / Mid-client-…"><small class="sub">Kunci publik untuk membuka jendela bayar Midtrans langsung di dalam Portal Wali (tanpa pindah halaman).</small></div>' +
            '<label class="cek"><input type="checkbox" id="onProd"' + (s.produksi ? ' checked' : '') + '> Mode Production (uang sungguhan)</label>' +
            '<label class="cek"><input type="checkbox" id="onAktif"' + (s.aktif ? ' checked' : '') + '> Tampilkan tombol Bayar online di Portal Wali</label>' +
            '<label class="cek"><input type="checkbox" id="onTopup"' + (s.topup ? ' checked' : '') + '> Wali boleh isi uang saku & tabungan dari rumah</label>' +
            '<label class="cek"><input type="checkbox" id="onTopupGuru"' + (s.topup_guru ? ' checked' : '') + '> Guru boleh isi saldo dompet secara online</label>' +
            '<div class="f mt on-biaya"><label for="onMaks">Maksimal isi saldo per transaksi</label><div class="on-in"><input class="in" id="onMaks" inputmode="numeric" value="' + esc(Number(s.maks_topup || 0).toLocaleString('id-ID')) + '"><span>Rp</span></div></div>' +
            '<div class="f mt"><label>URL notifikasi (tempel di Midtrans → Settings → Payment → Notification URL)</label><div class="baris-aksi"><input class="in" readonly id="onHook" value="' + esc(webhook) + '"><button class="btn dua" id="onHookS">Salin</button></div>' +
              '<span class="bantu">Lewat perantara <code>/api/midtrans</code> di situs Vercel ini, karena Midtrans menolak pengalihan 302 dari Apps Script. ' + (/\.vercel\.app$|localhost/.test(location.hostname) ? '' : '<b>Perantara hanya berjalan bila frontend di-hosting di Vercel.</b> ') + '</span></div>' +
            '<div class="f mt"><label>Finish / Unfinish / Error Redirect URL (Midtrans → Settings → Snap Preferences)</label><div class="baris-aksi"><input class="in" readonly id="onFin" value="' + esc(finishUrl) + '"><button class="btn dua" id="onFinS">Salin</button></div></div>' +
            '<div class="baris-aksi mt"><button class="btn dua" id="onUji">' + ikon('segar', 'k') + ' Uji koneksi</button><button class="btn" id="onSimpan">' + ikon('simpan', 'k') + ' Simpan setelan</button></div></div>' +
          '<div class="kartu p on-set"><h3>Biaya layanan (dibayar wali)</h3><p class="sub">Ditambahkan di atas tagihan dan ditampilkan sebelum wali membayar. Tagihan tetap lunas sebesar nominalnya.</p>' +
            s.biaya.map(function (b) { return '<div class="f on-biaya"><label for="ob_' + b.id + '">' + esc(b.label) + '</label><div class="on-in"><input class="in" id="ob_' + b.id + '" data-biaya="' + b.kunci + '" inputmode="decimal" value="' + esc(String(b.nilai).replace('.', ',')) + '"><span>' + (b.tipe === 'rp' ? 'Rp / transaksi' : '% dari tagihan') + '</span></div></div>'; }).join('') +
            '<p class="sub">Isi 0 bila biaya ditanggung pondok.</p></div></div>' : '') +
        '<div class="kartu"><div class="saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="onCari" placeholder="Cari santri, nomor transaksi, kuitansi…"></div><select class="in" id="onF">' + UI.pilihan([{ v: 'semua', l: 'Semua status' }, { v: 'pending', l: 'Menunggu bayar' }, { v: 'lunas', l: 'Lunas' }, { v: 'kedaluwarsa', l: 'Kedaluwarsa' }, { v: 'batal', l: 'Dibatalkan' }], st.f) + '</select></div><div id="onTbl"></div></div>';
      var t = new Tabel({ el: $('#onTbl', ctx.el), cari: ['santri', 'id', 'no_kuitansi'], kosong: 'Belum ada transaksi online', klik: function (x) { if (x.no_kuitansi) Kuitansi.buka(x.no_kuitansi); },
        kartu: function (x) { return UI.itemHp({ ikon: 'bank', ikonWarna: x.status === 'pending' ? 'emas' : '', judul: x.santri || x.id, pil: pil(x.status), sub: x.metode_label + ' · ' + tgl(x.dibuat, true) + (x.no_kuitansi ? ' · ' + x.no_kuitansi : ''), kanan: rp(x.total), kananSub: x.biaya ? 'biaya ' + rp(x.biaya) : '' }); },
        kolom: [{ judul: 'Dibuat', isi: function (x) { return tgl(x.dibuat, true); } }, { judul: 'Transaksi', isi: function (x) { return '<span class="tbl">' + esc(x.id) + '</span>' + (x.no_kuitansi ? '<div class="sub">' + esc(x.no_kuitansi) + '</div>' : ''); } },
          { judul: 'Santri / guru', isi: function (x) { return '<b>' + esc(x.santri) + '</b><div class="sub">' + (x.jenis === 'guru' ? 'Isi saldo guru' : x.jenis === 'saku' ? 'Isi uang saku' : x.jenis === 'tabungan' ? 'Setor tabungan' : x.jenis === 'dompet_wali' ? 'Isi Dompet Wali' : x.items.length + ' tagihan') + '</div>'; } }, { judul: 'Metode', isi: function (x) { return esc(x.metode_label) + (x.payment_type ? '<div class="sub">' + esc(x.payment_type) + '</div>' : ''); } },
          { judul: 'Nominal', n: 1, isi: function (x) { return rp(x.nominal); } }, { judul: 'Biaya', n: 1, isi: function (x) { return rp(x.biaya); } }, { judul: 'Total', n: 1, isi: function (x) { return '<b>' + rp(x.total) + '</b>'; } },
          { judul: 'Status', isi: function (x) { return pil(x.status) + (x.dibayar ? '<div class="sub">' + tgl(x.dibayar, true) + '</div>' : ''); } },
          { judul: '', isi: function (x) { return x.status === 'pending' ? '<button class="btn dua kecil" data-oncek="' + esc(x.id) + '">Cek status</button>' : ''; } }] });
      t.saring.status = function (x) { return st.f === 'semua' || x.status === st.f; };
      t.pasangCari($('#onCari', ctx.el)); t.isi(d.rows);
      $('#onF', ctx.el).addEventListener('change', function () { st.f = this.value; t.hal = 1; t.gambar(); });
      ctx.el.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.oncek) { e.stopPropagation(); return UI.tombolSibuk(b, T('online.cek', { id: b.dataset.oncek }).then(function (x) { UI.toast(x.pesan || x.status); Router.muatUlang(); })).catch(UI.galat); }
        if (b.id === 'onKeyS') { var v = $('#onKey', ctx.el).value.trim(); if (!v) return UI.toast('Tempel Server Key dulu.', 'tunggu'); return UI.tombolSibuk(b, T('rahasia.simpan', { kunci: 'MIDTRANS_SERVER_KEY', nilai: v }).then(function (x) { UI.toast(x.pesan || 'Server Key disimpan.'); Router.muatUlang(); })).catch(UI.galat); }
        if (b.id === 'onFinS') { var fz = $('#onFin', ctx.el); fz.select(); if (navigator.clipboard) navigator.clipboard.writeText(fz.value).then(function () { UI.toast('URL disalin.'); }); else document.execCommand('copy'); return; }
        if (b.id === 'onHookS') { var h = $('#onHook', ctx.el); h.select(); if (navigator.clipboard) navigator.clipboard.writeText(h.value).then(function () { UI.toast('URL disalin.'); }); else document.execCommand('copy'); return; }
        if (b.id === 'onUji') return UI.tombolSibuk(b, T('online.uji', {}).then(function (x) { UI.toast(x.pesan); })).catch(UI.galat);
        if (b.id === 'onSimpan') {
          var ck = $('#onCk', ctx.el).value.trim();
          if (ck && !/^(SB-)?Mid-client-[\w-]+$/.test(ck)) return UI.toast('Client Key diawali Mid-client- atau SB-Mid-client-.', 'gagal');
          var nilai = { BAYAR_ONLINE_AKTIF: $('#onAktif', ctx.el).checked ? 'ya' : 'tidak', MIDTRANS_PRODUKSI: $('#onProd', ctx.el).checked ? 'ya' : 'tidak', MIDTRANS_CLIENT_KEY: ck,
            TOPUP_ONLINE_AKTIF: $('#onTopup', ctx.el).checked ? 'ya' : 'tidak', TOPUP_GURU_AKTIF: $('#onTopupGuru', ctx.el).checked ? 'ya' : 'tidak', MAKS_TOPUP_ONLINE: String(angka($('#onMaks', ctx.el).value) || 0) };
          $$('[data-biaya]', ctx.el).forEach(function (i) { nilai[i.dataset.biaya] = String(i.value || '0').replace(/[^\d,.]/g, '').replace(',', '.') || '0'; });
          var lanjut = function () { return UI.tombolSibuk(b, T('pengaturan.simpan', { nilai: nilai }).then(function () { UI.toast('Setelan pembayaran online disimpan.'); Router.muatUlang(); })).catch(UI.galat); };
          if (nilai.MIDTRANS_PRODUKSI === 'ya' && !s.produksi) return UI.konfirmasi('Mode Production', 'Wali akan membayar dengan <b>uang sungguhan</b>. Pastikan Server Key yang tersimpan adalah kunci Production (Mid-server-…).', 'Aktifkan', true).then(function (y) { if (y) lanjut(); });
          return lanjut();
        }
      });
    });
  }
});

/* v2.0.76: Midtrans menolak pengalihan 302 dari Apps Script → notifikasi lewat perantara Vercel /api/midtrans (meneruskan & menjawab 200). */
function urlNotifMidtrans() {
  var gas = String(CFG.GAS_API_URL || ''), m = gas.match(/\/macros\/s\/([\w-]+)\/exec/);
  if (!m) return gas;
  return location.origin + location.pathname.replace(/[^/]*$/, '') + 'api/midtrans?id=' + m[1];
}
