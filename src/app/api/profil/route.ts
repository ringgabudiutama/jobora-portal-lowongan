import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PROVINSI_LIST } from "@/lib/categories";
import { JENJANG, SIAP_BEKERJA, type Jenjang } from "@/lib/profil";

const opsional = (max = 200) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || null);
const angka = (v: string) => v.replace(/\D/g, "");
const tahunIni = new Date().getFullYear();

const pribadi = z.object({
  bagian: z.literal("pribadi"),
  name: z.string().trim().min(3, "Tulis nama lengkap sesuai KTP").max(100),
  whatsapp: z.string().trim().refine((v) => angka(v).length >= 9 && angka(v).length <= 15, "Nomor WhatsApp tidak valid"),
  nik: z.string().transform(angka).refine((v) => v.length === 16, "NIK terdiri dari 16 angka sesuai KTP"),
  tempatLahir: z.string().trim().min(2, "Isi tempat lahir").max(80),
  tanggalLahir: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Isi tanggal lahir")
    .refine((v) => {
      const usia = (Date.now() - Date.parse(v)) / (365.25 * 24 * 3600 * 1000);
      return usia >= 15 && usia <= 80;
    }, "Tanggal lahir tidak masuk akal, periksa lagi"),
  jenisKelamin: z.enum(["LAKI_LAKI", "PEREMPUAN"], { errorMap: () => ({ message: "Pilih jenis kelamin" }) }),
  provinsi: z.string().refine((v) => PROVINSI_LIST.includes(v), "Pilih provinsi domisili"),
  kota: z.string().trim().min(3, "Tulis kota atau kabupaten domisili").max(100),
  alamat: z.string().trim().min(10, "Tulis alamat lengkap: jalan, nomor, RT/RW, kelurahan").max(300),
  kodePos: z.string().trim().refine((v) => v === "" || /^\d{5}$/.test(v), "Kode pos terdiri dari 5 angka").optional().transform((v) => v || null),
});

const itemPendidikan = z
  .object({
    jenjang: z.enum(Object.keys(JENJANG) as [Jenjang, ...Jenjang[]], { errorMap: () => ({ message: "Pilih jenjang pendidikan" }) }),
    institusi: z.string().trim().min(3, "Tulis nama sekolah / kampus").max(150),
    jurusan: opsional(120),
    tahunMasuk: z.coerce.number({ invalid_type_error: "Isi tahun masuk" }).int().min(1960, "Tahun masuk tidak valid").max(tahunIni, "Tahun masuk tidak valid"),
    tahunLulus: z.union([z.coerce.number().int(), z.literal(""), z.null()]).optional(),
    masihStudi: z.boolean(),
    nilai: opsional(20),
  })
  .superRefine((p, ctx) => {
    if (!p.masihStudi) {
      const l = typeof p.tahunLulus === "number" ? p.tahunLulus : NaN;
      if (!Number.isFinite(l)) ctx.addIssue({ code: "custom", path: ["tahunLulus"], message: "Isi tahun lulus, atau centang masih studi" });
      else if (l < p.tahunMasuk || l > tahunIni + 1) ctx.addIssue({ code: "custom", path: ["tahunLulus"], message: "Tahun lulus harus setelah tahun masuk" });
    }
    if (JENJANG[p.jenjang].tingkat >= 2 && !p.jurusan) ctx.addIssue({ code: "custom", path: ["jurusan"], message: "Isi program studi / jurusan" });
  });

const pendidikan = z.object({
  bagian: z.literal("pendidikan"),
  daftar: z.array(itemPendidikan).min(1, "Tambahkan minimal satu riwayat pendidikan").max(8),
});

const itemKerja = z
  .object({
    posisi: z.string().trim().min(2, "Tulis posisi / jabatan").max(100),
    perusahaan: z.string().trim().min(2, "Tulis nama perusahaan").max(150),
    tipe: z.enum(["FULL_TIME", "PART_TIME", "KONTRAK", "MAGANG", "FREELANCE"]),
    mulai: z.string().regex(/^\d{4}-\d{2}$/, "Pilih bulan mulai"),
    selesai: z.string().regex(/^\d{4}-\d{2}$/).optional().or(z.literal("")),
    masihBekerja: z.boolean(),
    deskripsi: opsional(1000),
  })
  .superRefine((k, ctx) => {
    if (!k.masihBekerja && !k.selesai) ctx.addIssue({ code: "custom", path: ["selesai"], message: "Pilih bulan selesai, atau centang masih bekerja" });
    if (k.selesai && k.selesai < k.mulai) ctx.addIssue({ code: "custom", path: ["selesai"], message: "Bulan selesai harus setelah bulan mulai" });
  });

const pengalaman = z.object({
    bagian: z.literal("pengalaman"),
    tanpaPengalaman: z.boolean(),
    daftar: z.array(itemKerja).max(10),
    keahlian: z.array(z.string().trim().min(2).max(40)).min(3, "Tambahkan minimal 3 keahlian").max(20, "Maksimal 20 keahlian"),
    ringkasan: opsional(1200),
    bahasa: opsional(150),
    linkedin: opsional(200),
    portofolioUrl: opsional(200),
    ekspektasiGaji: opsional(40),
    siapBekerja: z.string().refine((v) => v === "" || SIAP_BEKERJA.includes(v)).optional().transform((v) => v || null),
});

const schema = z.discriminatedUnion("bagian", [pribadi, pendidikan, pengalaman]);

const bulanKeTanggal = (v: string) => new Date(`${v}-01T00:00:00.000Z`);

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "PENCARI_KERJA") {
    return NextResponse.json({ error: "Hanya akun pencari kerja yang punya profil pelamar" }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue?.message ?? "Data tidak valid", path: issue?.path ?? [] }, { status: 400 });
  }
  const d = parsed.data;
  const userId = session.userId;

  if (d.bagian === "pribadi") {
    const dup = await prisma.profilPelamar.findFirst({ where: { nik: d.nik, NOT: { userId } }, select: { userId: true } });
    if (dup) return NextResponse.json({ error: "NIK ini sudah dipakai akun lain. Hubungi admin bila ini keliru.", path: ["nik"] }, { status: 409 });
    const isi = {
      nik: d.nik,
      tempatLahir: d.tempatLahir,
      tanggalLahir: new Date(d.tanggalLahir),
      jenisKelamin: d.jenisKelamin,
      provinsi: d.provinsi,
      kota: d.kota,
      alamat: d.alamat,
      kodePos: d.kodePos,
    };
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { name: d.name, whatsapp: d.whatsapp } }),
      prisma.profilPelamar.upsert({ where: { userId }, update: isi, create: { userId, ...isi } }),
    ]);
    return NextResponse.json({ ok: true });
  }

  const profil = await prisma.profilPelamar.findUnique({ where: { userId }, select: { userId: true } });
  if (!profil) return NextResponse.json({ error: "Lengkapi data pribadi terlebih dahulu" }, { status: 409 });

  if (d.bagian === "pendidikan") {
    await prisma.$transaction([
      prisma.riwayatPendidikan.deleteMany({ where: { userId } }),
      prisma.riwayatPendidikan.createMany({
        data: d.daftar.map((p, i) => ({
          userId,
          jenjang: p.jenjang,
          institusi: p.institusi,
          jurusan: p.jurusan,
          tahunMasuk: p.tahunMasuk,
          tahunLulus: p.masihStudi ? null : (p.tahunLulus as number),
          masihStudi: p.masihStudi,
          nilai: p.nilai,
          urutan: i,
        })),
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (!d.tanpaPengalaman && d.daftar.length === 0) {
    return NextResponse.json({ error: "Tambahkan pengalaman kerja, atau centang 'Saya belum punya pengalaman kerja'", path: ["daftar"] }, { status: 400 });
  }
  const keahlian = [...new Set(d.keahlian.map((k) => k.trim()))];
  await prisma.$transaction([
    prisma.riwayatKerja.deleteMany({ where: { userId } }),
    prisma.riwayatKerja.createMany({
      data: (d.tanpaPengalaman ? [] : d.daftar).map((k, i) => ({
        userId,
        posisi: k.posisi,
        perusahaan: k.perusahaan,
        tipe: k.tipe,
        mulai: bulanKeTanggal(k.mulai),
        selesai: k.masihBekerja || !k.selesai ? null : bulanKeTanggal(k.selesai),
        masihBekerja: k.masihBekerja,
        deskripsi: k.deskripsi,
        urutan: i,
      })),
    }),
    prisma.profilPelamar.update({
      where: { userId },
      data: {
        tanpaPengalaman: d.tanpaPengalaman && d.daftar.length === 0 ? true : d.tanpaPengalaman,
        keahlian,
        ringkasan: d.ringkasan,
        bahasa: d.bahasa,
        linkedin: d.linkedin,
        portofolioUrl: d.portofolioUrl,
        ekspektasiGaji: d.ekspektasiGaji,
        siapBekerja: d.siapBekerja,
      },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
