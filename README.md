# Logistik SGE FILKOM — Sistem Inventaris & Peminjaman Barang

Aplikasi web untuk mengelola inventaris barang organisasi kampus dan alur peminjaman hingga pengembalian barang, dibangun menggunakan **Node.js, Express, TypeScript (`tsx`), SQLite, dan React (`.tsx`)**.

## Fitur Utama
- **Dashboard Inventaris Publik:** Menampilkan statistik ringkas, pencarian barang, filter ketersediaan (`Semua`, `Tersedia`, `Habis`), indikator progress bar stok, dan kondisi barang.
- **Autentikasi & Hak Akses:** Login dan pendaftaran anggota dengan pemisahan peran **Admin** dan **Member** (`express-session` + hash `scrypt`).
- **Manajemen Barang (Admin):** Tambah, edit, dan hapus data barang.
- **Alur Peminjaman & Pengembalian:**
  - Member dapat mengajukan peminjaman beberapa barang sekaligus dalam satu transaksi.
  - Admin dapat menyetujui (stok tersedia otomatis berkurang), menolak dengan catatan, atau menandai dikembalikan (stok otomatis pulih) dalam transaksi SQLite (`db.transaction`).
  - Penanda otomatis **Terlambat** jika melewati tanggal kembali, kontak **WhatsApp** langsung ke peminjam, dan **Ekspor CSV** untuk laporan.

## Teknologi
- **Backend:** Node.js, Express, TypeScript, `tsx`, `better-sqlite3` (SQLite), `express-session`
- **Frontend:** React 18, TypeScript (`.tsx`), Vite, Bootstrap 5

## Struktur Folder
```text
├── controllers/      # Logika bisnis & query database
├── middleware/       # Pengecekan login & role Admin
├── routes/           # Definisi endpoint API (/api/auth, /api/items, /api/loans)
├── types/            # Tipe TypeScript & augmentasi session
├── client/           # Frontend React + TypeScript (Vite)
├── db.ts             # Inisialisasi SQLite & seed data awal
└── server.ts         # Entry point Express API
```

## Cara Menjalankan di Lokal
1. Install dependensi backend dan frontend:
   ```bash
   npm install
   cd client && npm install && cd ..
   ```
2. *(Opsional)* Salin `.env.example` menjadi `.env` dan sesuaikan `SESSION_SECRET`.
3. Jalankan backend API (Terminal 1) dan frontend React (Terminal 2):
   ```bash
   # Terminal 1 (Backend di http://localhost:3000)
   npm run dev

   # Terminal 2 (Frontend di http://localhost:5173)
   cd client
   npm run dev
   ```
4. Buka `http://localhost:5173` di browser.

## Catatan Keamanan
Pada saat pertama kali dijalankan, `db.ts` akan membuat akun awal untuk pengujian lokal. Sebelum digunakan secara resmi, segera login sebagai Admin dan ubah/ganti kredensial serta data barang awal.
