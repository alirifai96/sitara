/* SITARA — laporan.js (v1.9.0): halaman Laporan.
 * Kartu jenis laporan, preset periode, filter lengkap, kartu KPI, grafik per jenis, tabel,
 * matriks tunggakan per kelas, dan laporan bulanan pimpinan. Unduhan resmi ada di lap-ekspor.js.
 */
var LBL_KAS = { setoran_dompet: 'Setoran Dompet Wali (tagihan)', alih_dompet: 'Alih titipan Dompet Wali', setoran_staf: 'Setoran staf', setor_bank: 'Setor bank', pengeluaran: 'Pengeluaran', koreksi: 'Koreksi', koreksi_batal: 'Pengembalian (kuitansi batal)', dana_gaji: 'Dana gaji guru', pencairan_usaha: 'Pencairan usaha', setoran_titipan: 'Setoran titipan', bagi_hasil_usaha: 'Bagi hasil unit usaha', alih_titipan: 'Alih titipan ke bagi hasil', koreksi_opname: 'Koreksi opname' };
var LP_INFO = {
  bulanan: ['laporan', 'Ringkasan satu bulan untuk Pengasuh & Yayasan, siap cetak'],
  ringkasan: ['dashboard', 'Ditagih, diterima & tunggakan per bulan dan unit'],
  tunggakan_kelas: ['santri', 'Matriks santri × bulan dan persen lunas tiap kelas'],
  tunggakan: ['peringatan', 'Rincian tagihan yang belum lunas'],
  pembayaran: ['pembayaran', 'Kuitansi, titipan uang saku & setoran tabungan'],
  saldo: ['uangsaku', 'Saldo uang saku & tabungan tiap santri'],
  saldo_semua: ['bank', 'Total uang saku, tabungan, dompet guru & dompet wali'],
  penarikan: ['penarikan', 'Pengajuan dan pencairan tarik tunai'],
  bukukas: ['bukukas', 'Mutasi kas masuk dan keluar'],
  penjualan: ['usaha', 'Transaksi kantin, koperasi & laundry'],
  pembeli_total: ['uangsaku', 'Peringkat santri, guru & wali menurut nilai belanja'],
  pembeli_sering: ['jam', 'Peringkat santri, guru & wali menurut jumlah transaksi'],
  pencairan: ['pencairan', 'Bagi hasil dan pencairan dana unit usaha']
};
var jml = function (rows, k) { return rows.reduce(function (a, r) { return a + (Number(typeof k === 'function' ? k(r) : r[k]) || 0); }, 0); };
var unik = function (rows, k) { var m = {}; rows.forEach(function (r) { m[r[k]] = 1; }); return Object.keys(m).length; };
var kelompok = function (rows, kunci, nilai) { var m = {}; rows.forEach(function (r) { var k = typeof kunci === 'function' ? kunci(r) : r[kunci] || '-'; m[k] = (m[k] || 0) + (Number(typeof nilai === 'function' ? nilai(r) : r[nilai]) || 0); }); return Object.keys(m).map(function (k) { return { l: k, v: m[k] }; }).sort(function (a, b) { return b.v - a.v; }); };
/** Deret waktu per hari (rentang ≤ 62 hari) atau per bulan. */
function lpDeret(rows, waktu, nilai, dari, sampai) {
  var hari = (new Date(sampai) - new Date(dari)) / 864e5 <= 62, m = {};
  rows.forEach(function (r) { var w = String(r[waktu] || ''); var k = hari ? w.slice(0, 10) : w.slice(0, 7); if (k) m[k] = (m[k] || 0) + (Number(typeof nilai === 'function' ? nilai(r) : r[nilai]) || 0); });
  var out = [];
  if (hari) { for (var d = new Date(dari + 'T00:00:00'), e = new Date(sampai + 'T00:00:00'), i = 0; d <= e && i < 70; d.setDate(d.getDate() + 1), i++) { var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); out.push({ l: String(d.getDate()), v: m[k] || 0, k: k }); } }
  else Object.keys(m).sort().forEach(function (k) { out.push({ l: BULAN[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(2, 4), v: m[k], k: k }); });
  var jarak = out.length > 31 ? 3 : out.length > 14 && (window.innerWidth || 1024) < 760 ? 3 : 1;
  if (hari && jarak > 1) out.forEach(function (x, i) { if (i % jarak) x.l = ''; });
  return out;
}
function lpSatuan(d) { return (new Date(d.sampai) - new Date(d.dari)) / 864e5 <= 62 ? 'hari' : 'bulan'; }
var STAT_LP = { Sah: 'ok', Lunas: 'ok', 'Ada saldo': 'ok', Dicairkan: 'ok', 'Sudah dicairkan': 'ok', 'Terkirim ADAYA': 'ok', dicairkan: 'ok', disetujui: 'info', Dibatalkan: 'gagal', Ditolak: 'gagal', ditolak: 'gagal', 'Lewat tempo': 'gagal', Minus: 'gagal', 'Menunggak 3+ bulan': 'gagal', Menunggu: 'tunggu', menunggu: 'tunggu', 'Belum dicairkan': 'tunggu', 'Ada tunggakan': 'tunggu', 'Belum jatuh tempo': 'info', Kosong: 'abu', kedaluwarsa: 'abu', batal: 'abu' };

/* ---------- Definisi per jenis: kolom [judul, kunci|fn, angka?], filter, KPI, grafik ---------- */
var LAPORAN_KOLOM = {
  pembeli_total: [['Peringkat', function (r) { return r._rk || r.peringkat; }], ['Nama', 'nama'], ['Kategori', 'tipe'], ['NIS/NIP', 'nis'], ['Unit', 'unit'], ['Kelas / keterangan', 'kelas'], ['Transaksi', 'trx', 'jumlah'], ['Total belanja', 'total', 'jumlah'], ['Rata-rata', 'rata', 'jumlah'], ['Usaha favorit', 'usaha'], ['Kategori favorit', 'kategori'], ['Terakhir', function (r) { return tgl(r.terakhir, true); }]],
  ringkasan: [['Bulan', function (r) { return periodeTeks(r.bulan); }], ['Unit', 'unit'], ['Ditagih', 'ditagih', 'jumlah'], ['Diterima', 'diterima', 'jumlah'], ['Tunggakan', 'sisa', 'jumlah'], ['Pelunasan', 'persen', 'persen'], ['Kuitansi', 'kuitansi', 'jumlah']],
  tunggakan: [['NIS', 'nis'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Kamar', 'kamar'], ['Jenis', 'jenis'], ['Periode', function (r) { return r.periode ? periodeTeks(r.periode) : ''; }], ['Jatuh tempo', function (r) { return r.jatuh_tempo ? tgl(r.jatuh_tempo) : ''; }], ['Total', 'total', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Sisa', 'sisa', 'jumlah'], ['Status', 'status']],
  pembayaran: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Jenis', 'jenis'], ['Metode', 'metode'], ['Nominal', 'nominal', 'jumlah'], ['Petugas', 'petugas'], ['Status', 'status']],
  saldo_semua: [['Pemilik', 'pemilik'], ['Nama', 'nama'], ['Keterangan', 'ket'], ['Uang saku', 'saku', 'jumlah'], ['Tabungan', 'tabungan', 'jumlah'], ['Dompet guru', 'guru', 'jumlah'], ['Dompet wali', 'wali', 'jumlah'], ['Jumlah', 'jumlah', 'jumlah'], ['Status', 'status']],
  saldo: [['NIS', 'nis'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Kamar', 'kamar'], ['Uang saku', 'saku', 'jumlah'], ['Tabungan', 'tabungan', 'jumlah'], ['Ditahan', 'ditahan', 'jumlah'], ['Jumlah', 'jumlah', 'jumlah'], ['Status', 'status']],
  penarikan: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Nama', 'nama'], ['Unit', 'unit'], ['Dari', 'sumber'], ['Alasan', 'alasan'], ['Nominal', 'nominal', 'jumlah'], ['Dicairkan', function (r) { return r.dicairkan ? tgl(r.dicairkan) : ''; }], ['Status', function (r) { return (window.Tarik && Tarik.LBL[r.status] || [r.status])[0]; }]],
  bukukas: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Jenis', function (r) { return LBL_KAS[r.jenis] || r.jenis; }], ['Keterangan', 'keterangan'], ['Unit', 'unit'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah'], ['Saldo', 'saldo', 1], ['Oleh', 'oleh']],
  penjualan: [['Waktu', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Unit usaha', 'usaha'], ['Kasir', 'kasir'], ['Kategori', 'kategori'], ['Pembeli', 'nama'], ['Tipe', 'tipe'], ['Unit', 'unit'], ['Cara', 'cara'], ['Nominal', 'nominal', 'jumlah'], ['Pencairan', 'cair'], ['Status', 'status']],
  pencairan: [['Diajukan', function (r) { return tgl(r.waktu, true); }], ['No.', 'no'], ['Unit usaha', 'usaha'], ['Rentang', 'rentang'], ['Transaksi', 'trx', 'jumlah'], ['Penjualan', 'penjualan', 'jumlah'], ['Bagi hasil %', 'persen', 'persen'], ['Bagi hasil', 'bagi', 'jumlah'], ['Dibayar', 'dibayar', 'jumlah'], ['Penerima', 'penerima'], ['Status', 'status']]
};
LAPORAN_KOLOM.pembeli_sering = LAPORAN_KOLOM.pembeli_total;
var LP_FILTER = {
  pembeli_total: [['tipe', 'Kategori pembeli'], ['unit', 'Unit'], ['usaha', 'Usaha favorit']],
  ringkasan: [['unit', 'Unit']],
  tunggakan: [['unit', 'Unit'], ['kelas', 'Kelas'], ['kamar', 'Kamar'], ['kategori', 'Kategori'], ['jenis', 'Jenis tagihan'], ['status', 'Status']],
  pembayaran: [['unit', 'Unit'], ['kelas', 'Kelas'], ['jenis', 'Jenis'], ['metode', 'Metode'], ['petugas', 'Petugas'], ['status', 'Status']],
  saldo: [['unit', 'Unit'], ['kelas', 'Kelas'], ['kamar', 'Kamar'], ['kategori', 'Kategori'], ['status', 'Status']],
  saldo_semua: [['pemilik', 'Pemilik'], ['unit', 'Unit'], ['status', 'Status']],
  penarikan: [['unit', 'Unit'], ['sumber', 'Dari'], ['status', 'Status']],
  bukukas: [['jenis', 'Jenis'], ['unit', 'Unit'], ['oleh', 'Oleh']],
  penjualan: [['usaha', 'Unit usaha'], ['kasir', 'Kasir'], ['kategori', 'Kategori'], ['tipe', 'Tipe pembeli'], ['cara', 'Cara bayar'], ['cair', 'Pencairan'], ['status', 'Status']],
  pencairan: [['usaha', 'Unit usaha'], ['status', 'Status']],
  tunggakan_kelas: [['unit', 'Unit'], ['kelas', 'Kelas'], ['kamar', 'Kamar'], ['kategori', 'Kategori'], ['status', 'Status']]
};
var sah = function (r) { return r.status !== 'Dibatalkan'; };
var LP_KPI = {
  pembeli_total: function (R) {
    var t = function (k) { return R.filter(function (r) { return r.tipe === k; }); }, s = t('Santri'), g = t('Guru'), w = t('Wali santri'), top = R[0];
    return [['Pembeli aktif', R.length.toLocaleString('id-ID'), jml(R, 'trx').toLocaleString('id-ID') + ' transaksi · ' + rp(jml(R, 'total')), 'ok'],
      ['Santri', rp(jml(s, 'total')), s.length.toLocaleString('id-ID') + ' orang · ' + jml(s, 'trx').toLocaleString('id-ID') + ' trx', ''],
      ['Guru', rp(jml(g, 'total')), g.length.toLocaleString('id-ID') + ' orang · ' + jml(g, 'trx').toLocaleString('id-ID') + ' trx', ''],
      ['Wali santri', rp(jml(w, 'total')), w.length.toLocaleString('id-ID') + ' orang · ' + jml(w, 'trx').toLocaleString('id-ID') + ' trx', '']];
  },
  ringkasan: function (R) { var d = jml(R, 'ditagih'), t = jml(R, 'diterima'), s = jml(R, 'sisa'); return [['Ditagih', rp(d), unik(R, 'unit') + ' unit', ''], ['Diterima', rp(t), jml(R, 'kuitansi').toLocaleString('id-ID') + ' kuitansi', 'ok'], ['Tunggakan', rp(s), 'dari tagihan di rentang ini', s ? 'gagal' : 'ok'], ['Pelunasan', (d ? Math.round((d - s) / d * 100) : 0) + '%', 'bagian tagihan yang lunas', '']]; },
  tunggakan: function (R) { var lt = R.filter(function (r) { return r.status === 'Lewat tempo'; }); return [['Total tunggakan', rp(jml(R, 'sisa')), R.length.toLocaleString('id-ID') + ' tagihan', 'gagal'], ['Santri', unik(R, 'nis').toLocaleString('id-ID'), 'memiliki tunggakan', ''], ['Lewat jatuh tempo', rp(jml(lt, 'sisa')), lt.length + ' tagihan', 'gagal'], ['Rata-rata per santri', rp(unik(R, 'nis') ? Math.round(jml(R, 'sisa') / unik(R, 'nis')) : 0), '', '']]; },
  pembayaran: function (R) { var s = R.filter(sah), tn = s.filter(function (r) { return r.metode === 'Tunai'; }); return [['Total diterima', rp(jml(s, 'nominal')), s.length.toLocaleString('id-ID') + ' transaksi sah', 'ok'], ['Tunai', rp(jml(tn, 'nominal')), tn.length + ' transaksi', ''], ['Non-tunai / online', rp(jml(s, 'nominal') - jml(tn, 'nominal')), (s.length - tn.length) + ' transaksi', ''], ['Dibatalkan', (R.length - s.length).toLocaleString('id-ID'), rp(jml(R.filter(function (r) { return !sah(r); }), 'nominal')), R.length - s.length ? 'gagal' : '']]; },
  saldo_semua: function (R) { var n = function (k) { return R.filter(function (r) { return r[k]; }).length.toLocaleString('id-ID'); }; return [['Uang saku santri', rp(jml(R, 'saku')), n('saku') + ' santri', ''], ['Tabungan santri', rp(jml(R, 'tabungan')), n('tabungan') + ' santri', 'ok'], ['Dompet guru', rp(jml(R, 'guru')), n('guru') + ' guru', ''], ['Dompet wali', rp(jml(R, 'wali')), n('wali') + ' wali', '']]; },
  saldo: function (R) { var mn = R.filter(function (r) { return r.saku < 0; }); return [['Uang saku', rp(jml(R, 'saku')), R.length.toLocaleString('id-ID') + ' santri', ''], ['Tabungan', rp(jml(R, 'tabungan')), '', 'ok'], ['Ditahan', rp(jml(R, 'ditahan')), 'menunggu pencairan', ''], ['Saldo minus', mn.length.toLocaleString('id-ID') + ' santri', rp(jml(mn, 'saku')), mn.length ? 'gagal' : 'ok']]; },
  penarikan: function (R) { var c = R.filter(function (r) { return r.status === 'dicairkan'; }), m = R.filter(function (r) { return r.status === 'menunggu' || r.status === 'disetujui'; }); return [['Dicairkan', rp(jml(c, 'nominal')), c.length + ' pengajuan', 'ok'], ['Dalam proses', m.length.toLocaleString('id-ID'), rp(jml(m, 'nominal')), m.length ? 'tunggu' : ''], ['Semua pengajuan', R.length.toLocaleString('id-ID'), rp(jml(R, 'nominal')), ''], ['Santri', unik(R, 'nama').toLocaleString('id-ID'), 'mengajukan', '']]; },
  bukukas: function (R) { var ak = R.slice().sort(function (a, b) { return String(b.waktu).localeCompare(String(a.waktu)); })[0]; var m = jml(R, 'masuk'), k = jml(R, 'keluar'); return [['Kas masuk', rp(m), R.filter(function (r) { return r.masuk; }).length + ' transaksi', 'ok'], ['Kas keluar', rp(k), R.filter(function (r) { return r.keluar; }).length + ' transaksi', 'gagal'], ['Selisih', (m - k < 0 ? '−' : '') + rp(Math.abs(m - k)), 'masuk − keluar', m - k < 0 ? 'gagal' : 'ok'], ['Saldo terakhir', rp(ak ? ak.saldo : 0), ak ? tgl(ak.waktu, true) : '', '']]; },
  penjualan: function (R) { var s = R.filter(sah), g = s.filter(function (r) { return r.tipe === 'Guru'; }), bc = s.filter(function (r) { return r.cair === 'Belum dicairkan'; }); return [['Penjualan', rp(jml(s, 'nominal')), s.length.toLocaleString('id-ID') + ' transaksi', 'ok'], ['Rata-rata', rp(s.length ? Math.round(jml(s, 'nominal') / s.length) : 0), 'per transaksi', ''], ['Belanja guru', rp(jml(g, 'nominal')), g.length + ' transaksi', ''], ['Belum dicairkan', rp(jml(bc, 'nominal')), (R.length - s.length) + ' transaksi dibatalkan', bc.length ? 'tunggu' : '']]; },
  pencairan: function (R) { var c = R.filter(function (r) { return r.status === 'Dicairkan'; }), m = R.filter(function (r) { return r.status === 'Menunggu'; }); return [['Penjualan dicairkan', rp(jml(c, 'penjualan')), c.length + ' pencairan', ''], ['Bagi hasil Kopontren', rp(jml(c, 'bagi')), '', 'ok'], ['Dibayar ke unit', rp(jml(c, 'dibayar')), '', ''], ['Menunggu', m.length.toLocaleString('id-ID'), rp(jml(m, 'dibayar')), m.length ? 'tunggu' : '']]; }
};
LP_FILTER.pembeli_sering = LP_FILTER.pembeli_total; LP_KPI.pembeli_sering = LP_KPI.pembeli_total;
var LP_GRAFIK = {
  pembeli_total: function (R, d) {
    var sering = d.jenis === 'pembeli_sering', k = sering ? 'trx' : 'total', warna = { Santri: '#1B4332', Guru: '#2563EB', 'Wali santri': '#B45309' };
    var top = R.slice().sort(function (a, b) { return b[k] - a[k]; }).slice(0, 10).map(function (r) { return { l: r.nama.split(' ').slice(0, 2).join(' ') + ' (' + r.tipe.charAt(0) + ')', v: r[k], w: warna[r.tipe] }; });
    var per = ['Santri', 'Guru', 'Wali santri'].map(function (t) { return { l: t, v: jml(R.filter(function (r) { return r.tipe === t; }), k), w: warna[t] }; });
    return [['10 teratas · ' + (sering ? 'jumlah transaksi' : 'nilai belanja'), Grafik.batangH(top, sering ? { angka: true, satuan: ' trx' } : undefined)], [(sering ? 'Transaksi' : 'Belanja') + ' per kategori pembeli', Grafik.batangH(per, sering ? { angka: true, satuan: ' trx' } : undefined)]];
  },
  ringkasan: function (R) {
    var per = {}; R.forEach(function (r) { per[r.bulan] = per[r.bulan] || { l: BULAN[Number(r.bulan.slice(5, 7)) - 1] + ' ' + r.bulan.slice(2, 4), a: 0, b: 0 }; per[r.bulan].a += r.ditagih; per[r.bulan].b += r.diterima; });
    var data = Object.keys(per).sort().map(function (k) { return per[k]; });
    return [['Ditagih vs diterima per bulan', '<div class="lp-legenda"><span><i style="background:#CBD5E1"></i>Ditagih</span><span><i style="background:#1B4332"></i>Diterima</span></div>' + Grafik.batang(data, { seri: [{ k: 'a', w: '#CBD5E1', l: 'Ditagih' }, { k: 'b', w: '#1B4332', l: 'Diterima' }] })], ['Tunggakan per unit', Grafik.batangH(kelompok(R, 'unit', 'sisa').slice(0, 7))]];
  },
  tunggakan: function (R) { return [['Tunggakan per kelas (8 terbesar)', Grafik.batangH(kelompok(R, function (r) { return r.unit + ' · ' + (r.kelas || '-'); }, 'sisa').slice(0, 8))], ['Per jenis tagihan', Grafik.batangH(kelompok(R, 'jenis', 'sisa').slice(0, 6))]]; },
  pembayaran: function (R, d) { var s = R.filter(sah); return [['Penerimaan per ' + lpSatuan(d), Grafik.batang(lpDeret(s, 'waktu', 'nominal', d.dari, d.sampai).map(function (x) { return { l: x.l, v: x.v }; }))], ['Per jenis', Grafik.batangH(kelompok(s, 'jenis', 'nominal').slice(0, 6))]]; },
  saldo_semua: function (R) { return [['Total semua saldo: ' + rp(jml(R, 'jumlah')), Grafik.batangH([{ l: 'Uang saku santri', v: Math.max(0, jml(R, 'saku')), w: '#1B4332' }, { l: 'Tabungan santri', v: jml(R, 'tabungan'), w: '#D4A017' }, { l: 'Dompet guru', v: jml(R, 'guru'), w: '#2563EB' }, { l: 'Dompet wali', v: jml(R, 'wali'), w: '#B45309' }])], ['Saldo santri per unit', Grafik.batangH(kelompok(R.filter(function (r) { return r.pemilik === 'Santri'; }), 'unit', 'jumlah').slice(0, 7))]]; },
  saldo: function (R) { return [['Saldo per unit', Grafik.batangH(kelompok(R, 'unit', 'jumlah').slice(0, 7))], ['Uang saku vs tabungan', Grafik.batangH([{ l: 'Uang saku', v: Math.max(0, jml(R, 'saku')), w: '#1B4332' }, { l: 'Tabungan', v: jml(R, 'tabungan'), w: '#D4A017' }, { l: 'Ditahan', v: jml(R, 'ditahan'), w: '#94A3B8' }])]]; },
  penarikan: function (R, d) { return [['Pengajuan per ' + lpSatuan(d), Grafik.batang(lpDeret(R, 'waktu', 'nominal', d.dari, d.sampai))], ['Menurut sumber', Grafik.batangH(kelompok(R, 'sumber', 'nominal').slice(0, 5))]]; },
  bukukas: function (R, d) { var m = lpDeret(R, 'waktu', 'masuk', d.dari, d.sampai), k = lpDeret(R, 'waktu', 'keluar', d.dari, d.sampai); return [['Kas masuk & keluar', '<div class="lp-legenda"><span><i style="background:#1B4332"></i>Masuk</span><span><i style="background:#F87171"></i>Keluar</span></div>' + Grafik.batang(m.map(function (x, i) { return { l: x.l, a: x.v, b: (k[i] || {}).v || 0 }; }), { seri: [{ k: 'a', w: '#1B4332', l: 'Masuk' }, { k: 'b', w: '#F87171', l: 'Keluar' }] })], ['Per jenis (masuk + keluar)', Grafik.batangH(kelompok(R, function (r) { return LBL_KAS[r.jenis] || r.jenis; }, function (r) { return r.masuk + r.keluar; }).slice(0, 7))]]; },
  penjualan: function (R, d) { var s = R.filter(sah); return [['Penjualan per ' + lpSatuan(d), Grafik.garis(lpDeret(s, 'waktu', 'nominal', d.dari, d.sampai))], ['Per unit usaha', Grafik.batangH(kelompok(s, 'usaha', 'nominal').slice(0, 6))], ['Per kategori', Grafik.batangH(kelompok(s, 'kategori', 'nominal').slice(0, 6))], ['Per kasir', Grafik.batangH(kelompok(s, 'kasir', 'nominal').slice(0, 6))]]; },
  pencairan: function (R) { var c = R.filter(function (r) { return r.status === 'Dicairkan'; }); return [['Bagi hasil per unit usaha', Grafik.batangH(kelompok(c, 'usaha', 'bagi').slice(0, 6))], ['Dibayar ke unit usaha', Grafik.batangH(kelompok(c, 'usaha', 'dibayar').slice(0, 6))]]; }
};

LP_GRAFIK.pembeli_sering = LP_GRAFIK.pembeli_total;

/* ---------- Preset periode ---------- */
function lpPreset(k) {
  var n = new Date(), f = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, h = f(n);
  if (k === 'hari') return [h, h];
  if (k === 'minggu') { var a = new Date(n); a.setDate(n.getDate() - ((n.getDay() + 6) % 7)); return [f(a), h]; }
  if (k === 'bulan') return [h.slice(0, 8) + '01', h];
  if (k === 'lalu') { var l = new Date(n.getFullYear(), n.getMonth() - 1, 1), e = new Date(n.getFullYear(), n.getMonth(), 0); return [f(l), f(e)]; }
  if (k === 'tiga') { var t = new Date(n.getFullYear(), n.getMonth() - 2, 1); return [f(t), h]; }
  if (k === 'tahun') return [h.slice(0, 5) + '01-01', h];
  return null;
}
var LP_PRESET = [['hari', 'Hari ini'], ['minggu', 'Minggu ini'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['tiga', '3 bulan'], ['tahun', 'Tahun ini'], ['pilih', 'Pilih tanggal']];

Router.daftar('laporan', {
  judul: 'Laporan',
  muat: function (q) { var p0 = lpPreset('bulan'), j = q && q.jenis; if (j === 'bulanan' || j === 'tunggakan_kelas') return []; return [['laporan.data', { jenis: j || undefined, dari: p0[0], sampai: p0[1] }]]; },   // v2.0.22: kunci sama dengan render
  render: function (ctx) {
    var st = ctx.st, hari = hariIni();
    if (ctx.q && ctx.q.jenis && ctx.q.jenis !== st.jenis) { st.jenis = ctx.q.jenis; st.f = {}; }      // tautan langsung, mis. #/laporan?jenis=saldo_semua
    st.preset = st.preset || 'bulan'; st.f = st.f || {};
    if (!st.dari) { var p0 = lpPreset(st.preset) || lpPreset('bulan'); st.dari = p0[0]; st.sampai = p0[1]; }
    var minta = { jenis: st.jenis, dari: st.dari, sampai: st.sampai };
    if (st.jenis === 'bulanan') minta.bulan = st.bulan || hari.slice(0, 7);
    if (st.jenis === 'tunggakan_kelas') { minta.bln_dari = st.bln_dari; minta.bln_sampai = st.bln_sampai; minta.id_jenis = st.id_jenis || ''; }
    return Q('laporan.data', minta).then(function (d) {
      if (ctx.basi()) return;
      st.jenis = d.jenis;
      var judul = (d.daftar.filter(function (x) { return x.id === d.jenis; })[0] || {}).label || 'Laporan';
      var grup = {}; d.daftar.forEach(function (x) { (grup[x.grup || 'Lainnya'] = grup[x.grup || 'Lainnya'] || []).push(x); });
      ctx.el.innerHTML = '<div class="kepala lp-kepala"><div><h1>Laporan</h1><p>Pilih jenis laporan, atur periode dan saringan, lalu unduh sebagai PDF resmi atau Excel.</p></div><div class="aksi"><button class="btn dua" id="lpXls">' + ikon('unduh', 'k') + ' Excel</button><button class="btn" id="lpPdf">' + ikon('cetak', 'k') + ' PDF</button></div></div>' +
        '<div class="lp-pilih">' + Object.keys(grup).map(function (g) { return '<div class="lp-grup"><small>' + esc(g) + '</small><div class="lp-kartu-jenis">' + grup[g].map(function (x) { var inf = LP_INFO[x.id] || ['laporan', '']; return '<button class="lpj' + (x.id === d.jenis ? ' aktif' : '') + '" data-j="' + x.id + '" aria-pressed="' + (x.id === d.jenis) + '"><span class="lpj-ik">' + ikon(inf[0]) + '</span><span class="lpj-t"><b>' + esc(x.label) + '</b><small>' + esc(inf[1]) + '</small></span></button>'; }).join('') + '</div></div>'; }).join('') + '</div>' +
        '<div id="lpIsi"></div>';
      var isi = $('#lpIsi', ctx.el), ekspor = { xls: null, pdf: null };
      if (d.jenis === 'bulanan') LapBulanan.gambar(isi, d, st, ekspor);
      else if (d.jenis === 'tunggakan_kelas') LapMatriks.gambar(isi, d, st, ekspor, judul);
      else lpTabelBiasa(isi, d, st, ekspor, judul);
      $('#lpXls', ctx.el).addEventListener('click', function () { if (ekspor.xls) ekspor.xls(); });
      $('#lpPdf', ctx.el).addEventListener('click', function () { if (ekspor.pdf) ekspor.pdf(); });
      $('.lp-pilih', ctx.el).addEventListener('click', function (e) { var c = e.target.closest('[data-j]'); if (c && c.dataset.j !== st.jenis) { st.jenis = c.dataset.j; st.f = {}; Router.tampilkan({ diam: true }); } });
      var aktifJ = $('.lpj.aktif', ctx.el); if (aktifJ && aktifJ.scrollIntoView && UI.hp()) aktifJ.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }
});

/* ---------- Bar periode + saringan (dipakai beberapa jenis) ---------- */
function lpBarPeriode(d, st) {
  return '<div class="lp-periode"><div class="lp-preset" role="tablist">' + LP_PRESET.map(function (p) { return '<button role="tab" data-pr="' + p[0] + '" class="' + (st.preset === p[0] ? 'aktif' : '') + '">' + p[1] + '</button>'; }).join('') + '</div>' +
    '<div class="lp-tgl2' + (st.preset === 'pilih' ? '' : ' redup') + '"><label><span>Dari</span><input class="in" type="date" id="lpDari" value="' + esc(d.dari) + '"></label><span class="lp-sd">s.d.</span><label><span>Sampai</span><input class="in" type="date" id="lpSampai" value="' + esc(d.sampai) + '"></label></div></div>';
}
function lpPasangPeriode(el, st) {
  el.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pr]'); if (!b) return;
    st.preset = b.dataset.pr;
    if (st.preset === 'pilih') { $$('[data-pr]', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('.lp-tgl2', el).classList.remove('redup'); $('#lpDari', el).focus(); return; }
    var p = lpPreset(st.preset); st.dari = p[0]; st.sampai = p[1]; Router.tampilkan({ diam: true });
  });
  ['#lpDari', '#lpSampai'].forEach(function (id) { var i = $(id, el); if (i) i.addEventListener('change', function () { st.preset = 'pilih'; st.dari = $('#lpDari', el).value; st.sampai = $('#lpSampai', el).value; if (st.dari && st.sampai) Router.tampilkan({ diam: true }); }); });
}
function lpSaringan(rows, daftar, st) {
  return daftar.map(function (f) {
    var m = {}; rows.forEach(function (r) { if (r[f[0]] !== '' && r[f[0]] != null) m[r[f[0]]] = 1; });
    var v = Object.keys(m).sort(function (a, b) { return a.localeCompare(b, 'id', { numeric: true }); }); if (v.length < 2 && !st.f[f[0]]) return '';
    return '<label class="lp-f"><span>' + esc(f[1]) + '</span><select class="in" data-f="' + f[0] + '">' + UI.pilihan(v.map(function (x) { return { v: x, l: (f[0] === 'jenis' && LBL_KAS[x]) || (window.Tarik && Tarik.LBL[x] ? Tarik.LBL[x][0] : x) }; }), st.f[f[0]] || '', 'Semua') + '</select></label>';
  }).join('');
}
function lpKpi(k) { return '<div class="lp-kpi">' + k.map(function (x) { return '<div class="lpk ' + (x[3] || '') + '"><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b>' + (x[2] ? '<span>' + esc(x[2]) + '</span>' : '') + '</div>'; }).join('') + '</div>'; }
function lpMetaSaring(st, daftar) { return daftar.filter(function (f) { return st.f[f[0]]; }).map(function (f) { return [f[1], (f[0] === 'jenis' && LBL_KAS[st.f[f[0]]]) || st.f[f[0]]]; }); }

/* ---------- Jenis tabel biasa ---------- */
function lpTabelBiasa(el, d, st, ekspor, judul) {
  var kol = LAPORAN_KOLOM[d.jenis], rows = d.rows, daftarF = LP_FILTER[d.jenis] || [], pakaiTgl = ['tunggakan', 'saldo', 'saldo_semua'].indexOf(d.jenis) < 0;
  var nilai = function (r, k) { return typeof k[1] === 'function' ? k[1](r) : r[k[1]]; };
  el.innerHTML = '<div class="kartu lp-panel">' + (pakaiTgl ? lpBarPeriode(d, st) : '<div class="lp-periode"><span class="pil info">' + ikon('jam', 'k') + ' Keadaan per ' + tgl(hariIni()) + '</span></div>') +
      '<div class="lp-saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="lpCari" placeholder="Cari nama, nomor, keterangan…"></div>' + lpSaringan(rows, daftarF, st) + '<button class="btn dua kecil" id="lpReset"' + (Object.keys(st.f).some(function (k) { return st.f[k]; }) ? '' : ' hidden') + '>' + ikon('tutup', 'k') + ' Hapus saringan</button></div></div>' +
    '<div id="lpKpi"></div><div class="lp-grafik2" id="lpGrafik"></div>' +
    '<div class="kartu"><div class="kartu-kepala"><h3>' + esc(judul) + '</h3><div class="kanan"><span class="pil garis" id="lpJml"></span></div></div><div id="lpTbl"></div></div>';
  var t = new Tabel({ el: $('#lpTbl', el), per: 25, cari: Object.keys(rows[0] || {}), kosong: 'Tidak ada data pada periode atau saringan ini',
    kartu: function (r) { var j = kol.filter(function (k) { return k[2] === 'jumlah' && k[1] !== 'kuitansi' && k[1] !== 'trx'; }); var jn = kol.filter(function (k) { return !k[2]; }); var ut = jn.filter(function (k) { return k[0] === 'Nama' || k[0] === 'Pembeli'; })[0] || jn.filter(function (k) { return k[0] === 'Unit usaha'; })[0] || jn[0];
      return UI.itemHp({ judul: String(nilai(r, ut) || ''), sub: jn.filter(function (k) { return k !== ut && k[0] !== 'Status'; }).slice(0, 3).map(function (k) { return nilai(r, k); }).filter(Boolean).join(' · '), kanan: j.length ? rp(nilai(r, j[j.length > 2 ? 2 : 0]) || 0) : '', pil: r.status ? '<span class="pil ' + (STAT_LP[r.status] || 'abu') + '">' + esc((window.Tarik && Tarik.LBL[r.status] || [r.status])[0]) + '</span>' : '' }); },
    kolom: kol.map(function (k) { return { judul: k[0], n: !!k[2], urut: typeof k[1] === 'string' ? k[1] : null, isi: function (r) { var v = nilai(r, k); if (k[0] === 'Status' || k[0] === 'Pencairan') return '<span class="pil ' + (STAT_LP[r[k[1]] || v] || 'abu') + '">' + esc(v == null ? '' : v) + '</span>'; return k[2] === 'persen' ? (v || 0) + '%' : k[2] && k[1] !== 'kuitansi' && k[1] !== 'trx' ? rp(v || 0) : esc(v == null ? '' : v); } }; }) });
  if (/^pembeli_/.test(d.jenis)) { var s0 = t.saringan; t.saringan = function () { var r = s0.apply(t, arguments); r.forEach(function (x, i) { x._rk = i + 1; }); return r; }; }   // peringkat mengikuti saringan & urutan
  Object.keys(st.f).forEach(function (k) { if (st.f[k]) t.saring[k] = st.f[k]; });
  var segar = function () {
    var rs = t.saringan();
    $('#lpKpi', el).innerHTML = lpKpi(LP_KPI[d.jenis](rs));
    var g = LP_GRAFIK[d.jenis] ? LP_GRAFIK[d.jenis](rs, d) : [];
    $('#lpGrafik', el).innerHTML = g.map(function (x) { return '<div class="kartu lp-gk"><div class="kartu-kepala"><h3>' + esc(x[0]) + '</h3></div><div class="lp-gisi">' + (rs.length ? x[1] : UI.kosong('Belum ada data', '', 'laporan')) + '</div></div>'; }).join('');
    $('#lpGrafik', el).classList.toggle('empat', g.length > 2);
    $('#lpJml', el).textContent = rs.length.toLocaleString('id-ID') + ' baris';
    $('#lpReset', el).hidden = !Object.keys(st.f).some(function (k) { return st.f[k]; }) && !t.cari;
  };
  var g0 = t.gambar; t.gambar = function () { g0.call(t); segar(); };
  t.pasangCari($('#lpCari', el));
  $$('[data-f]', el).forEach(function (s) { s.addEventListener('change', function () { st.f[s.dataset.f] = s.value; t.saring[s.dataset.f] = s.value; t.hal = 1; t.tampil = 30; t.gambar(); }); });
  $('#lpReset', el).addEventListener('click', function () { st.f = {}; t.saring = {}; t.cari = ''; $('#lpCari', el).value = ''; $$('[data-f]', el).forEach(function (s) { s.value = ''; }); t.gambar(); });
  if (pakaiTgl) lpPasangPeriode(el, st);
  t.isi(rows);
  var periode = function () { return pakaiTgl ? tgl(d.dari) + ' s.d. ' + tgl(d.sampai) : 'Keadaan per ' + tgl(hariIni()); };
  var nama = function () { return 'laporan-' + d.jenis + '-' + (pakaiTgl ? d.dari + '_' + d.sampai : hariIni()); };
  ekspor.xls = function () { var m = lpMetaSaring(st, daftarF); Ekspor.xlsx(nama(), [{ kolom: kol, rows: t.saringan() }], { judul: judul, sub: 'Periode ' + periode() + m.map(function (x) { return ' · ' + x[0] + ' ' + x[1]; }).join(''), kop: d.kop }); };
  ekspor.pdf = function () { var rs = t.saringan(); Ekspor.pdf(judul, 'Periode ' + periode(), kol, rs, { kop: d.kop, meta: lpMetaSaring(st, daftarF).concat(t.cari ? [['Pencarian', t.cari]] : []), kpi: LP_KPI[d.jenis](rs).map(function (x) { return [x[0], x[1], x[2]]; }) }); };
}

/* ---------- Rekap tunggakan per kelas (matriks) ---------- */
var LapMatriks = {
  SIM: { L: ['✓', 'Lunas'], S: ['½', 'Sebagian'], B: ['✗', 'Belum'] },
  gambar: function (el, d, st, ekspor, judul) {
    var self = this, per = d.periode || [], rows = d.rows, daftarF = LP_FILTER.tunggakan_kelas;
    var blnTeks = function (b) { return BULAN[Number(b.slice(5, 7)) - 1] + ' ' + b.slice(2, 4); };
    el.innerHTML = '<div class="kartu lp-panel"><div class="lp-periode"><div class="lp-tgl2"><label><span>Dari bulan</span><input class="in" type="month" id="mxDari" value="' + esc(d.bln_dari) + '"></label><span class="lp-sd">s.d.</span><label><span>Sampai</span><input class="in" type="month" id="mxSampai" value="' + esc(d.bln_sampai) + '"></label></div>' +
        '<label class="lp-f lebar"><span>Jenis tagihan</span><select class="in" id="mxJenis">' + UI.pilihan(d.jenis_tagihan || [], d.id_jenis || '', 'Semua tagihan rutin') + '</select></label></div>' +
        '<div class="lp-saring"><div class="input-ik cari">' + ikon('cari') + '<input class="in" id="lpCari" placeholder="Cari nama atau NIS…"></div>' + lpSaringan(rows, daftarF, st) + '</div></div>' +
      '<div id="lpKpi"></div><div class="kartu mb"><div class="kartu-kepala"><h3>Rekap per kelas</h3><div class="kanan"><small style="color:var(--teks-2)">Klik kelas untuk menyaring</small></div></div><div class="mx-rekap" id="mxRekap"></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Santri × bulan</h3><div class="kanan mx-legenda"><span><i class="mx L">✓</i>Lunas</span><span><i class="mx S">½</i>Sebagian</span><span><i class="mx B">✗</i>Belum</span><span><i class="mx N">·</i>Tidak ada tagihan</span></div></div><div id="mxTbl"></div></div>';
    var cari = '', saring = function () { var q = cari.toLowerCase(); return rows.filter(function (r) { return (!q || (r.nama + ' ' + r.nis).toLowerCase().indexOf(q) > -1) && daftarF.every(function (f) { return !st.f[f[0]] || String(r[f[0]]) === String(st.f[f[0]]); }); }); };
    var rekap = function (rs) { var m = {}; rs.forEach(function (r) { var k = r.unit + ' · ' + r.kelas, x = m[k] = m[k] || { k: k, unit: r.unit, kelas: r.kelas, n: 0, lunas: 0, ditagih: 0, terbayar: 0, sisa: 0 }; x.n++; if (r.sisa <= 0) x.lunas++; x.ditagih += r.ditagih; x.terbayar += r.terbayar; x.sisa += r.sisa; }); return Object.keys(m).map(function (k) { var x = m[k]; x.persen = x.ditagih ? Math.round(x.terbayar / x.ditagih * 100) : 100; return x; }).sort(function (a, b) { return a.persen - b.persen || b.sisa - a.sisa; }); };
    var sel = function (c) { return c ? '<i class="mx ' + c.s + '" title="' + esc(self.SIM[c.s][1]) + (c.s !== 'L' ? ' · sisa ' + rp(c.t - c.b) : '') + ' · tagihan ' + rp(c.t) + '">' + self.SIM[c.s][0] + '</i>' : '<i class="mx N">·</i>'; };
    var segar = function () {
      var rs = saring(), rk = rekap(rs), dt = jml(rs, 'ditagih'), tb = jml(rs, 'terbayar');
      $('#lpKpi', el).innerHTML = lpKpi([['Santri', rs.length.toLocaleString('id-ID'), rk.length + ' kelas', ''], ['Lunas semua', rs.filter(function (r) { return r.sisa <= 0; }).length.toLocaleString('id-ID'), 'santri', 'ok'], ['Menunggak 3+ bulan', rs.filter(function (r) { return r.nunggak >= 3; }).length.toLocaleString('id-ID'), 'santri', 'gagal'], ['Total tunggakan', rp(jml(rs, 'sisa')), 'pelunasan ' + (dt ? Math.round(tb / dt * 100) : 0) + '%', jml(rs, 'sisa') ? 'gagal' : 'ok']]);
      $('#mxRekap', el).innerHTML = rk.length ? rk.map(function (x) { var w = x.persen >= 90 ? 'ok' : x.persen >= 60 ? 'tunggu' : 'gagal'; return '<button class="mxk' + (st.f.kelas === x.kelas && st.f.unit === x.unit ? ' aktif' : '') + '" data-kelas="' + esc(x.kelas) + '" data-unit="' + esc(x.unit) + '"><div class="mxk-a"><b>' + esc(x.kelas) + '</b><span class="pil garis">' + esc(x.unit) + '</span></div><div class="mxk-p"><b class="' + w + '">' + x.persen + '%</b><small>' + x.lunas + '/' + x.n + ' santri lunas</small></div><div class="mxk-bar"><i class="' + w + '" style="width:' + x.persen + '%"></i></div><small class="mxk-s">Sisa ' + rp(x.sisa) + '</small></button>'; }).join('') : UI.kosong('Tidak ada tagihan', 'Coba rentang bulan atau saringan lain.', 'santri');
      $('#mxTbl', el).innerHTML = rs.length ? '<div class="mx-gulir"><table class="t mx-t"><thead><tr><th class="mx-no">#</th><th class="mx-nama">Nama</th><th>Kelas</th>' + per.map(function (b) { return '<th class="mxc">' + blnTeks(b) + '</th>'; }).join('') + '<th class="n">Sisa</th></tr></thead><tbody>' +
        rs.map(function (r, i) { return '<tr><td class="mx-no">' + (i + 1) + '</td><td class="mx-nama"><b>' + esc(r.nama) + '</b><small>' + esc(r.nis || '') + (r.kamar ? ' · ' + esc(r.kamar) : '') + '</small></td><td>' + esc(r.unit + ' ' + r.kelas) + '</td>' + per.map(function (b) { return '<td class="mxc">' + sel(r.sel[b]) + '</td>'; }).join('') + '<td class="n ' + (r.sisa > 0 ? 'mx-sisa' : '') + '">' + (r.sisa > 0 ? rp(r.sisa) : '<span class="mx-lunas">Lunas</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada data', 'Coba rentang bulan atau saringan lain.', 'cari');
    };
    var muatUlang = function () { st.bln_dari = $('#mxDari', el).value; st.bln_sampai = $('#mxSampai', el).value; st.id_jenis = $('#mxJenis', el).value; Router.tampilkan({ diam: true }); };
    ['#mxDari', '#mxSampai', '#mxJenis'].forEach(function (s) { $(s, el).addEventListener('change', muatUlang); });
    $('#lpCari', el).addEventListener('input', debounce(function () { cari = $('#lpCari', el).value.trim(); segar(); }, 120));
    $$('[data-f]', el).forEach(function (s) { s.addEventListener('change', function () { st.f[s.dataset.f] = s.value; segar(); }); });
    $('#mxRekap', el).addEventListener('click', function (e) { var b = e.target.closest('[data-kelas]'); if (!b) return; var sama = st.f.kelas === b.dataset.kelas && st.f.unit === b.dataset.unit; st.f.kelas = sama ? '' : b.dataset.kelas; st.f.unit = sama ? '' : b.dataset.unit; var sk = $('[data-f=kelas]', el), su = $('[data-f=unit]', el); if (sk) sk.value = st.f.kelas; if (su) su.value = st.f.unit; segar(); });
    segar();
    var jenisNm = (d.jenis_tagihan || []).filter(function (j) { return j.v === d.id_jenis; })[0], sub = 'Tagihan ' + (jenisNm ? jenisNm.l : 'rutin') + ' · ' + periodeTeks(d.bln_dari) + ' s.d. ' + periodeTeks(d.bln_sampai);
    ekspor.xls = function () {
      var rs = saring(), kol = [['NIS', 'nis'], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Kamar', 'kamar']].concat(per.map(function (b) { return [blnTeks(b), function (r) { var c = r.sel[b]; return !c ? '-' : c.s === 'L' ? 'Lunas' : c.t - c.b; }]; })).concat([['Bulan menunggak', 'nunggak', 'jumlah'], ['Ditagih', 'ditagih', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Sisa', 'sisa', 'jumlah'], ['Pelunasan', 'persen', 'persen']]);
      Ekspor.xlsx('rekap-tunggakan-' + d.bln_dari + '_' + d.bln_sampai, [
        { judul: 'Rekap per kelas', kolom: [['Unit', 'unit'], ['Kelas', 'kelas'], ['Santri', 'n', 'jumlah'], ['Lunas', 'lunas', 'jumlah'], ['Ditagih', 'ditagih', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Sisa', 'sisa', 'jumlah'], ['Pelunasan', 'persen', 'persen']], rows: rekap(rs) },
        { judul: 'Santri × bulan (angka = sisa tunggakan bulan itu)', kolom: kol, rows: rs }], { judul: judul, sub: sub + lpMetaSaring(st, daftarF).map(function (x) { return ' · ' + x[0] + ' ' + x[1]; }).join(''), kop: d.kop });
    };
    ekspor.pdf = function () {
      var rs = saring(), rk = rekap(rs);
      var mx = '<h3>Santri × bulan</h3><div class="legenda"><span><span class="mx L">✓</span> Lunas</span><span><span class="mx S">½</span> Sebagian</span><span><span class="mx B">✗</span> Belum</span><span><span class="mx N">·</span> Tidak ada tagihan</span></div>' +
        Ekspor.tabelHtml([['No', function (r) { return rs.indexOf(r) + 1; }], ['Nama', 'nama'], ['NIS', 'nis']].concat(per.map(function (b) { return [blnTeks(b), function () { return ''; }, '', 'mxc', function (r) { var c = r.sel[b]; return c ? '<span class="mx ' + c.s + '">' + self.SIM[c.s][0] + '</span>' : '<span class="mx N">·</span>'; }]; })).concat([['Sisa', 'sisa', 'jumlah']]), rs, { grup: function (r) { return r.unit + ' · Kelas ' + r.kelas; } });
      Ekspor.dokumen({ judul: judul, sub: sub, kop: d.kop, orientasi: per.length > 6 ? 'landscape' : 'portrait', meta: lpMetaSaring(st, daftarF).concat([['Santri', rs.length.toLocaleString('id-ID')]]),
        isi: '<div class="kpi">' + [['Santri', rs.length.toLocaleString('id-ID')], ['Lunas semua', rs.filter(function (r) { return r.sisa <= 0; }).length.toLocaleString('id-ID')], ['Menunggak 3+ bulan', rs.filter(function (r) { return r.nunggak >= 3; }).length.toLocaleString('id-ID')], ['Total tunggakan', rp(jml(rs, 'sisa'))]].map(function (k) { return '<div><small>' + k[0] + '</small><b>' + k[1] + '</b></div>'; }).join('') + '</div>' +
          '<h3>Rekap per kelas</h3>' + Ekspor.tabelHtml([['Unit', 'unit'], ['Kelas', 'kelas'], ['Santri', 'n', 'jumlah'], ['Lunas', 'lunas', 'jumlah'], ['Ditagih', 'ditagih', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Sisa', 'sisa', 'jumlah'], ['Pelunasan', 'persen', 'persen']], rk) + mx });
    };
  }
};

/* ---------- Laporan bulanan pimpinan ---------- */
var LapBulanan = {
  naik: function (a, b) { if (!b) return a ? 'baru' : ''; var p = Math.round((a - b) / b * 100); return (p > 0 ? '▲ ' : p < 0 ? '▼ ' : '') + Math.abs(p) + '% dari bulan lalu'; },
  tabelKv: function (o, kunciL, nilaiL, urut) { var a = Object.keys(o).map(function (k) { return { k: k, v: typeof o[k] === 'object' ? o[k] : o[k] }; }); if (urut !== false) a.sort(function (x, y) { return (typeof y.v === 'number' ? y.v : 0) - (typeof x.v === 'number' ? x.v : 0); }); return a; },
  /** HTML laporan; cetak = true untuk dokumen PDF (tanpa kelas UI aplikasi). */
  html: function (L, cetak) {
    var pen = L.penerimaan, tb = L.tagihan, tk = L.tunggakan, kas = L.kas, sd = L.saldo, us = L.usaha;
    var persenTg = tb.ditagih ? Math.round(tb.terbayar / tb.ditagih * 100) : 0, bl = periodeTeks(L.bulan);
    var hr = []; var nh = Number(L.akhir.slice(8, 10)); for (var i = 1; i <= nh; i++) { var k = ('0' + i).slice(-2); hr.push({ l: i % (nh > 20 ? 3 : 1) === 1 || nh <= 20 ? String(i) : '', v: pen.harian[k] || 0 }); }
    var tbl = function (kol, rows, opsi) { return Ekspor.tabelHtml(kol, rows, opsi); };
    var kpi = [['Penerimaan tagihan', rp(pen.total), this.naik(pen.total, pen.lalu)], ['Pelunasan tagihan ' + BULAN[Number(L.bulan.slice(5, 7)) - 1], persenTg + '%', rp(tb.terbayar) + ' dari ' + rp(tb.ditagih)], ['Total tunggakan', rp(tk.total), tk.jumlah_santri + ' santri · ' + tk.tiga_bulan + ' santri 3+ bulan'], ['Saldo kas akhir', rp(kas.akhir), 'awal ' + rp(kas.awal)]];
    var unitRows = Object.keys(Object.assign({}, tb.perUnit, tk.perUnit, pen.perUnit)).sort().map(function (u) { var x = tb.perUnit[u] || { ditagih: 0, terbayar: 0 }; return { unit: u, ditagih: x.ditagih, terbayar: x.terbayar, persen: x.ditagih ? Math.round(x.terbayar / x.ditagih * 100) : 0, diterima: pen.perUnit[u] || 0, tunggakan: tk.perUnit[u] || 0 }; });
    var jenisKas = Object.keys(kas.perJenis).map(function (j) { var x = kas.perJenis[j]; return { jenis: LBL_KAS[j] || j, n: x.n, masuk: x.masuk, keluar: x.keluar }; }).sort(function (a, b) { return (b.masuk + b.keluar) - (a.masuk + a.keluar); });
    var usRows = Object.keys(us.perUsaha).map(function (k) { return { usaha: k, trx: us.perUsaha[k].trx, total: us.perUsaha[k].total }; }).sort(function (a, b) { return b.total - a.total; });
    var bag = function (judul, isi, lebar) { return cetak ? '<div class="bag"><h3>' + judul + '</h3>' + isi + '</div>' : '<section class="kartu lb-bag' + (lebar ? ' lebar' : '') + '"><div class="kartu-kepala"><h3>' + judul + '</h3></div><div class="lb-isi">' + isi + '</div></section>'; };
    var duaK = function (a, b) { return cetak ? '<div class="dua"><div>' + a + '</div><div>' + b + '</div></div>' : '<div class="lb-dua"><div>' + a + '</div><div>' + b + '</div></div>'; };
    var kv = function (rows) { return '<table class="lb-kv"><tbody>' + rows.map(function (r) { return '<tr' + (r[2] ? ' class="tebal"' : '') + '><td>' + esc(r[0]) + '</td><td class="n">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>'; };
    var h = (cetak ? '<div class="kpi">' + kpi.map(function (k) { return '<div><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b><em>' + esc(k[2]) + '</em></div>'; }).join('') + '</div>' :
      '<div class="lp-kpi lb-kpi">' + kpi.map(function (k, i) { return '<div class="lpk ' + ['ok', '', k[1] === 'Rp 0' ? 'ok' : 'gagal', ''][i] + '"><small>' + esc(k[0]) + '</small><b>' + esc(k[1]) + '</b><span>' + esc(k[2]) + '</span></div>'; }).join('') + '</div>');
    h += cetak ? '' : '<div class="lb-grid">';
    h += bag('1. Penerimaan tagihan', duaK('<div class="lb-sub">Per hari</div>' + Grafik.batang(hr, { tinggi: 180, lebar: 560 }), '<div class="lb-sub">Per jenis tagihan</div>' + (Object.keys(pen.perJenis).length ? Grafik.batangH(kelompok(Object.keys(pen.perJenis).map(function (k) { return { k: k, v: pen.perJenis[k] }; }), 'k', 'v').slice(0, 6)) : '<p class="cat">Belum ada penerimaan.</p>') +
      kv([['Jumlah kuitansi', pen.kuitansi.toLocaleString('id-ID')], ['Tunai', rp(pen.tunai)], ['Non-tunai / online', rp(pen.online)], ['Bulan lalu', rp(pen.lalu)], ['Total ' + bl, rp(pen.total), 1]])), true);
    h += bag('2. Tagihan & tunggakan per unit', tbl([['Unit', 'unit'], ['Ditagih ' + BULAN[Number(L.bulan.slice(5, 7)) - 1], 'ditagih', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Pelunasan', 'persen', 'persen'], ['Diterima bulan ini', 'diterima', 'jumlah'], ['Tunggakan s.d. akhir bulan', 'tunggakan', 'jumlah']], unitRows) +
      '<p class="cat">Tunggakan dihitung dari semua tagihan sampai ' + tgl(L.akhir) + '. ' + tk.jumlah_santri + ' santri masih menunggak; ' + tk.tiga_bulan + ' di antaranya 3 bulan atau lebih.</p>', true);
    h += bag('3. Sepuluh tunggakan terbesar', tk.terbesar.length ? tbl([['No', function (r) { return tk.terbesar.indexOf(r) + 1; }], ['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Bulan', 'bulan', 1], ['Sisa', 'sisa', 'jumlah']], tk.terbesar) : '<p class="cat">Tidak ada tunggakan.</p>');
    h += bag('4. Kas', kv([['Saldo awal ' + bl, rp(kas.awal)], ['Kas masuk', rp(kas.masuk)], ['Kas keluar', rp(kas.keluar)], ['Saldo akhir', rp(kas.akhir), 1]]) + (jenisKas.length ? tbl([['Jenis', 'jenis'], ['Transaksi', 'n', 'jumlah'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah']], jenisKas) : ''));
    h += bag('5. Uang saku & tabungan santri', kv([['Saldo uang saku (akhir bulan)', rp(sd.saku)], ['Saldo tabungan (akhir bulan)', rp(sd.tabungan)], ['Titipan masuk tunai', rp(sd.mutasi.topup_tunai)], ['Titipan masuk online', rp(sd.mutasi.topup_online)], ['Dibelanjakan di unit usaha', rp(sd.mutasi.belanja)], ['Tarik tunai uang saku', rp(sd.mutasi.tarik)], ['Santri aktif', sd.santri_aktif.toLocaleString('id-ID')]]));
    h += bag('6. Tarik tunai & gaji guru', kv([['Tarik tunai dicairkan', L.tarik.n + ' pengajuan · ' + rp(L.tarik.total)], ['Gaji guru disetujui', L.gaji.n + ' daftar · ' + L.gaji.guru + ' guru · ' + rp(L.gaji.total)]]));
    h += bag('7. Unit usaha', duaK(kv([['Penjualan ' + bl, rp(us.total), 1], ['Transaksi', us.trx.toLocaleString('id-ID')], ['Dibanding bulan lalu', this.naik(us.total, us.lalu) || '-'], ['Belanja santri', rp(us.santri)], ['Belanja guru', rp(us.guru)], ['Bagi hasil Kopontren (dicairkan)', rp(us.pencairan.bagi)], ['Dibayar ke unit usaha', rp(us.pencairan.dibayar)]]),
      usRows.length ? tbl([['Unit usaha', 'usaha'], ['Transaksi', 'trx', 'jumlah'], ['Penjualan', 'total', 'jumlah']], usRows) : '<p class="cat">Belum ada penjualan.</p>'), true);
    h += cetak ? '' : '</div>';
    if (L.berjalan) h = (cetak ? '<p class="cat"><b>Catatan:</b> bulan ' + bl + ' masih berjalan; angka dapat berubah.</p>' : '<div class="alert info mb">' + ikon('info') + '<div>Bulan ' + bl + ' masih berjalan. Angka akan berubah sampai akhir bulan.</div></div>') + h;
    return h;
  },
  gambar: function (el, d, st, ekspor) {
    var L = d.lap, self = this;
    el.innerHTML = '<div class="kartu lp-panel"><div class="lp-periode lb-periode"><button class="btn dua kecil" data-geser="-1" aria-label="Bulan sebelumnya">' + ikon('kiri', 'k') + '</button><label class="lp-f"><span>Bulan</span><input class="in" type="month" id="lbBulan" value="' + esc(L.bulan) + '" max="' + hariIni().slice(0, 7) + '"></label><button class="btn dua kecil" data-geser="1" aria-label="Bulan berikutnya"' + (L.berjalan ? ' disabled' : '') + '>' + ikon('kanan', 'k') + '</button>' +
      '<div class="lb-judul"><b>Laporan Bulanan ' + esc(periodeTeks(L.bulan)) + '</b><small>' + esc((d.kop || {}).nama || '') + '</small></div></div></div>' + this.html(L, false);
    var ganti = function (b) { st.bulan = b; Router.tampilkan({ diam: true }); };
    $('#lbBulan', el).addEventListener('change', function () { if (this.value) ganti(this.value); });
    $$('[data-geser]', el).forEach(function (b) { b.addEventListener('click', function () { var x = L.bulan, n = Number(b.dataset.geser), y = Number(x.slice(0, 4)), m = Number(x.slice(5, 7)) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; ganti(y + '-' + ('0' + (m + 1)).slice(-2)); }); });
    var akhirTgl = new Date(L.akhir + 'T00:00:00') < new Date() ? new Date(L.akhir + 'T00:00:00') : new Date();
    ekspor.pdf = function () { Ekspor.dokumen({ judul: 'Laporan Keuangan Bulanan', sub: 'Bulan ' + periodeTeks(L.bulan), kop: d.kop, isi: self.html(L, true), tanggalTtd: akhirTgl.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) }); };
    ekspor.xls = function () {
      var pen = L.penerimaan, tb = L.tagihan, tk = L.tunggakan, kas = L.kas, sd = L.saldo, us = L.usaha, n = function (k, v) { return { k: k, v: v }; };
      var unitRows = Object.keys(Object.assign({}, tb.perUnit, tk.perUnit, pen.perUnit)).sort().map(function (u) { var x = tb.perUnit[u] || { ditagih: 0, terbayar: 0 }; return { unit: u, ditagih: x.ditagih, terbayar: x.terbayar, persen: x.ditagih ? Math.round(x.terbayar / x.ditagih * 100) : 0, diterima: pen.perUnit[u] || 0, tunggakan: tk.perUnit[u] || 0 }; });
      var kvK = [['Uraian', 'k'], ['Nilai', 'v']];
      Ekspor.xlsx('laporan-bulanan-' + L.bulan, [
        { judul: 'Ringkasan', kolom: kvK, jumlah: false, rows: [n('Penerimaan tagihan', pen.total), n('Penerimaan bulan lalu', pen.lalu), n('Jumlah kuitansi', pen.kuitansi), n('Tagihan bulan ini (ditagih)', tb.ditagih), n('Tagihan bulan ini (terbayar)', tb.terbayar), n('Total tunggakan s.d. akhir bulan', tk.total), n('Santri menunggak', tk.jumlah_santri), n('Santri menunggak 3+ bulan', tk.tiga_bulan), n('Saldo kas awal', kas.awal), n('Kas masuk', kas.masuk), n('Kas keluar', kas.keluar), n('Saldo kas akhir', kas.akhir), n('Saldo uang saku santri', sd.saku), n('Saldo tabungan santri', sd.tabungan), n('Penjualan unit usaha', us.total), n('Transaksi unit usaha', us.trx), n('Bagi hasil dicairkan', us.pencairan.bagi), n('Tarik tunai dicairkan', L.tarik.total), n('Gaji guru disetujui', L.gaji.total)] },
        { judul: 'Per unit', kolom: [['Unit', 'unit'], ['Ditagih', 'ditagih', 'jumlah'], ['Terbayar', 'terbayar', 'jumlah'], ['Pelunasan', 'persen', 'persen'], ['Diterima bulan ini', 'diterima', 'jumlah'], ['Tunggakan', 'tunggakan', 'jumlah']], rows: unitRows },
        { judul: 'Penerimaan per jenis tagihan', kolom: kvK.concat([]).map(function (k, i) { return i ? ['Nominal', 'v', 'jumlah'] : ['Jenis', 'k']; }), rows: Object.keys(pen.perJenis).map(function (k) { return n(k, pen.perJenis[k]); }) },
        { judul: 'Sepuluh tunggakan terbesar', kolom: [['Nama', 'nama'], ['Unit', 'unit'], ['Kelas', 'kelas'], ['Bulan', 'bulan', 1], ['Sisa', 'sisa', 'jumlah']], rows: tk.terbesar },
        { judul: 'Kas per jenis', kolom: [['Jenis', 'jenis'], ['Transaksi', 'n', 'jumlah'], ['Masuk', 'masuk', 'jumlah'], ['Keluar', 'keluar', 'jumlah']], rows: Object.keys(kas.perJenis).map(function (j) { var x = kas.perJenis[j]; return { jenis: LBL_KAS[j] || j, n: x.n, masuk: x.masuk, keluar: x.keluar }; }) },
        { judul: 'Unit usaha', kolom: [['Unit usaha', 'usaha'], ['Transaksi', 'trx', 'jumlah'], ['Penjualan', 'total', 'jumlah']], rows: Object.keys(us.perUsaha).map(function (k) { return { usaha: k, trx: us.perUsaha[k].trx, total: us.perUsaha[k].total }; }) }
      ], { judul: 'Laporan Keuangan Bulanan', sub: 'Bulan ' + periodeTeks(L.bulan), kop: d.kop });
    };
  }
};
