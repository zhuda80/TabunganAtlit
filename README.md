# TABUNGAN ATLIT IKS PI KERA SAKTI CABANG KOTA KEDIRI

Sistem Manajemen Tabungan Digital Atlet dan Anggota IKS PI Kera Sakti Cabang Kota Kediri berbasis Web SPA (React + TypeScript + Vite + Tailwind CSS) yang terintegrasi dengan Google Sheets via Google Apps Script.

---

## 🚀 Panduan Setup & Deployment (GitHub & Vercel)

Panduan ini disusun secara langkah demi langkah (*step-by-step*) khusus untuk pemula agar aplikasi dapat di-hosting secara publik, gratis, dan otomatis diperbarui setiap kali ada perubahan kode.

---

### 📋 Alur Kerja Utama
```
Komputer Lokal / AI Studio ──(git push)──> Repository GitHub ──(otomatis build)──> Hosting Vercel (Online)
```

---

### 1. Persiapan Awal
1. **Buat Akun GitHub**: Daftar di [github.com](https://github.com/) jika belum punya.
2. **Buat Akun Vercel**: Daftar di [vercel.com](https://vercel.com/) dan pilih **"Continue with GitHub"** (agar akun GitHub langsung terhubung).
3. **Instalasi di Komputer (Jika ingin edit di laptop)**:
   - Unduh dan pasang **Git**: [git-scm.com](https://git-scm.com/)
   - Unduh dan pasang **Node.js** (versi LTS v20 atau v22): [nodejs.org](https://nodejs.org/)
   - Pasang **VS Code** (rekomendasi editor): [code.visualstudio.com](https://code.visualstudio.com/)

---

### 2. Membuat Repository Baru di GitHub
1. Buka [github.com](https://github.com/) dan login.
2. Klik tombol **"+"** di pojok kanan atas, lalu pilih **"New repository"**.
3. Isi kolom:
   - **Repository name**: `tabungan-atlit-ikspi-kediri` (atau nama lain tanpa spasi).
   - **Visibility**: Pilih **Public** atau **Private** (Vercel mendukung keduanya secara gratis).
   - Biarkan opsi *Add a README file*, *.gitignore*, dan *license* **TIDAK DICENTANG** (kosongkan).
4. Klik **"Create repository"**.
5. Simpan URL repository Anda, contoh: `https://github.com/username-anda/tabungan-atlit-ikspi-kediri.git`.

---

### 3. Mengunggah (Push) Kode ke GitHub

Buka folder project di komputer Anda menggunakan terminal / command prompt / Git Bash, lalu jalankan perintah berikut secara berurutan:

```bash
# 1. Inisialisasi git di folder project
git init

# 2. Tambahkan semua file project ke staging area
git add .

# 3. Buat commit pertama
git commit -m "feat: inisialisasi sistem tabungan atlit iks pi kediri"

# 4. Ganti nama branch utama menjadi main
git branch -M main

# 5. Hubungkan folder lokal dengan repository GitHub Anda
# (Ganti URL di bawah dengan URL repository GitHub yang Anda buat tadi)
git remote add origin https://github.com/username-anda/tabungan-atlit-ikspi-kediri.git

# 6. Unggah kode ke GitHub
git push -u origin main
```

*(Jika diminta login oleh Git, masukkan username dan password/Personal Access Token GitHub Anda).*

---

### 4. Menghubungkan Repository GitHub ke Vercel

1. Buka dashboard [vercel.com](https://vercel.com/) dan login.
2. Klik tombol **"Add New..."** lalu pilih **"Project"**.
3. Di bagian **"Import Git Repository"**, cari repository `tabungan-atlit-ikspi-kediri` yang baru saja di-push, lalu klik tombol **"Import"**.
4. Di halaman konfigurasi project:
   - **Project Name**: Tetap atau sesuaikan (misal: `tabungan-atlit-ikspi`).
   - **Framework Preset**: Vercel otomatis mendeteksi **Vite**.
   - **Root Directory**: Biarkan `./`.
   - **Build Command**: `vite build` (default).
   - **Output Directory**: `dist` (default).
5. **Environment Variables (Variabel Lingkungan)**:
   - Buka dropdown **Environment Variables**.
   - Tambahkan key berikut (jika sudah memiliki Web App URL Apps Script):
     - **Key**: `VITE_API_URL`
     - **Value**: URL Google Apps Script Anda (contoh: `https://script.google.com/macros/s/AKfycb.../exec`)
   *(Catatan: Jika belum diisi, aplikasi akan tetap berjalan dengan penyimpanan data lokal di browser).*
6. Klik tombol **"Deploy"**.
7. Tunggu proses build selama 30-60 detik hingga muncul konfirmasi confetti **"Congratulations!"**.
8. Klik link domain yang diberikan oleh Vercel (contoh: `https://tabungan-atlit-ikspi.vercel.app`).

---

### 5. Cara Memperbarui Aplikasi (Continuous Deployment)

Setelah Vercel terhubung ke GitHub, Anda tidak perlu mengulang proses deploy manual. Cukup jalankan perintah berikut setiap kali selesai mengubah kode:

```bash
git add .
git commit -m "Update fitur atau perbaikan"
git push
```
Vercel akan secara otomatis mendeteksi perubahan tersebut dan melakukan build ulang dalam hitungan detik.

---

### 6. Catatan Penting untuk SPA di Vercel

Project ini sudah dilengkapi file konfigurasi `vercel.json` dengan aturan rewrite:
```json
{
  "framework": "vite",
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
Aturan ini memastikan tidak akan terjadi error **404 Not Found** saat pengguna me-refresh halaman pada rute manapun (misal: `/athlete/passbook`, `/admin/reports`).

---

### 7. Kredensial Default Awal
- **Admin**: `admin` / `admin123`
- Mode login atlet mendukung pencarian via **Username** atau **Angkatan / NIW** (contoh: `128/0089`).

---

### 8. Keamanan (backend v2.1 — wajib deploy ulang Apps Script)

Perubahan keamanan ini mengubah kode di **`src/services/gasCode.ts`**. Agar berlaku di server:
1. Buka aplikasi → **Pengaturan Sistem** → salin kode Google Apps Script terbaru.
2. Buka editor Apps Script Anda → tempel (ganti seluruh isi `Code.gs`) → **Deploy ▸ Manage deployments ▸ ✎ ▸ Version: New version ▸ Deploy**.
3. Sheet `DATA_ATLIT` akan otomatis mendapat kolom baru **`BARCODE`** (kode kartu) saat dipakai pertama kali. Data lama tidak diubah.

Aturan keamanan yang ditegakkan sekarang:
| Area | Aturan |
|---|---|
| Password | **Tidak ada password universal** (`admin123`/`atlit123` hanya berlaku bila memang itu password tersimpan). Ganti password default setelah login pertama. Password disimpan sebagai hash SHA-256 + salt, **tidak pernah dikirim kembali ke klien** — bagikan password baru ke anggota **tepat setelah reset**. |
| Sesi server | Semua action selain `ping`, `initDatabase`, `login`, `loginWithBarcode`, `registerAthlete` **wajib token**. Token berlaku 1 jam (atlit) / 24 jam (admin). Request via GET ditolak kecuali `ping`. |
| Anti brute-force | 8 percobaan gagal per identitas/kode → diblokir 10 menit (`CacheService`). |
| Login barcode | Hanya mencocokkan **kolom `BARCODE`** (kode acak `IKS-…` yang dibuat sistem saat atlit disetujui/ditambahkan). Nama, nomor induk, NIK, atau username **tidak** bisa dipakai untuk login. Kode minimal 8 karakter. Hanya akun **ATLIT**; admin wajib password. Kartu lama yang QR-nya berisi nomor induk perlu diganti setelah kode kartu diatur di Profil. |
| Otorisasi | Aksi admin (setujui/tolak, hapus, reset, sinkronisasi, laporan, log, pengaturan, kredensial) ditolak untuk sesi non-admin di **server**, bukan hanya di UI. Atlit hanya membaca **data dirinya**. |
| Input ke Sheets | Nilai yang diawali `=` disimpan sebagai teks (proteksi formula injection). Upload bukti dibatasi ±3 MB & tipe gambar/PDF. |
| Lupa password admin | Jalankan fungsi `resetDefaultAdmin()` **langsung dari editor Apps Script** (bukan via URL) → password kembali `admin123`, segera ganti. |

Catatan: **mode lokal** (tanpa `VITE_API_URL`) menyimpan data di browser satu perangkat — cocok untuk demo/single device, bukan untuk perangkat bersama. Dependensi `xlsx@0.18.5` (ekspor laporan) memiliki advisory; hanya dipakai untuk menulis file, bukan membaca file dari pengguna.

---

### 9. Desain Antarmuka — tema "Ceria & Jelas" (terang & fullcolor)

Tampilan memakai dasar **terang** (latar `#F4F6FB`, kartu putih) dengan aksen warna yang konsisten maknanya:

| Warna | Makna | Dipakai untuk |
|---|---|---|
| 🟡 Emas (`amber` → `orange`) | brand / aksi utama | tombol utama, menu aktif, sorotan |
| 🟢 Emerald | uang masuk / disetujui | setoran, status *Disetujui/Aktif*, tombol sukses |
| 🔴 Rose | uang keluar / ditolak | penarikan, status *Ditolak*, tombol bahaya |
| 🟣 Indigo–Fuchsia | hero / info | banner dashboard, panel login, chip info |

Token & kelas bersama didefinisikan di **`src/index.css`** (`@theme` + `@layer components`), misalnya:
- Kartu: `.card`, `.card-hover`, `.page-header`
- Tombol: `.btn-primary` (emas), `.btn-success`, `.btn-danger`, `.btn-info`, `.btn-outline`, `.btn-ghost`, `.btn-amber-soft`
- Form: `.input`, `.label`
- Lencana: `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-info`, `.badge-neutral`
- Tabel: `.table-wrap`
- Ikon statistik: `<StatCard variant="gold|emerald|rose|blue|violet|default" />` — ubin gradien dengan teks gelap (kontras tinggi).

Aturan kontras: teks di atas latar putih memakai `slate-500`–`slate-900` dan aksen `*-600/700` (bukan `*-300/400`); teks putih hanya di atas gradien hero gelap.
