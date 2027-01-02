# Panduan Instalasi SITARA v2.0.30

SITARA = administrasi keuangan & kesantrian Pondok Pesantren An-Nur Tebing Suluh.
Backend: Google Apps Script (REST API + Google Sheets). Frontend: halaman statis di GitHub Pages.

> Versi interaktif (tombol salin nama & isi tiap berkas, centang kemajuan) tersedia sebagai halaman panduan terpisah. Dokumen ini ringkasannya.

## A. Backend — Google Apps Script
1. Buka https://script.google.com/home/projects/create dengan **akun Google pemilik aplikasi**. Beri nama proyek `SITARA Backend`.
2. ⚙ Setelan proyek → centang **Tampilkan file manifes "appsscript.json"**.
3. Tempel 29 berkas backend (diberikan terpisah dari zip ini), urutannya:
   `appsscript.json` (ganti isinya) · `Kode.gs` (berkas bawaan, ganti isinya) · `Auth.gs` · `Akses.gs` · `Data.gs` · `Keuangan.gs` · `UbahTagihan.gs` · `Guru.gs` · `Gaji.gs` · `Loket.gs` · `Wali.gs` · `DompetWali.gs` · `Koreksi.gs` · `Izin.gs` · `Mahram.gs` · `Tarik.gs` · `Opname.gs` · `Laporan.gs` · `Online.gs` · `Rekening.gs` · `Pencairan.gs` · `KasUsaha.gs` · `Kopontren.gs` · `DaftarWali.gs` · `Integrasi.gs` · `Kasir.gs` · `Lisensi.gs` · `Admin.gs` · `Setup.gs`.
   Berkas baru: **+** → **Skrip** → ketik nama tanpa `.gs` → tempel isi → **Ctrl+S**.
4. Pilih fungsi `setupAppEnvironment` → **▷ Jalankan** → izinkan akses (Lanjutan → Buka … (tidak aman) → Izinkan). Tunggu log `✅ Setup selesai.`
5. **Catat kata sandi darurat** yang tampil di log (hanya sekali). Hilang? Jalankan `resetAksesDarurat`.
6. **Deploy → Deployment baru → Aplikasi web**: Jalankan sebagai **Saya**, akses **Siapa saja** → Deploy → salin URL `/exec`.
7. Uji: buka URL `/exec` di browser → harus tampil `{"ok":true,...}`.

Semua rahasia (SESSION_SECRET, PASSWORD_PEPPER, HMAC_QR_SECRET, sandi darurat (hash), ID spreadsheet/folder, Client ID, kunci API SINAYA) tersimpan di **Script Properties**, tidak di kode, Sheets, atau frontend.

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
3. Apps Script: jalankan `pasangPemicu` (hangatkan tiap menit, sinkron SINAYA tiap 15 menit, tagihan bulanan tiap tanggal 1).
4. Keluar, lalu **Masuk dengan Google** memakai akun yang menjalankan setup (otomatis Admin pertama).
5. **Pengaturan → Integrasi**: isi URL `/exec` dan kunci API SINAYA → **Data Santri → Sinkron sekarang**.
   Mau mencoba dulu? Jalankan `isiDataContoh` (16 santri, PIN `123456`, kartu `A1B2C100…`, kasir `kasir1@annur.sch.id`, 3 guru `guru1–3@annur.sch.id` dengan PIN `246810` dan kartu `G1A2B10…`).
6. **Unit Usaha** → tambah unit. **Pengguna & Peran** → daftarkan semua pengurus, kasir, dan petugas pos dengan email Google. Guru didaftarkan di menu **Data Guru**.
7. **Tarif & Tagihan** → jenis, tarif, kalender → Terbitkan tagihan rutin.
8. HP/tablet kasir: buka `https://USERNAME.github.io/sitara/kasir.html` → login kasir → isi nama perangkat.

## E. Pasang di HP
Android (Chrome): ⋮ → Instal aplikasi. iPhone (Safari): Bagikan → Tambahkan ke Layar Utama.

## Mode Latihan untuk pelatihan & demo (v2.0.30)
Pakai di **proyek Apps Script terpisah** (salinan latihan), jangan di SITARA asli.
1. Backend latihan: proyek Apps Script baru → tempel semua berkas `.gs` (termasuk `Latihan.gs`) → jalankan `setupAppEnvironment` → jalankan **`aktifkanModeLatihan`** (otomatis mengisi data contoh dan membuat akun latihan per peran) → Deploy sebagai aplikasi web → salin URL `/exec`.
2. Frontend latihan: pakai paket `sitara-frontend-latihan-…zip`, isi `js/config.js` dengan URL `/exec` latihan, unggah ke repositori GitHub baru (mis. `sitara-latihan`).
3. Saat aktif:
   - Semua layar diberi **bingkai oranye** dan pita **MODE LATIHAN** (di HP berupa tab tegak di tepi kanan). Ketuk pita untuk penjelasan.
   - Halaman masuk panel, kasir, pos, dan portal wali menampilkan **Masuk cepat (latihan)**: satu tombol per peran, tanpa Google dan tanpa PIN.
   - WhatsApp tidak dikirim (antrean ditandai *Latihan*), pembayaran online Midtrans ditolak, SIDAYA/Kedisiplinan/SINAYA tidak dihubungi.
   - Admin bisa **Pengaturan → Mode Latihan → Atur ulang data latihan** (ketik `ATUR ULANG`) untuk kembali ke data contoh awal sebelum sesi berikutnya. Pengaturan dan akun pengurus asli (mis. pelatih) tetap ada.
4. Saklar hanya ada di editor Apps Script: `aktifkanModeLatihan`, `matikanModeLatihan`, `aturUlangDataLatihan`. Tidak bisa dinyalakan dari dashboard, jadi SITARA asli aman dari salah klik.
5. Akun masuk cepat: Admin, Kabag, Bendahara, Staf Loket, Staf Unit SMP, Admin Unit SMP, Petugas Izin, Pengasuh, Musyrif Al-Fatih 01, Pengelola Kantin Putra, Manajer Kopontren, Guru (Ust. Hasan Basri), Kasir Kantin Putra, Petugas Pos, dan Wali (Bpk. Wali 1, PIN-nya menjadi `135790`). PIN santri contoh `123456`, PIN guru contoh `246810`.

## Unit PONDOK: tagihan milik pondok, mis. kos makan (v2.0.31)
- Jenis tagihan sekarang bisa ber-unit **PONDOK (santri mukim)**. Tagihan ini otomatis untuk **semua santri mukim** yang aktif, apa pun unit sekolahnya, dan tercatat sebagai pendapatan pondok (bukan MADIN atau sekolah). Dibayar di loket pusat atau online. Hanya Bendahara yang bisa membuatnya.
- Ke SIDAYA dikirim dengan kode unit **PONDOK**. **Tambahkan dulu unit berkode `PONDOK` di SIDAYA** (Master → Unit). Selama belum ada, baris PONDOK ditolak SIDAYA lalu dikirim ulang otomatis.
- Memindah jenis lama (mis. *Kos Makan* yang terdaftar MADIN): Tagihan → Jenis → ubah jenis → pilih unit PONDOK → Simpan. SITARA menampilkan jumlah tagihan, pembayaran, dan nominal yang dipindah; ketik `PINDAHKAN`. Tagihan, pembayaran, rekening online, dan buku bank ikut pindah. Uang yang sudah diterima SIDAYA dikoreksi otomatis: dikurangi dari MADIN (setoran.koreksi) dan dikirim ke PONDOK pada kiriman berikutnya.
- Berkas baru `UnitPondok.gs` dan sheet `Koreksi_Adaya` (dibuat otomatis saat pertama dipakai, atau jalankan `setupAppEnvironment` sekali lagi).

## Nama baru: SINAYA dan SIDAYA (v2.0.32)
- Buku Induk sekarang bernama **SINAYA**, ADAYA sekarang bernama **SIDAYA**. Semua tulisan di layar SITARA sudah memakai nama baru.
- Nama teknis **tidak berubah**, jadi sambungan yang sudah berjalan tetap jalan tanpa diisi ulang: Script Properties `BUKU_INDUK_API_URL`, `BUKU_INDUK_API_KEY`, `ADAYA_API_URL`, `ADAYA_API_KEY`, `ADAYA_MULAI`, `ADAYA_TAHUN`, aksi `ekspor.sitara` dan `terima.wali.sitara`, serta isi kolom *tujuan* di sheet `Integrasi_Log` (`BUKU_INDUK`, `ADAYA`).

## Pengeluaran Kabag ikut ke SIDAYA (v2.0.35)
- Buku Kas → Catat Kas Keluar → **Pengeluaran** sekarang wajib memilih **unit yang dibebani** (termasuk PONDOK). *Setor ke bank / yayasan* tidak perlu unit dan tidak dikirim.
- Setiap pengeluaran dikirim ke SIDAYA (aksi `pengeluaran.terima`) dan tercatat di SIDAYA sebagai **Pencairan berstatus Selesai** pada unit itu, sehingga saldo unit berkurang. Pengeluaran lama tanpa unit tidak dikirim.
- Di SIDAYA tempel berkas baru `PengeluaranSitara.gs` lalu Deploy versi baru. Selama belum dipasang, kiriman pengeluaran ditolak SIDAYA dan dicoba lagi pada kiriman berikutnya; setoran tetap terkirim.

## Unit yang dikelola penuh di SITARA (v2.0.36)
- Integrasi → kartu SIDAYA → Sambungan → **Unit yang tidak dikirim ke SIDAYA**. Bawaan: **PONDOK** (kos makan). Setoran, pembayaran online, koreksi, dan pengeluaran unit yang dicentang tidak dikirim; saldonya hanya ada di Buku Kas & laporan SITARA.
- Data yang sudah terlanjur terkirim tidak ditarik kembali: kosongkan SIDAYA lalu pakai *Kirim ulang semua*, atau buat penyesuaian manual di SIDAYA.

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

## QRIS Pondok dikonfirmasi Bendahara (v2.0.86)

- Yang mengonfirmasi pembayaran QRIS Pondok (tagihan maupun isi saldo) sekarang **hanya Bendahara**.
- Tempatnya: menu **Persetujuan** (Perlu Tindakan). Di HP ada tombol **Setujui** di menu bawah, lengkap dengan angka yang menunggu. Setiap baris menampilkan nominal dengan 3 digit terakhir disorot, nama santri & pembayar, serta tombol **Cocok** / **Tolak** langsung di tempat.
- Alur: buka aplikasi bank/merchant pondok → cari uang masuk dengan nominal persis → tekan **Cocok** → **Ya, sudah masuk**. Kuitansi terbit dan wali mendapat WhatsApp. Bila tidak ada uang masuk, tekan **Tolak** dan tulis alasannya.
- Konfirmasi juga tetap bisa dari **Pembayaran Online → Konfirmasi QRIS Pondok**.
- Kabag dan Manajer Kopontren hanya **melihat** daftar QRIS (tanpa tombol Cocok/Tolak).

## Bahasa lebih mudah & pesan galat yang jelas (v2.0.86)

Tampilan semua peran dirapikan agar mudah dipahami pengguna awam (tidak ada perubahan data atau hak akses).

- **Nama menu**: Dashboard → **Beranda**, Opname Kas → **Hitung Kas**, Rekening Online → **Rekening Yayasan** (sama untuk semua peran), Kartu RFID → **Kartu Santri**, Notifikasi & Integrasi → **WhatsApp & Koneksi**, Log Aktivitas → **Riwayat Aktivitas**.
- **Istilah**: Debit/Kredit → Masuk/Keluar, Mutasi → Riwayat, Rekonsiliasi → **Cocokkan Saldo**, ACC → persetujuan, "kartu RFID" → kartu.
- **Teks penjelasan** di kepala halaman dipersingkat; rumus perhitungan (Buku Kas, Kopontren) dilipat di "Lihat rincian perhitungan".
- **Beranda Bendahara/Admin** tidak lagi menampilkan dua kartu saldo yang isinya sama (cukup **Posisi Dana**).
- **Pesan galat**: masalah internet, server sibuk, atau galat teknis kini ditulis dengan bahasa biasa beserta yang harus dilakukan. Rincian teknis (nama tabel, setupAppEnvironment, pesan program) hanya terlihat oleh Admin; peran lain membaca "Fitur ini belum disiapkan. Minta Admin memperbarui pemasangan SITARA." Pesan galat tampil lebih lama bila panjang dan bisa diketuk untuk ditutup.
- **Peringatan versi** dan chip **Data SINAYA** (ambil data dari SINAYA) hanya tampil untuk Admin. Peran lain hanya melihat "SITARA sedang diperbarui" bila server belum diperbarui.
- **Portal Wali**: keterangan bayar online mengikuti metode yang aktif (mis. hanya QRIS), dan tarik tunai disebut diambil di Kopontren.

## Loket lebih ringkas: 2 langkah (v2.0.86)

Alur Staf Keuangan / Petugas Unit di **Loket Kasir** dipersingkat dari 5 layar menjadi 2:

1. **Cari santri** (nama, NIS, NISN, nama wali, kartu RFID, atau QR) → pilih.
2. **Bayar**: tagihan terlama sudah tercentang (tombol **Centang semua** bila ada beberapa). Kotak **Uang diterima** ada langsung di bawahnya: biarkan kosong bila uang pas, atau ketik jumlahnya (tanpa tombol pilihan nominal). Titip uang saku dan setor tabungan juga cukup diketik nominalnya. Kembalian tampil otomatis, dan tombol berubah menjadi **Simpan · kembali Rp…**. Tekan **Simpan** (atau Enter di kotak uang diterima).

Setelah tersimpan, loket langsung kembali ke kolom cari untuk wali berikutnya. Di atasnya muncul kartu hijau berisi nomor kuitansi, **kembalian** (disorot kuning bila ada), **Cetak struk**, **WA wali**, serta **Titip uang saku** / **Setor tabungan** untuk santri yang sama (tetap kuitansi terpisah). Bila uang kurang, baris bawah menampilkan kekurangannya dan tombol **Bayar sebagian, sisanya dicicil** muncul di kotak kembalian.

## QRIS Pondok: bayar online tanpa payment gateway (v2.0.86)

Pilihan di samping Midtrans. QRIS statis milik pondok diubah otomatis menjadi QRIS dinamis dengan nominal terkunci + kode unik (Rp1–499). Tidak ada biaya layanan untuk wali; pelunasan dikonfirmasi petugas.

**Memasang (Admin, di laptop):** Keuangan → Pembayaran Online → kartu **QRIS Pondok** → tempel teks QRIS statis pondok atau tekan **Baca dari gambar** → centang *Tampilkan QRIS Pondok…* → **Simpan**. Pindai contoh QR Rp10.000 dengan aplikasi bank untuk memastikan nama merchant benar (jangan dibayar). QRIS Pondok bisa aktif sendiri (tanpa Midtrans) atau bersama Midtrans.

**Alur wali / mahasiswa / guru:** pilih tagihan atau isi saldo → metode **QRIS Pondok** → QR tampil dengan nominal seperti Rp 525.032 → bayar dari aplikasi bank/e-wallet apa pun (di HP yang sama: **Unduh QR** lalu pilih dari galeri) → tekan **Saya sudah bayar**. Tagihan terkunci sampai dikonfirmasi atau ditolak. Kode unik masuk ke uang saku anak (pembayaran tagihan) atau ke saldo yang diisi.

**Konfirmasi (Bendahara, Kabag; Manajer Kopontren untuk isi saldo/titipan):** muncul di **Perlu Tindakan** dan di Pembayaran Online → **Konfirmasi QRIS Pondok**. Cocokkan nominal sampai 3 digit terakhir dengan mutasi masuk di aplikasi bank/merchant → **Cocok** (kuitansi KW/TO terbit, WA ke wali, tercatat di Rekening) atau **Tolak** dengan alasan (wali bisa membayar ulang). QRIS yang belum dilapor wali tetap bisa dikonfirmasi bila mutasinya sudah masuk.

## Pembayaran online Midtrans (v1.4.0)
1. Daftar/masuk ke dashboard Midtrans (mulai dari **Sandbox** untuk uji coba). Ambil **Server Key** di *Settings → Access Keys*.
2. Di SITARA: menu **Pembayaran Online** (Admin) → tempel **Server Key** → **Simpan** → **Uji koneksi**. Isi juga **Client Key** (`SB-Mid-client-…` / `Mid-client-…`) agar jendela bayar Midtrans terbuka di dalam Portal Wali tanpa pindah halaman.
3. Salin **URL notifikasi** dari halaman itu, tempel di Midtrans *Settings → Payment → Notification URL*. Sejak v2.0.76 alamatnya lewat perantara di situs Vercel: `https://<situs-anda>.vercel.app/api/midtrans?id=<ID deployment>`. Jangan memakai URL `/exec` langsung: Midtrans menolak pengalihan 302 dari Apps Script (email "Redirection status code 301, 302 and 303 are not supported").
4. Atur biaya layanan per metode (VA Rp, QRIS/GoPay/ShopeePay %), centang **Tampilkan tombol Bayar online di Portal Wali**, lalu **Simpan setelan**.
5. Isi `URL_PORTAL_WALI` di Pengaturan (mis. `https://username.github.io/sitara/wali.html`). SITARA selalu mengirim alamat kembali ke Midtrans, sehingga wali tidak lagi diarahkan ke halaman contoh *example.com*. Sebaiknya isi juga alamat yang sama di dashboard Midtrans → *Settings → Snap Preferences → Finish/Unfinish/Error URL*.
6. Setelah uji Sandbox berhasil: ganti Server Key dengan kunci **Production** (`Mid-server-…`), centang **Mode Production**, simpan.

Cara kerja:
- Wali: menu **Tagihan → Bayar online** → pilih tagihan dan metode → rincian tagihan + biaya layanan + total tampil → **Bayar** → halaman Midtrans terbuka di tab baru. Batas bayar 24 jam.
- Tagihan dilunasi sebesar nominal; biaya layanan dicatat terpisah. Kuitansi muncul di Portal Wali dan Riwayat Kuitansi (metode VA/QRIS/E-wallet).
- Pelunasan otomatis lewat notifikasi Midtrans (tanda tangan diverifikasi) dan dicek ulang ke API Midtrans. Bila notifikasi tidak sampai, pemicu tiap menit memeriksa transaksi yang masih menunggu.
- Uang online masuk ke saldo Midtrans lalu ke rekening bank pondok, **tidak** masuk Buku Kas (Buku Kas = uang tunai di brankas), sehingga opname kas tetap cocok. Rekap harian ke SIDAYA memisahkan tunai dan online.
- Bila tagihan ternyata sudah dibayar tunai saat wali membayar online, kelebihannya otomatis masuk uang saku santri.
- Catatan: perantara `/api/midtrans` (berkas `api/midtrans.js` di folder frontend) meneruskan notifikasi ke backend dan menjawab Midtrans dengan HTTP 200. Perantara hanya berjalan di Vercel; di GitHub Pages notifikasi tidak sampai, tetapi pemeriksaan tiap menit tetap melunasi transaksi. Keaslian notifikasi tetap diperiksa backend dengan signature_key, dan perantara hanya mau meneruskan ke alamat `script.google.com/macros/s/…/exec`.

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

Aturan kiriman ke SIDAYA (opsi a):
| Baris Buku Kas | Dikirim ke SIDAYA? |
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
6. Data yang disetujui dikirim ke **SINAYA** (aksi `terima.wali.sitara`). Pasang penerimanya: lihat `integrasi-penerima/PANDUAN-PENERIMA-SITARA.md` bagian C. Sinkron dari SINAYA tidak menghapus nomor yang sudah disetujui walau SINAYA belum diperbarui.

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

## Login Google untuk kasir & pos, peran Guru, dompet & gaji (v1.8.0)
**Wajib setelah memperbarui backend:** tambahkan berkas baru `Guru.gs` dan `Gaji.gs`; ganti `Kode.gs`, `Auth.gs`, `Akses.gs`, `Kasir.gs`, `Keuangan.gs`, `Pencairan.gs`, `Setup.gs`; jalankan sekali lagi `setupAppEnvironment` (menambah sheet `Guru`, `Gaji_Batch`, `Gaji_Item`; aman diulang). Deploy → Kelola deployment → Versi baru. Perbarui frontend dari zip v1.8.0.

**1. Kasir & petugas pos kini masuk dengan Google**
- Sebelum memperbarui, buka **Pengguna & Peran** dan isi **email Google** untuk setiap akun kasir dan petugas pos. Akun yang masih memakai username lama tidak bisa masuk sampai emailnya diisi (tandanya: "Belum ada email" di halaman Unit Usaha).
- Di HP/tablet kasir dan pos: buka `kasir.html` / `pos.html` → **Masuk dengan Google**. Perangkat yang sudah terdaftar tetap dipakai; perangkat baru diminta nama perangkat sekali.
- Akun kasir/pos tidak bisa masuk ke panel pengurus, dan sebaliknya.
- Origin di Google Cloud (Authorized JavaScript origins) sama dengan panel, tidak perlu ditambah.

**2. Data Guru** (menu **Guru → Data Guru**, Admin)
- **Tambah guru** satu per satu, atau **Impor**: tempel dari Excel dengan baris judul `nama, email, nip, unit, no_wa`.
- **Kelola** per guru: daftarkan/ganti **kartu RFID** (tempelkan kartu ke pembaca), **atur ulang PIN** (PIN tampil sekali), ubah data, nonaktifkan.
- Guru masuk ke SITARA dengan Google dan hanya melihat menu **Dompet**: saldo, riwayat, **Buat/Ganti PIN**, dan **Kirim saldo**.

**3. Isi saldo & tarik tunai** (Staf Keuangan, Petugas Keuangan Unit, Admin — menu Data Guru)
- **Isi**: terima uang tunai → saldo guru bertambah, struk bisa dicetak.
- **Tarik**: guru mengetik PIN-nya sendiri di perangkat petugas → serahkan uang.
- Keduanya otomatis masuk **Kas Harian** petugas sebagai titipan (sama seperti titip uang saku santri) dan ikut disetor saat tutup kas.

**4. Belanja di koperasi/kantin**: kasir menempelkan **kartu RFID guru** → pilih kategori & nominal → guru mengetik **PIN**. Tidak ada batas jajan untuk guru. Tetap bisa dipakai saat offline seperti kartu santri.

**5. Kirim saldo**: hanya **guru ke guru**, dari menu Dompet, dengan PIN. Batas sekali kirim diatur di Pengaturan `MAKS_KIRIM_GURU` (bawaan Rp2.000.000). Kirim saldo tidak menyentuh kas.

**6. Gaji ke saldo** (menu **Guru → Gaji Guru**)
1. Admin → **Ajukan daftar gaji**: pilih bulan, keterangan (Gaji, THR, Insentif…), isi nominal per guru atau **Tempel dari Excel** (`email` atau `nip` + `nominal`).
2. Kabag Keuangan menerima di **Perlu Tindakan** → buka daftar → centang **"Dana gaji sudah masuk kas"** → **Setujui & kirim ke saldo**. Pengaju tidak bisa menyetujui sendiri.
3. Saldo semua guru di daftar bertambah sekaligus. Buku Kas mencatat **Dana gaji guru** (titipan, tidak dikirim ke SIDAYA).
4. Guru yang sama tidak bisa masuk dua kali di daftar dengan bulan dan keterangan yang sama (mencegah gaji ganda).

**Peran & hak**
| Peran | Bisa |
|---|---|
| Guru | Melihat saldo & riwayat, buat/ganti PIN, kirim saldo ke guru lain |
| Staf / Petugas Keuangan Unit | Isi saldo & tarik tunai guru di loket |
| Admin | Semua di atas + tambah/impor guru, kartu, PIN, ajukan gaji |
| Kabag Keuangan | Melihat data guru, menyetujui/menolak daftar gaji |

## Guru mengajar di beberapa unit, data guru dari SINAYA, isi saldo guru online (v1.8.1)
**Wajib setelah memperbarui backend:** ganti `Kode.gs`, `Guru.gs`, `Auth.gs`, `Data.gs`, `Online.gs`, `Admin.gs`, `Setup.gs`; jalankan sekali lagi `setupAppEnvironment` (menambah kolom `status`, `id_bi`, `sumber`, `disinkron_pada` di sheet `Guru` dan kolom `catatan` di `Sinkron_Log`; aman diulang). Deploy → Kelola deployment → Versi baru. Perbarui frontend dari zip v1.8.1.
**Di proyek Apps Script SINAYA:** ganti isi berkas `EksporSitara.gs` dengan versi v1.8.1 → Deploy → Kelola deployment → Versi baru.

**1. Satu guru, beberapa unit**
- Di **Data Guru → Tambah/Ubah**, unit mengajar kini berupa tombol pilihan; centang semua unit tempat guru mengajar (mis. SMP + MADIN).
- **Impor** dari Excel: tulis unit dipisah koma, mis. `SMP, MADIN`. Penulisan `MTs`, `Aliyah`, `Diniyah` dikenali otomatis.
- Semua unit tampil di Data Guru, di Dompet guru, dan di kasir.

**2. Data guru dari SINAYA**
- SITARA mengambil data guru saat **sinkron SINAYA** (otomatis tiap 15 menit, atau **Sinkron sekarang**). Sheet guru dicari otomatis (`Guru`, `Data_Guru`, `Pegawai`, `PTK`, `GTK`, `Tenaga_Pendidik`, …). Kolom yang dipakai: ID guru, nama, **email Google**, NIP/NUPTK, unit mengajar, no. HP, status.
- Bila SINAYA punya sheet penugasan (`Guru_Unit`, `Penugasan`, `Tugas_Mengajar`, …: satu baris per guru per unit), semua unit aktif guru digabung.
- Uji dulu di SINAYA: jalankan `cekEksporSitara()` → Log menampilkan sheet & kolom guru yang terdeteksi, jumlah guru, guru yang mengajar >1 unit, dan **guru tanpa email**.
- **Email Google wajib** di SINAYA. Guru tanpa email dilewati (tidak bisa masuk) dan namanya muncul di log sinkron.
- Guru yang sudah dibuat manual di SITARA dicocokkan lewat email atau NIP; **saldo, kartu RFID, PIN, dan riwayat tetap**. Setelah itu datanya ditandai **BI** dan nama/email/NIP/unit/WA/status hanya bisa diubah di SINAYA.
- Guru berstatus nonaktif/pensiun/keluar di SINAYA, atau yang dihapus dari sheet guru, otomatis **nonaktif** di SITARA (tidak bisa masuk, tidak bisa belanja). Saldonya tetap tersimpan; aktif kembali bila statusnya dikembalikan.
- Kartu RFID, PIN, isi/tarik saldo, dan gaji tetap dikelola di SITARA.
- Bila SINAYA belum punya sheet guru, tidak ada yang berubah: guru tetap diisi manual.

**3. Guru isi saldo online**
- Syarat: **Pembayaran Online** sudah aktif (v1.4.0). Di **Pembayaran Online → Setelan** ada pilihan baru **"Guru boleh isi saldo dompet secara online"** (bawaan: ya).
- Guru: **Dompet → Isi saldo** → pilih nominal (min. Rp10.000, kelipatan Rp1.000, maks. sesuai `MAKS_TOPUP_ONLINE`) dan metode (VA, QRIS, GoPay, ShopeePay) → bayar di halaman Midtrans. Saldo bertambah otomatis; biaya layanan dibayar terpisah dan tidak mengurangi saldo.
- Pembayaran yang belum selesai tampil sebagai kartu kuning di Dompet (**Lanjutkan bayar** / **Batalkan**).
- Admin melihat transaksi guru di **Pembayaran Online** (jenis "Isi saldo guru"). Uang online tidak masuk Kas Harian loket.
- Setelah bayar, Midtrans mengembalikan guru ke panel SITARA (folder yang sama dengan Portal Wali di **URL_PORTAL_WALI**).

## Dompet guru baru & bayar pakai QR dari HP (v1.8.2)
**Wajib setelah memperbarui backend:** ganti `Kode.gs`, `Guru.gs`, `Kasir.gs` → Deploy → Kelola deployment → Versi baru. Perbarui frontend dari zip v1.8.2 (termasuk layar kasir). Tidak perlu menjalankan setup lagi.

**Tampilan Dompet guru**
- Saldo tampil di kartu hijau-emas seperti kartu bank, dengan tombol mata untuk **menyembunyikan saldo** (diingat di HP masing-masing).
- Tombol bulat: **Isi saldo** (bila pembayaran online aktif), **Bayar QR**, **Kirim**, **Buat/Ganti PIN**.
- Ringkasan **Bulan ini** (masuk, keluar, belanja) dan **Riwayat** per tanggal dengan saringan Semua / Masuk / Keluar.

**Bayar pakai QR (pengganti kartu RFID)**
1. Guru: **Dompet → Bayar QR**. Muncul QR beserta hitung mundur. QR berganti otomatis dan hanya berlaku 10 menit, jadi tangkapan layar lama tidak bisa dipakai.
2. Kasir: pilih tab **QR** → arahkan kamera ke layar HP guru (tab yang sama dipakai untuk QR NISN santri).
3. Guru mengetik **PIN** di perangkat kasir, seperti saat memakai kartu.
- Guru harus sudah membuat PIN, dan HP guru perlu internet saat membuka QR. Kasir tetap bisa melayani saat offline; QR diperiksa ulang oleh server saat sinkron.
- Struk dan riwayat kasir mencatat cara bayar **QR Dompet Guru**.

## Laporan baru: unit usaha, rekap tunggakan per kelas, laporan bulanan pimpinan (v1.9.0)
**Wajib setelah memperbarui backend:** ganti `Kode.gs`, `Laporan.gs`, `Akses.gs`, `Admin.gs` → Deploy → Kelola deployment → Versi baru. Perbarui frontend dari zip v1.9.0 (ada berkas baru `js/lap-ekspor.js`). Tidak perlu menjalankan setup lagi.

**Isi kop & tanda tangan dulu:** Admin → **Pengaturan → tab "Kop & tanda tangan laporan"**: nama lembaga, alamat, telepon/email, kota, serta jabatan dan nama penanda tangan kiri (mis. *Mengetahui, Pengasuh*) dan kanan (mis. *Kepala Bagian Keuangan*). Semua PDF laporan memakai isian ini.

**Halaman Laporan**
- Jenis laporan tampil sebagai kartu dan dikelompokkan: **Pimpinan**, **Keuangan**, **Unit usaha**.
- Periode cepat: Hari ini, Minggu ini, Bulan ini, Bulan lalu, 3 bulan, Tahun ini, atau Pilih tanggal.
- Saringan baru sesuai jenis: unit, kelas, kamar, kategori, jenis tagihan, metode, petugas, unit usaha, kasir, tipe pembeli, cara bayar, status. Ada tombol **Hapus saringan**.
- Setiap laporan menampilkan 4 kartu ringkasan dan grafik, yang ikut berubah saat disaring.

**Laporan baru**
- **Penjualan unit usaha**: semua transaksi kantin/koperasi per kasir, kategori, pembeli (santri/guru), cara bayar (kartu, QR NISN, QR Dompet Guru), dan status pencairan.
- **Pencairan unit usaha**: bagi hasil pondok dan dana yang dibayarkan ke unit usaha.
- **Rekap tunggakan per kelas**: pilih rentang bulan (bawaan: tahun ajaran berjalan sejak Juli) dan jenis tagihan rutin. Tampil kartu tiap kelas (persen lunas, jumlah santri lunas, sisa) dan matriks santri × bulan (✓ lunas, ½ sebagian, ✗ belum). Klik kartu kelas untuk menyaring. Cocok dicetak dan diberikan ke wali kelas.
- **Laporan bulanan pimpinan**: satu bulan berisi penerimaan (harian & per jenis), tagihan dan tunggakan per unit, 10 tunggakan terbesar, kas (saldo awal–akhir), saldo uang saku & tabungan, tarik tunai, gaji guru, dan unit usaha, lengkap dengan perbandingan bulan lalu.

**Unduhan**
- **PDF**: berkop (logo, nama, alamat, garis ganda), judul, periode & saringan, kartu ringkasan, tabel dengan baris jumlah, dan blok tanda tangan. Jendela cetak terbuka; pilih **Simpan sebagai PDF**. Izinkan pop-up bila diminta.
- **Excel**: judul lembaga & laporan di atas, header hijau, garis tabel, angka berformat ribuan, baris jumlah, dan header beku. Laporan bulanan & rekap kelas berisi beberapa tabel dalam satu lembar.
- Transaksi yang dibatalkan tetap tampil, tetapi tidak ikut dijumlahkan.

**Siapa melihat apa**
| Peran | Laporan |
|---|---|
| Admin, Kabag | Semua |
| Staf | Keuangan (tanpa buku kas) |
| Admin Unit | Laporan keuangan unitnya sendiri |
| Pengasuh | Laporan bulanan pimpinan saja |
| Pengelola Unit Usaha | Penjualan & pencairan unit usahanya sendiri |

## Langganan SaaS & lisensi (v2.0.0)
SITARA kini bisa dijual berlangganan ke pondok lain. Setiap pondok memakai salinan SITARA sendiri (Apps Script + Sheets) yang **dimiliki akun Google vendor**, dan menanyakan status langganannya ke **SITARA Vendor** (konsol Super Admin, lihat `PANDUAN-VENDOR.md`).

**Wajib setelah memperbarui backend:** tambahkan berkas baru `Lisensi.gs`, ganti `Kode.gs` dan `Auth.gs`, lalu Deploy → Kelola deployment → Versi baru. Perbarui frontend dari zip v2.0.0 (berkas baru `js/lisensi.js`). Tidak perlu menjalankan setup lagi.

**Untuk pemakaian sendiri (tanpa langganan):** biarkan `LISENSI_URL` kosong. Pengecekan lisensi tidak berjalan dan SITARA bekerja seperti biasa.

**Menghubungkan SITARA pondok pelanggan ke konsol vendor**
1. Di konsol vendor: **Pondok pelanggan → Tambah pondok**, lalu **Buat kunci lisensi**. Salin tiga nilai yang muncul (hanya tampil sekali).
2. Di proyek Apps Script SITARA pondok itu: ⚙ **Setelan proyek → Script Properties** → tambahkan `LISENSI_URL` (URL /exec SITARA Vendor), `LISENSI_KODE`, `LISENSI_KUNCI`.
3. Jalankan fungsi **`cekLisensiSekarang`** dari editor. Log harus menulis **✅ Lisensi terhubung**.
4. Pastikan pemicu `pemicuMenit` aktif (dibuat oleh setup). SITARA mengecek ulang lisensi tiap jam.

**Yang dilihat pengguna**
- **7 hari sebelum habis:** Admin dan Kabag melihat pita kuning "Langganan SITARA berakhir dalam N hari" dengan tombol **Hubungi vendor** (WhatsApp). Pita bisa ditutup untuk hari itu.
- **Setelah lewat tanggal, atau bila vendor menangguhkan layanan:** semua halaman (panel pengurus, portal wali, kasir, pos, daftar nomor wali, verifikasi kuitansi) menampilkan layar **Gagal!** "Maaf, Aplikasi tidak dapat digunakan atau memasuki masa expired. Silahkan hubungi vendor." beserta tombol WhatsApp dan email vendor, serta **Periksa lagi**. Server juga menolak semua permintaan, jadi pemblokiran tidak bisa dilewati dari browser.
- **Setelah vendor mencatat pembayaran:** aplikasi terbuka lagi dalam ±2 menit, atau segera saat pengguna menekan **Periksa lagi**.
- Pembayaran online Midtrans dari wali tetap dicatat meskipun langganan habis, karena uangnya sudah terlanjur dibayar.

**Tanpa internet:** SITARA menyimpan tanggal akhir masa aktif yang terakhir diterima. Jika server vendor tidak bisa dihubungi, SITARA tetap berjalan sampai tanggal itu, lalu terkunci. Kasir yang sedang offline juga ikut terkunci begitu tanggalnya lewat.

**Keamanan:** kunci lisensi hanya disimpan di Script Properties (tidak pernah dikirim ke browser). Permintaan ke vendor dan jawabannya ditandatangani HMAC, jadi jawaban palsu atau yang diubah ditolak. Admin SITARA bisa melihat status langganannya, tetapi tidak bisa melihat kuncinya.

## Dompet Wali dan laporan pembeli teratas (v2.0.1)

**Memperbarui dari v2.0.0:**
1. Tempel ulang **semua** berkas `.gs`. Berkas barunya `DompetWali.gs`.
2. Jalankan **`setupAppEnvironment`** sekali lagi agar sheet `Wali` mendapat kolom PIN dompet. Data lama tidak berubah.
3. Buka **Deploy → Kelola deployment → Versi baru**.
4. Perbarui frontend dari ZIP v2.0.1. Berkas barunya `js/wali-dompet.js`. Pertahankan `js/config.js` milik Anda.

**Dompet Wali** adalah saldo milik wali, terpisah dari uang saku anak.
- **Isi saldo:** wali mengisi online lewat Portal Wali → **Dompet** → **Isi saldo** (Midtrans). Bisa juga tunai di **Loket** → **Isi dompet wali**; uang tunai ini masuk Kas Harian staf.
- **Belanja di koperasi atau kantin:** wali membuka **Bayar QR**, kasir memindai QR itu, lalu wali mengetik **PIN dompet**.
  - QR berganti otomatis dan berlaku 10 menit.
  - Pembayaran ini hanya bisa saat kasir online.
- **Bayar tagihan anak:** wali bisa membayar dari tab **Tagihan** (tombol **Bayar dari Dompet Wali**) atau dari tab **Dompet** (**Bayar tagihan**).
  - Pilih tagihan, lalu ketik PIN dompet. Tagihan langsung lunas tanpa biaya layanan.
  - Kuitansi muncul di tab Tagihan dengan metode **Dompet Wali**.
  - Pembayaran ini bukan uang tunai, jadi tidak masuk Kas Harian staf.
  - Bila kuitansinya dibatalkan lewat Pembatalan Kuitansi, uangnya kembali ke dompet wali.
- **Kirim ke anak:** saldo dikirim ke uang saku atau tabungan anak dengan PIN dompet. Batas sekali kirim diatur di Pengaturan → `MAKS_KIRIM_WALI`.
- **PIN dompet:** 6 angka, dibuat wali sendiri, dan berbeda dengan PIN masuk Portal Wali. Bila salah 3 kali, dompet terkunci 15 menit.
- **Tidak ada tarik tunai** dari dompet wali.
- **Mematikan fitur:** isi Pengaturan → `DOMPET_WALI_AKTIF` dengan `tidak`.

**Laporan baru** ada di grup **Unit usaha**: **Pembeli belanja terbanyak** dan **Pembeli paling sering**.
- Laporan ini memberi peringkat santri, guru, dan wali santri dalam periode yang dipilih.
- Kolomnya: jumlah transaksi, total belanja, rata-rata, usaha favorit, kategori favorit, dan waktu belanja terakhir.
- Saringan kategori pembeli tersedia, dan laporan bisa diunduh ke Excel atau PDF.
- Pengelola unit usaha hanya melihat usahanya sendiri.

## Absensi malam dengan pindai kartu santri (v2.0.29)

**Berkas backend yang berubah (3):** `Izin.gs`, `Setup.gs`, `Kode.gs`. Frontend: zip baru.

**Langkah pemasangan:**
1. Ganti isi 3 berkas di atas di Apps Script.
2. Jalankan **`setupAppEnvironment`** sekali lagi. Fungsi ini menambah kolom `cara` dan `waktu_pindai` di tab **Absensi**.
3. **Deploy → Kelola deployment → ✎ → Versi baru → Deploy.**
4. Unggah frontend baru ke GitHub.

**Cara memakai (musyrif):**
1. Buka **Absensi Malam** → tekan **Absen dengan pindai kartu**. Kamera HP menyala dan semua santri berstatus **Belum**, kecuali yang sedang di luar pondok (otomatis Izin).
2. Santri bergantian menunjukkan **QR NISN** di kartunya ke kamera. Setiap pindaian berhasil berbunyi, ditandai **Hadir** beserta jamnya, dan penghitung bertambah ("12 dari 20").
3. Kartu santri kamar lain atau kartu asing ditolak dengan bunyi gagal. Kartu yang sudah dipindai diabaikan.
4. Tanpa kamera: pakai **pembaca kartu RFID** (tempel kartu) atau ketik NISN di kolom yang tersedia, lalu Enter.
5. Tekan **Selesai memindai**. Bila masih ada yang belum, pilih **Tandai Alpa**, atau **Pilih manual** untuk mengisi Izin/Sakit satu per satu.
6. Tekan **Kirim absensi** seperti biasa. Absensi tidak bisa dikirim selama masih ada santri berstatus Belum.

**Catatan:**
- Cara manual (H/I/S/A tanpa pindai) tetap tersedia.
- Server mencatat siapa yang hadir **lewat pindai** beserta jam pindainya, sehingga Pengasuh/Perizinan bisa membedakan absen pindai dan manual (tanda "dipindai").
- Santri alpa tetap diteruskan ke Sistem Kedisiplinan.

## Mitra usaha luar pondok (v2.0.28)

**Berkas backend yang berubah (5):** `Kasir.gs`, `Pencairan.gs`, `Admin.gs`, `Setup.gs`, `Kode.gs`. Frontend: zip baru.

**Langkah pemasangan:**
1. Ganti isi 5 berkas di atas di Apps Script.
2. Jalankan **`setupAppEnvironment`** sekali lagi. Fungsi ini menambah kolom `mitra`, `pemilik`, `no_wa_pemilik`, `alamat`, dan `mulai_kerjasama` di tab **Unit_Usaha**.
3. **Deploy → Kelola deployment → ✎ → Versi baru → Deploy.**
4. Unggah frontend baru ke GitHub.

**⚠️ Sebelum mitra luar menerima pembayaran:** konsultasikan status uang elektronik pondok ke Bank Indonesia atau konsultan hukum. Saldo yang hanya dipakai di unit milik pondok termasuk *closed loop*. Dipakai di toko milik pihak luar, statusnya bisa berubah. Halaman Unit Usaha menampilkan **total saldo belanja pengguna (dana float)** dibandingkan dengan batas Rp1 miliar. Semua mitra luar bisa ditutup sekaligus dengan Pengaturan **`MITRA_LUAR_AKTIF` = tidak**.

**Mendaftarkan mitra (Admin):**
- Buka **Unit Usaha → Tambah Unit Usaha → Kepemilikan: Mitra luar pondok**, lalu isi nama pemilik, WA pemilik, alamat, dan **Bagi hasil ke Kopontren (%)** (saran 1–3%).
- Buat akun **Kasir** untuk mitra di menu Pengguna & Peran (peran KASIR, unit usaha = mitra itu). Bila pemilik ingin melihat penjualannya, buat juga peran **Pengelola Unit Usaha**.
- QR toko (v2.0.27) juga bisa dibuka dan dicetak untuk mitra oleh Admin, atau oleh pemilik bila ia diberi peran Pengelola Unit Usaha.

**Belanja:** santri (kartu RFID / QR NISN + PIN), guru, dan wali (QR dompet, kartu keluarga, pindai QR kasir, QR toko) bisa berbelanja di mitra luar seperti di kantin pondok. Batas jajan santri dan blokir unit usaha oleh wali tetap berlaku.

**Bagi hasil:** dibebankan ke mitra, bukan ke pembeli. Persen dipotong dari penjualan saat pencairan dan masuk **pendapatan Kopontren**. Mitra tidak boleh menambah "biaya admin" ke pembeli yang membayar dengan SITARA.

**Pencairan (selalu tunai di loket):**
1. Kabag/Bendahara (atau pemilik bila punya peran Pengelola) mengajukan pencairan.
2. Manajer Kopontren / Bendahara menyetujui. Untuk mitra luar, cara penyerahan otomatis "diambil di loket".
3. Teller (Staf Keuangan) menyerahkan uang tunai kepada **pemilik terdaftar** (nama terisi otomatis) dan mencetak bukti untuk ditandatangani. Uang keluar dari laci teller dan **tidak masuk Kas Unit Usaha** pondok.

**Pengaturan baru yang bisa diisi dari Pengaturan:** `MITRA_LUAR_AKTIF`, `MAKS_BAYAR_QR_TOKO`, dan `KONTAK_PERIZINAN`. Dua yang terakhir sudah disebut di panduan v2.0.24 dan v2.0.27, tetapi baru bisa diisi dari dashboard mulai versi ini.

## QR toko: QR tetap per kantin/koperasi, dicetak & ditempel (v2.0.27)

**Berkas backend yang berubah (5):** `Kasir.gs`, `DompetWali.gs`, `Guru.gs`, `Setup.gs`, `Kode.gs`. Frontend: zip baru.

**Langkah pemasangan:**
1. Ganti isi 5 berkas di atas di Apps Script.
2. Jalankan **`setupAppEnvironment`** sekali lagi. Fungsi ini menambah kolom `qr_versi` dan `qr_aktif` di tab **Unit_Usaha**.
3. **Deploy → Kelola deployment → ✎ → Versi baru → Deploy.**
4. Unggah frontend baru ke GitHub, lalu tutup dan buka lagi aplikasi kasir.
5. (Opsional) Di **Pengaturan**, isi `MAKS_BAYAR_QR_TOKO` (bawaan Rp500.000 per pembayaran).

**Membuka & mencetak (Admin atau pengelola unit usaha):**
- Buka **Unit Usaha → pilih unit → QR bayar toko** (pengelola: tombol yang sama di Ringkasan Penjualan).
- Tekan **Buka pembayaran QR**, lalu **Cetak lembar QR (A5)**. Saat mencetak, pilih kertas **A5** (atau A4, lalu potong) dengan skala **100%**.
- Laminasi lembarnya dan tempel di meja kasir.
- **Hanya Admin dan Pengelola Unit Usaha** (untuk unitnya sendiri) yang bisa melihat dan mencetak QR toko. Kasir, Kabag, Bendahara, dan staf tidak bisa membukanya; kasir cukup menerima pemberitahuan pembayaran masuk.

**Cara bayar (wali & guru):**
1. Wali: Portal Wali → Dompet → **Pindai kasir**. Guru: SITARA → Dompet → **Pindai kasir**. Arahkan kamera ke QR yang ditempel.
2. Ketik **nominal** sesuai harga dari kasir dan pilih **kategori**.
3. Ketik **PIN dompet di HP sendiri** → **Bayar**.
4. Tunjukkan layar **"Berhasil"** ke kasir. Layar ini menampilkan jam yang terus berjalan, sehingga tangkapan layar lama mudah dikenali.

**Di layar kasir:** muncul kartu hijau **"Pembayaran masuk · QR toko"** disertai bunyi, berisi nominal, nama pembeli (wali/guru), dan kategori.
- Kasir mencocokkan nominal, lalu menekan **Oke, sesuai**.
- Bila nominal salah, tekan **Batalkan** (maksimal 15 menit). Saldo kembali ke pembeli, dan pembeli membayar ulang dengan nominal yang benar.
- Transaksi QR toko juga tampil di **Riwayat** dengan tanda "QR toko".

**Keamanan:**
- QR ditandatangani `HMAC_QR_SECRET`, jadi tidak bisa dipalsukan.
- Bila lembar hilang, rusak, atau dicurigai ditimpa QR lain, tekan **Ganti QR**. Lembar lama langsung tidak berlaku; cetak dan tempel yang baru.
- **Tutup pembayaran QR** menghentikan semua pembayaran ke unit itu.
- Pembayaran yang terkirim ulang karena sinyal putus tidak memotong saldo dua kali.

## Guru juga bisa membayar dengan memindai QR kasir (v2.0.26)

**Berkas backend yang berubah (4):** `Kasir.gs`, `DompetWali.gs`, `Guru.gs`, `Kode.gs`. Frontend: zip baru. Tidak perlu menjalankan setupAppEnvironment (kecuali v2.0.25 belum dipasang; ikuti juga langkah v2.0.25 di bawah).

**Langkah pemasangan:** ganti isi 4 berkas → **Deploy → Kelola deployment → ✎ → Versi baru → Deploy** → unggah frontend baru.

**Cara kerja:**
- **Kasir:** ketuk **Bayar dari HP (wali / guru pindai QR kasir)** → pilih kategori & nominal → **Tampilkan QR tagihan**.
- **Guru:** buka SITARA → **Dompet** → **Pindai kasir** → arahkan kamera ke QR → periksa rincian → ketik **PIN Dompet Guru di HP sendiri** → **Bayar**.
- Wali tetap lewat Portal Wali → Dompet → Pindai kasir. Satu QR tagihan bisa dibayar wali atau guru (siapa pun yang memindai lebih dulu dan PIN-nya benar).
- Struk menulis metode "Pindai QR Kasir (Dompet Guru)" atau "(Dompet Wali)". Salah PIN 3 kali tetap mengunci PIN guru 15 menit, sama seperti di kasir.

## Kartu bayar keluarga & bayar dengan memindai QR kasir (v2.0.25)

**Berkas backend yang berubah (5):** `Mahram.gs`, `Kasir.gs`, `DompetWali.gs`, `Setup.gs`, `Kode.gs`. Frontend: zip baru (wajib diunggah ulang).

**Langkah pemasangan:**
1. Ganti isi 5 berkas di atas di Apps Script.
2. Jalankan **`setupAppEnvironment`** sekali lagi. Fungsi ini menambah kolom kartu bayar di tab **Mahram** dan kolom `id_kartu` di **Transaksi_Usaha**. Data lama tidak terhapus.
3. **Deploy → Kelola deployment → ✎ → Versi baru → Deploy.**
4. Unggah frontend baru ke GitHub. Di HP kasir dan HP wali, tutup aplikasi lalu buka lagi.

**1. Kartu mahram sebagai kartu bayar keluarga**
- Wali mengaktifkannya di **Portal Wali → Dompet → Kartu bayar keluarga** (atau dari detail kartu di tab Izin): nyalakan **Bisa dipakai membayar**, pilih **batas belanja per hari** (Rp10.000–Rp1.000.000, bawaan Rp100.000), buat **PIN kartu** 6 angka, lalu konfirmasi dengan **PIN Dompet Wali**.
- PIN kartu milik pemegang kartu (misalnya ibu) dan harus berbeda dengan PIN Dompet Wali. Salah PIN 3 kali hanya mengunci kartu itu selama 15 menit; Dompet Wali tetap bisa dipakai.
- **Di kasir:** pilih **QR NISN**, pindai QR kartu mahram. Layar menampilkan **foto pemegang kartu**, saldo Dompet Wali, dan sisa batas hari ini. Kasir mencocokkan wajah, memilih kategori & nominal, lalu pemegang kartu mengetik **PIN kartu**.
- Saldo dipotong dari Dompet Wali. Riwayat dompet wali menulis siapa yang belanja (misalnya "Kantin Putra · Makanan · kartu Siti Aminah").
- Hanya bisa saat kasir **online** (tidak masuk antrean offline).
- **Ganti kartu**, **cabut**, atau kartu kedaluwarsa langsung menghentikan pembayaran. Setelah Ganti kartu, kartu baru langsung bisa dipakai dengan PIN dan batas yang sama.

**2. Wali membayar dengan memindai QR di layar kasir**
- **Di kasir:** ketuk **Wali bayar dari HP (pindai QR kasir)** → pilih kategori & nominal → **Tampilkan QR tagihan**. QR berlaku 5 menit.
- **Di HP wali:** **Portal Wali → Dompet → Pindai kasir** → arahkan kamera ke QR → periksa nama kantin/koperasi, kategori, dan nominal → ketik **PIN dompet di HP sendiri** → **Bayar**.
- Layar kasir otomatis berubah menjadi "Transaksi berhasil" dan struk bisa dicetak. Saldo wali tidak ditampilkan ke kasir.
- PIN tidak pernah diketik di perangkat kasir. Tagihan yang sudah dibayar, dibatalkan kasir, atau kedaluwarsa tidak bisa dibayar lagi. Transaksi bisa dibatalkan kasir seperti biasa (saldo kembali ke dompet wali).
- Cara lama (wali menunjukkan **QR saya** lalu mengetik PIN di perangkat kasir) tetap tersedia.

## Kartu Mahram: cetak kartu, pengajuan wali, pindai di pos (v2.0.24)

**Berkas backend baru (1):** `Mahram.gs`. **Berkas yang berubah (7):** `Setup.gs`, `Izin.gs`, `Integrasi.gs`, `Akses.gs`, `Keuangan.gs`, `Data.gs`, `Kode.gs`. Frontend: zip baru (wajib diunggah ulang).

**Langkah pemasangan:**
1. Di Apps Script, buat berkas baru **+ → Skrip → `Mahram`** lalu tempel isinya. Ganti isi 7 berkas yang berubah.
2. Jalankan **`setupAppEnvironment`** sekali lagi. Data lama tidak terhapus. Fungsi ini membuat tab **Mahram**, folder Drive **Foto_Mahram** (privat), kolom `keluar_mahram` di Perizinan, dan kolom `id_mahram` di Sambangan.
3. **Deploy → Kelola deployment → ✎ → Versi baru → Deploy.**
4. Unggah frontend baru ke GitHub. Di HP, tutup aplikasi lalu buka lagi.
5. (Opsional) Di **Pengaturan**, isi `KONTAK_PERIZINAN` (nomor kantor perizinan, dicetak di balik kartu) dan `JADWAL_SAMBANGAN` (mis. `Ahad 08.00–15.00`).

**Cara kerja:**
- **Satu kartu untuk satu orang** (ayah, ibu, kakek, paman, dst.). Satu kartu bisa berlaku untuk beberapa anak dari wali yang sama.
- **Wali mengajukan** di Portal Wali → tab **Izin** → bagian **Kartu mahram** → **Daftarkan mahram** (atau menu **Layanan → Kartu mahram**). Foto wajah wajib dan diambil langsung dari kamera HP; foto dipotong otomatis 4:5. Wali bisa membatalkan selama masih menunggu.
- **Petugas Perizinan (atau Admin)** membuka menu **Kesantrian → Kartu Mahram**. Pengajuan baru juga muncul di **Perlu Tindakan**. Petugas mencocokkan foto dan hubungan, menentukan masa berlaku (bawaan: akhir tahun ajaran, 30 Juni), lalu **Setujui** atau **Tolak** dengan alasan. Wali menerima WhatsApp hasilnya. Wali yang datang langsung ke kantor bisa didaftarkan petugas lewat **Tambah mahram**; kartunya langsung aktif. Pengasuh hanya bisa melihat.
- **Cetak:** di tab **Belum dicetak**, centang kartu → **Cetak kartu** → pilih bolak-balik. Kartu berukuran **ID 85,6 × 54 mm**, 10 kartu per lembar A4, dengan tanda potong. Saat mencetak, pilih kertas **A4**, skala **100%**, **tanpa margin**, dan bila bolak-balik, **balik pada sisi panjang**. Potong mengikuti tanda sudut, lalu laminasi.
- **Kartu hilang atau rusak:** buka kartu → **Ganti kartu**. QR kartu lama langsung ditolak di pos ("KARTU SUDAH DIGANTI"), lalu cetak kartu baru. **Cabut** dipakai bila orang itu tidak lagi boleh menjenguk atau menjemput.
- **Di pos gerbang:** pindai QR kartu mahram di kolom pindai yang sama dengan kartu santri (pembaca QR atau kamera). Layar menampilkan **foto besar**, nama, hubungan, dan status setiap santri. Petugas mencocokkan wajah, lalu menekan **Catat sambangan** (nama, hubungan, dan HP terisi otomatis dari kartu) atau **Dijemput · catat KELUAR** bila santri punya izin yang sudah siap. QR palsu, kartu yang dicabut, dan kartu kedaluwarsa ditolak. Saat kartu santri dipindai, daftar mahram terdaftar santri itu juga tampil.
- QR ditandatangani dengan `HMAC_QR_SECRET` dari Script Properties, sehingga tidak bisa dipalsukan. Foto disimpan privat di Drive dan hanya dikirim ke petugas, wali pemilik, dan pos.

## Perbaikan tampilan HP & ikon menu baru (v2.0.23)

**Berkas backend yang berubah (2):** `Keuangan.gs`, `Kode.gs`. Frontend: zip baru (wajib diunggah ulang).

**Langkah:** ganti 2 berkas backend → **Deploy → Versi baru** → unggah frontend baru. Di HP, tutup aplikasi atau tab lalu buka lagi agar versi baru termuat.

- **Perbaikan:** di v2.0.22, bagian bawah beranda yang panjang di HP bisa tertutup latar hijau tua sehingga tulisan tidak terbaca. Sekarang latar gelap hanya dipakai layar pembuka.
- **Peringatan sinkronisasi SIDAYA** ("Kirim ke SIDAYA gagal", "… data ditolak ADAYA") tidak lagi tampil di beranda. Statusnya tetap bisa dilihat di menu **Notifikasi & Integrasi**.
- **Ikon menu beranda (HP)** kini berupa petak bergradasi dengan ikon putih, kilau di bagian atas, dan bayangan berwarna. Saat beranda pertama dibuka, petak muncul bertahap. Lencana jumlah juga diberi gradasi.

## Aplikasi lebih cepat & layar pembuka baru (v2.0.22)

**Berkas backend yang berubah (2):** `Kasir.gs`, `Kode.gs`. Frontend: zip baru (wajib diunggah ulang).

**Langkah setelah memperbarui:** ganti 2 berkas backend → **Deploy → Versi baru** → unggah frontend baru. Tidak perlu menjalankan `setupAppEnvironment`.

**Yang berubah:**
- **Frontend dikemas ringkas.** Di halaman panel, 28 berkas JavaScript kini digabung menjadi satu berkas yang dikecilkan (`js/index.min.js`), dan CSS juga dikecilkan. Hal yang sama berlaku untuk halaman wali, kasir, dan pos. Kode sumber tidak berubah; yang berubah hanya isi zip.
- **Boot dini.** Saat aplikasi dibuka, permintaan data beranda langsung dikirim ke server sambil JavaScript diunduh, tidak lagi menunggu unduhan selesai.
- **Layar pembuka tampil seketika.** CSS-nya ditanam langsung di halaman: cincin emas berputar mengelilingi logo, denyut cahaya, judul yang muncul huruf demi huruf, latar yang bergerak pelan, dan teks status. Layar ini tetap tampil sampai halaman siap, lalu memudar halus. Pengguna yang mengaktifkan *kurangi gerakan* di HP-nya melihat versi tanpa animasi.
- **Bilah progres dan kerangka muat** di atas halaman diberi warna emas–hijau yang berkilau.
- **Data dimuat lebih dulu dengan benar.** Ada aksi baca yang tadinya terbaca sebagai aksi tulis, sehingga hasil ambil-lebih-dulu dibuang. Kini semua menu yang didekati kursor atau jari langsung tampil saat diklik. Tagihan, Laporan, Kas Unit Usaha, Notifikasi, dan Absensi tidak lagi menunggu server saat dibuka ulang.
- **Perbaikan untuk Bendahara:** menu **Kas Harian** kini menampilkan setoran staf dan Buku Kas (hanya lihat, sebelumnya muncul galat), dan menu **Unit Usaha** bisa dibuka (hanya lihat).

**Hasil pengukuran** (latensi server 1 detik, jaringan HP 4G lambat):

| Momen | Sebelum | Sesudah |
|---|---|---|
| Layar pertama tampil | 1,13 dtk | **0,33 dtk** |
| Buka aplikasi pertama kali | 3,2 dtk | **2,0 dtk** |
| Muat ulang (F5) | 0,16 dtk | 0,10 dtk |
| Membuka menu yang sudah didekati kursor | 1,0 dtk | **< 0,02 dtk** |
| Kembali ke menu yang pernah dibuka | hingga 1,0 dtk | **< 0,02 dtk** |

## Bagi hasil unit usaha masuk ke KOPONTREN ANNUR (v2.0.21)

**Berkas backend yang berubah (4):** `Kode.gs`, `Kopontren.gs`, `Pencairan.gs`, `Setup.gs`. Frontend: zip baru.

**Langkah setelah memperbarui:** ganti 4 berkas di atas → **jalankan `setupAppEnvironment` sekali** (membuat tab `Pendapatan_Kopontren`) → **Deploy → Versi baru** → unggah frontend baru.

**Yang berubah:**
- Saat pencairan unit usaha disetujui, **bagi hasil** (persen yang diatur per unit usaha) menjadi **pendapatan KOPONTREN ANNUR**. Bagi hasil tidak lagi dicatat di Buku Kas pondok, dan tetap **tidak dikirim ke SIDAYA**.
- Uang fisik bagi hasil tetap di kas yang membayar pencairan. Bila Manajer yang mencairkan, uangnya sudah di kas Kopontren. Bila dibayar dari Buku Kas atau loket, uangnya masih di kas pondok dan ikut terhitung di **Masih di kas pondok**, lalu Kabag menyerahkannya lewat **Serahkan ke Kopontren** seperti dana titipan.
- Menu **Kopontren → Pendapatan** menampilkan dana milik Kopontren, bagi hasil dan belanja bulan ini, serta mutasinya.
- **Catat belanja:** Manajer Kopontren langsung mencatat belanja (kategori, nominal, keperluan, foto nota opsional). Uang diambil dari kas Kopontren. Yang boleh dibelanjakan hanya dana milik Kopontren, bukan dana titipan santri. Belanja yang salah catat bisa dibatalkan pencatatnya dalam 24 jam, dengan alasan.
- Ringkasan dan rekonsiliasi sekarang memuat baris **Dana milik Kopontren (bagi hasil)**, dan total disebut "dana yang dikelola".

**Bagi hasil lama (sebelum v2.0.21):** Bendahara membuka **Kopontren → Pendapatan** lalu klik **Pindahkan ke KOPONTREN ANNUR**. Total bagi hasil yang tercatat di Buku Kas pondok menjadi saldo awal dana milik Kopontren. Langkah ini hanya sekali.
- Buku Kas pondok tidak diubah.
- Angka *Masih di kas pondok* akan naik sebesar jumlah itu, dan Kabag menyerahkan uangnya ke Kopontren.
- Kalau sebagian bagi hasil lama sudah terpakai untuk keperluan pondok, rekonsiliasi akan menandai *Kas pondok tidak cukup*. Bahas penyelesaiannya dengan pimpinan.

## Pengendalian dana titipan Kopontren: opname, batas tunai, rekonsiliasi (v2.0.20)

**Berkas backend yang berubah (7):** `Admin.gs`, `Akses.gs`, `Keuangan.gs`, `Kode.gs`, `Kopontren.gs`, `Opname.gs`, `Setup.gs`. Frontend: zip baru.

**Langkah setelah memperbarui:** ganti 7 berkas di atas → **jalankan `setupAppEnvironment` sekali** (membuat tab `Setor_Kopontren`, `Rekon_Titipan`, dan menambah kolom `kas` di `Opname_Kas`; data lama tidak berubah) → **Deploy → Versi baru** → unggah frontend baru.

**1. Opname kas Kopontren** (menu **Opname Kas**)
- Manajer Kopontren menghitung uang fisik per pecahan, lalu **Bendahara** mengesahkan. Selisih dibukukan sebagai *Koreksi selisih opname* di kas Kopontren, bukan di Buku Kas pondok.
- Bendahara boleh melakukan **opname mendadak** kas Kopontren (pilih tab **Kas Kopontren** di halaman Opname Kas), lalu Manajer yang mengesahkan.
- Opname kas pondok tetap seperti biasa (Kabag ↔ Bendahara).
- Mulai tanggal 25, Manajer mendapat pengingat bila opname bulan ini belum dibuat.

**2. Batas tunai & perkiraan kebutuhan** (menu **Kopontren → Kas & batas**)
- **Uang tunai tersedia** = kas Kopontren + dana titipan yang masih di kas pondok.
- **Batas bawah** = rata-rata uang keluar per hari (tarik tunai + pencairan usaha, 4 pekan terakhir) × hari cadangan + yang sudah pasti keluar (tarik tunai menunggu/disetujui, pencairan usaha menunggu/disetujui).
- **Batas atas** = jumlah maksimal uang tunai di kas Kopontren (bawaan Rp10.000.000).
- **Perkiraan 7 hari** dihitung dari rata-rata hari yang sama selama 4 pekan terakhir. Menjelang libur atau kepulangan santri, siapkan lebih dari perkiraan.
- Di bawah batas bawah → saran minta tarik tunai pos titipan dari rekening. Di atas batas atas → saran setor ke rekening. Saran muncul di beranda dan Perlu Tindakan Manajer.
- Admin mengatur batas di **Pengaturan → Batas & Ambang**: *Batas atas uang tunai kas Kopontren* dan *Cadangan uang tunai Kopontren (hari)*.

**3. Setor ke rekening** (menu **Kopontren → Kas & batas → Ajukan setor**)
Manajer mengajukan nominal dan pos titipan tujuan, menyetor uangnya di bank, lalu **Bendahara** mengonfirmasi dengan nomor slip setelah dana terlihat di mutasi rekening. Baru saat itu kas Kopontren berkurang dan pos titipan di Buku Bank bertambah.

**4. Rekonsiliasi bulanan** (menu **Kopontren → Rekonsiliasi**)
- Menampilkan kewajiban (uang saku, tabungan, saldo guru, Dompet Wali, belum dibayar ke unit usaha) di samping tempat uangnya berada (rekening, kas Kopontren, kas pondok).
- Pemeriksaan otomatis: kas pondok cukup menutup dana titipan yang belum diserahkan, opname kas Kopontren, pos titipan di rekening tidak minus, saldo minus, santri tidak aktif yang masih punya saldo, dan saldo yang tidak bergerak 60 hari.
- Manajer klik **Buat rekonsiliasi** (sebaiknya setelah opname bulan itu disahkan). Bila ada temuan *Masalah*, penjelasan dan rencana tindak lanjut wajib diisi. **Bendahara** mengesahkan. Berita acara ber-QR bisa dicetak atau disimpan sebagai PDF.
- Angka di berita acara disimpan saat dibuat dan tidak berubah walau data bergerak.

**Rekonsiliasi pertama mungkin langsung menunjukkan *Kas pondok tidak cukup menutup dana titipan*.** Ini biasanya terjadi bila saldo awal santri dimasukkan saat migrasi tanpa uang fisik yang tercatat di kas. Hitung uang titipan yang benar-benar ada:
- kalau uangnya dipegang Kopontren, catat lewat opname kas Kopontren (selisih lebih tercatat otomatis);
- kalau masih di kas pondok, catat lewat opname kas pondok.
Sisanya adalah selisih yang perlu dibahas dengan pimpinan.

## Unit KOPONTREN ANNUR mengelola dana titipan (v2.0.19)

**Berkas backend baru (1):** `Kopontren.gs`.
**Berkas backend yang berubah (13):** `Admin.gs`, `Akses.gs`, `Auth.gs`, `Data.gs`, `DompetWali.gs`, `Guru.gs`, `Keuangan.gs`, `Kode.gs`, `Laporan.gs`, `Pencairan.gs`, `Rekening.gs`, `Setup.gs`, `Tarik.gs`. Frontend: zip baru.

KOPONTREN ANNUR menjadi unit yang memegang dana titipan, yaitu uang saku & tabungan santri, saldo guru, dan Dompet Wali. Peran barunya **Manajer Kopontren**.

| Urusan | Sebelumnya | Mulai v2.0.19 |
|---|---|---|
| Setor & tarik titipan di loket | Loket pusat | Tetap loket pusat |
| Uang titipan tunai dari loket | Tinggal di kas pondok | Kabag menyerahkan ke kas Kopontren, Manajer menghitung lalu **Terima** |
| Kas loket menipis | – | Manajer mengembalikan dana ke kas pondok, Kabag menghitung lalu **Terima** |
| Persetujuan tarik tunai santri/guru/wali | Kabag (+ Bendahara bila ≥ ambang) | **Manajer Kopontren** (+ Bendahara bila ≥ ambang) |
| Pencairan penjualan unit usaha | Kabag / Bendahara | **Manajer Kopontren** / Bendahara. Bila Manajer yang mencairkan, uang dibayar dari kas Kopontren |
| Tarik tunai rekening, pos titipan | Kabag meminta → masuk Buku Kas pondok | **Manajer meminta** → Bendahara mencairkan → masuk **kas Kopontren** |
| Tarik tunai rekening, pos pendapatan | Kabag | Tetap Kabag |
| Uang dari isi saldo online | Rekening yayasan | Tetap rekening yayasan |
| Kas unit usaha | Terpisah | Tetap terpisah |

Serah terima dan mutasi kas Kopontren tidak dikirim ke SIDAYA, karena itu uang titipan, bukan pendapatan.

**Langkah setelah memperbarui:**
1. Ganti/tambah berkas backend di atas, lalu **jalankan `setupAppEnvironment` sekali**. Tab baru `Kas_Kopontren` dan `Serah_Kopontren` akan dibuat. Data lama tidak berubah.
2. **Deploy → Kelola deployment → pensil → Versi baru → Deploy.**
3. Unggah frontend baru (`git add .` → `git commit` → `git push`).
4. Admin: **Pengguna & Peran** → tambah akun Manajer Kopontren (peran **Manajer Kopontren**).
5. Kabag buka menu **Kopontren**. Kartu **Masih di kas pondok** menunjukkan dana titipan yang selama ini tersimpan di kas pondok. Klik **Serahkan ke Kopontren**, isi nominal sesuai uang fisik yang diserahkan, lalu Manajer menghitung dan menekan **Terima**. Boleh dicicil dalam beberapa kali serah terima.
6. Bila ingin, ganti nama unit di **Pengaturan → Umum → Nama unit pengelola dana titipan** (bawaan `KOPONTREN ANNUR`).

**Rumus di menu Kopontren:** *Masih di kas pondok* = total dana titipan − dana di rekening (pos titipan) − kas Kopontren. Angka ini naik saat loket menerima titipan atau dana gaji guru, dan turun saat loket melayani tarik tunai. Di beranda Kabag muncul pengingat bila angkanya ≥ Rp1.000.000.

Yang **tidak** berubah: tutup kas & penerimaan setoran loket tetap oleh Kabag, karena uang loket masuk ke Kabag. Persetujuan pembatalan kuitansi juga tetap Kabag/Bendahara.

## Riwayat integrasi lebih jelas (v2.0.18)

**Berkas backend yang berubah (3):** `Integrasi.gs`, `Keuangan.gs`, `Kode.gs`. Frontend: zip baru.

- Riwayat pengiriman kini menyebut tujuan yang benar: **SIDAYA**, **Kedisiplinan**, atau **SINAYA**. Kiriman nomor wali (jenis `wali`) sebelumnya keliru tertulis "Kedisiplinan".
- Tombol **Kirim ulang yang gagal** kini berlaku untuk Kedisiplinan dan SINAYA. Baris SIDAYA yang ditolak tidak perlu tombol ini: otomatis dicoba lagi setiap kirim.
- Dashboard memberi peringatan bila nomor wali gagal terkirim ke SINAYA.

Galat `Aksi tidak dikenal: terima.wali.sitara` berarti SINAYA belum dipasangi `PenerimaWaliSitara.gs`. Lihat PANDUAN-PENERIMA-SITARA.md bagian C, lalu klik **Kirim ulang yang gagal**.

## Kirim ke SIDAYA dengan kontrak SIDAYA v1.1 (v2.0.17)

**Berkas backend yang berubah (7):** `Integrasi.gs`, `Keuangan.gs`, `Laporan.gs`, `Rekening.gs`, `Admin.gs`, `Akses.gs`, `Kode.gs`. Frontend: zip baru.

- Kiriman ke SIDAYA kini memakai aksi bawaan SIDAYA: `setoran.terima` (tutup kas yang sudah diterima Kabag, per unit), `settlement.terima` (pembayaran online yang cair, per unit, beserta biaya), dan `setoran.koreksi` (kuitansi dibatalkan setelah disetor). Format lama `terima.sitara` tidak dipakai lagi.
- SIDAYA menjawab per baris. Baris yang ditolak tampil di **Notifikasi & Integrasi** dengan alasannya dan dicoba lagi tiap malam. Dashboard menampilkan peringatan bila ada yang ditolak.
- Tombol baru **Cek kecocokan setoran**: membandingkan total setoran tunai per unit per tanggal (31 hari) dengan catatan SIDAYA.
- Pengaturan baru (Admin Pusat): **Kirim data mulai tanggal** dan **Nama tahun anggaran di SIDAYA** (tahun ajaran `2026/2027` atau tahun kalender `2026`).
- Bendahara kini bisa membuka **Notifikasi & Integrasi** (status, kirim, cek kecocokan) tanpa melihat URL dan kunci.

**Langkah setelah memasang:**
1. Pasang **SIDAYA v1.2.1** (atau minimal v1.2.0) dan isi **Kunci API SITARA** di SIDAYA → Pengaturan → Keamanan.
2. Di SIDAYA, buat tahun anggaran `2026/2027` (status Aktif), atau di SITARA pilih *Tahun kalender* bila SIDAYA tetap memakai `2026`.
3. Di SITARA, isi URL `/exec` dan kunci SIDAYA yang sama, atur **Kirim data mulai tanggal** bila data lama tidak perlu dikirim, lalu **Kirim sekarang**.

Tidak perlu menjalankan `setupAppEnvironment`.

## Admin Pusat dan Bendahara dipisah (v2.0.16)

**Berkas backend yang berubah (20):** `Admin.gs`, `Akses.gs`, `Auth.gs`, `Data.gs`, `DompetWali.gs`, `Gaji.gs`, `Guru.gs`, `Integrasi.gs`, `KasUsaha.gs`, `Keuangan.gs`, `Kode.gs`, `Koreksi.gs`, `Laporan.gs`, `Online.gs`, `Opname.gs`, `Pencairan.gs`, `Rekening.gs`, `Tarik.gs`, `UbahTagihan.gs`, `Wali.gs`.

| Peran | Memegang | Lihat saja |
|---|---|---|
| **Admin Pusat** (dulu Admin / Bendahara) | Pengguna & peran, akun wali, pengajuan nomor wali, pengaturan, notifikasi & integrasi, sinkron SINAYA, kartu santri, data guru, kesantrian, log | Tagihan, pembayaran, Buku Kas, rekening, laporan, gaji, opname |
| **Bendahara** (baru) | Tarif & jenis tagihan, kalender & potongan, terbitkan tagihan bulanan, tagihan insidental langsung, ubah tagihan & tarif khusus, dispensasi, mencairkan tarik tunai rekening, cek saldo bank, gaji guru (mengajukan), penyetuju kedua (tarik tunai besar, koreksi kuitansi, opname, pencairan usaha), menerima setoran kas unit usaha | – |

**Langkah setelah memasang (wajib):**

1. Masuk sebagai Admin Pusat. Di **Perlu Tindakan** muncul peringatan *"Belum ada Bendahara"*.
2. Buka **Pengguna & Peran**, tambahkan peran **Bendahara** kepada orang yang ditunjuk (boleh akun baru atau akun yang sudah ada).
3. Sampai Bendahara ditetapkan, tagihan bulanan tidak bisa diterbitkan dan tarik tunai rekening tidak bisa dicairkan.
4. Admin Pusat sebaiknya tidak memegang peran Bendahara sekaligus, agar pemisahan tugas terjaga.

Tidak perlu menjalankan `setupAppEnvironment`. Tempel berkas backend, lalu buat versi deployment baru.

## Staf Keuangan Unit menerima tagihan unit pendidikan (v2.0.15)

**Berkas backend yang berubah:** `Akses.gs`, `Auth.gs`, `Kode.gs`, `Keuangan.gs`, `Loket.gs`, `Data.gs`, `Tarik.gs`, `Pencairan.gs`, `Guru.gs`, `DompetWali.gs`. Frontend: `js/hal/loket.js`, `santri.js`, `keuangan.js`, `tarik.js`, `dashboard.js`.

1. Peran **Petugas Keuangan Unit** berganti nama menjadi **Staf Keuangan Unit**. Akun yang sudah memegang peran ini tidak perlu diubah.
2. Staf Keuangan Unit kini melayani **siswa unitnya, mukim maupun nonmukim**, dan hanya menerima **tagihan unitnya sendiri**. Contoh: staf SMP menerima SPP SMP; tagihan MADIN siswa yang sama dibayar di loket MADIN atau loket pusat.
3. **Staf Keuangan pusat** tetap bisa menerima semua tagihan, termasuk tagihan unit.
4. **Admin tidak lagi memegang uang tunai loket**: menu Loket hilang, dan Admin tidak bisa lagi menerima pembayaran, titip uang saku, setor tabungan, menyerahkan tarik tunai, melayani dompet guru/wali, atau menyerahkan pencairan usaha. Admin tetap menyetujui, mencairkan tarik tunai rekening, dan melihat semua laporan. **Kabag Keuangan** dan **Admin Unit** tetap tidak menerima pembayaran.
5. Uang saku, tabungan, dan tarik tunai **santri mukim** tetap dilayani **loket pusat**. Staf Keuangan Unit tetap bisa melayani uang saku siswa nonmukim.

**Sebelum memasang:** bila Admin/Bendahara masih punya transaksi loket yang belum ditutup, buka Kas Harian dan lakukan **Tutup kas** lebih dulu. Menu Kas Harian tetap tersedia bagi Admin untuk menutup sisa kas lama.

Tidak perlu menjalankan `setupAppEnvironment`. Tempel berkas backend, lalu buat versi deployment baru.

## Nomor wali langsung aktif tanpa persetujuan Admin (v2.0.14)

**Berkas yang berubah:** `DaftarWali.gs`, `Admin.gs`, `Kode.gs` (backend), serta `daftar-wali.html`, `js/wali.js`, `js/hal/daftarwali.js` (frontend).

1. Wali membuka halaman pengisian nomor (`daftar-wali.html`), mencari nama anak, lalu mengisi nama dan nomor WhatsApp.
2. Setelah **Simpan**, nomor langsung aktif untuk Portal Wali dan halaman otomatis pindah ke **halaman masuk Portal Wali** dengan nomor HP sudah terisi. Wali cukup mengetik PIN awal (4 angka terakhir nomor HP), lalu membuat PIN baru.
3. Bila nomor itu sudah dipakai kakak/adiknya, anak langsung digabung ke akun yang sama, dan wali masuk dengan PIN yang biasa.
4. Nomor tetap dikirim ke SINAYA dan pemberitahuan WhatsApp akun wali tetap diantrekan.
5. Admin melihat semua pengisian di **Pengajuan Nomor Wali** dengan keterangan "Disetujui otomatis". Nomor yang salah diperbaiki di menu **Akun Wali**.
6. Sakelar **Persetujuan otomatis** di halaman yang sama bisa dimatikan. Bila dimatikan, pengajuan kembali menunggu persetujuan Admin seperti sebelumnya.
7. Bila penerapan otomatis gagal (misalnya nomor tercatat di dua wali), pengajuan tetap masuk sebagai "Menunggu" dengan catatan penyebabnya.

Tidak perlu menjalankan `setupAppEnvironment` untuk versi ini. Cukup tempel berkas backend lalu buat versi deployment baru.

## Kasir tunai unit usaha: modal kembalian & setoran harian (v2.0.13)

Unit usaha boleh melayani pembayaran tunai. Uangnya disetor ke Pengelola Unit Usaha dan menjadi pendapatan usaha.

**Pasang:** tempel ulang `KasUsaha.gs`, `Setup.gs`, dan `Kode.gs`, lalu jalankan `setupAppEnvironment` sekali (membuat tabel `Kas_Kasir`), buat **Versi baru**, dan push frontend v2.0.13.

**Alur harian (menu Kas Unit Usaha → kartu Kasir):**
1. **Pagi — Beri modal kasir.** Pengelola memilih/mengetik nama kasir dan nominal modal kembalian. Saldo kas pengelola turun, tampil di "Modal di laci kasir". Modal bukan pengeluaran.
2. **Siang — Kasir melayani tunai.** Tidak dicatat per transaksi di Kas Usaha; kasir cukup mencatat total harian.
3. **Sore — Terima setoran kasir.** Pengelola mengisi *total penjualan tunai* (catatan kasir) dan *uang yang diterima* (dihitung). Aplikasi menghitung "Harus disetor" = modal + penjualan.
   - Penjualan tunai → masuk Kas Usaha sebagai **pendapatan usaha**.
   - Modal → kembali ke kas pengelola.
   - Bila uang lebih/kurang → dicatat sebagai **Selisih kasir** dan keterangan wajib diisi.
4. Kasir tanpa modal tetap bisa setor: **Terima setoran kasir** → pilih *Kasir tanpa modal…*.
5. Modal yang belum disetor sampai hari berikutnya muncul di **Perlu Tindakan** pengelola.

Setoran ke Kabag Keuangan tetap lewat **Setor ke Kabag**. Laporan PDF Kas Usaha kini memuat tabel setoran harian kasir, total penjualan tunai, dan selisih.

## Alur uang: Midtrans → rekening → tunai → unit usaha (v2.0.12)

**Memperbarui:** tempel `Rekening.gs`, `Pencairan.gs`, `Keuangan.gs`, `Akses.gs`, `Setup.gs`, `Kode.gs`, dan berkas baru **`KasUsaha.gs`**. Jalankan **`setupAppEnvironment`** sekali (membuat tabel `Tarik_Rekening`, `Kas_Usaha`, kolom baru, dan memasukkan pembayaran online lama ke rekening), lalu buat **Versi baru**. Push frontend v2.0.12.

**1. Pembayaran online langsung masuk rekening**
- Saat wali selesai membayar (lunas), dananya langsung tercatat di **Buku Bank** per pos: pendapatan unit, biaya layanan, dan dana titipan (uang saku, tabungan, dompet wali, saldo guru).
- Potongan Midtrans dicatat otomatis sebagai beban sebesar biaya layanan. Selisih dengan potongan sebenarnya terlihat saat **Cek saldo bank**.
- Tidak ada lagi pengajuan pencairan Midtrans. Staf Keuangan hanya melihat Rekening Online.
- Pembayaran online lama yang masih "belum cair" otomatis dimasukkan ke rekening saat `setupAppEnvironment` dijalankan. Admin juga punya tombol **Masukkan pembayaran lama**. Pencairan lama yang sedang menunggu tetap bisa disetujui/ditolak Kabag di tab *Pencairan lama*.

**2. Tarik tunai: Kabag meminta, Admin/Bendahara mencairkan**
- Kabag: **Rekening Online → Minta tarik tunai**. Isi nominal per pos (tombol *Semua* mengisi seluruh saldo tersedia), tulis keperluan, lalu **Kirim permintaan**. Saldo pos ditahan selama menunggu.
- Admin/Bendahara: tab **Tarik tunai** → klik permintaan → tarik uangnya di bank → **Sudah ditarik, cairkan**. Bisa juga **Tolak** dengan alasan.
- Setelah dicairkan: saldo rekening tiap pos berkurang dan uangnya masuk **Buku Kas** (saldo tunai) dengan pos yang sama.
- Tombol **Cetak** menghasilkan surat permintaan berkop untuk ditandatangani Kabag dan Bendahara.
- Pengeluaran lain dari rekening (mis. transfer pengembalian ke wali) dicatat lewat **Transfer keluar**.

**3. Unit usaha menarik tunai ke Kabag**
- Pengelola mengajukan pencairan penjualan seperti biasa (menu **Pencairan Usaha**).
- Kabag/Admin klik **Cairkan** dan memilih:
  - **Diambil di loket teller**: status menjadi *Siap diambil di loket*.
  - **Saya serahkan sekarang dari Buku Kas**: isi nama penerima; uang keluar dari Buku Kas.
- Teller (Staf Keuangan / Petugas Unit): menu **Pencairan Usaha** menampilkan *Siap diserahkan*. Klik barisnya, isi nama penerima, **Serahkan**. Uang keluar dari laci kas teller dan tercatat di **Kas Harian**. Saat tutup kas diterima Kabag, Buku Kas mencatat setoran titipan dan pencairan usaha secara terpisah.

**4. Kas Unit Usaha (menu baru)**
- Uang yang sudah diserahkan menjadi **saldo Kas Unit Usaha**, dikelola Pengelola Unit Usaha.
- **Catat pengeluaran**: kategori (Belanja stok, Operasional, Gaji / honor, Perawatan, Lainnya), nominal, keterangan, foto nota (opsional).
- **Setor ke Kabag**: pilih *Setoran hasil usaha (pendapatan pondok)* atau *Pengembalian sisa / modal*. Saldo langsung berkurang; Kabag **Terima uang** (masuk Buku Kas) atau **Tolak** (uang kembali ke kas usaha).
- Laporan mutasi per periode, pengeluaran per kategori, dan **Laporan PDF**. Kabag dan Admin bisa melihat semua unit.
- Setoran hasil usaha dikirim ke SIDAYA sebagai pendapatan; pengembalian sisa/modal tidak.

**5. Peran Staf Keuangan sebagai teller**
- Tetap seperti sebelumnya: loket (terima bayar, titip/tarik uang saku, tabungan), Kas Harian, tutup kas, setor ke Kabag.
- Tambahan: menyerahkan uang pencairan unit usaha yang sudah disetujui.

**Belum berubah:** catatan **Setor bank** di Buku Kas hanya mengurangi Buku Kas dan belum menambah Buku Bank. Bila kas disetor ke rekening, catat juga selisihnya saat Cek saldo bank.

## Posisi dana di beranda Admin & Kabag (v2.0.11)

**Memperbarui:** tempel `Keuangan.gs` dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.11.

Beranda (Dashboard) Admin dan Kabag Keuangan kini memiliki kartu **Posisi Dana**, berisi dua kelompok.

**Uang pondok**
- **Saldo tunai**: saldo Buku Kas (kas & brankas utama).
- **Saldo rekening**: saldo rekening yayasan menurut Buku Bank (Rekening Online). Bila ada dana pembayaran online yang belum cair, tertulis "+ Rp… masih di Midtrans".

**Uang titipan** (milik orang lain yang dipegang pondok)
- **Uang saku santri** dan **Tabungan santri**, masing-masing dengan jumlah santri yang punya saldo.
- **Dompet guru**: jumlah saldo dompet guru.
- **Dompet wali**: jumlah saldo dompet wali.

**Catatan di bawah kartu** membandingkan *tunai + rekening + Midtrans* dengan *uang titipan*. Bila uang pondok lebih kecil, muncul catatan kuning. Penyebab umumnya: uang masih dipegang petugas (belum disetor) atau belum dicatat di Buku Kas/rekening.

**Pintasan:** setiap kotak bisa diklik untuk membuka halamannya (Buku Kas, Rekening Online, Uang Saku, Data Guru, laporan). Tombol **Rincian saldo** membuka laporan *Total saldo: santri, guru & wali*.

Staf, petugas unit, dan peran lain tidak melihat kartu ini.

## Laporan total saldo santri, guru & wali (v2.0.10)

**Memperbarui:** tempel `Laporan.gs` dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.10.

**Cara melihat:** menu **Laporan** → kartu **Total saldo: santri, guru & wali**.

**Empat angka di atas**
- **Uang saku santri**: jumlah saldo jajan semua santri.
- **Tabungan santri**: jumlah tabungan semua santri.
- **Dompet guru**: jumlah saldo dompet semua guru.
- **Dompet wali**: jumlah saldo dompet semua wali.

**Grafik** menampilkan *Total semua saldo*, yaitu seluruh uang titipan yang sedang dipegang pondok, beserta komposisinya.

**Tabel**
- Tabel merinci tiap pemilik yang punya saldo, urut santri → guru → wali.
- Kolomnya: uang saku, tabungan, dompet guru, dompet wali, dan jumlah.
- Bisa disaring per **Pemilik** (santri/guru/wali), **Unit**, dan **Status**; saldo minus ditandai.
- Santri atau guru yang sudah nonaktif tetap ikut bila masih punya saldo, dengan tanda *nonaktif*.
- Angka menunjukkan keadaan saat dibuka (bukan per periode). Bisa diunduh PDF (dengan kop dan tanda tangan) atau Excel.

**Yang bisa melihat:** Admin, Kabag, Staf Keuangan, dan Pengasuh.

**Tempat lain untuk melihat saldo**
- **Uang Saku**: total saldo santri.
- **Data Guru**: total dompet guru.
- **Laporan → Saldo uang saku & tabungan**: rincian per santri beserta saldo yang ditahan untuk tarik tunai.

## Kirim tagihan ke wali dari halaman santri (v2.0.9)

**Memperbarui:** tempel `Integrasi.gs` dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.9.

**Cara mengirim**
1. Buka **Data Santri**, lalu klik nama santri. Di kotak wali ada tombol **Kirim tagihan**; tombol yang sama ada di tab **Tagihan** (**Kirim tagihan ke wali**).
2. Pilih jenis pesan:
   - **Pengingat tunggakan**: tagihan yang sudah lewat jatuh tempo dan belum lunas.
   - **Rincian semua tagihan**: semua tagihan yang belum lunas, termasuk yang belum jatuh tempo (ditulis tanggal jatuh temponya).
3. Isi pesan sudah terisi otomatis dan boleh diubah sebelum dikirim.
4. Klik **Buka WhatsApp**. WhatsApp terbuka ke nomor wali dengan pesan siap kirim; tekan **Kirim**. Pesan tercatat sebagai *dikirim manual* di Notifikasi & Integrasi.
5. Bila WA gateway (Fonnte) aktif, ada pilihan **Kirim otomatis (gateway)**.

**Catatan**
- Bisa dipakai oleh Admin, Kabag, Staf, Admin Unit, dan Petugas Unit, sesuai wewenang unit masing-masing.
- Tombol muncul hanya bila wali punya nomor WA dan santri masih punya tagihan belum lunas.
- Saklar WhatsApp di menu Notifikasi tidak perlu menyala untuk kirim manual dari halaman santri.
- Template pesannya bisa diubah di Notifikasi & Integrasi → WhatsApp: jenis **Tagihan belum dibayar** dan **Rincian tagihan (dikirim dari halaman santri)**.

## Kirim WhatsApp manual tanpa WA gateway (v2.0.8)

**Memperbarui:** tempel `Integrasi.gs`, `Keuangan.gs`, dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.8.

Bila belum berlangganan WA gateway (Fonnte), pesan tetap bisa dikirim lewat WhatsApp di HP atau laptop Anda sendiri.

**Menyalakan**
1. Buka **Notifikasi & Integrasi** → tab **WhatsApp**. Biarkan token Fonnte kosong.
2. Nyalakan **Kirim notifikasi WhatsApp**, centang jenis pesan yang ingin dikirim, lalu klik **Simpan pengaturan**.
3. Status berubah menjadi **Manual**.

**Mengirim**
1. Pesan baru masuk ke kartu hijau **Kirim manual** di atas halaman, urut dari yang paling lama. Contohnya pesan saat tagihan terbit atau pengingat tanggal 20.
2. Klik **Buka WhatsApp & tandai terkirim**. WhatsApp terbuka ke nomor wali dengan pesan yang sudah terisi; tekan **Kirim**. Di HP terbuka aplikasi WhatsApp; di laptop terbuka WhatsApp Web atau Desktop.
3. Kembali ke SITARA. Kartu langsung menampilkan pesan berikutnya (mis. "1 dari 15").
4. **Lewati** membatalkan pesan itu.

**Pengingat dan batas waktu**
- Menu **Perlu Tindakan** admin menampilkan jumlah pesan yang menunggu dikirim.
- Pesan yang tidak dikirim lebih dari 7 hari otomatis kedaluwarsa, supaya daftar tidak menumpuk.

**Tips memilih jenis pesan**
- Pilih hanya jenis yang penting, misalnya **Tagihan baru terbit** dan **Tagihan belum dibayar**, karena setiap pesan harus dikirim satu per satu.
- Jenis **Pembayaran diterima** bisa dimatikan, karena kasir sudah bisa mengirim bukti bayar lewat tombol **Kirim WA ke wali** di Loket.
- Jenis pos keluar/kembali sebaiknya dimatikan, karena jumlahnya banyak.

**Bila nanti berlangganan Fonnte:** isi token. Mode berubah menjadi **Otomatis**. Pesan yang sudah Anda kirim manual tidak dikirim ulang.

## Pengingat tagihan lewat WhatsApp (v2.0.7)

**Memperbarui:** tempel `Integrasi.gs`, `Admin.gs`, dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.7. Setup tidak perlu dijalankan ulang, karena pemicu pagi pukul 07.00 sudah ada.

Pengaturannya ada di menu **Notifikasi & Integrasi** → tab **WhatsApp**. Syaratnya: token Fonnte sudah diisi dan **Kirim notifikasi WhatsApp** menyala.

**1. Saat tagihan terbit**
- Jenis pesannya **Tagihan baru terbit**.
- Wali menerima satu pesan per santri berisi rincian tagihan (mis. "Syahriah MADIN Januari 2027"), totalnya, dan tanggal jatuh tempo.
- Berlaku untuk tagihan rutin, baik yang terbit otomatis tanggal 1 maupun lewat tombol, untuk tagihan insidental, dan untuk tagihan yang baru disetujui Kabag.
- Pesan yang terbit malam hari menunggu jam tenang selesai dan dikirim mulai pukul 06.00.

**2. Pada tanggal penagihan (bawaan tanggal 20)**
- Jenis pesannya **Tagihan belum dibayar**.
- Setiap tanggal 20 pukul 07.00, wali yang masih punya tagihan **sudah jatuh tempo** dan belum lunas menerima satu pesan. Isinya rincian setiap tagihan beserta sisanya dan totalnya.
- Siapa yang dikirimi:
  - santri yang sudah lunas tidak dikirimi;
  - santri yang sedang mendapat **dispensasi** dilewati;
  - setiap santri paling banyak sekali per bulan.
- Mengubah tanggal: isi kolom **Tanggal penagihan** di kartu **Pengingat tagihan ke wali**; tersimpan otomatis. Bila diisi 31, untuk bulan yang lebih pendek pesan dikirim pada tanggal terakhir bulan itu.
- Tombol **Kirim pengingat sekarang** mengirim pengingat saat itu juga, tanpa menunggu tanggalnya. Wali yang sudah diingatkan bulan ini tidak dikirimi lagi.
- Teks pesan bisa diubah di **Jenis pesan & template**. Mematikan centang jenisnya berarti pesan itu tidak dikirim.

Pengingat H-3 dan hari H jatuh tempo (jenis **Pengingat jatuh tempo**) tetap berjalan seperti sebelumnya. Bila tidak ingin wali menerima terlalu banyak pesan, matikan salah satu jenis.

## Bayar di muka & cicilan di Loket (v2.0.6)

**Memperbarui:** tempel `Loket.gs` dan `Kode.gs`, lalu buat **Versi baru**. Push frontend v2.0.6. Setup tidak perlu dijalankan ulang.

**1. Bayar tagihan bulan berikutnya (di muka)**

Contoh: wali ingin melunasi kos makan bulan depan yang tagihannya belum terbit.

Cara di Loket:
1. Pilih santri. Di bawah daftar tagihannya, klik **Bayar bulan berikutnya (di muka)**. Bila santri tidak punya tunggakan, pilih kartu **Bayar tagihan bulan berikutnya**.
2. Centang bulan dan jenis tagihan rutin yang akan dibayar. Pilihan mencakup sampai 12 bulan ke depan, dengan nominal sesuai tarif, tarif khusus, potongan, dan kalender tagihan saat ini.
3. Klik **Masukkan ke keranjang**. Tagihan tampil dengan tanda **Di muka**, lalu lanjutkan pembayaran seperti biasa.

Yang terjadi di sistem:
- Saat disimpan, tagihan bulan itu dibuat memakai **nomor yang sama dengan terbit otomatis**. Pada tanggal 1 bulan tersebut, tagihan tidak terbit dua kali.
- Kuitansi menulis "(di muka)".
- Bila penyimpanan gagal, tagihan di muka ikut batal; tidak ada tagihan yang tertinggal.

Catatan: nominal dikunci pada tarif saat dibayar. Bila tarif naik setelahnya, ubah tagihan itu lewat **Ubah tagihan** bila perlu.

**2. Uang wali kurang dari yang harus dibayar (cicilan)**

Ada dua cara:
- **Di langkah Tagihan:** ubah nominal tagihan menjadi lebih kecil. Tagihan boleh dicicil.
- **Di langkah Terima uang:** ketik uang yang diterima. Bila kurang, muncul tombol **Bayar sebagian Rp…, sisanya dicicil**. Uang otomatis dibagi ke tagihan **terlama lebih dulu**; tagihan yang tidak kebagian dikeluarkan dari keranjang.

Setelah disimpan:
- tagihan berstatus **sebagian**,
- layar selesai menampilkan **sisa** tiap tagihan,
- struk menulis "sisa Rp…" dengan cap **DICICIL**, dan pesan WhatsApp ke wali juga menyebut sisanya,
- sisa tetap terhitung sebagai tunggakan sampai dilunasi.

## Menu per peran dirapikan (v2.0.5)

**Memperbarui:** tempel `Data.gs` dan `Kode.gs` → **Versi baru**. Push frontend v2.0.5, lalu keluar dan masuk lagi.

**Menu samping (laptop)** sekarang dikelompokkan sesuai pekerjaan tiap peran:
- **Perizinan, Musyrif, Pengasuh:** *Data Santri* pindah ke grup **Kesantrian**, tidak lagi di bawah "Keuangan". Laporan untuk Pengasuh ada di grup **Laporan**.
- **Pengelola Unit Usaha:** Laporan ada di grup **Usaha**.
- **Admin Unit:** Kartu RFID berada di grup Keuangan bersama tagihan unitnya.

**Bilah bawah HP:** tiga pintasan utama tiap peran (+ Akun).

| Peran | Pintasan |
|---|---|
| Admin | Beranda · Loket · Bayar |
| Kabag Keuangan | Beranda · **Tindakan** · **Rekening** |
| Staf / Petugas Unit | Beranda · Loket · Santri |
| Admin Unit | Beranda · **Tagihan** · Santri |
| Perizinan | Beranda · Izin · Tindakan |
| Pengasuh | Beranda · Izin · **Laporan** |
| Musyrif | Beranda · Absensi · Izin |
| Pengelola Usaha | Beranda · Usaha · Cair |
| Guru | Dompet |

**Ikon beranda HP** juga diperbaiki:
- Admin dan Kabag mendapat **Data guru** dan **Gaji guru**. Kabag punya grup *Persetujuan & kas* di paling atas.
- Staf dan Petugas Unit mendapat **Data guru** (isi saldo guru). Staf juga mendapat **Rekening**.
- Admin mendapat **Sambangan**.
- Pengasuh dan Pengelola Usaha mendapat **Laporan**.

**Data keuangan santri hanya untuk peran keuangan:**
- **Perizinan** dan **Musyrif** sekarang bisa membuka Data Santri, tetapi tanpa saldo, tunggakan, tagihan, maupun riwayat belanja.
- Detail santri untuk peran tersebut berisi profil, kamar, status kartu, wali (dengan tombol WhatsApp), dan **riwayat izin**.
- Pengasuh (pimpinan) tetap melihat ringkasan keuangan santri.

## Rekap PDF Rekening Online lebih lengkap (v2.0.4)

Rekap PDF sekarang juga menghitung pembayaran online yang **sudah dibayar wali tetapi belum cair**. Sebelumnya rekap hanya membaca Buku Bank, sehingga angkanya 0 selama belum ada pencairan yang disetujui.

Isi rekap sekarang:
- **Kartu angka**: diterima dari wali (periode) · sudah cair ke rekening · masih di Midtrans · saldo rekening (buku).
- **A. Posisi dana per tanggal akhir**: tiap jenis (pendapatan, biaya layanan, beban, selisih, titipan) dibagi menjadi *di rekening yayasan*, *masih di Midtrans*, dan *jumlah*.
- **B. Pembayaran online diterima dalam periode per pos**: diterima, sudah cair, masih di Midtrans.
- **C. Saldo per pos**: saldo rekening + bagian yang masih di Midtrans.
- **D–F**: pencairan, pemakaian dana & koreksi, dan catatan pengawasan.

Memperbarui: tempel `Rekening.gs` dan `Kode.gs` → **Versi baru**. Push frontend v2.0.4.

Saat mencetak, hilangkan teks `about:blank` dan tanggal di pojok kertas dengan membuka **More settings / Setelan lainnya** di jendela cetak, lalu matikan **Headers and footers / Header dan footer**.

## Tampilan HP minimalis & Loket baru (v2.0.3)

Rilis ini hampir seluruhnya di **frontend**. Di backend hanya nomor versi di `Kode.gs` yang berubah.

**Memperbarui dari v2.0.2**
1. Tempel `Kode.gs` (atau semua `.gs`), lalu Deploy → Kelola deployment → **Versi baru**. Tidak perlu menjalankan setup.
2. Ganti isi folder frontend dengan zip v2.0.3, pertahankan `js/config.js`, lalu push.
3. Tekan **Ctrl+Shift+R** (laptop), atau tutup lalu buka lagi aplikasi di HP.

**Yang berubah di HP (lebar layar ≤ 760 px)**
- Judul dan deskripsi panjang di atas halaman disembunyikan (judul sudah ada di bilah atas); hanya tombol aksi yang tampil.
- Kartu angka tampil satu baris yang bisa digeser (dua kartu terlihat), bukan tumpukan 2×2.
- Keterangan kecil di kepala kartu disembunyikan.
- **Beranda Admin/Kabag**:
  - kartu angka yang sama dengan kartu hijau atas disembunyikan,
  - grafik *Komposisi Metode Bayar*, *Penerimaan per Unit*, dan *Perangkat Offline* hanya tampil di laptop,
  - *Transaksi Terbaru* menjadi daftar ringkas 5 baris,
  - grup ikon *Sistem* tidak tampil (tetap bisa dibuka lewat menu ☰),
  - ikon **Rekening** ditambahkan.
- **Hanya tampil di laptop**:
  - pengaturan Midtrans dan biaya layanan (di HP muncul catatan),
  - tombol *Tarif khusus jenjang/kelas*,
  - detail profil unit usaha,
  - tombol *Unduh Excel* Buku Kas,
  - beberapa catatan penjelasan panjang.
- Semua fitur tetap bisa dibuka di HP lewat menu ☰. Yang disembunyikan hanya tampilan pendukung.

**Loket baru**
- Kartu pencarian hijau dengan tanggal dan pertanyaan "Siapa yang dilayani?". Kotak cari melayang di atasnya; tombol *Pindai QR NISN* dan *Isi dompet wali* berbentuk pil. Petunjuk kartu RFID hanya di laptop, karena pembaca RFID dipasang di laptop/PC loket.
- Penunjuk langkah berbentuk pil. Tagihan yang dicentang disorot hijau.
- Di HP, kotak nominal hanya muncul untuk tagihan yang dicentang, sehingga daftar lebih ringkas.
- Total dibayar tampil dalam kartu hijau; tombol uang cepat tersusun rapi 3 kolom di HP.
- **Laptop lebar (≥ 1100 px)** mendapat panel kanan:
  - di langkah 1: *Kas saya* (tunai yang belum disetor, diperbarui setelah tiap pembayaran) dan *Pintasan* (Enter, RFID, QR),
  - di langkah 2–3: *Ringkasan* seperti struk (santri, rincian, total, status WA wali).

## Rekening Online: pembayaran online per pos & rekonsiliasi Midtrans (v2.0.2)

Semua pembayaran online masuk ke **satu rekening yayasan**. Mulai v2.0.2 SITARA memisahkan dana itu per pos di pembukuan, mencocokkannya dengan pencairan Midtrans, dan mencatat pemakaiannya per pos. Menu baru: **Keuangan → Rekening Online** (Admin, Kabag Keuangan, Staf Keuangan).

**Memperbarui dari v2.0.1**
1. Tempel ulang semua berkas `.gs`. Berkas baru: `Rekening.gs`.
2. Jalankan `setupAppEnvironment` sekali lagi. Tabel baru dibuat (`Kas_Online`, `Pencairan_Online`, `Buku_Bank`, `Cek_Saldo_Bank`) dan pembayaran online lama otomatis dimasukkan sebagai **Belum cair**. Data lama tidak berubah.
3. Deploy → Kelola deployment → **Versi baru**. Push frontend v2.0.2 (pertahankan `js/config.js` Anda).

**Alur kerja**
1. **Wali membayar** → setiap pembayaran langsung dipecah per pos dengan status *Belum cair*:
   - pendapatan unit (per jenis tagihan & unit),
   - biaya layanan online,
   - dana titipan: uang saku, tabungan, dompet wali, saldo guru, kelebihan bayar.
2. **Dana masuk rekening** (biasanya beberapa hari kemudian, sudah dipotong Midtrans) → Admin/Staf menekan tombol **Ajukan pencairan** di kanan atas halaman (atau tab **Belum cair**). Tombol ini hanya tampil untuk Admin dan Staf Keuangan; Kabag hanya menyetujui. →
   - **Unggah CSV Midtrans**: Dashboard Midtrans → laporan settlement/payout → unduh CSV. SITARA membaca kolom Order ID, Gross Amount, Fee/MDR, lalu mencocokkan. Baris yang bukan pembayaran SITARA dilewati; nominal berbeda tidak ikut diajukan.
   - **Pilih manual**: untuk data lama atau bila CSV tidak ada. Centang transaksi, isi total potongan.
   - Isi tanggal dan nominal masuk menurut **mutasi bank**. Bila berbeda dari perhitungan, **penjelasan selisih wajib**.
3. **Kabag Keuangan menyetujui** (tidak bisa menyetujui pengajuan sendiri; Admin/Staf tidak bisa menyetujui). Setelah disetujui:
   - dana tercatat di **Buku Bank** per pos,
   - potongan Midtrans dicatat sebagai beban,
   - selisih dicatat di pos Selisih pencairan.
   Cetak **Berita acara** untuk arsip dan tanda tangan. Bila ditolak, transaksi kembali ke *Belum cair*.
4. **Memakai dana** → tab Ringkasan → **Catat pemakaian** (Admin/Kabag). Wajib memilih pos sumber dan tidak bisa melebihi saldo pos. *Tarik tunai ke Buku Kas* sekaligus menambah Buku Kas.
6. **Rekap PDF untuk Pengasuh** → tombol **Rekap PDF** di kanan atas → pilih periode (bawaan: awal bulan s.d. hari ini) → **Buat PDF** → **Cetak / Simpan PDF**. Isinya:
   - saldo awal, masuk, keluar, dan saldo akhir,
   - posisi dana milik yayasan vs dana titipan,
   - saldo per pos,
   - daftar pencairan Midtrans (dengan penjelasan selisih),
   - pemakaian dana dan koreksi,
   - catatan pengawasan (belum cair, menunggu persetujuan, cek saldo bank terakhir),
   - tanda tangan *Mengetahui, Pengasuh* dan *Kepala Bagian Keuangan*. Nama penanda tangan diambil dari Pengaturan (TTD_KIRI_NAMA / TTD_KANAN_NAMA), sama seperti laporan lain.
5. **Cek saldo bank** berkala (mis. tiap akhir bulan): isi saldo menurut rekening koran. Bila saldo bank lebih kecil dari buku, muncul peringatan merah.

**Aturan pembukuan**
- **Dana titipan bukan pendapatan.** Gunakan hanya untuk pemiliknya (tarik ke kas uang saku, pengembalian ke wali).
- **Tidak ada penghapusan.** Pembatalan kuitansi online membalik pendapatannya; dananya pindah ke pos *Pengembalian dana online* sampai dikembalikan ke wali (catat sebagai pemakaian saat ditransfer).
- **Biaya layanan bersih** = biaya layanan dari wali − potongan Midtrans. Bila minus, biaya layanan belum menutup potongan.
- **SIDAYA** sekarang menerima `bank` (baris Buku Bank) dengan penanda `akun`: `pendapatan_unit`, `pendapatan_layanan`, `kewajiban_titipan`, `beban_bank`, `selisih_bank`. SIDAYA perlu membaca array `bank` ini. Rekap harian per unit tetap dikirim sebagai informasi; jangan dijumlahkan dua kali dengan baris bank. Baris *tarik_bank* di Buku Kas tidak dikirim, karena sisi bank sudah dikirim.
- **Rekening yayasan menerima dana lain?** Saldo buku hanya menghitung dana pembayaran online. Saat cek saldo, jelaskan selisih yang berasal dari dana lain.

**Masalah umum v2.0.2**
- *"Tabel Rekening Online belum dibuat"*: jalankan `setupAppEnvironment` lagi, lalu buat versi deployment baru.
- *CSV: "Kolom Order ID / Gross Amount tidak ditemukan"*: pastikan baris pertama CSV berisi judul kolom (unduh ulang dari Midtrans tanpa diubah di Excel).
- *Transaksi "nominal berbeda"*: biasanya pembayaran yang sama tercatat dua kali atau diubah di Midtrans. Cek di menu Pembayaran Online, lalu ajukan manual setelah jelas.
- *Kabag tidak melihat tombol Setujui*: pengajuan itu dibuat oleh akunnya sendiri, atau sudah diputuskan.

## Masalah umum
- **Dompet wali: "Sheet Wali belum punya kolom PIN dompet"** → jalankan `setupAppEnvironment` sekali lagi di Apps Script, lalu buat versi deployment baru.
- **Kasir: "Dompet wali hanya bisa dipakai saat kasir online"** → pembayaran dompet wali butuh internet. Tunggu sampai status kasir Online, atau pakai cara bayar lain.
- **Muncul layar "Gagal!" padahal sudah bayar**: minta vendor memastikan pembayaran sudah dicatat di konsol vendor, lalu tekan **Periksa lagi**. Jika tetap muncul, jalankan `cekLisensiSekarang` di editor Apps Script dan baca pesan di Log (kode/kunci salah, URL salah, atau jam server tidak sesuai).
- **Kasir/pos: "Email … belum terdaftar"** → email Google yang dipakai belum diisi di Pengguna & Peran untuk akun kasir/pos tersebut.
- **Guru: "Guru belum membuat PIN"** di kasir → guru membuka menu Dompet lalu **Buat PIN**, atau Admin **Atur ulang PIN**.
| Gejala | Solusi |
|---|---|
| "URL backend belum diisi" | Isi `js/config.js`, push ulang |
| Situs 404 | `index.html` tidak di akar repo — push dari folder yang benar |
| "Akun belum terdaftar" | Tambahkan email di Pengguna & Peran |
| Kamera QR tidak terbuka | Wajib HTTPS + izin kamera; atau ketik NISN |
| "Tab Persetujuan_Koreksi tidak ada" | Jalankan `setupAppEnvironment` sekali lagi, lalu Deploy versi baru |
| Kasir offline | Tetap bisa transaksi (batas offline di Pengaturan); antrean terkirim otomatis |

## Pembaruan v2.0.36.1 — Menu Kabag Keuangan disederhanakan (frontend saja)

- Menu samping Kabag kini hanya menampilkan 4 menu: **Dashboard**, **Terima Setoran** (Kas Harian), **Buku Kas**, dan **Persetujuan** (Perlu Tindakan). Menu lain dilipat di **Lainnya** dan terbuka otomatis bila sedang dipakai.
- Bilah bawah HP: Setoran · Buku kas · Setujui · Akun. Beranda HP menampilkan 4 ikon inti dan **Lainnya**.
- Dashboard Kabag punya kartu **Laporan keuangan** menuju halaman Laporan.
- Hak akses Kabag tidak berubah. Backend tidak perlu dipasang ulang (tetap v2.0.36).
- Cara pasang: ganti isi folder frontend dengan ZIP v2.0.36.1, **jangan timpa `js/config.js` milik Anda**, lalu `git add .` → `git commit -m "v2.0.36.1"` → `git push`.

## Pembaruan v2.0.36.2 — Tampilan Staf Keuangan seperti kasir (frontend saja)

- Staf Keuangan dan Staf Keuangan Unit langsung membuka **Loket Kasir** setelah masuk.
- Menu samping: **Loket Kasir**, **Tarik Tunai**, **Tutup Kas**, **Riwayat Transaksi**, **Perlu Tindakan**. Menu lain (Dashboard, Data Santri, Uang Saku, Data Guru, Laporan, dll.) dilipat di **Lainnya**.
- Bilah bawah HP: Loket · Tarik · Tutup kas · Akun.
- Hak akses tidak berubah. Backend tetap v2.0.36, tidak perlu dipasang ulang. Jangan timpa `js/config.js` milik Anda.

## Pembaruan v2.0.36.3 — Semua peran disederhanakan (frontend saja)

Setiap peran kini hanya melihat menu kerja hariannya; menu lain dilipat di **Lainnya** (terbuka otomatis bila sedang dipakai). Hak akses tidak berubah.

| Peran | Menu utama |
|---|---|
| Admin Pusat | Dashboard, Perlu Tindakan, Data Santri, Pengguna & Peran, Pengaturan |
| Bendahara | Dashboard, Tarif & Tagihan, Rekening Yayasan, Persetujuan, Laporan |
| Kabag Keuangan | Dashboard, Terima Setoran, Buku Kas, Persetujuan |
| Staf Keuangan (pusat & unit) | Loket Kasir, Tarik Tunai, Tutup Kas, Riwayat Transaksi, Perlu Tindakan (langsung membuka Loket) |
| Admin Unit | Dashboard, Tagihan Unit, Data Siswa, Perlu Tindakan, Laporan |
| Perizinan | Dashboard, Perizinan, Sambangan, Kartu Mahram, Perlu Tindakan |
| Pengasuh | Dashboard, Perizinan, Absensi Malam, Laporan |
| Musyrif | Dashboard, Absensi Malam, Perizinan, Perlu Tindakan |
| Pengelola Unit Usaha | Dashboard, Kas Usaha, Pencairan, Laporan |
| Manajer Kopontren | Dashboard, Kopontren, Tarik Tunai, Perlu Tindakan |
| Guru | Dompet (tidak berubah) |

Backend tetap v2.0.36. Jangan timpa `js/config.js` milik Anda.

## Pembaruan v2.0.37 — Tabungan, tarik tunai, dan pencairan pindah ke Manajer Kopontren (backend + frontend)

**Pembagian tugas baru**
- **Staf Keuangan** (pusat & unit) hanya **menerima** lalu **menyetor**: pembayaran tagihan, titip uang saku, isi saldo guru, isi Dompet Wali.
  - Saat tutup kas, uangnya dipisah: bagian **tagihan → Kabag Keuangan**, bagian **titipan → Manajer Kopontren**. Bila tidak ada tagihan, setoran di sisi Kabag selesai otomatis.
  - Staf tidak lagi menerima setoran tabungan, mencairkan tarik tunai, menarik saldo guru, atau menyerahkan pencairan unit usaha.
- **Manajer Kopontren** punya **Loket Kopontren** (langsung terbuka setelah masuk):
  - menerima **setoran tabungan** (masuk kas Kopontren),
  - **mencairkan tarik tunai** uang saku & tabungan (kode 6 angka dari wali), dan **tarik saldo guru** (PIN guru) dari kas Kopontren,
  - **menyerahkan pencairan unit usaha**, termasuk mitra luar pondok, dari kas Kopontren,
  - **menerima setoran titipan** dari tutup kas staf (menu Kas Kopontren atau Perlu Tindakan).
  - Tarik tunai tetap disetujui Manajer Kopontren (+ Bendahara bila ≥ ambang). Bila Manajer sendiri yang mengajukan, Bendahara yang menyetujui.
- **Kabag Keuangan** menerima bagian tagihan dari staf. Tombol **Serahkan ke Kopontren** tetap dipakai untuk dana titipan yang masih ada di kas pondok (setoran lama sebelum v2.0.37, dana gaji guru, dll.).
- Pembatalan kuitansi: setoran tabungan di Loket Kopontren dikembalikan dari kas Kopontren; titipan yang belum diterima Kopontren mengurangi jumlah yang harus disetor.

**Cara pasang**
1. Backend: tempel semua berkas `.gs` dari `sitara-backend-lengkap-v2.0.37.zip`, lalu jalankan **`setupAppEnvironment`** sekali (menambah kolom baru di tab `Tutup_Kas`). Deploy → Kelola deployment → Versi baru.
2. Frontend: ganti isi folder frontend, **jangan timpa `js/config.js`**, lalu `git add .` → `git commit -m "v2.0.37"` → `git push`.
3. Sebelum mulai: Manajer Kopontren perlu modal tunai di kas Kopontren untuk melayani tarik tunai (Kabag → **Serahkan ke Kopontren**).

## Pembaruan v2.0.38 — Setor tabungan kembali di Staf Keuangan

- **Setor tabungan** diterima di loket **Staf Keuangan** (seperti sebelum v2.0.37). Uangnya termasuk titipan, jadi saat tutup kas disetor ke **Manajer Kopontren**.
- **Loket Kopontren** kini khusus **mencairkan tarik tunai** (uang saku & tabungan) yang sudah disetujui. Tarik saldo guru dan pencairan unit usaha tetap oleh Manajer Kopontren.
- Pasang: tempel `.gs` dari `sitara-backend-lengkap-v2.0.38.zip` → Deploy → Versi baru (tidak perlu `setupAppEnvironment` bila v2.0.37 sudah dijalankan). Frontend: ganti folder, jangan timpa `js/config.js`, lalu push.

## Update backend lewat PowerShell (clasp)

Folder backend: `E:\WEB\sitara\sitara-backend` (berisi `.clasp.json`). ID deployment produksi: `AKfycbxBcgPpik8aR8gR01MWhZLMgu6cN-F7gzoSKOKBsXVKyRNDPKbnHCUqAX2o2le2Qh4d`.

```powershell
cd E:\WEB\sitara\sitara-backend
Expand-Archive -Force $HOME\Downloads\sitara-backend-lengkap-v2.0.38.zip .
clasp push --force
$v = (clasp version "v2.0.38" | Out-String) -replace '\D', ''
clasp redeploy AKfycbxBcgPpik8aR8gR01MWhZLMgu6cN-F7gzoSKOKBsXVKyRNDPKbnHCUqAX2o2le2Qh4d -V $v -d "v2.0.38"
clasp deployments
```

- `clasp deployments` harus menampilkan `@<nomor> - v2.0.38` pada ID produksi.
- Bila perlu `setupAppEnvironment` (mis. lompat dari v2.0.36): `clasp open-script` → pilih fungsi `setupAppEnvironment` → Jalankan.
- Jangan pakai ID `@HEAD` (hanya-baca). Jangan hapus `.clasp.json`.

## Pembaruan v2.0.39 — Staf Keuangan hanya melihat menu transaksi

- Menu Staf Keuangan (pusat & unit): **Loket Kasir, Tutup Kas, Riwayat Transaksi, Saldo Guru, Perlu Tindakan**. Bagian **Lainnya** (Dashboard, Data Santri, Tarif & Tagihan, Uang Saku, Rekening, Laporan) dihapus dari peran ini; alamat halaman tersebut juga tidak bisa dibuka langsung.
- Saldo Guru tetap ada karena staf melayani isi saldo guru tunai.
- Pasang lewat PowerShell seperti bagian "Update backend lewat PowerShell" (ganti angka versi menjadi `v2.0.39`), lalu perbarui frontend.

## Pembaruan v2.0.40 — Menu Kabag Keuangan dan Admin Unit hanya yang berkaitan dengan tugasnya

- **Kabag Keuangan:** Dashboard, Terima Setoran, Buku Kas, Persetujuan; Data Santri (dispensasi), Tarif & Tagihan (setujui perubahan), Tarik Tunai, Opname Kas, Laporan, Rekening Online, Kopontren, Gaji Guru, Pencairan Usaha, Kas Unit Usaha, Notifikasi & Integrasi (kirim SIDAYA). Dihapus: Pembayaran, Uang Saku, Pembayaran Online, Data Guru, Unit Usaha, Log Aktivitas.
- **Admin Unit:** Dashboard, Tagihan Unit, Data Siswa, Perlu Tindakan, Laporan, Pembayaran, Kartu RFID.
- Tidak ada lagi bagian "Lainnya" yang dilipat untuk Kabag, Admin Unit, dan Staf Keuangan. Halaman yang dihapus juga tidak bisa dibuka lewat alamat langsung.
- Pasang lewat PowerShell (versi `v2.0.40`), lalu perbarui frontend.

## Pembaruan v2.0.41 — Manajer Kopontren: layanan tarik tunai saja

- **Menu Manajer Kopontren:** Loket Kopontren, Tarik Tunai Santri, Tarik Tunai Unit Usaha, Tarik Saldo Guru, Kas Kopontren, Perlu Tindakan, Opname Kas, Rekening Online. Dihapus: Dashboard, Data Santri, Uang Saku, Laporan, Log Aktivitas.
- **Tarik tunai unit usaha langsung:** di menu Tarik Tunai Unit Usaha, tombol **Bayar tarik tunai** pada kartu unit usaha. Nominal dihitung sistem dari penjualan yang belum dicairkan s.d. tanggal, bagi hasil dipotong otomatis, uang keluar dari kas Kopontren. Pengelola tidak perlu mengajukan lewat aplikasi. Permintaan dari pengelola (bila ada) tetap dilayani lewat tombol **Layani**.
- **Tarik tunai Dompet Wali:** di Loket Kopontren, tombol **Tarik dompet wali**; wali mengetik PIN dompetnya.
- Pasang lewat PowerShell (versi `v2.0.41`), lalu perbarui frontend.

## Pembaruan v2.0.62 — Satu frontend untuk An-Nur dan pondok lain (SaaS)

Hanya frontend yang berubah (backend cukup dinaikkan versinya). Ada berkas baru `js/pondok.js`.

- Frontend An-Nur yang sudah berjalan (mis. `sitara-id.vercel.app`) bisa sekaligus menjadi **frontend bersama** untuk pondok pelanggan lain.
- `js/config.js` milik Anda **tetap** berisi `GAS_API_URL` An-Nur. Tambahkan satu baris `VENDOR_URL: 'https://script.google.com/macros/s/…SITARA Vendor…/exec'` (contohnya ada di `js/config.js` dalam zip).
- Dibuka **tanpa kode** → tetap An-Nur seperti sekarang. Dibuka lewat `…/?p=kode-pondok` → SITARA pondok itu; alamat backend-nya ditanyakan sekali ke SITARA Vendor lalu diingat di perangkat. Sesi login, salinan data kasir, dan pengaturan lokal terpisah per pondok.
- `…/?p=` (kosong) mengembalikan perangkat ke An-Nur.

## Pembaruan v2.0.61 — Tombol bayar langganan (QRIS)

Backend **dan** frontend berubah. Butuh SITARA Vendor v1.2.0.

- Bila vendor sudah mengunggah QRIS, pengingat langganan di layar Admin/Kabag (H-7) memiliki tombol **Bayar sekarang**, dan layar **"Gagal!"** memiliki tombol **Bayar langganan (QRIS / transfer)**. Keduanya membuka halaman tagihan pondok ini: pilih 1/3/6/12 bulan, pindai QRIS atau salin rekening, lalu kirim bukti lewat WhatsApp.
- Tautan diterima otomatis dari server vendor saat pengecekan lisensi (paling lambat ±1 jam setelah dipasang).

## Pembaruan v2.0.60 — Loket mengenali QR guru

Hanya frontend yang berubah (backend cukup dinaikkan versinya).

- Di **Loket**, tombol **Pindai QR** kini mengenali **kartu NIY guru** dan **QR dompet guru**: langsung membuka jendela **Isi saldo guru (tunai)** untuk guru itu. Sebelumnya muncul pesan "NISN … tidak ditemukan di wewenang Anda".
- QR dompet wali yang terpindai diberi petunjuk memakai tab **Saldo wali**.
- Kode yang tidak cocok dengan santri maupun guru aktif menampilkan pesan yang jelas.

## Pembaruan v2.0.59 — Membuka tagihan santri lebih cepat

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- **Data Santri → detail** dan **Loket → pilih santri** kini hanya mengambil yang dibutuhkan untuk tagihan (profil, tagihan, saldo, tunggakan). Riwayat bayar, uang saku, dan belanja diambil terpisah saat tabnya dibuka (di Data Santri diambil diam-diam di belakang layar, jadi tabnya tetap langsung tampil).
- Saldo uang saku dan jajan hari ini semua santri disimpan sebagai **ringkasan** yang ikut diperbarui setiap ada transaksi. Server tidak lagi membaca seluruh catatan uang saku/belanja (yang terus bertambah setiap hari) setiap kali membuka santri.
- Top-up uang saku tidak lagi memuat seluruh catatan uang saku sebelum menulis.
- Data tetap sama; bila ringkasan hilang (mis. setelah `bersihkanCache`), dibangun ulang otomatis.

## Pembaruan v2.0.58 — Mode soundbox di layar kasir

Hanya frontend yang berubah (backend cukup dinaikkan versinya).

Berlaku untuk unit usaha yang **QR toko**-nya dibuka dan tombol suara (🔊) di layar kasir aktif:
- **Layar HP ditahan tetap menyala** selama layar kasir terbuka (tombol suara bertanda titik hijau). HP bisa dijadikan "soundbox" di meja kasir; sebaiknya sambil dicas.
- Pembayaran QR **tetap diperiksa walau kasir membuka aplikasi lain** (mis. WhatsApp), dan muncul **notifikasi HP** "Pembayaran masuk Rp …". Ketuk notifikasi untuk kembali ke layar kasir. Izin notifikasi diminta saat layar kasir pertama kali disentuh: pilih **Izinkan**.
- Matikan tombol suara bila tidak ingin layar ditahan menyala.
- Batas browser: bila halaman kasir **ditutup** (diusap dari daftar aplikasi) atau HP dikunci lama, pemeriksaan berhenti. Biarkan SITARA Kasir terbuka.

## Pembaruan v2.0.57 — Ganti peran ke Kasir/Pos tidak lagi layar kosong

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- Akun yang punya peran Kasir atau Petugas Pos selain peran lain (mis. Guru) kini bisa memilih **Kasir · nama usaha** di **Ganti Peran Aktif**. SITARA langsung membuka layar kasir (tanpa login Google ulang). Pertama kali di HP itu diminta nama perangkat.
- Sebelumnya pilihan ini membuka panel kosong karena peran Kasir/Pos tidak punya menu di panel pengurus.
- Sesi Guru tetap tersimpan: membuka halaman utama SITARA lagi akan kembali ke peran Guru.

## Pembaruan v2.0.56 — Masuk kasir lebih cepat

Hanya frontend yang berubah (backend cukup dinaikkan versinya bila ingin seragam).

- Saat kasir masuk dari halaman login utama, data kasir (daftar santri, saldo, batas jajan) **ikut diambil di panggilan login yang sama**, lalu dibawa ke layar kasir. Layar kasir langsung siap tanpa menunggu panggilan kedua ke server.
- Saat berpindah, halaman login menampilkan "Membuka layar kasir…". Tombol Kembali di HP tidak lagi kembali ke halaman login.

## Pembaruan v2.0.55 — Satu halaman login untuk semua petugas

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- Kasir dan petugas pos kini bisa masuk dari **halaman login utama** (sama dengan pengurus, staf, dan guru) memakai akun Google masing-masing. Setelah masuk, SITARA langsung membuka layar Kasir atau Pos.
- Pertama kali di sebuah HP/tablet, SITARA meminta **nama perangkat** (sekali saja, tetap bisa dicabut Admin).
- Akun yang punya dua layar (kasir dan pos) memilih layar dulu. Akun pengurus yang juga kasir (mis. Pengelola Usaha) melihat pilihan **Kasir (kantin & koperasi)** di jendela *Masuk Sebagai*.
- Ubin **Kasir** dan **Pos gerbang** di halaman login dihapus agar ringkas. Alamat `kasir.html` dan `pos.html` serta aplikasi yang sudah terpasang di HP tetap bisa dipakai seperti biasa.

## Pembaruan v2.0.54 — Riwayat pembayaran & kirim tagihan di detail santri

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- **Data Santri → detail santri → tab Riwayat bayar** (di HP: **Riwayat**): semua kuitansi santri itu, terbaru dulu (maks. 80): waktu, nomor kuitansi, tagihan & periode, unit, metode (Tunai, QRIS/VA/e-wallet, Dompet Wali), petugas (atau "Online"), nominal, dan status bila dibatalkan. Ketuk baris untuk membuka kuitansi (cetak ulang/kirim). Petugas Unit hanya melihat pembayaran unitnya.
- **Kirim tagihan ke wali**: tombol di tab Tagihan kini tampil setiap kali ada tagihan belum lunas, juga untuk **Bendahara**. Bila nomor WhatsApp wali belum tercatat, jendela kirim menampilkan pesannya dengan tombol **Salin pesan**.

## Pembaruan v2.0.53 — Belanja tanpa kategori

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- **Kasir**: setelah santri/guru/wali dikenali, kasir langsung mengetik nominal lalu PIN; pilihan kategori dihapus.
- **QR toko & Bayar dari HP**: wali dan guru cukup mengetik nominal dan PIN.
- Transaksi baru tercatat dengan kategori **Belanja**. Transaksi lama tetap dengan kategorinya.
- Pengaturan yang tidak lagi dipakai disembunyikan: **Blokir kategori** di Portal Wali (blokir per unit usaha dan batas jajan tetap ada), serta **Kategori Belanja** dan **Kategori belanja dipakai** di pengaturan unit usaha.

## Pembaruan v2.0.52.1 — Sisa teks gaji di Dompet guru

Hanya **frontend** yang berubah (backend tetap v2.0.52).

- Petunjuk "Gaji yang disetujui Kabag langsung masuk ke saldo ini" di halaman Dompet peran Guru diganti petunjuk **Isi saldo** (tunai di loket atau online).
- Keterangan di Kopontren tidak lagi menyebut dana gaji guru.

## Pembaruan v2.0.52 — Fitur gaji guru dihapus

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

- Pemberian & penerimaan gaji guru dihapus seluruhnya dari SITARA: menu Gaji Guru, pengajuan oleh Admin/Bendahara, persetujuan Kabag, pengingat di Perlu Tindakan, dan baris gaji di Laporan. Gaji guru ditransfer yayasan langsung ke rekening guru; pengajuannya dari unit ke yayasan lewat SIDAYA.
- Saldo guru tetap untuk isi saldo, belanja di koperasi, kirim saldo, dan tarik tunai.
- Riwayat lama tetap tersimpan dan tetap dihitung: sheet Gaji_Batch/Gaji_Item, mutasi saldo guru berjenis gaji, dan baris "Dana gaji guru" di Buku Kas (Asal saldo kas).
- Berkas `Gaji.gs` di paket kini kosong (hanya komentar) supaya versi lama tertimpa saat `clasp push`. Boleh juga dihapus dari folder backend: `Remove-Item Gaji.gs`.
- Petunjuk gaji di bagian v1.8 dan v2.0.46 panduan ini tidak berlaku lagi.

## Pembaruan v2.0.51 — Kas tunai & kas bank berdampingan

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

Kartu baru **"Kas tunai & kas bank"** menampilkan dua saldo bersebelahan, sesuai peran:

| Peran | Kas tunai | Kas bank | Tampil di |
|---|---|---|---|
| Kabag Keuangan | Buku Kas (brankas) | Rekening yayasan: pos pendapatan & biaya layanan (uang pondok) | Dashboard, Buku Kas, Kopontren |
| Manajer Kopontren | Kas Kopontren | Rekening yayasan: pos titipan | Kas Kopontren, Dashboard |
| Bendahara / Admin | Buku Kas + kas Kopontren | Seluruh saldo rekening (buku) | Dashboard, Buku Kas, Kopontren |

- Ketuk kotak **Kas tunai** untuk membuka Buku Kas / Kas Kopontren, kotak **Kas bank** untuk membuka Rekening Online.
- **Rincian semua kas** memuat tabel uang pondok, dana titipan, dan total (tunai, bank, jumlah), kewajiban titipan, serta tanggal cek saldo bank terakhir.

## Pembaruan v2.0.50 — Pemberitahuan pembayaran online di Loket & cetak rincian setoran kas

Backend **dan** frontend berubah. Tidak perlu menjalankan fungsi apa pun.

**Pemberitahuan pembayaran online (Staf Keuangan / Petugas Unit):**
- Selama halaman **Loket** terbuka, SITARA memeriksa setiap 1 menit. Bila ada wali yang membayar online (QRIS, VA, e-wallet), muncul kotak **"Pembayaran online baru"**: nama santri, kelas, jenis tagihan, nominal, metode, jam, dan nomor kuitansi. Kotak hilang sendiri setelah 30 detik atau ditutup dengan ×.
- Tombol kecil **"Online hari ini: n"** di pojok bawah membuka daftar pembayaran online hari ini (tagihan itu sudah lunas, tidak perlu diterima di loket).
- Data tagihan di Loket ikut diperbarui. Petugas Unit hanya melihat santri unitnya.

**Cetak rincian transaksi saat menyetor ke Kabag:**
- Setelah **Tutup Kas & Serahkan**, muncul tawaran **Cetak** rincian setoran (A4): daftar semua transaksi tunai dalam periode itu (waktu, jenis, jenis tagihan & unit, santri, nomor kuitansi, nominal), ringkasan per jenis dan per unit, total sistem, uang fisik, selisih, pembagian **ke Kabag (tagihan)** dan **ke Manajer Kopontren (titipan)**, serta kolom tanda tangan.
- Lembar rincian juga memuat **pembayaran non-tunai hari itu** (online QRIS/VA/e-wallet & Dompet Wali): santri, tagihan, metode, nomor kuitansi, nominal, plus **total penerimaan tagihan** (tunai + non-tunai). Bagian ini hanya informasi — uangnya tidak melalui laci kas dan tidak termasuk uang yang diserahkan. Petugas Unit hanya melihat santri unitnya.
- Cetak ulang kapan saja dari **Riwayat tutup kas** (ikon printer). Sebelum tutup kas tersedia **Cetak rincian sementara**.
- Kabag dapat mencetak rincian setiap setoran dari halaman **Terima Setoran** (ikon printer); setelah diterima, nama Kabag tercantum sebagai penerima.

## Pembaruan v2.0.49 — Tagihan dibayar dari Dompet Wali disetor Kopontren ke pondok

Backend **dan** frontend berubah. **Jalankan setupAppEnvironment sekali** (membuat tabel `Setor_Dompet`).

Saat wali membayar tagihan dari saldo Dompet Wali, tagihan langsung lunas, tetapi uangnya masih berada di dana titipan (kas Kopontren atau pos "Dompet wali" di rekening). Sekarang Kopontren wajib menyetorkannya ke pondok:

1. Menu **Kopontren** (Manajer) menampilkan kartu **Tagihan dibayar dari Dompet Wali**: total belum disetor, dirinci per unit & jenis tagihan. Manajer mendapat pengingat di Perlu Tindakan.
2. Manajer menekan **Setor ke pondok** dan memilih caranya:
   - **Setor tunai ke Kabag Keuangan** — uang dari kas Kopontren. Kabag menghitung lalu menekan terima. Buku Kas mencatat **Setoran Dompet Wali (tagihan)** sebagai uang pondok.
   - **Pindah di rekening** — pos titipan "Dompet wali" dipindah ke pos pendapatan unit di Rekening Yayasan. Bendahara mengonfirmasi. Tidak ada uang tunai berpindah.
   - **Sudah di kas pondok** — untuk **transaksi lama**: isi dompet tunai yang dulu disetor staf ke Kabag (masuk Buku Kas sebagai titipan), lalu dipakai bayar tagihan. Kabag mengonfirmasi; saldo Buku Kas tetap, barisnya dialihkan dari titipan menjadi pembayaran tagihan. Hanya muncul bila masih ada titipan lama di Buku Kas.
   - Nominal boleh sebagian, mis. sebagian "sudah di kas pondok" dan sisanya setor tunai.
3. Keduanya dikirim ke **SIDAYA** per unit (tunai sebagai setoran tunai, pindah rekening sebagai settlement tanpa biaya). Unit yang tidak dikirim (bawaan PONDOK) tetap tidak dikirim.
**Transaksi sebelum v2.0.49** (mis. wali isi dompet Rp500.000 lalu bayar kos makan) otomatis ikut terhitung "belum disetor". Pilih cara sesuai tempat uang isi dompetnya dulu: tunai di loket sebelum tabel Kopontren dibuat → **Sudah di kas pondok**; tunai di loket setelah itu → **Setor tunai**; online → **Pindah di rekening**.

4. Ditolak → pembayaran kembali tercatat "belum disetor". Kuitansi dompet yang dibatalkan setelah disetor diperhitungkan pada setoran berikutnya.

Posisi dana titipan Kopontren kini memuat "Tagihan via Dompet Wali belum disetor", sehingga tidak lagi terbaca sebagai talangan kas pondok.

## Pembaruan v2.0.48 — Dana titipan tidak lagi masuk Buku Kas Kabag

Backend **dan** frontend berubah. Data tidak berubah, tidak perlu menjalankan fungsi apa pun.

Dana titipan = uang saku & tabungan santri, saldo guru, Dompet Wali, dan penjualan unit usaha yang belum dicairkan. Semuanya dikelola **kas Kopontren**, sehingga **Saldo Buku Kas** Kabag hanya berisi uang pondok.

- **Fitur Gaji Guru dihapus** dari menu (Bendahara, Kabag, Admin). Gaji guru ditransfer yayasan langsung ke rekening guru; pengajuan dari unit ke yayasan lewat SIDAYA. Riwayat gaji lama tetap tercatat.
- **Isi saldo guru di loket** (dan uang saku, tabungan, Dompet Wali) disetor staf langsung ke Manajer Kopontren saat tutup kas — syaratnya tabel Kopontren sudah dibuat (jalankan setupAppEnvironment).
- **Pencairan unit usaha** sepenuhnya beban **kas Kopontren**: tidak bisa lagi dibayar dari Buku Kas (Bendahara memilih "Diserahkan nanti", Manajer Kopontren menyerahkan dari kas Kopontren). Pencairan lama yang terlanjur dibayar dari Buku Kas diperhitungkan: titipan yang diserahkan Kabag berkurang sebesar itu, atau bila kas pondok menalangi, Kopontren mengembalikannya.
- **Kembalikan ke kas pondok** (Manajer Kopontren) hanya untuk mengganti **talangan**, yaitu saat kas pondok membayar tarik tunai titipan di loket pusat melebihi setoran titipan. Manajer mendapat pengingat di Perlu Tindakan.
- **Buku Kas → Asal saldo kas**: rincian saldo dari seluruh baris Buku Kas — uang pondok (tagihan/kos makan, setoran usaha, tarik bank, dikurangi pengeluaran & setor bank) dan dana titipan cara lama (dana gaji guru, titipan loket, pencairan unit usaha). Di bawahnya: berapa titipan yang masih harus diserahkan ke Kopontren.
- **Dashboard Kabag**: kartu Saldo Buku Kas menyebut bila masih ada dana titipan di dalamnya, dengan tautan ke menu Kopontren.

**Setelah memasang, sekali saja:**
1. Di editor Apps Script jalankan **setupAppEnvironment** (berkas Setup.gs). Ini membuat tabel `Kas_Kopontren`, `Serah_Kopontren`, `Pendapatan_Kopontren` dan kolom `ke_kopontren` di Tutup_Kas bila belum ada. Tanpa tabel ini, titipan tetap masuk Buku Kas (dashboard Kabag menampilkan peringatan).
2. Kabag membuka menu **Kopontren → Serahkan ke KOPONTREN**. Nominal yang disarankan adalah dana titipan yang masih tercampur di Buku Kas. Serahkan uangnya ke Manajer Kopontren, lalu Manajer mengonfirmasi setelah menghitung. Setelah itu Saldo Buku Kas = uang pondok saja.

## Pembaruan v2.0.47.4 — Tagihan insidental untuk santri pilihan (tunggakan lama)

Hanya **frontend** yang berubah (backend tetap v2.0.47).

- Form **Tarif & Tagihan → Insidental** punya pilihan sasaran baru: **Pilih santri**. Cari nama/NIS/kelas, centang santri, isi nominal, lalu terbitkan. Tombol **Pilih yang tampil** dan **Kosongkan** membantu memilih banyak santri sekaligus.
- Daftar hanya menampilkan santri aktif yang sesuai unit jenis tagihan (jenis unit Pondok = santri mukim).
- Perbaikan: tombol **Buat tagihan** insidental kini tampil untuk **Bendahara** (sebelumnya tersembunyi).
- Tombol simpan untuk Bendahara kini tertulis **Terbitkan** (sebelumnya "Simpan Draf", padahal tagihan langsung terbit). Admin Unit tetap menyimpan draf/mengajukan ke Kabag.

**Memasukkan tunggakan sebelum SITARA:**
1. Buat jenis tagihan baru, mis. "Tunggakan sebelum SITARA", unit **Pondok**, tipe **insidental** (jangan rutin), dan **matikan** potongan yatim/dhuafa/beasiswa.
2. Kelompokkan santri yang sisa tunggakannya sama. Untuk tiap kelompok: Insidental → pilih jenis tadi → isi nominal sisa, jatuh tempo ke depan, keterangan (mis. "Syahriah Jul–Des 2026") → **Pilih santri** → centang → **Terbitkan**.
3. Wali menerima notifikasi WA tagihan baru, jadi lakukan setelah Portal Wali diumumkan. Coba dulu di SITARA Latihan.

## Pembaruan v2.0.47.3 — Tab "QR NISN" di kasir menjadi "QR Scan"

Hanya **frontend** yang berubah. Tab kedua di layar kasir sekarang bernama **QR Scan**, karena dipakai untuk semua QR: NISN santri, kartu guru (NIY), QR Dompet guru/wali, dan kartu keluarga.

## Pembaruan v2.0.47.2 — Perbaikan kamera kasir untuk QR kartu guru

Hanya **frontend** yang berubah (backend tetap v2.0.47).

- Kamera kasir yang membaca NIY panjang (mis. 12 angka) tidak lagi menganggapnya NISN: NIY dicocokkan lebih dulu, dan bila belum ada di salinan data, kasir mengambil data terbaru otomatis lalu mencoba lagi.
- NIY yang memakai titik/strip tetap dikenali walau terbaca tanpa tanda.
- Perbaikan cetak: NIY yang tersimpan sebagai angka di Google Sheets sebelumnya menghasilkan QR kosong. **Cetak ulang kartu guru** yang sudah dicetak dengan versi v2.0.47.

## Pembaruan v2.0.47.1 — Kasir lebih andal membaca QR kartu guru (NIY)

Hanya **frontend** yang berubah (backend tetap v2.0.47 — pastikan backend v2.0.47 sudah terpasang).

- QR NIY dikenali dari **kamera**, kolom ketik di tab QR NISN, **dan** kolom tab Kartu RFID (untuk pemindai QR USB yang "mengetik" ke kolom kartu).
- Bila NIY/NISN belum ada di salinan data kasir (guru baru diisi NIY-nya), kasir otomatis mengambil data terbaru lalu mencoba lagi.
- QR yang tidak dikenal kini memunculkan pesan, tidak lagi diam saja. Bila backend masih versi lama, kasir memberi tahu agar backend diperbarui ke v2.0.47.

## Pembaruan v2.0.47 — Kartu Guru cetak dengan QR berisi NIY

Backend **dan** frontend berubah. Data tidak berubah, tidak perlu menjalankan fungsi apa pun.

- Kolom "NIP" di Data Guru sekarang bernama **NIY (Nomor Induk Yayasan)**. Isinya tetap; impor Excel menerima kolom `niy` (kolom `nip` juga masih diterima).
- **Data Guru → Cetak kartu guru**: pilih semua guru aktif atau per unit, lalu cetak 10 kartu per A4 (bolak-balik). Satu guru: **Kelola → Cetak kartu guru**. Guru tanpa NIY dilewati dan disebutkan jumlahnya.
- QR di kartu berisi **NIY**. Di kasir pilih **QR NISN**, pindai kartu (atau ketik NIY), lalu guru mengetik **PIN** seperti biasa. Struk menulis "QR Kartu Guru (NIY)". Juga berjalan saat kasir offline.
- Karena NIY bukan rahasia, keamanan kartu ada pada **PIN**: salah 3 kali terkunci sementara. Kartu hilang: guru mengganti PIN, atau Admin mengatur ulang PIN.

## Pembaruan v2.0.46.2 — Kasir mengumumkan pembayaran QR dengan suara

Hanya **frontend** yang berubah. Backend tetap v2.0.46.

- Saat pembayaran lewat QR toko masuk (atau wali/guru membayar QR tagihan kasir), HP kasir mengucapkan, misalnya: *"Pembayaran QR diterima. Lima belas ribu rupiah."*
- Tombol speaker di kanan atas layar kasir menyalakan atau mematikan suara; pilihannya tersimpan per perangkat. Saat dinyalakan, HP mengucapkan "Suara pengumuman aktif" sebagai tes.
- Suara memakai mesin suara bahasa Indonesia bawaan HP/laptop. Bila belum ada: Android → Setelan → Sistem → Bahasa → Output text-to-speech → Bahasa Indonesia. Naikkan volume media, bukan volume dering.

## Pembaruan v2.0.46.1 — Layar Pos lebih jelas, Beranda Musyrif lebih ringkas

Hanya **frontend** yang berubah. Backend tetap v2.0.46, tidak perlu `clasp push`.

**Layar Pos gerbang**
- Di atas tab Pindai ada tiga angka yang bisa diketuk: santri di luar, terlambat kembali (merah bila ada), dan sambangan hari ini.
- Hasil pindai tampil sebagai pita warna besar yang terbaca dari jauh: hijau = boleh, merah = ditolak, jingga = perlu perhatian, lengkap dengan batas jam kembali.
- Setelah Catat KELUAR/KEMBALI/sambangan, layar menampilkan tanda centang besar lalu otomatis kembali siap memindai dalam 5 detik.
- Daftar "Baru dicatat di perangkat ini" (laptop/tablet) menampilkan 8 catatan terakhir sejak layar dibuka.
- Tab Di luar dikelompokkan: Terlambat kembali di atas, lalu Masih dalam waktu izin, masing-masing dengan sisa waktu atau lama keterlambatan.

**Musyrif**
- Beranda baru berisi **Tugas hari ini**: absensi malam, izin yang perlu diperiksa, santri di luar, dan uang titipan yang belum disetor. Tugas yang beres ditandai centang hijau.
- Empat pintasan: Absensi malam, Catat izin, Titip saku & tabungan, Tutup kas. Grafik dan angka ganda dihapus.
- Bilah bawah HP: Beranda · Absensi · Izin · Titipan · Akun.

## Pembaruan v2.0.46 — Musyrif menerima titip uang saku & tabungan

Backend **dan** frontend berubah. Data tidak berubah, tidak perlu menjalankan fungsi apa pun.

- Musyrif kini punya menu **Titip Saku & Tabungan** (loket) dan **Setor ke Kopontren** (kas harian). Di HP, menu bawah Musyrif menjadi Absensi · Izin · Titipan.
- Di loket, Musyrif hanya menemukan santri di **kamarnya sendiri**, lalu memilih **Titip uang saku** atau **Setor tabungan**. Kuitansi dicetak seperti di loket Staf.
- Musyrif **tidak** menerima pembayaran tagihan (server menolak), tidak melihat tunggakan, dan tidak punya tab Saldo wali/guru.
- Di akhir hari Musyrif membuka **Setor ke Kopontren** → hitung uang → **Tutup kas**. Seluruh uangnya titipan, jadi semuanya masuk antrean **Kas Kopontren → Setoran loket** milik Manajer Kopontren; tidak ada yang ke Kabag.
- Pembatalan kuitansi Musyrif dilakukan oleh Kabag Keuangan seperti biasa.

## Pembaruan v2.0.45.2 — Perbaikan nominal setoran di Persetujuan Kabag

Hanya backend. Di **Persetujuan** (Perlu Tindakan) Kabag, setoran tutup kas staf kini menampilkan **bagian tagihan saja**, sama dengan yang diterima Kabag. Sebelumnya yang tampil adalah total uang laci, termasuk titipan yang disetor ke Manajer Kopontren.

## Pembaruan v2.0.45.1 — Struk tetap mencetak sisa saldo

Hanya backend. Struk isi saldo guru, tarik tunai guru, isi dompet wali, dan tarik dompet wali kembali mencetak baris **Sisa saldo**, karena struk diserahkan ke guru atau wali. Di layar loket (daftar cari, judul formulir, pesan berhasil) saldo tetap tidak tampil.

## Pembaruan v2.0.45 — Saldo wali & guru tidak terlihat petugas loket

Backend **dan** frontend berubah. Data tidak berubah.

- Staf Keuangan, Petugas Unit, dan Manajer Kopontren tidak lagi melihat sisa saldo wali dan guru: tidak di daftar cari, tidak di judul formulir, tidak di pesan berhasil, dan tidak di struk cetak.
- Server juga tidak mengirim angka saldo itu ke perangkat petugas (daftar wali, daftar guru, hasil isi/tarik).
- Bila saldo tidak cukup saat tarik tunai, pesan hanya berbunyi "Saldo … tidak cukup untuk penarikan ini" tanpa menyebut jumlahnya.
- Daftar santri di Loket Tarik Tunai Kopontren tidak lagi menampilkan uang saku dan tabungan.
- Guru dan wali tetap bisa melihat saldonya sendiri di aplikasi masing-masing. Admin, Bendahara, dan Kabag tetap melihat saldo guru di menu Data Guru.

## Pembaruan v2.0.44.1 — Saldo tidak tampil di daftar wali & guru

Hanya frontend. Di loket (Staf dan Manajer Kopontren), daftar hasil cari pada tab **Saldo wali** dan **Saldo guru** tidak lagi menampilkan sisa saldo. Baris hanya berisi nama, anak/unit, dan 4 digit akhir HP atau NIP.

## Pembaruan v2.0.44 — Satu loket untuk santri, saldo wali, dan saldo guru (Staf)

Backend **dan** frontend berubah. Data tidak berubah.

- Loket Kasir Staf Keuangan dan Petugas Unit kini punya tiga tab di bawah kolom cari yang sama: **Santri** (tagihan, uang saku, tabungan), **Saldo wali** (isi dompet wali tunai), dan **Saldo guru** (isi saldo guru tunai).
- Menu **Saldo Guru** dihapus dari Staf Keuangan dan Petugas Unit. Isi saldo guru sekarang lewat tab **Saldo guru** di loket. Uangnya tetap masuk kas harian staf dan ikut disetor saat tutup kas.
- Daftar guru dan wali diambil lebih dulu saat loket dibuka, sehingga pencarian di kedua tab tidak menunggu server.

## Pembaruan v2.0.43.1 — Isi dompet wali lewat tab di loket Staf

Hanya frontend. Tombol **Isi dompet wali** diganti tab **Dompet wali** di bawah kolom cari loket. Staf memakai kolom cari yang sama: pilih tab **Dompet wali**, ketik nama wali, nama anak, atau nomor HP wali, lalu pilih walinya. Formulir isi dompet langsung terbuka dengan wali tersebut. Tab **Santri** tetap untuk tagihan, uang saku, dan tabungan.

## Pembaruan v2.0.43 — Loket & pencarian lebih cepat (turbo2)

Backend **dan** frontend berubah. Data tidak berubah.

- **Buka loket**: data loket ikut di panggilan pertama bersama data login, sehingga Staf, Petugas Unit, dan Manajer Kopontren tidak menunggu dua kali.
- **Cari wali**: daftar wali diambil sekali saat loket dibuka, lalu pencarian berjalan di perangkat (tanpa menunggu server per ketikan). Cari dengan nomor HP tetap ke server, karena nomor utuh tidak dikirim ke perangkat.
- **Pilih santri**: tagihan santri sudah diambil saat kursor atau jari menyentuh hasil cari, atau saat hasil tinggal 1–3 santri. Data ini hanya dipakai bila umurnya ≤ 20 detik dan belum ada transaksi tersimpan sesudahnya.
- **Loket Kopontren**: daftar guru diambil lebih dulu saat loket dibuka.

Ukuran dengan latensi buatan 1 detik per panggilan:

| Momen | v2.0.42 | v2.0.43 |
|---|---|---|
| Buka loket (sesi baru) | 2,7 dtk | 1,6 dtk |
| Pilih santri → tagihan | 1,4 dtk | 0,06 dtk |
| Cari wali | 1,4 dtk (1 panggilan per ketikan) | 0,3 dtk (0 panggilan) |

Saldo dompet wali di daftar cari boleh tertinggal paling lama 30 detik dari transaksi petugas lain. Saldo selalu diperiksa ulang oleh server saat tarik.

## Pembaruan v2.0.42 — Satu loket untuk semua tarik tunai (Manajer Kopontren)

- Menu **Loket Tarik Tunai**: pilih **Santri · Wali · Guru · Unit usaha**, cari namanya, lalu layani.
  - Santri: tarik tunai yang sudah disetujui muncul dengan tombol **Cairkan** (kode 6 angka dari wali).
  - Wali: tarik Dompet Wali, wali mengetik PIN.
  - Guru: tarik saldo guru, guru mengetik PIN.
  - Unit usaha: jumlah dihitung otomatis dari penjualan kasir; bila pengelola sudah mengirim permintaan, permintaan itu yang dilayani.
- Menu Manajer Kopontren: Loket Tarik Tunai, Kas Kopontren, Perlu Tindakan; **Riwayat & persetujuan**: Tarik Tunai Santri, Tarik Tunai Unit Usaha; Opname Kas, Rekening Online.
- Pasang lewat PowerShell (versi `v2.0.42`), lalu perbarui frontend.


## Pembaruan v2.0.63 — Buat PIN tidak lagi ditolak "PIN lama salah"

- **Masalah:** guru atau wali menekan **Buat PIN**, mengisi PIN baru dan mengulanginya, lalu muncul "PIN lama: PIN salah". Ini terjadi bila simpan pertama sebenarnya sudah berhasil tetapi jawabannya tidak sampai ke HP (sinyal lambat), atau layar masih memakai data lama, sehingga tombol Simpan ditekan lagi.
- **Sekarang:** bila PIN yang sama disimpan ulang, SITARA menganggapnya berhasil. Bila PIN di server ternyata sudah ada dan berbeda, jendela yang sama berubah menjadi **Ganti PIN**: kolom **PIN lama** muncul, PIN baru yang sudah diketik tidak hilang.
- Keamanan: percobaan lewat jalur ini ikut dihitung, jadi 3 kali salah tetap mengunci PIN 15 menit.
- Berlaku untuk Dompet Guru dan Dompet Wali. Backend **dan** frontend berubah: pasang lewat PowerShell (versi `v2.0.63`), lalu perbarui frontend.
- **Pengingat langganan (Admin & Kabag):** teks banner kini "Bayar lewat QRIS di halaman bayar, lalu tekan Saya sudah bayar. Tidak perlu mengirim bukti." (sesuai konsol vendor v1.4.0).
- **Layar "Gagal!" saat langganan habis** sekarang selalu tampil dengan tombol **Bayar langganan**. Sebelumnya, pengguna yang membuka aplikasi dengan sesi lama bisa hanya melihat halaman login dengan pesan merah.
- **Tanpa kontak vendor:** tombol **Hubungi vendor** (WhatsApp) dan alamat email vendor dihapus dari pengingat langganan dan layar "Gagal!". Pondok diarahkan ke **Bayar sekarang** / **Bayar langganan**.

## Pembaruan v2.0.64 — Atur ulang PIN dompet wali

- **Untuk wali yang lupa PIN dompet** atau dompetnya terkunci karena 3 kali salah: Admin membuka **Akun Wali** → tombol ☰ di baris wali → **Atur ulang PIN dompet** → **Hapus PIN dompet**.
- Saldo dompet tidak berubah. Sampai wali membuat PIN baru di Portal Wali → **Dompet** → **Buat PIN**, dompet belum bisa dipakai belanja, bayar tagihan, atau kirim ke anak.
- Pilihan ini hanya muncul untuk wali yang sudah punya PIN dompet. Setiap atur ulang tercatat di Log Aktivitas (`AKUN_WALI_RESET_PIN_DOMPET`).
- Pesan PIN dompet di Portal Wali kini menyebut "Lupa PIN? Minta Admin pondok mengatur ulang."
- Pastikan yang meminta benar-benar wali tersebut (misalnya lewat nomor HP yang tercatat) sebelum mengatur ulang.
- Backend **dan** frontend berubah: pasang lewat PowerShell (versi `v2.0.64`), lalu perbarui frontend.

## Pembaruan v2.0.65 — Admin Pusat tidak lagi diminta tutup kas

- **Masalah:** Admin Pusat membuka menu **Kas Harian** dan diminta menghitung uang, **tutup kas**, lalu **serahkan**. Padahal Admin tidak menerima maupun membayarkan uang tunai.
- **Sekarang:** menu itu bernama **Setoran Kas** untuk Admin (dan Bendahara), berisi pantauan setoran tutup kas staf, tanpa tombol tutup kas. Tombol **Terima Setoran** hanya untuk Kabag Keuangan.
- **Tarik tunai saldo guru** tetap dilayani **Manajer Kopontren** di Loket Kopontren (tab Guru, guru mengetik PIN sendiri). Isi saldo guru tunai dilayani Staf Keuangan di Loket. Halaman Data Guru untuk Admin kini menjelaskan hal ini.
- Backend **dan** frontend berubah: pasang lewat PowerShell (versi `v2.0.65`), lalu perbarui frontend.

## Pembaruan v2.0.66 — Tarik tunai tidak lagi memunculkan "Kas belum ditutup" (hanya backend)

- **Masalah:** akun yang punya peran Manajer Kopontren sekaligus peran lain (misalnya Admin Pusat atau Staf Keuangan, berpindah lewat Ganti Peran) melayani tarik tunai saldo guru/santri/dompet wali. Uangnya keluar dari **kas Kopontren**, tetapi juga terhitung minus di **kas harian** akun yang sama, sehingga muncul "Kas belum ditutup … −Rp …" dan diminta tutup kas & serahkan.
- **Sekarang:** tarik tunai yang dibayar dari kas Kopontren tidak dihitung di kas harian siapa pun. Pengingat lama (misalnya "Kas belum ditutup sejak 2026-12-29 — −Rp 10.000") hilang sendiri setelah backend diperbarui. Admin Pusat juga tidak lagi diberi pengingat tutup kas.
- Saldo guru, kas Kopontren, dan laporan tidak berubah — yang diperbaiki hanya hitungan kas harian petugas.
- Cukup pasang backend lewat PowerShell (versi `v2.0.66`). Frontend v2.0.65 tetap dipakai.

## Pembaruan v2.0.67 — Nomor HP wali yang dihapus tidak kembali saat sinkron (hanya backend)

- **Masalah:** nomor HP wali sudah dihapus di SINAYA dan di Sheets SITARA, tetapi muncul lagi di SITARA setelah **Sinkron**. Dua penyebab:
  1. Sinkron menulis ulang baris wali dari salinan cache lama (sebelum dihapus di Sheets).
  2. Bila SINAYA mengirim nomor kosong, SITARA selalu mempertahankan nomor lamanya.
- **Sekarang:** sinkron membaca tabel Wali & Santri langsung dari Sheets. Nomor kosong dari SINAYA ikut mengosongkan nomor di SITARA. Pengecualian: nomor dari **pendaftaran wali** yang masih antre dikirim ke SINAYA tetap dipertahankan sampai terkirim.
- **Bila nomor masih kembali**, berarti SINAYA masih mengirimkannya. Periksa di SINAYA: kolom nomor di sheet **Wali** (no_wa / no_hp / hp / wa / whatsapp / telepon / no_telepon / nomor_hp) dan kolom nomor wali di sheet **Siswa/Santri** (no_wa_wali / hp_wali / no_hp_wali / wa_wali / no_hp_ortu / hp_ortu / no_hp_ayah / telepon_wali).
- Cukup pasang backend lewat PowerShell (versi `v2.0.67`). Frontend v2.0.65 tetap dipakai. Sudah termasuk perbaikan v2.0.66.

## Pembaruan v2.0.68 — Dashboard untuk Manajer Kopontren

- Menu **Dashboard** (di HP: **Beranda**) kembali tersedia untuk Manajer Kopontren. Halaman pertama setelah masuk tetap **Loket Tarik Tunai**.
- Isinya: saldo kas Kopontren, uang masuk & keluar hari ini (termasuk tarik tunai dan pencairan), total dana titipan yang dikelola, daftar **Perlu dikerjakan** (setoran titipan dari loket, tarik tunai santri yang perlu disetujui, pencairan unit usaha yang perlu dicairkan/diserahkan, serah terima dengan kas pondok — masing-masing bisa diketuk), 8 transaksi kas Kopontren terbaru, pintasan (Loket, Kas Kopontren, Opname, Rekening online), dan posisi dana titipan.
- Di HP, kartu atas menampilkan saldo kas Kopontren dan jumlah pekerjaan yang menunggu.
- Backend **dan** frontend berubah: pasang lewat PowerShell (versi `v2.0.68`), lalu perbarui frontend. Sudah termasuk v2.0.66 dan v2.0.67.

## Pembaruan v2.0.69 — Portal Mahasiswa (tahap 1 & 2)

Mahasiswa STIQ (mukim & nonmukim) kini punya akun sendiri. Data tidak ganda: mahasiswa = santri unit STIQ yang sudah ada, dompet = uang saku yang sama, tagihan = tagihan STIQ yang sama. Wali tetap bisa melihat, membayar tagihan, dan mengisi saldo.

**Wajib sekali setelah memasang backend:** jalankan `setupAppEnvironment` di Apps Script SITARA. Ini menambah kolom akun mahasiswa di sheet Santri (`mhs_sandi_hash`, `mhs_sandi_salt`, `mhs_wajib_ganti`, `mhs_login_gagal`, `mhs_kunci_sampai`, `mhs_status_akun`, `mhs_masuk_terakhir`, `mhs_pin_sendiri`). Data lama tidak berubah.

**Cara masuk mahasiswa:** buka alamat Portal Wali lalu pilih tab **Mahasiswa** (atau langsung `…/wali.html?m=mhs`). Isi **NIS/NIM** dan **PIN awal = 4 angka terakhir NIS/NIM**, lalu buat PIN baru 6 angka.

**Yang bisa dilakukan mahasiswa:** melihat tagihan, bayar online (VA/QRIS/e-wallet), kuitansi ber-QR, surat bebas administrasi, saldo dompet & riwayat belanja, isi saldo online, pindah ke tabungan, ajukan tarik tunai sendiri (dicairkan Manajer Kopontren dengan kode 6 angka), membuat/mengganti **PIN dompet** (PIN belanja di kasir; harus beda dengan PIN masuk). PIN jajan lama buatan wali boleh langsung diganti sekali tanpa PIN lama.

**Admin → menu Akun Mahasiswa:** daftar mahasiswa STIQ dan status akunnya, **Cetak kartu cara masuk**, **Reset PIN masuk**, **Atur ulang PIN dompet**, **Buka kunci**, **Nonaktifkan/Aktifkan**.

**Pengaturan baru:** `PORTAL_MAHASISWA_AKTIF` (ya/tidak, bawaan ya), `UNIT_MAHASISWA` (bawaan STIQ), `BATAS_JAJAN_MAHASISWA` (kosong = tanpa batas).

**Perubahan untuk wali yang anaknya mahasiswa:** tombol Atur jajan dan PIN jajan tidak lagi tampil; PIN dompet diatur mahasiswa sendiri.

**Belum termasuk (tahap berikutnya):** QR dompet di HP & Pindai kasir untuk mahasiswa, dan bayar tagihan dari saldo dompet. Sementara itu mahasiswa belanja dengan kartu RFID / QR NISN + PIN dompet seperti biasa.

Backend **dan** frontend berubah: pasang lewat PowerShell (versi `v2.0.69`), jalankan `setupAppEnvironment`, lalu perbarui frontend.

## Pembaruan v2.0.70 — Portal Mahasiswa dengan alamat sendiri

- Portal Mahasiswa kini halaman tersendiri: **`mahasiswa.html`** (mis. `https://alamat-sitara/mahasiswa.html`), dengan nama aplikasi "Mahasiswa SITARA" saat dipasang di HP.
- **Portal Wali (`wali.html`) kembali khusus wali** — tidak ada lagi tab Mahasiswa. Tautan lama `wali.html?m=mhs` otomatis dialihkan ke `mahasiswa.html`.
- Sesi kedua portal terpisah: satu HP bisa masuk sebagai wali dan sebagai mahasiswa tanpa saling menimpa.
- Halaman masuk panel SITARA punya ubin **Portal Mahasiswa**; halaman masuk kedua portal saling memberi tautan.
- Kartu cara masuk di **Akun Mahasiswa** memakai alamat `mahasiswa.html`. Bila alamatnya berbeda, isi `PORTAL_MHS_URL` di `js/config.js` (opsional).
- Akun guru dan akun mahasiswa tetap terpisah: seorang mahasiswa yang juga guru memakai akun Google (dompet guru) dan NIS + PIN (dompet mahasiswa) secara terpisah.
- Pasang backend v2.0.70 (hanya nomor versi yang berubah; `setupAppEnvironment` cukup sekali di v2.0.69) dan frontend v2.0.70.

## Pembaruan v2.0.71 — Masa tenggang langganan

- Setelah tanggal masa aktif habis, aplikasi **tidak langsung terkunci**. Selama masa tenggang (diatur vendor, bawaan 3 hari) semua pengguna masih bisa bekerja seperti biasa.
- Admin Pusat dan Kabag melihat banner merah: tanggal habis, sisa hari masa tenggang, dan tombol **Bayar sekarang**.
- Setelah hari terakhir masa tenggang, layar **"Gagal!"** muncul seperti sebelumnya. Kasir dan POS yang sedang offline ikut terkunci berdasarkan tanggal batas tenggang.
- Aturan pembayaran tidak berubah: **tanpa akumulasi**. Pembayaran setelah tanggal habis (termasuk saat masa tenggang) dihitung dari hari pembayaran dicatat.
- Pasang backend v2.0.71 (berkas yang berubah: `Lisensi.gs` dan nomor versi di `Kode.gs`) dan frontend v2.0.71. Masa tenggang baru berlaku setelah konsol vendor diperbarui ke v1.5.0; sebelum itu perilakunya sama seperti lama (langsung terkunci).

## Pembaruan v2.0.72 — Admin pondok otomatis dari pendaftaran

- Untuk pondok yang dibuat lewat konsol vendor (mode pustaka), **email pondok** di konsol vendor otomatis menjadi **Admin** SITARA pondok itu saat `setupAppEnvironment` dijalankan. Akun vendor tetap menjadi Admin pertama.
- Berkas yang berubah: `Lisensi.gs`, `Setup.gs`, dan nomor versi di `Kode.gs`. Untuk mode pustaka: jalankan lagi `pasang-sitarainti.ps1` dengan zip backend v2.0.72 (menghasilkan versi pustaka baru), isi nomornya di konsol → **Rilis SITARA**.

## Pembaruan v2.0.73 — Impor santri, wali & kamar dari Excel

Untuk pondok yang **tidak** memakai SINAYA (Pengaturan sumber data Excel, atau alamat SINAYA belum diisi). An-Nur tetap memakai SINAYA dan tidak melihat tombol ini.

1. **Pengaturan → Umum → Daftar unit**: isi unit pondok, pisahkan koma (mis. `MTS, MA, MADIN`). Kosong = RA, SMP, MA, SMK, STIQ, MADIN.
2. **Data Santri → Impor Excel → Unduh templat Excel**. Isi satu baris per santri: NIS, NISN, Nama, L/P, Unit, Kelas, Kamar, Asrama, Status tinggal, Ikut Madin, Status, Nama Wali, No WA Wali, Email Wali. Kolom wajib: NIS, Nama, L/P, Unit. Hapus 3 baris contoh.
3. Pilih berkas (.xlsx atau .csv, atau tempel dari Excel/Google Sheets) → **Periksa berkas**. Pratinjau menampilkan jumlah santri baru/diperbarui, wali & kamar baru, dan baris yang salah beserta alasannya. Belum ada yang disimpan.
4. **Simpan N santri**. Baris yang salah dilewati; perbaiki lalu impor ulang.

Aturan: santri dikenali dari **NIS** (impor ulang memperbarui, tidak dobel; saldo, tagihan, PIN, kartu tidak berubah). Kakak-beradik dengan **No WA Wali** yang sama memakai satu akun wali; wali masuk Portal Wali dengan nomor itu + PIN awal 4 angka terakhir. Kamar dikenali dari asrama + nama kamar; musyrif yang sudah diatur tidak terhapus. Centang **"Berkas ini berisi seluruh santri aktif"** untuk menandai santri yang tidak ada di berkas sebagai keluar (kartu RFID ikut nonaktif).

Berkas yang berubah: `Impor.gs` (baru), `Admin.gs`, `Auth.gs`, `Kode.gs`; frontend `js/impor.js` (baru), `js/hal/santri.js`, `js/hal/admin.js`, `css/style.css`, `index.html`, `sw.js`. Mode pustaka: jalankan `pasang-sitarainti.ps1` dengan zip backend v2.0.73 → isi versi pustaka baru di **Rilis SITARA** → **Perbarui semua**.

## Pembaruan v2.0.74 — Templat impor santri lebih jelas

- Judul kolom **wajib** berwarna hijau tua dan bertanda `*` (NIS, Nama, L/P, Unit). Judul kolom **boleh kosong** berwarna hijau muda. Keterangan warna ada di baris 2.
- Baris contoh berwarna kuning (hapus sebelum impor). Data diisi mulai baris 4; judul tetap terlihat saat menggulir.
- Kolom L/P, Unit, Status tinggal, Ikut Madin, dan Status berupa pilihan (drop-down) sehingga tidak salah ketik. Pilihan Unit mengikuti Pengaturan → Daftar unit.
- Lembar **Petunjuk** berisi tabel tiap kolom: wajib/tidak, cara mengisi, dan contoh. Saat dicetak, lembar otomatis mendatar dan pas satu halaman lebar.
- Hanya frontend yang berubah (`js/impor.js`); backend cukup nomor versi di `Kode.gs`.

## Pembaruan v2.0.75 — Impor Excel di mode latihan (demo)

- Tombol **Data Santri → Impor Excel** kini juga muncul di **SITARA mode latihan**, untuk demo dan pelatihan. Data yang diimpor masuk ke spreadsheet latihan, tidak menyentuh data asli, dan hilang saat **Atur ulang data latihan**.
- SITARA asli An-Nur tetap memakai SINAYA (tombol impor tidak muncul).
- Berkas backend yang berubah: `Impor.gs` dan nomor versi di `Kode.gs`. Proyek Apps Script latihan yang belum punya `Impor.gs` (dari v2.0.73): tambahkan berkas itu, lalu perbarui juga `Admin.gs` dan `Auth.gs`.

