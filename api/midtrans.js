/*
 * SITARA — perantara notifikasi Midtrans (Vercel Serverless Function).
 * Masalah: Apps Script menjawab POST dengan pengalihan 302, sedangkan Midtrans hanya menerima HTTP 200
 * (atau 307/308). Fungsi ini menerima notifikasi, meneruskannya ke backend SITARA (mengikuti pengalihan
 * seperti browser), lalu menjawab Midtrans dengan 200 bila SITARA memprosesnya.
 *
 * Notification URL di Midtrans:
 *   https://<situs-vercel-anda>/api/midtrans?id=<ID deployment Apps Script, AKfycb…>
 * atau tanpa ?id bila Environment Variable SITARA_GAS_URL diisi di Vercel.
 *
 * Keamanan: hanya meneruskan ke https://script.google.com/macros/s/<id>/exec (bukan proxy bebas).
 * Keaslian notifikasi tetap diperiksa backend SITARA lewat signature_key (SHA-512 + Server Key).
 * Tidak ada kunci/rahasia di berkas ini.
 */
module.exports = async function (req, res) {
  if (req.method === 'GET') return res.status(200).json({ ok: true, pesan: 'Perantara notifikasi Midtrans SITARA aktif. Midtrans mengirim POST ke alamat ini.' });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, pesan: 'Hanya POST.' });
  const id = String((req.query && req.query.id) || '').trim();
  let tujuan = process.env.SITARA_GAS_URL || '';
  if (id) {
    if (!/^AKfyc[\w-]{20,120}$/.test(id)) return res.status(400).json({ ok: false, pesan: 'ID deployment tidak valid.' });
    tujuan = 'https://script.google.com/macros/s/' + id + '/exec';
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(tujuan)) return res.status(500).json({ ok: false, pesan: 'Alamat backend SITARA belum diatur (?id=… atau SITARA_GAS_URL).' });
  const isi = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
  if (isi.length > 20000) return res.status(413).json({ ok: false, pesan: 'Isi terlalu besar.' });
  let data;
  try { data = JSON.parse(isi); } catch (e) { return res.status(400).json({ ok: false, pesan: 'Isi bukan JSON.' }); }
  if (!data || !data.order_id || !data.signature_key) return res.status(400).json({ ok: false, pesan: 'Bukan notifikasi Midtrans.' });
  try {
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 25000);
    const r = await fetch(tujuan, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: isi, redirect: 'follow', signal: ctrl.signal });
    clearTimeout(t);
    const teks = await r.text(); let j = null;
    try { j = JSON.parse(teks); } catch (e) { }
    if (j && j.ok) return res.status(200).json({ ok: true, status: j.data && j.data.status });
    if (j && j.error && j.error.code === 'FORBIDDEN') return res.status(403).json({ ok: false, pesan: 'Tanda tangan tidak cocok (periksa Server Key di SITARA).' });
    return res.status(502).json({ ok: false, pesan: 'Backend SITARA belum memproses notifikasi.', galat: j && j.error ? j.error.message : ('HTTP ' + r.status) });   // non-200 → Midtrans mengirim ulang
  } catch (e) {
    return res.status(504).json({ ok: false, pesan: 'Backend SITARA tidak menjawab: ' + e.message });
  }
};
