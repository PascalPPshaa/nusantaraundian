# Blueprint Lengkap: Website Undian Dealer Motor ("Racing Track Showdown")

Dokumen ini adalah panduan teknis **end-to-end** untuk developer / AI Agent dalam membangun website undian dealer motor bergaya **Racing Track Showdown** (1 halaman utama SPA untuk presentasi & balapan 8 finalis + panel kontrol `#admin` / `/admin` yang terhubung ke database terpusat).

---

## 1. Ringkasan Tech Stack & Arsitektur

* **Frontend & Backend API:** **Next.js (App Router, TypeScript)** + **Tailwind CSS**
* **Database:** **MySQL 8.x** (di-host eksternal: Managed MySQL, VPS, atau cloud DB yang mengizinkan koneksi *remote* SSL/TCP)
* **ORM / Driver:** `mysql2` (dengan *connection pool* ringan agar aman di lingkungan *serverless*) atau **Prisma**
* **Deployment:** **Vercel** (terhubung ke repository GitHub)
* **Domain & DNS:** Domain dari **IDwebhost** (misal: `nss.my.id` atau subdomain `undian.nss.my.id`) diarahkan ke Vercel via DNS.
* **Penyimpanan Aset:**
  * Aset statis (logo, foto hadiah motor seperti `cbr250rr.jpg`) disimpan di folder `/public`.
  * Jika di kemudian hari butuh upload foto KTP/STNK, gunakan *Object Storage* eksternal (Cloudflare R2 / S3), **jangan** simpan di folder lokal Vercel karena filesystem Vercel bersifat sementara (*ephemeral*).

---

## 2. Fitur Utama yang Harus Dibangun

### A. Halaman Utama Publik (`/`)
1. **Hero & Showcase Hadiah:**
   * Judul kampanye (misal: *"BELI MOTOR HARIAN, MENANGKAN CBR250RR IMPIAN"*).
   * Kartu metrik ringkas: `Lintasan: 8 Finalis`, `Peserta: 1.503` (dinamis dari MySQL), `Hadiah: CBR250RR`.
   * Tombol aksi menuju arena balapan.
2. **Arena Balap (`Live Track`):**
   * Tombol **Acak 8 Finalis** (mengambil 8 peserta secara acak dari database yang belum pernah menang).
   * Visualisasi 8 lintasan balap horizontal dengan animasi progres menuju garis finis.
   * Indikator pemimpin sementara saat balapan berlangsung.
   * **Modal Juara:** Menampilkan pemenang #1 beserta tombol simpan ke riwayat juara / tutup.
3. **Daftar Peserta (A–Z):**
   * Menampilkan daftar peserta yang terdaftar dengan fitur pencarian cepat dan paginasi (50 data per halaman).
4. **Riwayat Juara:**
   * Daftar pemenang yang sudah sah tersimpan di tabel `pemenang` MySQL.

### B. Panel Kontrol Admin (`/admin` atau drawer `#admin`)
1. **Autentikasi Admin:** Login sederhana dengan `username` & `password` (di-hash `bcrypt`, sesi via HTTP-only Cookie / JWT) — **jangan** hanya mengandalkan URL hash `#admin` tanpa proteksi untuk acara resmi.
2. **Manajemen Peserta:**
   * Tambah peserta satuan, hapus peserta, dan tombol *Reset Semua Peserta* (dengan konfirmasi ganda).
   * Paginasi tabel **50 data per halaman** agar ringan saat menangani 1.500+ data.
   * **Import Massal (Bulk Import):** Textarea untuk *paste* daftar nama (dipisahkan baris baru `\n` atau koma `,`), otomatis dibersihkan (*trim*), diurutkan A–Z, dan dimasukkan ke MySQL dalam satu *batch insert*.
3. **Pengaturan Mode Undian:**
   * Mode acak murni (*fair random*).
   * Opsional: pengaturan hadiah aktif & status pengundian.
4. **Manajemen Riwayat Juara:**
   * Lihat dan hapus data pemenang (misal jika pemenang didiskualifikasi dan harus diundi ulang).
5. **Export Data:** Download seluruh daftar peserta dan riwayat juara ke format CSV/Excel untuk kebutuhan arsip/notaris.

---

## 3. Struktur Folder Proyek (`undian-track-showdown/`)

```text
undian-track-showdown/
├── public/
│   ├── logo.png                    # Logo dealer / perusahaan
│   └── cbr250rr.jpg                # Foto hadiah utama
│
├── sql/
│   └── database.sql                # Skema tabel MySQL (siap import)
│
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Layout utama, font, metadata SEO
│   │   ├── globals.css             # Konfigurasi Tailwind & animasi CSS
│   │   ├── page.tsx                # Halaman utama (Hero, Track Arena, Peserta, Juara)
│   │   │
│   │   ├── admin/
│   │   │   ├── login/page.tsx      # Halaman login admin
│   │   │   └── page.tsx            # Dashboard admin (import massal, paginasi, juara)
│   │   │
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── login/route.ts  # POST: Login admin & set HTTP-only cookie
│   │       │   └── logout/route.ts # POST: Hapus sesi cookie
│   │       ├── peserta/
│   │       │   ├── route.ts        # GET: List peserta (search + paginasi 50/hal) | POST: Tambah
│   │       │   ├── import/route.ts # POST: Bulk import nama peserta ke MySQL
│   │       │   └── [id]/route.ts   # DELETE: Hapus satu peserta
│   │       ├── undian/
│   │       │   ├── finalis/route.ts# GET: Ambil 8 peserta acak yang belum menang
│   │       │   └── pemenang/route.ts # GET: Riwayat juara | POST: Simpan pemenang
│   │       └── export/route.ts     # GET: Export CSV peserta & pemenang
│   │
│   ├── components/
│   │   ├── HeroSection.tsx         # Header kampanye & badge metrik
│   │   ├── TrackRaceArena.tsx      # Arena 8 lintasan balap & logika animasi
│   │   ├── WinnerModal.tsx         # Pop-up perayaan pemenang
│   │   ├── ParticipantTable.tsx    # Tabel publik A-Z dengan pencarian & paginasi
│   │   └── AdminPanel.tsx          # UI panel admin (tab peserta, import, juara)
│   │
│   ├── lib/
│   │   ├── db.ts                   # Koneksi pool MySQL (mysql2/promise)
│   │   ├── auth.ts                 # Helper verify JWT / session cookie
│   │   └── raceEngine.ts           # Logika kalkulasi kecepatan & urutan finis di browser
│   │
│   └── types/
│       └── index.ts                # Interface TypeScript (Peserta, Pemenang, Hadiah)
│
├── .env.local                      # Kredensial MySQL & JWT secret (JANGAN commit ke Git)
├── .env.example                    # Template environment variables
├── next.config.mjs                 # Konfigurasi Next.js
├── package.json                    # Dependencies (next, mysql2, bcryptjs, jose, lucide-react)
└── tsconfig.json                   # Konfigurasi TypeScript
```

---

## 4. Skema Database MySQL (`sql/database.sql`)

```sql
CREATE DATABASE IF NOT EXISTS undian_dealer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE undian_dealer;

CREATE TABLE admin (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nama_lengkap VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE peserta (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  kode_kupon VARCHAR(50) NULL UNIQUE,
  status ENUM('aktif', 'menang', 'nonaktif') DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_peserta_nama (nama),
  INDEX idx_peserta_status (status)
);

CREATE TABLE hadiah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_hadiah VARCHAR(150) NOT NULL,
  jumlah_kuota INT NOT NULL DEFAULT 1,
  urutan_undi INT NOT NULL DEFAULT 1,
  foto_url VARCHAR(255) NULL
);

CREATE TABLE pemenang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  peserta_id INT NOT NULL,
  hadiah_id INT NULL,
  nama_peserta VARCHAR(150) NOT NULL,
  nama_hadiah VARCHAR(150) NOT NULL DEFAULT 'CBR250RR',
  tanggal_undi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pemenang_peserta (peserta_id),
  CONSTRAINT fk_pemenang_peserta FOREIGN KEY (peserta_id) REFERENCES peserta(id) ON DELETE CASCADE,
  CONSTRAINT fk_pemenang_hadiah FOREIGN KEY (hadiah_id) REFERENCES hadiah(id) ON DELETE SET NULL
);

-- Contoh data awal hadiah
INSERT INTO hadiah (nama_hadiah, jumlah_kuota, urutan_undi, foto_url)
VALUES ('Honda CBR250RR', 1, 1, '/cbr250rr.jpg');
```

---

## 5. Konfigurasi Koneksi MySQL (`src/lib/db.ts`)

Gunakan pola *singleton pool* agar Next.js di Vercel tidak membuka terlalu banyak koneksi baru saat *traffic spike* *Live Draw*:

```typescript
import mysql from 'mysql2/promise';

const globalForMysql = globalThis as unknown as {
  mysqlPool?: mysql.Pool;
};

export const db =
  globalForMysql.mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 5, // Jaga tetap kecil untuk serverless Vercel
    queueLimit: 0,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForMysql.mysqlPool = db;
}
```

### Environment Variables (`.env.local` & Vercel Settings)

```env
DB_HOST=alamat-server-mysql-anda.com
DB_PORT=3306
DB_USER=user_undian
DB_PASSWORD=password_yang_kuat
DB_NAME=undian_dealer
DB_SSL=false
JWT_SECRET=ganti_dengan_random_string_panjang_minimal_32_karakter
```

---

## 6. Panduan Deployment: Vercel + Domain IDwebhost

### Langkah 1: Persiapan MySQL & Vercel
1. Pastikan server MySQL eksternal Anda mengizinkan **Remote MySQL Connection** (karena IP *serverless* Vercel bersifat dinamis).
2. *Push* proyek Next.js ke repository GitHub.
3. Login ke **Vercel** → **Add New Project** → pilih repository Anda.
4. Di bagian **Environment Variables**, masukkan seluruh variabel dari `.env.example` (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`).
5. Klik **Deploy** dan pastikan build berhasil tanpa error.

### Langkah 2: Menghubungkan Domain IDwebhost (`nss.my.id`)
1. Di dashboard **Vercel**, buka proyek → tab **Settings** → **Domains**.
2. Masukkan domain Anda (misal: `nss.my.id` atau subdomain `undian.nss.my.id`) lalu klik **Add**.
3. Login ke **Member Area IDwebhost** → menu **Domain** → pilih domain → **DNS Management**.
4. Tambahkan DNS Record berikut (hapus `A Record` bawaan/parking page jika ada agar tidak bentrok):
   * **Jika memakai domain utama (`nss.my.id`):**
     * Type: `A` | Name/Host: `@` | Value: `76.76.21.21`
     * Type: `CNAME` | Name/Host: `www` | Value: `cname.vercel-dns.com`
   * **Jika memakai subdomain (`undian.nss.my.id`):**
     * Type: `CNAME` | Name/Host: `undian` | Value: `cname.vercel-dns.com`
5. Simpan perubahan, tunggu propagasi DNS (**5–30 menit**, maksimal 1x24 jam).
6. Pastikan status di Vercel berubah menjadi **Valid Configuration** (SSL/HTTPS otomatis aktif).

---

## 7. Checklist Pengembangan untuk AI Agent / Developer

- [ ] Inisialisasi proyek Next.js + TypeScript + Tailwind CSS (`npm install mysql2 bcryptjs jose lucide-react`).
- [ ] Buat & import skema database `sql/database.sql` ke server MySQL.
- [ ] Implementasikan `src/lib/db.ts` dan seluruh API Routes di `src/app/api/`.
- [ ] Bangun `HeroSection.tsx`, `TrackRaceArena.tsx` (animasi 8 finalis yang mulus di browser), dan `WinnerModal.tsx`.
- [ ] Bangun `ParticipantTable.tsx` dengan pencarian & paginasi 50 data/halaman.
- [ ] Bangun halaman `/admin/login` dan `/admin` (import massal, reset, manajemen riwayat juara, dan export CSV).
- [ ] Uji beban ringan (import 1.500+ dummy nama & lakukan simulasi balapan berkali-kali).
- [ ] Deploy ke Vercel, isi Environment Variables, dan hubungkan domain IDwebhost.