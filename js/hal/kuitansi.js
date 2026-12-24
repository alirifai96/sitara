/* SITARA — kuitansi.js: detail kuitansi (cetak ulang) + pembatalan dengan persetujuan (F19).
 * Kuitansi.buka(no) dipakai di Riwayat Kuitansi dan Perlu Tindakan. Tombol yang tampil ditentukan server
 * (boleh_ajukan / boleh_putus), jadi pencatat atau pengaju tidak pernah melihat tombol Setujui.
 */
var Kuitansi = (function () {
  function tglPendek(w) { return w ? tgl(w, true) : ''; }

  function blokKoreksi(k) {
    if (!k) return '';
    var penyetuju = k.setuju.map(function (s) { return esc(s.nama) + ' (' + esc(s.peran) + ')'; }).join(', ');
    if (k.status === 'menunggu') {
      return '<div class="kw-kr tunggu"><div class="kw-kr-j">' + ikon('jam', 'k') + ' Pembatalan sedang diajukan</div>' +
        '<p><b>' + esc(k.alasan_label) + '</b> · ' + esc(k.keterangan) + '</p>' +
        '<p class="sub">Diajukan ' + esc(k.pengaju) + ' · ' + tglPendek(k.waktu) + '</p>' +
        '<div class="kw-langkah">' + [0, 1].slice(0, k.butuh).map(function (i) { var s = k.setuju[i]; return '<span class="' + (s ? 'ok' : '') + '">' + (s ? ikon('centang', 'k') + ' ' + esc(s.nama) : (k.butuh === 2 ? (i === 0 ? 'Kabag / Bendahara' : (k.kurang || 'Penyetuju ke-2')) : 'Kabag atau Bendahara')) + '</span>'; }).join('') + '</div>' +
        '<p class="sub">' + (k.butuh === 2 ? 'Nominal di atas ambang: butuh Kabag Keuangan dan Bendahara. ' : '') + 'Kedaluwarsa dalam ' + k.sisa_hari + ' hari.</p></div>';
    }
    if (k.status === 'ditolak') return '<div class="kw-kr gagal"><div class="kw-kr-j">' + ikon('tutup', 'k') + ' Pengajuan pembatalan ditolak</div><p>' + esc(k.ditolak_oleh) + ': “' + esc(k.catatan) + '”</p><p class="sub">' + tglPendek(k.waktu_putus) + ' · kuitansi tetap sah</p></div>';
    if (k.status === 'disetujui') return '<div class="kw-kr abu"><div class="kw-kr-j">' + ikon('mundur', 'k') + ' Kuitansi dibatalkan</div><p><b>' + esc(k.alasan_label) + '</b> · ' + esc(k.keterangan) + '</p><p class="sub">Diajukan ' + esc(k.pengaju) + ' · disetujui ' + penyetuju + ' · ' + tglPendek(k.waktu_putus) + '</p></div>';
    var lbl = { kedaluwarsa: 'Pengajuan pembatalan kedaluwarsa (lewat 7 hari)', ditarik: 'Pengajuan pembatalan ditarik pengaju' }[k.status] || k.status;
    return '<div class="kw-kr abu"><p class="sub">' + esc(lbl) + ' · ' + esc(k.alasan_label) + '</p></div>';
  }
  function daftarDampak(d) {
    if (!d || !d.length) return '';
    return '<ul class="kw-dampak">' + d.map(function (x) { return '<li class="' + (x.ok ? '' : 'bahaya') + '">' + ikon(x.ok ? 'centang' : 'peringatan', 'k') + '<span>' + esc(x.teks) + '</span></li>'; }).join('') + '</ul>';
  }
  function isiDetail(d) {
    var hp = UI.hp();
    return '<div class="kw-atas"><div><div class="kw-total">' + rp(d.total) + '</div><div class="sub">' + esc(d.santri.map(function (s) { return s.nama; }).join(', ')) + '</div></div>' +
      (d.status === 'batal' ? '<span class="pil abu">Dibatalkan</span>' : d.koreksi && d.koreksi.status === 'menunggu' ? '<span class="pil tunggu">Menunggu batal</span>' : '<span class="pil ok">Sah</span>') + '</div>' +
      '<div class="kw-rinci' + (d.status === 'batal' ? ' coret' : '') + '">' + d.rincian.map(function (r) {
        return '<div class="kw-baris"><div><b>' + esc(r.jenis) + '</b>' + (r.periode ? '<div class="sub">' + esc(/^\d{4}-\d{2}/.test(r.periode) ? periodeTeks(r.periode) : r.periode) + '</div>' : '') + '</div><div class="nl">' + rp(r.nominal) + '</div></div>';
      }).join('') + '</div>' +
      '<div class="kw-meta' + (hp ? ' hp' : '') + '"><span>' + ikon('jam', 'k') + ' ' + tglPendek(d.waktu) + '</span><span>' + ikon('pengguna', 'k') + ' ' + esc(d.petugas) + '</span></div>' +
      blokKoreksi(d.koreksi) +
      (d.koreksi && d.koreksi.boleh_putus ? '<div class="kw-sub-j">Bila Anda setujui:</div>' + daftarDampak(d.dampak) : '') +
      (d.riwayat_koreksi && d.riwayat_koreksi.length ? '<details class="kw-lama"><summary>Pengajuan sebelumnya (' + d.riwayat_koreksi.length + ')</summary>' + d.riwayat_koreksi.map(blokKoreksi).join('') + '</details>' : '');
  }
  function kakiDetail(d) {
    var k = d.koreksi, b = '<button class="btn dua" data-kw="cetak">' + ikon('cetak', 'k') + ' Cetak ulang</button>';
    if (k && k.status === 'menunggu' && k.mine) b += '<button class="btn dua" data-kw="tarik">Tarik pengajuan</button>';
    if (k && k.boleh_putus) b += '<button class="btn dua" data-kw="tolak">Tolak</button><button class="btn bahaya-isi" data-kw="setujui">' + ikon('centang', 'k') + ' Setujui pembatalan</button>';
    else if (d.boleh_ajukan) b += '<button class="btn bahaya" data-kw="ajukan">' + ikon('mundur', 'k') + ' Ajukan pembatalan</button>';
    return b;
  }
  function selesai(r) { UI.toast(r.pesan, r.kedaluwarsa ? 'info' : r.tanpa_penyetuju ? 'tunggu' : 'ok'); Router.muatUlang(); }

  function formAjukan(d) {
    var pilih = Object.keys(d.alasan).map(function (k, i) { return '<label class="kr-pil"><input type="radio" name="alasan" value="' + esc(k) + '"' + (i === 0 ? ' checked' : '') + '><span>' + esc(d.alasan[k]) + '</span></label>'; }).join('');
    UI.modal({ judul: 'Ajukan pembatalan', sub: d.no + ' · ' + rp(d.total), ok: 'Kirim pengajuan',
      isi: '<div class="f"><label>Alasan</label><div class="kr-alasan">' + pilih + '</div></div>' +
        '<div class="f"><label for="krKet">Jelaskan singkat</label><textarea class="in" id="krKet" name="keterangan" rows="3" maxlength="300" placeholder="Contoh: tercatat untuk Ahmad, seharusnya adiknya Fatimah"></textarea></div>' +
        '<div class="bantu info">' + ikon('info', 'k') + '<span>' + (d.butuh_dua ? 'Nominal ' + rp(d.total) + ' mencapai ambang ' + rp(d.ambang) + ': perlu disetujui <b>Kabag Keuangan dan Bendahara</b>.' : 'Perlu disetujui <b>Kabag Keuangan atau Bendahara</b>. Anda tidak bisa menyetujui pengajuan sendiri.') + ' Kuitansi tetap sah sampai disetujui.</span></div>' +
        (d.dampak.length ? '<div class="kw-sub-j">Bila disetujui:</div>' + daftarDampak(d.dampak) : ''),
      saatOk: function (el) {
        var f = UI.form(el);
        if (String(f.keterangan || '').trim().length < 5) { UI.toast('Jelaskan singkat apa yang salah (minimal 5 huruf).', 'gagal'); $('#krKet', el).focus(); return false; }
        return T('koreksi.ajukan', { no: d.no, alasan: f.alasan, keterangan: f.keterangan }).then(selesai);
      } });
  }
  function formTolak(d) {
    UI.modal({ judul: 'Tolak pembatalan', sub: d.no + ' · ' + rp(d.total), ok: 'Tolak pengajuan',
      isi: '<div class="f"><label for="krCat">Alasan penolakan</label><textarea class="in" id="krCat" name="catatan" rows="3" maxlength="300" placeholder="Agar staf tahu apa yang perlu diperiksa"></textarea></div><div class="bantu">' + ikon('info', 'k') + '<span>Kuitansi tetap sah. Staf bisa mengajukan ulang setelah memperbaiki.</span></div>',
      saatOk: function (el) {
        var c = $('#krCat', el).value.trim();
        if (c.length < 3) { UI.toast('Tulis alasan penolakan.', 'gagal'); $('#krCat', el).focus(); return false; }
        return T('koreksi.putuskan', { id: d.koreksi.id, setuju: false, catatan: c }).then(selesai);
      } });
  }
  function setujui(d) {
    var dua = d.koreksi.butuh === 2 && !d.koreksi.setuju.length;
    UI.konfirmasi('Setujui pembatalan', dua
      ? 'Anda penyetuju pertama untuk <b>' + esc(d.no) + '</b> (' + rp(d.total) + '). Kuitansi baru dibatalkan setelah ' + (Sesi.is('KABAG') ? 'Bendahara' : 'Kabag Keuangan') + ' juga menyetujui.'
      : 'Kuitansi <b>' + esc(d.no) + '</b> sebesar <b>' + rp(d.total) + '</b> akan dibatalkan sekarang. Langkah ini tidak bisa diurungkan.', dua ? 'Setujui' : 'Ya, batalkan kuitansi', true).then(function (y) {
      if (y) T('koreksi.putuskan', { id: d.koreksi.id, setuju: true }).then(selesai).catch(UI.galat);
    });
  }

  function buka(no) {
    var m = UI.modal({ judul: 'Kuitansi ' + no, lebar: false, isi: '<div class="kw-sk">' + UI.sk(34, '45%') + UI.sk(14, '70%') + UI.sk(48) + UI.sk(48) + '</div>', kaki: '<button class="btn dua" data-tutup>Tutup</button>' });
    Q('kuitansi.detail', { no: no }, { paksa: true }).then(function (d) {
      if (!m.el.isConnected) return;
      $('.modal-isi', m.el).innerHTML = isiDetail(d);
      var kaki = $('.modal-kaki', m.el); kaki.innerHTML = kakiDetail(d); kaki.classList.add('kw-kaki');
      kaki.addEventListener('click', function (e) {
        var b = e.target.closest('[data-kw]'); if (!b) return;
        var a = b.dataset.kw;
        if (a === 'cetak') { Struk.pratinjau(d.kuitansi, d.status === 'batal' ? 'KUITANSI (DIBATALKAN)' : 'KUITANSI PEMBAYARAN'); return; }
        m.tutup();
        if (a === 'ajukan') formAjukan(d);
        else if (a === 'tolak') formTolak(d);
        else if (a === 'setujui') setujui(d);
        else if (a === 'tarik') UI.konfirmasi('Tarik pengajuan', 'Tarik pengajuan pembatalan <b>' + esc(d.no) + '</b>? Kuitansi tetap sah.', 'Tarik').then(function (y) { if (y) T('koreksi.tarik', { id: d.koreksi.id }).then(selesai).catch(UI.galat); });
      });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }

  /* Satu pendengar untuk semua tombol "Tinjau" (Perlu Tindakan, beranda). */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-kuitansi]'); if (!b) return;
    e.preventDefault(); buka(b.dataset.kuitansi);
  });
  return { buka: buka };
})();
