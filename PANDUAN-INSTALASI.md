# Panduan Instalasi SITARA v1.7.1

SITARA = administrasi keuangan & kesantrian Pondok Pesantren An-Nur Tebing Suluh.
Backend: Google Apps Script (REST API + Google Sheets). Frontend: halaman statis di GitHub Pages.

> Versi interaktif (tombol salin nama & isi tiap berkas, centang kemajuan) tersedia sebagai halaman panduan terpisah. Dokumen ini ringkasannya.

## A. Backend — Google Apps Script
1. Buka https://script.google.com/home/projects/create dengan **akun Google pemilik aplikasi**. Beri nama proyek `SITARA Backend`.
2. ⚙ Setelan proyek → centang **Tampilkan file manifes "appsscript.json"**.
3. Tempel 21 berkas backend (diberikan terpisah dari zip ini), urutannya:
   `appsscript.json` (ganti isinya) · `Kode.gs` (berkas bawaan, ganti isinya) · `Auth.gs` · `Akses.gs` · `Data.gs` · `Keuangan.gs` · `UbahTagihan.gs` · `Loket.gs` · `Wali.gs` · `Koreksi.gs` · `Izin.gs` · `Tarik.gs` · `Opname.gs` · `Laporan.gs` · `Online.gs` · `Pencairan.gs` · `DaftarWali.gs` · `Integrasi.gs` · `Kasir.gs` · `Admin.gs` · `Setup.gs`.
   Berkas baru: **+** → **Skrip** → ketik nama tanpa `.gs` → tempel isi → **Ctrl+S**.
4. Pilih fungsi `setupAppEnvironment` → **▷ Jalankan** → izinkan akses (Lanjutan → Buka … (tidak aman) → Izinkan). Tunggu log `✅ Setup selesai.`
5. **Catat kata sandi darurat** yang tampil di log (hanya sekali). Hilang? Jalankan `resetAksesDarurat`.
6. **Deploy → Deployment baru → Aplikasi web**: Jalankan sebagai **Saya**, akses **Siapa saja** → Deploy → salin URL `/exec`.
7. Uji: buka URL `/exec` di browser → harus tampil `{"ok":true,...}`.

Semua rahasia (SESSION_SECRET, PASSWORD_PEPPER, HMAC_QR_SECRET, sandi darurat (hash), ID spreadsheet/folder, Client ID, kunci API Buku Induk) tersimpan di **Script Properties**, tidak di kode, Sheets, atau frontend.

## B. Frontend — GitHub Pages
1. Ekstrak `sitara-frontend-v1.6.2.zip`. Folder hasil ekstrak `sitara-frontend-v1.6.2` **langsung** berisi `index.html`, `kasir.html`, `css/`, `js/`, `img/`. **Folder inilah yang di-`git init`.**
2. Edit `js/config.js`: isi `GAS_API_URL` dengan URL `/exec` dari A6.
3. Buat repository **Public** di https://github.com/new (tanpa README), mis. `sitara`.
4. Dari dalam folder itu (PowerShell/Terminal):
   ```
   git init
   git add .
   git commit -m "SITARA v1.6.2"
   git branch -M main
   git remote add origin https://github.com/USERNAME/sitara.git
   git push -u origin main
   ```
   Diminta password → pakai Personal Access Token (scope `repo`), bukan sandi akun.
5. Repository → **Settings → Pages** → Deploy from a branch → `main` / `(root)` → Save. Centang **Enforce HTTPS**.
   Situs: `https://USERNAME.github.io/sitara/`

## C. Login Google (Client ID)
1. https://console.cloud.google.com/projectcreate → proyek `SITARA`.
2. Google Auth Platform → Branding → isi nama & email → Audience **External** → **Publish app**.
3. Clients → Create client → **Web application** → Authorized JavaScript origins: `https://USERNAME.github.io` (tanpa jalur & garis miring) → Create → salin Client ID.

## D. Masuk pertama & setelan awal
1. Buka `https://USERNAME.github.io/sitara/#darurat` → masuk `darurat` + sandi dari A5.
2. **Pengaturan → Integrasi & Keamanan**: tempel Client ID → Simpan. Ganti sandi darurat.
3. Apps Script: jalankan `pasangPemicu` (hangatkan tiap menit, sinkron Buku Induk tiap 15 menit, tagihan bulanan tiap tanggal 1).
4. Keluar, lalu **Masuk dengan Google** memakai akun yang menjalankan setup (otomatis Admin pertama).
5. **Pengaturan → Integrasi**: isi URL `/exec` dan kunci API Buku Induk → **Data Santri → Sinkron sekarang**.
   Mau mencoba dulu? Jalankan `isiDataContoh` (16 santri, PIN `123456`, kartu `A1B2C100…`, kasir `kasir1`/`sitara123`).
6. **Unit Usaha** → tambah unit. **Pengguna & Peran** → daftarkan pengurus (email Google) dan kasir (username; sandi awal tampil sekali).
7. **Tarif & Tagihan** → jenis, tarif, kalender → Terbitkan tagihan rutin.
8. HP/tablet kasir: buka `https://USERNAME.github.io/sitara/kasir.html` → login kasir → isi nama perangkat.

## E. Pasang di HP
Android (Chrome): ⋮ → Instal aplikasi. iPhone (Safari): Bagikan → Tambahkan ke Layar Utama.

## Memperbarui
- Backend berubah: Deploy → Kelola deployment → ✏ → Versi baru → Deploy (URL tetap).
- Frontend berubah: `git add .` → `git commit -m "…"` → `git push`, lalu Ctrl+Shift+R.
- Data diubah langsung di Sheets: jalankan `bersihkanCache` agar segera terlihat.
- Ada berkas `.gs` baru atau tabel baru (mis. v1.3.0 menambah `Tarik.gs`, `Opname.gs`, `Laporan.gs`; v1.4.0 menambah `Online.gs` dan sheet `Bayar_Online`): tempel berkasnya, jalankan **`setupAppEnvironment` sekali lagi** (aman diulang: data dan rahasia tidak ditimpa), lalu Deploy versi baru.

## Pembatalan kuitansi
- Staf/petugas: **Pembayaran → Riwayat Kuitansi** → ketuk kuitansi → **Ajukan pembatalan** → pilih alasan + jelaskan. Hanya kuitansi yang dicatat sendiri.
- Kabag Keuangan / Admin: **Perlu Tindakan** → **Tinjau** → lihat dampaknya → **Setujui pembatalan** atau **Tolak** (wajib alasan).
- Pencatat dan pengaju tidak bisa menyetujui. Nominal ≥ `AMBANG_KOREKSI` (bawaan Rp500.000, ubah di Pengaturan) perlu **Kabag dan Admin**. Pengajuan kedaluwarsa setelah 7 hari.
- Setelah disetujui: tagihan kembali belum lunas, titip saku/setoran tabungan ditarik, QR kuitansi terbaca "dibatalkan". Kas staf yang belum ditutup otomatis berkurang; bila sudah disetor, pengembalian tercatat di Buku Kas (`koreksi_batal`).
- Bila saldo saku santri sudah terpakai belanja, pembatalan ditolak sistem; selesaikan manual dengan wali.

## Tarik tunai & pengembalian saldo (v1.3.0)
- Pengajuan: wali lewat **Portal Wali → Uang saku → Tarik tunai**, atau staf/Kabag lewat menu **Tarik Tunai → Ajukan**. Saldo langsung **ditahan** (tidak bisa dibelanjakan di kasir).
- Persetujuan: **Kabag Keuangan** (menu Perlu Tindakan). Nominal ≥ `AMBANG_KOREKSI` perlu Kabag **dan** Admin. Pengaju tidak bisa menyetujui. Pengajuan kedaluwarsa setelah 7 hari.
- Setelah disetujui wali melihat **kode 6 angka** di Portal Wali (dan WhatsApp bila notifikasi `tarik` aktif). Kode berlaku 3 hari, sekali pakai, salah 5 kali = dikunci. Staf tidak bisa melihat kode.
- Pencairan: di **Loket**, pilih santri → muncul kotak kuning "Tarik tunai siap dicairkan" → **Cairkan** → ketik kode dari wali → bukti penarikan tercetak. Uang keluar dari kas staf (tercatat di Kas Harian).
- Santri keluar/lulus: **Tarik Tunai → Santri keluar** menampilkan tunggakan, sisa uang saku, dan tabungan, lalu **Ajukan pengembalian saldo**.

## Opname kas akhir bulan (v1.3.0)
- Menu **Opname Kas** (Kabag/Admin): isi jumlah lembar/keping per pecahan → uang fisik, saldo Buku Kas, dan selisih terhitung otomatis. Selisih wajib diberi keterangan.
- Berita acara disahkan orang kedua: dibuat Kabag → disahkan Admin, atau sebaliknya. Saat disahkan, selisih dibukukan sebagai `koreksi_opname` di Buku Kas.
- **Cetak / PDF** menghasilkan berita acara ber-QR (bisa dicek di halaman verifikasi).

## Laporan (v1.3.0)
- Menu **Laporan**: Ringkasan penerimaan (dengan grafik), Tunggakan per santri, Penerimaan/kuitansi, Saldo uang saku & tabungan, Tarik tunai, Buku kas (Kabag/Admin).
- Pilih rentang tanggal, cari, saring unit/kelas/status, ketuk judul kolom untuk mengurutkan. **Excel** mengunduh berkas .xlsx sesuai saringan; **PDF** membuka halaman cetak → pilih "Simpan sebagai PDF".

## Pembayaran online Midtrans (v1.4.0)
1. Daftar/masuk ke dashboard Midtrans (mulai dari **Sandbox** untuk uji coba). Ambil **Server Key** di *Settings → Access Keys*.
2. Di SITARA: menu **Pembayaran Online** (Admin) → tempel **Server Key** → **Simpan** → **Uji koneksi**. Isi juga **Client Key** (`SB-Mid-client-…` / `Mid-client-…`) agar jendela bayar Midtrans terbuka di dalam Portal Wali tanpa pindah halaman.
3. Salin **URL notifikasi** dari halaman itu (URL `/exec` backend), tempel di Midtrans *Settings → Payment → Notification URL*.
4. Atur biaya layanan per metode (VA Rp, QRIS/GoPay/ShopeePay %), centang **Tampilkan tombol Bayar online di Portal Wali**, lalu **Simpan setelan**.
5. Isi `URL_PORTAL_WALI` di Pengaturan (mis. `https://username.github.io/sitara/wali.html`). SITARA selalu mengirim alamat kembali ke Midtrans, sehingga wali tidak lagi diarahkan ke halaman contoh *example.com*. Sebaiknya isi juga alamat yang sama di dashboard Midtrans → *Settings → Snap Preferences → Finish/Unfinish/Error URL*.
6. Setelah uji Sandbox berhasil: ganti Server Key dengan kunci **Production** (`Mid-server-…`), centang **Mode Production**, simpan.

Cara kerja:
- Wali: menu **Tagihan → Bayar online** → pilih tagihan dan metode → rincian tagihan + biaya layanan + total tampil → **Bayar** → halaman Midtrans terbuka di tab baru. Batas bayar 24 jam.
- Tagihan dilunasi sebesar nominal; biaya layanan dicatat terpisah. Kuitansi muncul di Portal Wali dan Riwayat Kuitansi (metode VA/QRIS/E-wallet).
- Pelunasan otomatis lewat notifikasi Midtrans (tanda tangan diverifikasi) dan dicek ulang ke API Midtrans. Bila notifikasi tidak sampai, pemicu tiap menit memeriksa transaksi yang masih menunggu.
- Uang online masuk ke saldo Midtrans lalu ke rekening bank pondok, **tidak** masuk Buku Kas (Buku Kas = uang tunai di brankas), sehingga opname kas tetap cocok. Rekap harian ke ADAYA memisahkan tunai dan online.
- Bila tagihan ternyata sudah dibayar tunai saat wali membayar online, kelebihannya otomatis masuk uang saku santri.
- Catatan: Apps Script menjawab notifikasi dengan pengalihan (302), sehingga dashboard Midtrans bisa menandai notifikasi "gagal". Itu wajar: SITARA tetap memprosesnya, dan pemeriksaan tiap menit menjadi cadangan.

## Pasang aplikasi di HP (v1.4.2)
- Tombol **Pasang aplikasi** ada di layar masuk Portal Wali, Kasir, Pos, dan portal pengurus; juga di menu **Akun** (Portal Wali & pengurus di HP) dan ikon ⬇ di bilah atas Kasir/Pos. Portal Wali menampilkan kartu ajakan kecil di Beranda HP (bisa ditutup, muncul lagi 30 hari kemudian).
- Android/Chrome/Edge: langsung muncul jendela instalasi. iPhone/iPad: muncul langkah **Bagikan → Tambahkan ke Layar Utama** (harus dibuka di Safari).
- Keempat aplikasi bisa dipasang terpisah di perangkat yang sama (ikon Portal Wali, SITARA Kasir, Pos SITARA, dan SITARA). Tombol hilang otomatis bila aplikasi sudah dibuka dari layar utama.
- Instalasi hanya bisa di situs HTTPS (GitHub Pages sudah HTTPS) dan tidak bisa dari browser bawaan WhatsApp/Instagram: buka tautannya di Chrome/Safari.

## Isi uang saku & tabungan dari rumah (v1.5.0)
- Wali: **Uang saku → Isi uang saku / tabungan** (atau tombol **Isi** di kartu Dompet Beranda) → pilih Uang saku atau Tabungan → nominal (minimal Rp10.000, maksimal sesuai setelan) → metode → **Bayar**.
- Jendela bayar Midtrans terbuka di dalam aplikasi (butuh Client Key). Selama disiapkan tampil animasi memuat, bukan tab kosong. Bila jendela Midtrans tidak bisa dimuat, halaman Midtrans dibuka di tab yang sama lalu kembali ke Portal Wali setelah membayar.
- Saldo bertambah otomatis begitu pembayaran diterima (nomor `TO-…`), biaya layanan tidak mengurangi saldo. Uang online tidak masuk Kas Harian staf maupun Buku Kas; tercatat di Laporan → Penerimaan dengan metode "Online".
- Admin mengatur di menu **Pembayaran Online**: centang/hapus *Wali boleh isi uang saku & tabungan dari rumah* dan batas maksimal per transaksi.

## Pencairan usaha & pemisahan uang titipan (v1.6.0)
**Wajib setelah memperbarui backend:** jalankan sekali lagi `setupAppEnvironment` di Apps Script. Fungsi ini aman diulang: ia hanya menambah sheet `Pencairan_Usaha` dan kolom `total_titipan` di `Tutup_Kas`, tanpa menghapus data.

- Menu **Pencairan Usaha** (Admin, Kabag Keuangan, Pengelola Unit Usaha) menampilkan hasil penjualan tiap kantin/koperasi yang belum dicairkan.
- **Ajukan pencairan** → pilih "penjualan s.d. tanggal" → periksa pratinjau (penjualan, bagi hasil pondok, yang dibayarkan) → Ajukan. Transaksi yang sudah diajukan tidak bisa dibatalkan kasir.
- **Cairkan**: Kabag Keuangan atau Admin yang **bukan pengaju** menulis nama penerima → uang keluar dari Buku Kas → cetak bukti pencairan ber-QR untuk ditandatangani.
- Pengajuan yang salah bisa **Dibatalkan** selama belum dicairkan; transaksinya kembali bisa diajukan.

Aturan kiriman ke ADAYA (opsi a):
| Baris Buku Kas | Dikirim ke ADAYA? |
|---|---|
| `setoran_staf` (pembayaran tagihan dari tutup kas) | Ya |
| `setoran_titipan` (uang saku & tabungan dari tutup kas, dikurangi tarik tunai) | Tidak |
| `pencairan_usaha` (uang ke kantin/koperasi) | Tidak |
| `bagi_hasil_usaha` (bagian pondok dari penjualan) | Ya, sebagai pendapatan |
| `alih_titipan` (pasangan bagi hasil, agar saldo kas tetap) | Tidak |

Saat Kabag menerima setoran tutup kas, sistem otomatis memecahnya jadi dua baris (tagihan & titipan). Selisih kas dibebankan ke baris tagihan supaya saldo titipan santri tetap utuh. Setoran yang ditutup sebelum v1.6.2 tetap tercatat satu baris seperti dulu.

## Lebih cepat (v1.6.1, standar gas-scale-turbo2)
Tidak ada setelan baru. Ganti `Kode.gs` dan `Wali.gs`, buat **Versi baru** deployment, lalu push frontend.
- Membuka aplikasi: data akun + beranda diambil dalam **1 panggilan** (sebelumnya 2 berurutan). Portal Wali sama: beranda + data anak sekaligus.
- Muat ulang halaman (F5) tampil seketika dari data terakhir; pembaruan di latar 1 panggilan. Portal Wali kini juga begini.
- Simpan/ubah data: data halaman terbaru ikut kembali di respons yang sama, jadi layar langsung terbarui tanpa panggilan kedua.
- Menu yang diambil lebih dulu saat aplikasi diam: 8 menu teratas (sebelumnya 5).
- Server: catatan Log Aktivitas ditambahkan tanpa membaca seluruh tabel log, sehingga simpan data tetap cepat walau log makin besar.

## Halaman umum isi nomor WhatsApp wali (v1.6.2)
**Wajib setelah memperbarui backend:** jalankan sekali lagi `setupAppEnvironment` (menambah sheet `Pendaftaran_Wali`; aman diulang).

1. Admin membuka menu **Pengajuan Nomor Wali** (atau tombol di halaman Akun Wali) → **Salin** atau **Bagikan** tautan `…/daftar-wali.html` ke grup WhatsApp wali santri.
2. Orang tua membuka tautan tanpa login → mengetik minimal 3 huruf nama anak → memilih anaknya → mengisi **nama orang tua/wali** dan **nomor WhatsApp** → Simpan.
3. Santri yang nomor walinya sudah tercatat, atau sudah diisi dan menunggu/disetujui, **tidak muncul lagi** di pencarian.
4. Admin meninjau di **Pengajuan Nomor Wali** (juga muncul di Perlu Tindakan) → **Setujui** (boleh banyak sekaligus) atau **Tolak** dengan alasan. Yang ditolak bisa dicari dan diisi lagi.
5. Setelah disetujui, wali langsung bisa masuk **Portal Wali** dengan nomor itu dan PIN awal 4 angka terakhir nomor HP. Nomor yang sama untuk beberapa anak otomatis digabung (kakak-adik) dalam satu akun.
6. Data yang disetujui dikirim ke **Buku Induk** (aksi `terima.wali.sitara`). Pasang penerimanya: lihat `integrasi-penerima/PANDUAN-PENERIMA-SITARA.md` bagian C. Sinkron dari Buku Induk tidak menghapus nomor yang sudah disetujui walau Buku Induk belum diperbarui.

Pengamanan: daftar nama tidak dibuka (minimal 3 huruf, maksimal 8 hasil), batas 6 pengisian per perangkat per hari dan 400 per hari, jebakan bot, serta sakelar **Dibuka/Ditutup** di menu Pengajuan Nomor Wali.
Notifikasi WA "Nomor wali disetujui" bisa dinyalakan di menu Notifikasi WA (centang jenisnya bila daftar jenis sudah pernah diatur).

## Ubah jumlah tagihan per santri & tarif khusus (v1.7.0)
**Wajib setelah memperbarui backend:** tambahkan berkas baru `UbahTagihan.gs`, ganti `Keuangan.gs`, `Data.gs`, `Setup.gs`, `Kode.gs`, lalu jalankan sekali lagi `setupAppEnvironment` (menambah sheet `Ubah_Tagihan` dan `Tarif_Santri`; aman diulang). Deploy → Kelola deployment → Versi baru.

**Ubah satu tagihan yang sudah terbit**
1. Buka **Data Santri** → pilih santri → tab **Tagihan** → ikon pensil (HP: **Ubah jumlah**) di baris tagihan.
2. Isi nominal baru (dan potongan bila ada) serta **alasan** → Simpan.
3. Total baru tidak boleh lebih kecil dari yang sudah dibayar. Bila total baru sama dengan yang sudah dibayar, tagihan otomatis **Lunas**. Tagihan yang sedang dibayar online oleh wali dikunci sampai selesai atau kedaluwarsa.

**Tarif khusus per santri** (untuk tagihan rutin bulanan)
1. Di tab **Tagihan** detail santri → **Atur tarif khusus**.
2. Pilih jenis tagihan rutin, nominal per bulan (isi **0** bila dibebaskan), bulan mulai, dan bulan selesai (kosongkan bila tanpa batas).
3. Centang **Sesuaikan juga tagihan yang sudah terbit** bila tagihan bulan itu sudah keluar. Kotak biru menampilkan tagihan mana saja yang akan ikut berubah.
4. Mulai bulan berikutnya tagihan rutin santri itu terbit dengan nominal khusus. Nominal 0 = tagihan tidak diterbitkan.
5. **Hentikan** (Admin/Kabag): tarif berhenti setelah bulan ini; tagihan bulan depan kembali ke tarif biasa. Tagihan yang sudah terbit tidak berubah.
6. Potongan yatim/dhuafa/beasiswa tidak dihitung lagi dari tarif khusus, kecuali dicentang **Potongan tetap dihitung**.

**Siapa yang boleh**
| Peran | Ubah tagihan / tarif khusus |
|---|---|
| Admin | Langsung berlaku |
| Admin Unit | Hanya unitnya; diajukan → disetujui **Kabag Keuangan** (atau Admin) |
| Kabag Keuangan | Menyetujui/menolak (tidak bisa menyetujui pengajuannya sendiri) dan menghentikan tarif khusus |

Pengajuan muncul di **Perlu Tindakan** Kabag dan di **Tarif & Tagihan → tab Perubahan**, beserta riwayat semua perubahan (siapa, kapan, alasan, dari berapa menjadi berapa). Semua perubahan juga tercatat di Log Aktivitas.

## Beranda Pengelola Unit Usaha (v1.7.1)
Ganti `Kode.gs`, `Keuangan.gs`, dan `Pencairan.gs`, lalu Deploy → Kelola deployment → Versi baru (tidak perlu menjalankan setup lagi). Perbarui frontend dari zip v1.7.1.

Pengelola Unit Usaha kini melihat beranda kantin/koperasinya sendiri:
- Penjualan hari ini (dibanding kemarin) dan bulan ini.
- **Belum dicairkan**: penjualan yang belum diajukan, setelah dipotong bagi hasil pondok.
- **Status pencairan**: sudah diajukan dan menunggu Kabag, atau sudah berapa hari belum diajukan (merah bila ≥ 7 hari), plus pencairan terakhir.
- Perangkat kasir yang aktif hari ini dan transaksi offline yang belum terkirim.
- Grafik penjualan 14 hari, kategori terlaris hari ini, dan transaksi terbaru.

Pemilih peran di atas kini menampilkan nama unit usaha (mis. "Kantin Putra"), bukan kodenya, dan sapaan melewati panggilan seperti "Bu"/"Pak".

## Masalah umum
| Gejala | Solusi |
|---|---|
| "URL backend belum diisi" | Isi `js/config.js`, push ulang |
| Situs 404 | `index.html` tidak di akar repo — push dari folder yang benar |
| "Akun belum terdaftar" | Tambahkan email di Pengguna & Peran |
| Kamera QR tidak terbuka | Wajib HTTPS + izin kamera; atau ketik NISN |
| "Tab Persetujuan_Koreksi tidak ada" | Jalankan `setupAppEnvironment` sekali lagi, lalu Deploy versi baru |
| Kasir offline | Tetap bisa transaksi (batas offline di Pengaturan); antrean terkirim otomatis |
