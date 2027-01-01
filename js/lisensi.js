/* SITARA — lisensi.js (v2.0.0): layar "Gagal!" bila langganan SaaS habis. Mandiri, dipakai semua halaman. */
/* ---------- Langganan SaaS (v2.0.0): layar "Gagal!" saat masa aktif habis ---------- */
(function () {
var CFG = window.CONFIG || {};
var esc = window.esc || function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };
var hariIni = function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var tgl = function (s) { var B = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']; s = String(s || ''); return s.length >= 10 ? Number(s.slice(8, 10)) + ' ' + B[Number(s.slice(5, 7)) - 1] + ' ' + s.slice(0, 4) : s; };
var Lisensi = window.Lisensi = {
  KUNCI: 'sitara_lisensi' + (window.SITARA_AKHIRAN || ''), BLOKIR: ['habis', 'ditangguhkan', 'berhenti', 'belum'],
  baca: function () { try { return JSON.parse(localStorage.getItem(this.KUNCI) || 'null'); } catch (e) { return null; } },
  simpan: function (l) {
    if (!l) return; var a = this.baca() || {};
    try { localStorage.setItem(this.KUNCI, JSON.stringify(Object.assign(a, l))); } catch (e) { }
    if (this.BLOKIR.indexOf(l.s) < 0 && this.aktifLayar) this.buka();
  },
  /** Cek tanpa jaringan: kasir/pos offline juga ikut terkunci bila tanggal lewat. */
  cekLokal: function () {
    var l = this.baca(); if (!l || !l.s) return;
    var h = hariIni(), habis = this.BLOKIR.indexOf(l.s) > -1 || ((l.t || l.d) && h > (l.t || l.d));   // v2.0.71: t = hari terakhir masa tenggang
    if (habis) this.blokir(l);
  },
  blokir: function (info) {
    var l = Object.assign({}, this.baca() || {}, info || {}); if (info) this.simpan(info);
    if (this.aktifLayar) { this.isi(l); return; }
    this.aktifLayar = true;
    if (!document.getElementById('lisGaya')) { var st = document.createElement('style'); st.id = 'lisGaya'; st.textContent = this.CSS; document.head.appendChild(st); }
    var el = document.createElement('div'); el.id = 'lisBlokir'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'lisJudul');
    document.body.appendChild(el); document.documentElement.style.overflow = 'hidden';
    this.isi(l);
    // v2.0.63: halaman login/kasir/pos/wali mengganti seluruh isi body → pasang lagi layar ini selama masih terblokir
    var self = this;
    if (window.MutationObserver && !this._jaga) { this._jaga = new MutationObserver(function () { if (self.aktifLayar && !document.getElementById('lisBlokir')) { document.body.appendChild(el); document.documentElement.style.overflow = 'hidden'; } }); this._jaga.observe(document.body, { childList: true }); }
  },
  isi: function (l) {
    var el = document.getElementById('lisBlokir'); if (!el) return;
    var v = l.v || {}, bayar = /^https:\/\//.test(l.b || '');   // v2.0.63: tanpa tombol WhatsApp/email vendor
    var ket = l.s === 'ditangguhkan' ? 'Layanan ditangguhkan oleh vendor.' : l.s === 'berhenti' ? 'Langganan sudah dihentikan.' : l.s === 'belum' ? 'Lisensi aplikasi belum aktif.' : l.d ? 'Masa aktif berakhir ' + tgl(l.d) + (l.t && l.t !== l.d ? ', masa tenggang berakhir ' + tgl(l.t) : '') + '.' : '';
    el.innerHTML = '<div class="lis-kartu"><div class="lis-ik" aria-hidden="true"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></div>' +
      '<h1 id="lisJudul">Gagal!</h1><p class="lis-pesan">Maaf, Aplikasi tidak dapat digunakan atau memasuki masa expired.<br>' + (bayar ? 'Silakan bayar langganan untuk membukanya kembali.' : 'Silahkan hubungi vendor.') + '</p>' +
      (ket || l.p ? '<div class="lis-info">' + (l.p ? '<b>' + esc(l.p) + '</b>' : '') + (l.k ? '<span>Kode pelanggan ' + esc(l.k) + '</span>' : '') + (ket ? '<span>' + esc(ket) + '</span>' : '') + '</div>' : '') +
      '<div class="lis-aksi">' + (bayar ? '<a class="lis-btn utama" href="' + esc(l.b) + '" target="_blank" rel="noopener">Bayar langganan (QRIS / transfer)</a>' : '') +
      '<button class="lis-btn" id="lisCek" type="button">Periksa lagi</button></div>' +
      '<small class="lis-kaki">' + (v.nama ? esc(v.nama) + ' · ' : '') + 'SITARA</small></div>';
    var self = this, b = document.getElementById('lisCek');
    b.addEventListener('click', function () { b.disabled = true; b.textContent = 'Memeriksa…'; self.periksa(true).then(function (ok) { if (!ok) { b.disabled = false; b.textContent = 'Masih belum aktif · Periksa lagi'; } }); });
  },
  buka: function () { if (this._jaga) { this._jaga.disconnect(); this._jaga = null; } var el = document.getElementById('lisBlokir'); if (el) el.remove(); document.documentElement.style.overflow = ''; this.aktifLayar = false; },
  /** Tanya server; bila aktif kembali, buka layar & muat ulang halaman. */
  periksa: function (paksa) {
    var self = this;
    if (!CFG.GAS_API_URL || /GANTI|XXXX/.test(CFG.GAS_API_URL)) return Promise.resolve(false);
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: paksa ? 'lisensi.periksa' : 'lisensi.info', payload: {} }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        var d = j && j.ok && j.data; if (!d) return false;
        try { localStorage.setItem(self.KUNCI, JSON.stringify(d)); } catch (e) { }
        if (self.BLOKIR.indexOf(d.s) > -1 || ((d.t || d.d) && hariIni() > (d.t || d.d))) { self.blokir(d); return false; }
        if (self.aktifLayar) { self.buka(); location.reload(); }
        return true;
      }).catch(function () { return false; });
  },
  CSS: '#lisBlokir{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:radial-gradient(120% 90% at 50% 0%,#FEF2F2 0%,#F8FAFC 55%,#F1F5F9 100%);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111827;overflow:auto}' +
    '.lis-kartu{width:min(440px,100%);background:#fff;border-radius:22px;padding:34px 28px 24px;text-align:center;box-shadow:0 24px 60px -20px rgba(15,23,42,.25),0 0 0 1px rgba(15,23,42,.05)}' +
    '.lis-ik{width:76px;height:76px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(145deg,#F87171,#DC2626);box-shadow:0 0 0 10px #FEE2E2}' +
    '#lisJudul{margin:0 0 10px;font-size:30px;letter-spacing:-.02em;color:#B91C1C}.lis-pesan{margin:0 0 18px;font-size:16px;line-height:1.55;color:#374151}' +
    '.lis-info{display:grid;gap:3px;padding:12px 14px;border-radius:14px;background:#F8FAFC;border:1px solid #E5E7EB;margin-bottom:18px;font-size:13px;color:#6B7280}.lis-info b{color:#111827;font-size:14px}' +
    '.lis-aksi{display:grid;gap:8px}.lis-btn{display:flex;align-items:center;justify-content:center;min-height:46px;padding:10px 16px;border-radius:12px;border:1px solid #D1D5DB;background:#fff;color:#111827;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-decoration:none;cursor:pointer}' +
    '.lis-btn.utama{background:#16A34A;border-color:#16A34A;color:#fff}.lis-btn:disabled{opacity:.6;cursor:default}.lis-btn:focus-visible{outline:3px solid #2563EB;outline-offset:2px}.lis-kaki{display:block;margin-top:16px;color:#9CA3AF;font-size:12px}'
};
/* Halaman tanpa core.js (daftar wali, verifikasi) memakai data-lisensi="tanya" agar selalu bertanya ke server. */
document.addEventListener('DOMContentLoaded', function () {
  Lisensi.cekLokal();
  if (Lisensi.aktifLayar || document.documentElement.getAttribute('data-lisensi') === 'tanya') Lisensi.periksa(false);
});
})();

