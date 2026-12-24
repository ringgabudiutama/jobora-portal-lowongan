# Jobora

Platform lowongan kerja dengan tiga role: **Admin** (verifikasi perusahaan & moderasi), **Perusahaan** (pasang lowongan & proses pelamar), dan **Pencari Kerja** (cari, lamar, pantau status). Dibangun dengan Next.js 15 (App Router), Prisma, PostgreSQL, dan Vercel Blob untuk upload foto pamflet/dokumen/evidence.

## Fitur

**Publik**
- Landing page + statistik (lowongan aktif, perusahaan terdaftar, pencari kerja)
- Browse & filter lowongan (kategori, provinsi, tipe pekerjaan, pencarian teks)
- Detail lowongan + kontak PIC via WhatsApp

**Pencari Kerja** (harus login)
- Profil pelamar bertahap (`/profil`): data pribadi (NIK, tempat & tanggal lahir, jenis kelamin, alamat domisili), riwayat pendidikan (jenjang, institusi, jurusan, tahun, IPK), pengalaman kerja & keahlian, preferensi (bahasa, ekspektasi gaji, mulai kerja, LinkedIn, portofolio)
- Dokumen pelamar: CV (PDF), KTP, ijazah terakhir *atau* surat keterangan aktif kuliah (bila masih studi), transkrip nilai, pas foto, sertifikat (boleh banyak), SKCK, portofolio
- Lamar sekali klik: data & dokumen diambil dari profil; lamaran hanya bisa dikirim bila profil & dokumen wajib lengkap
- Lamaran saya: pantau status (Terkirim → Ditinjau → Wawancara → Keputusan), jadwal wawancara, dan pesan dari perusahaan
- Batalkan lamaran selama belum masuk tahap wawancara
- Simpan/hapus lowongan ke "Loker Tersimpan"

**Marketer** (harus login)
- Dashboard statistik (total lowongan, lowongan aktif, total dilihat, total disimpan)
- Leaderboard antar marketer (berdasarkan jumlah lowongan)
- Input Lowongan (form lengkap + upload foto pamflet)
- Lowongan Saya (tabel: cari, filter status, detail, edit, hapus, bagikan link)
- Detail lowongan: statistik dilihat/disimpan + upload Evidence
- Dokumen: simpan dokumen pendukung perusahaan (SIUP, NPWP, dll)
- Pelamar: daftar semua pelamar per status dan per lowongan
- Detail pelamar: profil lengkap (NIK disamarkan), pendidikan, pengalaman, keahlian, dokumen pendukung, CV, surat lamaran, riwayat; ubah status (Tinjau, Undang wawancara + jadwal & lokasi, Terima, Tolak) dengan pesan untuk pelamar; catatan internal

### Alur status lamaran

```
DIKIRIM ──► DITINJAU ──► WAWANCARA ──► DITERIMA
   │            │            │
   └──► DITOLAK ◄────────────┘        (pelamar bisa membatalkan saat DIKIRIM/DITINJAU → DIBATALKAN)
```
Setiap perubahan status tersimpan di tabel `RiwayatLamaran` dan tampil sebagai timeline di sisi pelamar dan perusahaan.

**Admin**
- Ringkasan: antrean verifikasi, laporan baru, statistik platform
- Verifikasi perusahaan: lihat seluruh data, daftar periksa kelengkapan, pratinjau tiap dokumen; setujui / tolak (alasan + tandai dokumen yang harus diganti) / cabut verifikasi
- Laporan lowongan: tutup lowongan, tandai ditindaklanjuti, atau abaikan
- Semua lowongan: tutup / buka kembali lowongan bermasalah
- Pengguna: daftar semua akun per role

**Keamanan & akun (semua role)**
- Password minimal 8 karakter berisi huruf + angka, dengan indikator kekuatan
- Password di-hash bcrypt (cost 12); sesi JWT di cookie httpOnly 30 hari
- Akun dikunci 15 menit setelah 5x salah password
- Lupa password: link reset via email, berlaku 30 menit, sekali pakai (hanya hash token yang disimpan)
- Ganti password di halaman Akun; semua sesi di perangkat lain otomatis keluar
- Notifikasi lonceng + email untuk kejadian penting (lihat tabel di bawah)

### Alur verifikasi perusahaan

```
Daftar akun (PJ, jabatan, nama perusahaan) ──► BELUM_DIAJUKAN
   └─ Wizard di /dashboard/verifikasi:
      1. Profil   : bentuk badan usaha, bidang, KBLI, tahun berdiri, jumlah karyawan, deskripsi, logo, website
      2. Alamat   : provinsi, kota, kecamatan, kode pos, alamat, telepon & email kantor
      3. Legalitas: NIB, NPWP, nomor/tanggal/notaris akta pendirian, nomor SK Kemenkumham, NIK penanggung jawab
      4. Dokumen  : scan NIB, NPWP, akta pendirian, akta perubahan (opsional), SK, KTP penanggung jawab, surat kuasa
      5. Tinjau & ajukan (pernyataan kebenaran data) ──► MENUNGGU ──► DISETUJUI ──► bisa pasang lowongan
                                                             └──► DITOLAK (+alasan, dokumen ditandai) ──► ganti dokumen & ajukan ulang
```
Dokumen wajib menyesuaikan bentuk usaha (`src/lib/perusahaan.ts`): PT/CV/Yayasan/Koperasi wajib akta + SK, PT Perorangan wajib sertifikat AHU tanpa akta, usaha perseorangan cukup NIB + NPWP, instansi pemerintah wajib surat tugas. Selama ditinjau data & dokumen terkunci; setelah disetujui hanya profil/alamat/kontak yang bisa diubah.

**Penyimpanan dokumen.** Semua dokumen (legalitas, KTP, ijazah, CV, dst.) disimpan di tabel `Berkas` dan **tidak punya URL publik**. File dibuka lewat `/api/berkas/[id]` yang mengecek hak akses: pemilik, admin, atau perusahaan yang menerima lamaran dari pelamar tersebut. Tipe file dicek dari isi (magic bytes), bukan nama file. Maksimal 5 MB per file.
Selama belum disetujui, perusahaan bisa login dan melihat dashboard, tapi tidak bisa memasang lowongan. Lowongan hanya tampil ke publik bila perusahaannya terverifikasi. Pencari kerja langsung aktif tanpa persetujuan.

### Notifikasi

| Kejadian | Penerima | Lonceng | Email |
|---|---|---|---|
| Perusahaan mengajukan verifikasi | Admin | ✓ | ✓ |
| Verifikasi disetujui / ditolak / dicabut | Perusahaan | ✓ | ✓ |
| Pelamar baru | Perusahaan | ✓ | ✓ |
| Status lamaran berubah (ditinjau/wawancara/diterima/ditolak) | Pelamar | ✓ | ✓ (kecuali "ditinjau") |
| Pelamar membatalkan lamaran | Perusahaan | ✓ | |
| Lowongan dilaporkan | Admin | ✓ | ✓ |
| Lowongan ditutup / dibuka admin | Perusahaan | ✓ | ✓ (saat ditutup) |
| Laporan selesai ditinjau | Pelapor | ✓ | |
| Password diganti / di-reset | Pemilik akun | ✓ | ✓ |

## Stack

- Next.js 15 App Router + TypeScript + Tailwind CSS
- Prisma ORM + PostgreSQL (cocok dengan Vercel Postgres / Neon)
- Vercel Blob untuk penyimpanan file (foto pamflet, evidence, dokumen)
- Auth custom: JWT (jose) + bcrypt, disimpan di httpOnly cookie — tanpa NextAuth supaya bebas dari isu konflik versi

## Setup Lokal

```bash
npm install
cp .env.example .env
```

Isi `.env`:

```
DATABASE_URL="postgres://...?sslmode=require"
DIRECT_URL="postgres://...?sslmode=require"
AUTH_SECRET="$(openssl rand -base64 32)"   # WAJIB di production, minimal 32 karakter
BLOB_READ_WRITE_TOKEN=""   # boleh kosong saat lokal: file disimpan ke public/uploads
APP_URL="http://localhost:3000"
RESEND_API_KEY=""          # kosong = email dicetak ke console & link reset tampil di halaman (dev)
EMAIL_FROM="Jobora <noreply@domainmu.com>"
ADMIN_EMAIL="admin@jobora.id"
ADMIN_PASSWORD="ganti-dengan-password-kuat"
```

Lalu:

```bash
npx prisma generate
npx prisma db push      # atau: npx prisma migrate dev --name init
npm run seed             # opsional, isi data contoh (aman dijalankan ulang)
npm run dev
```

`npm run seed:ulang` menghapus akun-akun contoh (hanya email di `prisma/contoh/data.json`) lalu membuatnya lagi dari awal.

### Data contoh

Seed mengisi 12 perusahaan, 23 lowongan lengkap dengan **pamflet** (`public/contoh/pamflet`), **logo** (`public/contoh/logo`), 5 pencari kerja dengan profil, pendidikan, pengalaman, **pas foto ilustrasi** dan **dokumen PDF** (`prisma/contoh-berkas`), 10 lamaran di berbagai status, laporan, dan notifikasi. Semua dokumen bertanda *CONTOH · DATA FIKTIF*. Data sumbernya di `prisma/contoh/data.json`.

Akun contoh (password: `Rahasia2026`):
- Perusahaan terverifikasi: `hrd@yafiradigital.com`, `hrd@miesinarterang.com`, `rekrutmen@nusalog.co.id`, `people@arunikakopi.id`, `hrd@karyamandiriteknik.com`, `sdm@klinikmedikasehat.co.id`, `kepegawaian@cendekiabangsa.sch.id`, `career@sentosamart.co.id`, `talent@garudasolusi.id`
- Perusahaan menunggu verifikasi: `hrd@berkahjaya.co.id`
- Perusahaan ditolak (NIB harus diganti): `admin@cahayaprima.com`
- Perusahaan baru daftar (data belum lengkap): `owner@tokobaru.id`
- Pencari kerja: `pencari@jobora.id`, `siti.nurhaliza@email.com`, `andi.pratama@email.com`, `dewi.anggraini@email.com`, `bagus.setiawan@email.com`
- Admin: nilai `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@jobora.id` / `AdminRahasia2026`, segera ganti)

> Akun yang sudah ada di database sebelum update ini tidak berubah password-nya. Perusahaan lama otomatis berstatus terverifikasi.

## Deploy ke Vercel

1. **Push ke GitHub**, lalu import project di [vercel.com/new](https://vercel.com/new).

2. **Tambah Postgres:** buka tab *Storage* di project Vercel → *Create Database* → pilih Postgres. Setelah terhubung, Vercel akan menampilkan connection string — salin **pooled connection** ke env var `DATABASE_URL` dan **direct connection** (non-pooling) ke `DIRECT_URL` di *Settings → Environment Variables*.

3. **Tambah Blob store:** masih di tab *Storage* → *Create Database* → pilih Blob. Setelah terhubung ke project, Vercel otomatis mengisi env var `BLOB_READ_WRITE_TOKEN` — tidak perlu diisi manual.

4. **Set `AUTH_SECRET`:** generate string acak (`openssl rand -base64 32`) dan simpan sebagai environment variable.

5. **Migrasi database:** setelah deploy pertama berhasil (atau lewat CLI lokal yang sudah terhubung ke DB production), jalankan:
   ```bash
   npx prisma migrate deploy
   ```
   Atau kalau belum ada migration history, `npx prisma db push` juga bisa untuk deploy awal.

6. **Redeploy** — Vercel akan otomatis menjalankan `prisma generate && next build` sesuai script `build` di `package.json`.

## Struktur Folder

```
prisma/schema.prisma       # schema database
src/lib/                   # prisma client, auth, kategori/provinsi, utils
src/middleware.ts          # proteksi route /dashboard & /loker-saya
src/app/                   # halaman publik, auth, dan dashboard marketer
src/components/            # komponen UI (form, card, sidebar, dll)
```

## Update database (wajib setelah update ini)

Versi ini menambah kolom legalitas perusahaan di `User`, enum `BentukUsaha`/`JenisBerkas`/`JenisKelamin`/`Jenjang`, serta tabel `Berkas`, `ProfilPelamar`, `RiwayatPendidikan`, dan `RiwayatKerja`. Tidak ada kolom yang dihapus. Jalankan sekali di database kamu:

```bash
npx prisma db push
npm run seed:ulang   # isi ulang data contoh lengkap (akun non-contoh tidak disentuh)
```

> Perusahaan lama yang sudah terverifikasi tetap terverifikasi. Pencari kerja lama perlu melengkapi profil & dokumen sebelum bisa melamar lagi.

## Catatan

- **Upload file saat lokal:** kalau `BLOB_READ_WRITE_TOKEN` kosong dan aplikasi jalan dengan `npm run dev`, pamflet/logo disimpan ke `public/uploads` dan dokumen privat ke folder `storage/` (di luar `public`, tidak bisa dibuka langsung). Di Vercel wajib pakai Vercel Blob. Di VPS sendiri tanpa Blob, set `UPLOAD_LOKAL=1`.
- **Status lowongan:** *Aktif* (publish & belum lewat deadline), *Berakhir* (lewat deadline), *Ditutup* (ditutup manual oleh perusahaan). Hanya lowongan Aktif yang tampil di pencarian publik. Deadline berlaku sampai akhir hari (WIB).
- **Kategori lama:** nama kategori lama di database (mis. "Perhotelan & Perhotelan", "Logistik") otomatis dipetakan ke kategori baru lewat `alias` di `src/lib/categories.ts`, jadi tidak perlu migrasi data.
- File CV disimpan di Vercel Blob dengan URL acak (tidak terdaftar publik, tapi siapa pun yang memegang link-nya bisa membuka).
