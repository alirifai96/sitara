# Panduan Instalasi SITARA v1.0.0 (Tahap 1)

SITARA = administrasi keuangan & kesantrian Pondok Pesantren An-Nur Tebing Suluh.
Backend: Google Apps Script (REST API + Google Sheets). Frontend: halaman statis di GitHub Pages.

> Versi interaktif (tombol salin nama & isi tiap berkas, centang kemajuan) tersedia sebagai halaman panduan terpisah. Dokumen ini ringkasannya.

## A. Backend — Google Apps Script
1. Buka https://script.google.com/home/projects/create dengan **akun Google pemilik aplikasi**. Beri nama proyek `SITARA Backend`.
2. ⚙ Setelan proyek → centang **Tampilkan file manifes "appsscript.json"**.
3. Tempel 9 berkas backend (diberikan terpisah dari zip ini), urutannya:
   `appsscript.json` (ganti isinya) · `Kode.gs` (berkas bawaan, ganti isinya) · `Auth.gs` · `Akses.gs` · `Data.gs` · `Keuangan.gs` · `Kasir.gs` · `Admin.gs` · `Setup.gs`.
   Berkas baru: **+** → **Skrip** → ketik nama tanpa `.gs` → tempel isi → **Ctrl+S**.
4. Pilih fungsi `setupAppEnvironment` → **▷ Jalankan** → izinkan akses (Lanjutan → Buka … (tidak aman) → Izinkan). Tunggu log `✅ Setup selesai.`
5. **Catat kata sandi darurat** yang tampil di log (hanya sekali). Hilang? Jalankan `resetAksesDarurat`.
6. **Deploy → Deployment baru → Aplikasi web**: Jalankan sebagai **Saya**, akses **Siapa saja** → Deploy → salin URL `/exec`.
7. Uji: buka URL `/exec` di browser → harus tampil `{"ok":true,...}`.

Semua rahasia (SESSION_SECRET, PASSWORD_PEPPER, HMAC_QR_SECRET, sandi darurat (hash), ID spreadsheet/folder, Client ID, kunci API Buku Induk) tersimpan di **Script Properties**, tidak di kode, Sheets, atau frontend.

## B. Frontend — GitHub Pages
1. Ekstrak `sitara-frontend-v1.0.0.zip`. Folder hasil ekstrak `sitara-frontend-v1.0.0` `sitara-frontend-v1.0.0` **langsung** berisi `index.html`, `kasir.html`, `css/`, `js/`, `img/`. **Folder inilah yang di-`git init`.**
2. Edit `js/config.js`: isi `GAS_API_URL` dengan URL `/exec` dari A6.
3. Buat repository **Public** di https://github.com/new (tanpa README), mis. `sitara`.
4. Dari dalam folder itu (PowerShell/Terminal):
   ```
   git init
   git add .
   git commit -m "SITARA v1.0.0"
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

## Masalah umum
| Gejala | Solusi |
|---|---|
| "URL backend belum diisi" | Isi `js/config.js`, push ulang |
| Situs 404 | `index.html` tidak di akar repo — push dari folder yang benar |
| "Akun belum terdaftar" | Tambahkan email di Pengguna & Peran |
| Kamera QR tidak terbuka | Wajib HTTPS + izin kamera; atau ketik NISN |
| Kasir offline | Tetap bisa transaksi (batas offline di Pengaturan); antrean terkirim otomatis |
