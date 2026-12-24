/**
 * Data contoh Jobora: perusahaan (lengkap dengan legalitas, logo, pamflet, dokumen), pencari kerja
 * (profil, pendidikan, pengalaman, dokumen), lamaran dengan berbagai status, laporan, dan notifikasi.
 *
 *   npm run seed         -> tambah data contoh yang belum ada
 *   npm run seed:ulang   -> hapus akun contoh lalu buat ulang dari awal (akun lain tidak disentuh)
 *
 * Semua dokumen contoh bertanda "CONTOH · DATA FIKTIF".
 */
import { PrismaClient, type JenisBerkas } from "@prisma/client";
import bcrypt from "bcryptjs";
import { put } from "@vercel/blob";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import data from "./contoh/data.json";

const prisma = new PrismaClient();
const HARI = 24 * 60 * 60 * 1000;
const hariLalu = (n: number, jam = 9) => {
  const d = new Date(Date.now() - n * HARI);
  d.setUTCHours(jam - 7, 15, 0, 0);
  return d;
};
// Deadline disimpan sebagai tanggal (00:00 UTC), sama seperti input form
const hariLagi = (n: number) => new Date(new Date(Date.now() + n * HARI).toISOString().slice(0, 10));
const DIR_BERKAS = path.join(__dirname, "contoh-berkas");
const RESET = process.env.SEED_RESET === "1" || process.argv.includes("--reset");

type Perusahaan = (typeof data.perusahaan)[number] & { catatan?: string; bermasalah?: string[] };
type Pencari = (typeof data.pencari)[number] & { tanpa?: boolean };

async function simpanBerkasContoh(userId: string, slug: string) {
  const dir = path.join(DIR_BERKAS, slug);
  if (!existsSync(dir)) return;
  const ada = await prisma.berkas.count({ where: { userId } });
  if (ada > 0) return;
  for (const file of readdirSync(dir)) {
    const jenis = path.parse(file).name as JenisBerkas;
    const isi = readFileSync(path.join(dir, file));
    const mime = file.endsWith(".pdf") ? "application/pdf" : "image/jpeg";
    let lokasi = `contoh:${slug}/${file}`;
    // Kalau Vercel Blob aktif, unggah supaya bisa dibuka di server produksi
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`berkas/contoh/${slug}/${file}`, isi, { access: "public", addRandomSuffix: true, contentType: mime });
      lokasi = blob.url;
    }
    const nama = `${jenis.toLowerCase().replace(/_/g, "-")}-${slug}${path.extname(file)}`;
    await prisma.berkas.create({
      data: { userId, jenis, namaFile: nama, mime, ukuran: isi.length, lokasi, keterangan: jenis === "SERTIFIKAT" ? "Pelatihan keahlian" : null },
    });
  }
}

async function main() {
  const password = await bcrypt.hash("Rahasia2026", 12);
  const semuaEmail = [...data.perusahaan.map((p) => p.email), ...data.pencari.map((p) => p.email)];

  if (RESET) {
    const n = await prisma.user.deleteMany({ where: { email: { in: semuaEmail } } });
    console.log(`Mode ulang: ${n.count} akun contoh dihapus beserta datanya.`);
  }

  // ---------- Admin ----------
  const adminEmail = process.env.ADMIN_EMAIL || "admin@jobora.id";
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminRahasia2026";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { name: "Admin Jobora", email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12), role: "ADMIN", statusVerifikasi: "DISETUJUI" },
  });

  // ---------- Perusahaan ----------
  const idPerusahaan: Record<string, string> = {};
  const lokerPerusahaan: Record<string, string[]> = {};
  for (const [urut, p] of (data.perusahaan as Perusahaan[]).entries()) {
    const status = p.status as "DISETUJUI" | "MENUNGGU" | "DITOLAK" | "BELUM_DIAJUKAN";
    const isi = {
      name: p.pj,
      whatsapp: p.wa,
      jabatan: p.jabatan,
      companyName: p.nama,
      bentukUsaha: p.bentuk as never,
      bidangUsaha: p.bidang,
      kbli: p.kbli || null,
      tahunBerdiri: p.tahun,
      jumlahKaryawan: p.karyawan,
      deskripsiPerusahaan: p.desk || null,
      websitePerusahaan: p.web || null,
      logoUrl: status === "BELUM_DIAJUKAN" ? null : `/contoh/logo/${p.slug}.png`,
      provinsiPerusahaan: p.prov || null,
      kotaPerusahaan: p.kota || null,
      kecamatanPerusahaan: p.kec || null,
      kodePosPerusahaan: p.pos || null,
      alamatPerusahaan: p.alamat || null,
      teleponKantor: p.tel || null,
      emailPerusahaan: p.emailp || null,
      nib: p.nib || null,
      npwpPerusahaan: p.npwp || null,
      noAktaPendirian: p.akta || null,
      tanggalAktaPendirian: p.tglakta ? new Date(p.tglakta) : null,
      notarisAkta: p.notaris || null,
      noSkKemenkumham: p.sk || null,
      nikPenanggungJawab: p.nik || null,
      statusVerifikasi: status,
      catatanVerifikasi: p.catatan ?? (status === "DISETUJUI" ? "Dokumen lengkap dan sesuai." : null),
      berkasBermasalah: (p.bermasalah ?? []) as JenisBerkas[],
      diajukanPada: status === "BELUM_DIAJUKAN" ? null : hariLalu(40 - urut),
      diverifikasiPada: status === "DISETUJUI" || status === "DITOLAK" ? hariLalu(39 - urut) : null,
      createdAt: hariLalu(45 - urut),
    };
    const u = await prisma.user.upsert({
      where: { email: p.email },
      update: { ...isi, createdAt: undefined },
      create: { ...isi, email: p.email, passwordHash: password, role: "MARKETER" },
    });
    idPerusahaan[p.slug] = u.id;
    if (status !== "BELUM_DIAJUKAN") await simpanBerkasContoh(u.id, p.slug);

    // Lowongan + pamflet
    lokerPerusahaan[p.slug] = [];
    for (const [i, l] of p.loker.entries()) {
      let low = await prisma.lowongan.findFirst({ where: { marketerId: u.id, judul: l.judul } });
      if (!low) {
        low = await prisma.lowongan.create({
          data: {
            marketerId: u.id,
            namaPerusahaan: p.nama,
            websitePerusahaan: p.web ? `https://${p.web}` : null,
            instagramPerusahaan: p.ig || null,
            emailPerusahaan: p.emailp || p.email,
            namaPIC: p.pj.replace(/^(dr\.|Drs\.)\s*/, "").split(" ")[0],
            whatsappPIC: p.wa,
            judul: l.judul,
            tipePekerjaan: l.tipe as never,
            pengalaman: l.pengalaman as never,
            pendidikanMinimal: l.pendidikan as never,
            deadline: hariLagi(l.deadlineHari),
            gaji: l.gaji,
            kategori: l.kategori,
            provinsi: l.provinsi,
            kabupatenKota: l.kota,
            deskripsi: l.deskripsi,
            persyaratan: l.persyaratan,
            linkSumber: p.web ? `https://${p.web}/karier` : `https://instagram.com/${(p.ig || "jobora").replace("@", "")}`,
            fotoUrl: `/contoh/pamflet/${p.slug}-${i + 1}.jpg`,
            views: 40 + ((urut * 37 + i * 53) % 260),
            createdAt: hariLalu(Math.max(1, 14 - i * 3 - (urut % 4))),
          },
        });
      } else if (!low.fotoUrl) {
        await prisma.lowongan.update({ where: { id: low.id }, data: { fotoUrl: `/contoh/pamflet/${p.slug}-${i + 1}.jpg` } });
      }
      lokerPerusahaan[p.slug].push(low.id);
    }
  }

  // Lowongan lama dari seed versi sebelumnya ikut diberi pamflet
  for (const slug of ["yafira", "sinarterang"]) {
    const lama = await prisma.lowongan.findMany({ where: { marketerId: idPerusahaan[slug], fotoUrl: null } });
    for (const [i, l] of lama.entries()) {
      await prisma.lowongan.update({ where: { id: l.id }, data: { fotoUrl: `/contoh/pamflet/${slug}-${(i % 2) + 1}.jpg` } });
    }
  }

  // ---------- Pencari kerja ----------
  const idPencari: Record<string, string> = {};
  for (const [urut, o] of (data.pencari as Pencari[]).entries()) {
    const u = await prisma.user.upsert({
      where: { email: o.email },
      update: { name: o.nama, whatsapp: o.wa },
      create: { name: o.nama, email: o.email, whatsapp: o.wa, passwordHash: password, role: "PENCARI_KERJA", statusVerifikasi: "DISETUJUI", createdAt: hariLalu(30 - urut) },
    });
    idPencari[o.slug] = u.id;
    const profil = {
      nik: o.nik,
      tempatLahir: o.tempat,
      tanggalLahir: new Date(o.lahir),
      jenisKelamin: o.jk as "LAKI_LAKI" | "PEREMPUAN",
      provinsi: o.prov,
      kota: o.kota,
      alamat: o.alamat,
      kodePos: o.pos,
      ringkasan: o.ringkasan,
      keahlian: o.keahlian,
      bahasa: o.bahasa,
      linkedin: o.linkedin || null,
      portofolioUrl: o.porto || null,
      ekspektasiGaji: o.gaji || null,
      siapBekerja: o.siap,
      tanpaPengalaman: !!o.tanpa,
    };
    await prisma.profilPelamar.upsert({ where: { userId: u.id }, update: profil, create: { userId: u.id, ...profil } });
    if ((await prisma.riwayatPendidikan.count({ where: { userId: u.id } })) === 0) {
      await prisma.riwayatPendidikan.createMany({
        data: o.pend.map((p, i) => ({
          userId: u.id, jenjang: p.jenjang as never, institusi: p.institusi, jurusan: p.jurusan, tahunMasuk: p.masuk,
          tahunLulus: p.lulus ?? null, masihStudi: p.masih, nilai: p.nilai, urutan: i,
        })),
      });
    }
    if ((await prisma.riwayatKerja.count({ where: { userId: u.id } })) === 0 && o.kerja.length) {
      await prisma.riwayatKerja.createMany({
        data: o.kerja.map((k, i) => ({
          userId: u.id, posisi: k.posisi, perusahaan: k.perusahaan, tipe: k.tipe as never,
          mulai: new Date(`${k.mulai}-01T00:00:00Z`), selesai: k.selesai ? new Date(`${k.selesai}-01T00:00:00Z`) : null,
          masihBekerja: k.masih, deskripsi: k.desk, urutan: i,
        })),
      });
    }
    await simpanBerkasContoh(u.id, o.slug);
  }

  // ---------- Lamaran ----------
  const JADI_ENUM: Record<string, "SMA_SMK" | "D3" | "D4_S1" | "S2"> = { SMA: "SMA_SMK", SMK: "SMA_SMK", D3: "D3", D4: "D4_S1", S1: "D4_S1", S2: "S2" };
  const URUT_STATUS = ["DIKIRIM", "DITINJAU", "WAWANCARA", "DITERIMA"] as const;
  for (const a of data.lamaran) {
    const o = (data.pencari as Pencari[]).find((x) => x.slug === a.pelamar)!;
    const lowonganId = lokerPerusahaan[a.perusahaan]?.[a.loker];
    if (!lowonganId) continue;
    const pelamarId = idPencari[a.pelamar];
    if (await prisma.lamaran.findUnique({ where: { lowonganId_pelamarId: { lowonganId, pelamarId } } })) continue;
    const cv = await prisma.berkas.findFirst({ where: { userId: pelamarId, jenis: "CV", aktif: true } });
    const low = await prisma.lowongan.findUniqueOrThrow({ where: { id: lowonganId } });
    const tinggi = o.pend[0];
    const status = a.status as "DIKIRIM" | "DITINJAU" | "WAWANCARA" | "DITERIMA" | "DITOLAK";

    const langkah: { status: string; catatan?: string; createdAt: Date }[] = [{ status: "DIKIRIM", createdAt: hariLalu(a.hariLalu, 8) }];
    const target = status === "DITOLAK" ? 1 : URUT_STATUS.indexOf(status as never);
    for (let i = 1; i <= target; i++) langkah.push({ status: URUT_STATUS[i], createdAt: hariLalu(Math.max(0, a.hariLalu - i * 2), 10 + i) });
    let pesan: string | null = null;
    let jadwal: Date | null = null;
    let lokasi: string | null = null;
    if (status === "WAWANCARA") {
      jadwal = new Date(Date.now() + 3 * HARI);
      jadwal.setUTCHours(3, 0, 0, 0);
      lokasi = `Kantor ${low.namaPerusahaan}`;
      pesan = "Mohon membawa CV cetak, KTP asli, dan portofolio (jika ada). Datang 15 menit lebih awal.";
      langkah[langkah.length - 1].catatan = pesan;
    }
    if (status === "DITERIMA") {
      pesan = "Selamat! Kamu diterima. Tim HR akan menghubungi untuk penandatanganan kontrak dan jadwal orientasi.";
      langkah[langkah.length - 1].catatan = pesan;
    }
    if (status === "DITOLAK") {
      pesan = "Terima kasih sudah melamar. Saat ini kami memilih kandidat dengan pengalaman gudang yang lebih sesuai.";
      langkah.push({ status: "DITOLAK", catatan: pesan, createdAt: hariLalu(a.hariLalu - 4, 14) });
    }

    await prisma.lamaran.create({
      data: {
        lowonganId,
        pelamarId,
        nama: o.nama,
        email: o.email,
        whatsapp: o.wa,
        pendidikanTerakhir: JADI_ENUM[tinggi.masih && tinggi.jenjang !== "SMA" ? "SMA" : tinggi.jenjang] ?? "SMA_SMK",
        domisili: `${o.kota}, ${o.prov}`,
        cvUrl: cv ? `/api/berkas/${cv.id}` : "/contoh/cv-contoh.pdf",
        suratLamaran: `Dengan hormat, saya ${o.nama} ingin melamar posisi ${low.judul} di ${low.namaPerusahaan}. ${o.ringkasan} Saya siap mengikuti seluruh proses seleksi. Terima kasih.`,
        status,
        pesanUntukPelamar: pesan,
        catatanInternal: status === "WAWANCARA" ? "Kandidat kuat, komunikasi baik." : null,
        jadwalWawancara: jadwal,
        lokasiWawancara: lokasi,
        createdAt: langkah[0].createdAt,
        riwayat: { create: langkah.map((r) => ({ status: r.status as never, catatan: r.catatan ?? null, createdAt: r.createdAt })) },
      },
    });
    await prisma.savedJob.upsert({
      where: { userId_lowonganId: { userId: pelamarId, lowonganId } },
      update: {},
      create: { userId: pelamarId, lowonganId },
    });
  }

  // ---------- Laporan & notifikasi contoh ----------
  const lapTarget = lokerPerusahaan.sentosa?.[0];
  if (lapTarget && (await prisma.laporan.count({ where: { lowonganId: lapTarget } })) === 0) {
    await prisma.laporan.create({
      data: { lowonganId: lapTarget, pelaporId: idPencari.andi, alasan: "Informasi tidak sesuai", detail: "Gaji tertulis UMK, tapi saat interview disebut di bawah UMK.", status: "BARU" },
    });
  }
  if ((await prisma.notifikasi.count({ where: { userId: idPencari.ringga } })) === 0) {
    await prisma.notifikasi.createMany({
      data: [
        { userId: idPencari.ringga, judul: "Undangan wawancara", pesan: "PT Garuda Solusi Informatika mengundangmu wawancara untuk posisi Frontend Developer (React).", link: "/lamaran", createdAt: hariLalu(1) },
        { userId: idPencari.ringga, judul: "Lamaran sedang ditinjau", pesan: "PT Yafira Digital Technology sedang meninjau lamaranmu untuk Digital Advertiser.", link: "/lamaran", dibaca: true, createdAt: hariLalu(2) },
        { userId: idPerusahaan.garuda, judul: "Pelamar baru", pesan: "Bagus Setiawan melamar posisi IT Support Intern.", link: "/dashboard/pelamar", createdAt: hariLalu(3) },
        { userId: admin.id, judul: "Pengajuan verifikasi perusahaan", pesan: "CV Berkah Jaya Abadi mengajukan verifikasi dan menunggu ditinjau.", link: `/admin/perusahaan/${idPerusahaan.berkahjaya}`, createdAt: hariLalu(1) },
        { userId: idPerusahaan.cahayaprima, judul: "Pengajuan verifikasi ditolak", pesan: "Alasan dari admin: Scan NIB terpotong dan nama di NIB berbeda dengan akta. Dokumen yang perlu diganti: NIB.", link: "/dashboard/verifikasi", createdAt: hariLalu(2) },
      ],
    });
  }

  console.log("\nSeed selesai. Password semua akun contoh: Rahasia2026");
  console.log("Perusahaan terverifikasi:");
  for (const p of data.perusahaan.filter((x) => x.status === "DISETUJUI")) console.log(`  - ${p.email}  (${p.nama})`);
  console.log("Perusahaan lain:");
  console.log("  - hrd@berkahjaya.co.id   (menunggu verifikasi)");
  console.log("  - admin@cahayaprima.com  (ditolak, NIB perlu diganti)");
  console.log("  - owner@tokobaru.id      (baru daftar, data belum lengkap)");
  console.log("Pencari kerja:");
  for (const o of data.pencari) console.log(`  - ${o.email}  (${o.nama})`);
  console.log(`Admin: ${adminEmail} / ${process.env.ADMIN_PASSWORD ? "(dari ADMIN_PASSWORD)" : adminPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
