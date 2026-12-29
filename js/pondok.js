/* SITARA — pondok.js (v2.0.62): dimuat TEPAT setelah config.js (tanpa defer) di semua halaman, sebelum skrip lain membaca CONFIG / kunci penyimpanan. */
/* ---------- v2.0.62: FRONTEND BERSAMA (SaaS) ----------
 * Satu alamat frontend untuk semua pondok. GAS_API_URL di config.js tetap pondok BAWAAN (mis. An-Nur): dibuka tanpa kode → langsung ke sana.
 * Pondok lain dibuka lewat tautan <frontend>/?p=kode-pondok. Alamat backend-nya ditanyakan sekali ke SITARA Vendor (CONFIG.VENDOR_URL,
 * aksi publik klien.alamat), lalu diingat di perangkat. Sesi, salinan kasir, dan data lokal lain dipisah per pondok (akhiran _kode).
 * Tautan <frontend>/?p= (kosong) mengembalikan perangkat ke pondok bawaan. */
(function () {
  var CFG = window.CONFIG || (window.CONFIG = {}), V = CFG.VENDOR_URL; if (!V || /GANTI|XXXX/.test(V)) return;
  var ak0 = window.SITARA_AKHIRAN || '', kSim = 'sitara_pondok' + ak0, q, simpan = null;
  try { q = new URLSearchParams(location.search); simpan = JSON.parse(localStorage.getItem(kSim) || 'null'); } catch (e) { return; }
  var adaP = q.has('p'), baru = String(q.get('p') || '').trim().toUpperCase();
  var bersihkanUrl = function () { try { q.delete('p'); var s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) { } };
  if (adaP && !baru) { try { localStorage.removeItem(kSim); } catch (e) { } bersihkanUrl(); return; }
  var kode = baru || (simpan && simpan.kode) || '';
  if (!kode) return;
  var pakai = function (x) {
    if (!x || !x.url || x.url === CFG.GAS_API_URL) { try { localStorage.removeItem(kSim); } catch (e) { } return; }   // sama dengan bawaan
    CFG.GAS_API_URL = x.url; CFG.PONDOK = x; window.SITARA_AKHIRAN = ak0 + '_' + String(x.kode).toLowerCase().replace(/[^a-z0-9]/g, '');
  };
  var tanya = function () {
    return fetch(V, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'klien.alamat', payload: { kode: kode } }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error && j.error.message) || 'Kode pondok tidak dikenal.'); return { kode: j.data.kode, nama: j.data.nama, url: j.data.url, t: Date.now() }; });
  };
  if (simpan && simpan.kode === kode && simpan.url) {
    pakai(simpan); if (adaP) bersihkanUrl();
    if (Date.now() - (simpan.t || 0) > 864e5) tanya().then(function (x) { try { localStorage.setItem(kSim, JSON.stringify(x)); } catch (e) { } }).catch(function () { });   // segarkan alamat di latar (berlaku muat berikutnya)
    return;
  }
  // Belum tahu alamat pondok ini: tahan aplikasi, tanya vendor, simpan, muat ulang.
  document.addEventListener('DOMContentLoaded', function (e) {
    e.stopImmediatePropagation();
    document.body.innerHTML = '<div style="min-height:100vh;display:grid;place-items:center;padding:24px;font-family:system-ui,sans-serif;text-align:center;color:#1B4332"><div id="cariPondok"><div style="width:28px;height:28px;margin:0 auto 14px;border:3px solid #E8F1EC;border-top-color:#1B4332;border-radius:50%;animation:cp 1s linear infinite"></div>Membuka SITARA ' + kode.replace(/[<>&"]/g, '') + '…</div></div><style>@keyframes cp{to{transform:rotate(360deg)}}</style>';
  }, true);
  tanya().then(function (x) {
    try { if (x.url === CFG.GAS_API_URL) localStorage.removeItem(kSim); else localStorage.setItem(kSim, JSON.stringify(x)); } catch (e) { }
    bersihkanUrl(); location.reload();
  }).catch(function (er) {
    var t = function () { var el = document.getElementById('cariPondok'); if (!el) return setTimeout(t, 50); el.innerHTML = '<b style="font-size:20px">Pondok tidak ditemukan</b><p style="color:#5B6472;max-width:360px">' + String(er.message || '').replace(/[<>&"]/g, '') + '</p><a href="?p=" style="color:#1B4332;font-weight:600">Buka SITARA bawaan</a>'; };
    t();
  });
})();
