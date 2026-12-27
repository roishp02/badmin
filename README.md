# Badmin Mabar — Admin Matchmaker Ganda Bulutangkis (Kelas A–F)

Aplikasi web simpel khusus **admin mabar bulutangkis ganda** untuk memasukkan nama pemain dan kelasnya (**Kelas A sampai F**), menyesuaikan jumlah lapangan secara fleksibel, dan menghasilkan jadwal pertandingan 2v2 yang adil secara otomatis.

Dibangun dengan **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Auth.js (Google OAuth)**, dan **PostgreSQL + Drizzle ORM**.

## Fitur Utama

1. **Panel Khusus Admin (Google OAuth)**
   - Hanya admin yang login; pemain tidak perlu membuat akun.
   - Admin bisa membuat beberapa sesi mabar (misalnya *Mabar Selasa Malam*, *Mabar Kamis*) dan mengelolanya satu pintu.

2. **Input Pemain & Kelas A–F**
   - Input cepat satu per satu (`Nama` + pil `A / B / C / D / E / F`) atau **Tambah Massal** (tempel banyak baris sekaligus, format `Nama - Kelas`).
   - Centang kehadiran (`checked`), ubah kelas A–F langsung di daftar, atau hapus pemain.

3. **Jumlah Lapangan Fleksibel & Dinamis**
   - Sesuaikan jumlah lapangan (`1–20`) kapan saja.
   - Tombol **`+1 Lapangan & Isi`** untuk menambah lapangan mendadak saat sesi berlangsung dan langsung mengisi jadwal lapangan baru tanpa mengganggu pertandingan yang sedang berjalan.

4. **Algoritma Matchmaking Ganda Seimbang (Kelas A–F)**
   - Fungsi murni di `src/lib/matchmaking.ts` dengan unit test Vitest (`src/lib/__tests__/matchmaking.test.ts`).
   - Bobot internal: `A = 6`, `B = 5`, `C = 4`, `D = 3`, `E = 2`, `F = 1` (disembunyikan di UI).
   - Meminimalkan selisih kekuatan antar tim, menghindari pasangan/lawan berulang, memprioritaskan keadilan giliran bermain, dan menampilkan **Waiting List / Cadangan**.
   - Dilengkapi **Tukar Posisi Pemain Manual**, **Statistik Menang/Kalah**, serta tombol **Salin Jadwal / Bagikan ke WhatsApp**.

## Setup Lokal

```bash
cp .env.example .env
# Isi DATABASE_URL, AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET
npm install
npm run db:migrate
npm run dev
```

## Pengujian & Build

```bash
npm test
npm run lint
npm run build
```
