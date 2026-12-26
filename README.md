# Jobora

![Jobora](docs/gambar/sampul.jpg)

Jobora (Job + Opportunity) adalah portal lowongan kerja. Perusahaan harus lolos pemeriksaan legalitas dulu sebelum bisa memasang lowongan, supaya pencari kerja terhindar dari lowongan palsu.

**[Buka websitenya](https://karirku-neon.vercel.app)**

| | |
| --- | --- |
| **Peran** | Full-stack dan UI/UX |
| **Teknologi** | Next.js 15, TypeScript, Prisma, PostgreSQL, Tailwind CSS |
| **Tahun** | 2026 |

## Yang bisa dilakukan

- **Pencari kerja** mengisi profil dan dokumen sekali, lalu melamar sekali klik dan memantau statusnya.
- **Perusahaan** mengajukan verifikasi, memasang lowongan, memproses pelamar, dan mengatur jadwal wawancara.
- **Admin** memeriksa dokumen perusahaan, menangani laporan, dan menutup lowongan bermasalah.

<p>
  <img src="docs/gambar/layar-1.jpg" width="32%" alt="Cari lowongan di HP">
  <img src="docs/gambar/layar-2.jpg" width="32%" alt="Status lamaran di HP">
  <img src="docs/gambar/layar-3.jpg" width="32%" alt="Dasbor perusahaan di HP">
</p>

## Yang dijaga

- Dokumen seperti KTP dan ijazah tidak punya alamat publik. Hanya pemilik, admin, dan perusahaan yang dilamar yang bisa membukanya.
- Akun terkunci 15 menit setelah 5 kali salah sandi.
- Isi berkas diperiksa, bukan hanya namanya.

## Menjalankan di laptop

Butuh Node.js dan PostgreSQL.

```bash
npm install
cp .env.example .env   # lalu isi DATABASE_URL, DIRECT_URL, dan AUTH_SECRET
npx prisma db push
npm run seed           # isi data contoh
npm run dev
```

Penjelasan lengkap alur, akun contoh, dan cara memasangnya online ada di [docs/PANDUAN.md](docs/PANDUAN.md).

## Pembuat

Ringga Budi Utama, mahasiswa D-IV Teknik Informatika Politeknik Negeri Malang.
[Portofolio](https://ringgabudiutama.vercel.app) | [LinkedIn](https://www.linkedin.com/in/ringgabudiutama) | [Email](mailto:ringgabudiutama819@gmail.com)
