import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { BENTUK_USAHA, FIELD_LEGAL, JUMLAH_KARYAWAN, syaratBentuk, type BentukUsaha } from "@/lib/perusahaan";
import { PROVINSI_LIST } from "@/lib/categories";

const opsional = (max = 200) => z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || null);
const angka = (v: string) => v.replace(/\D/g, "");
const tahunIni = new Date().getFullYear();

const profil = z.object({
  bagian: z.literal("profil"),
  companyName: z.string().trim().min(3, "Tulis nama resmi perusahaan").max(150),
  bentukUsaha: z.enum(Object.keys(BENTUK_USAHA) as [BentukUsaha, ...BentukUsaha[]], { errorMap: () => ({ message: "Pilih bentuk badan usaha" }) }),
  bidangUsaha: z.string().trim().min(2, "Pilih bidang usaha").max(100),
  kbli: z.string().trim().refine((v) => v === "" || /^\d{5}$/.test(v), "KBLI terdiri dari 5 angka").optional().transform((v) => v || null),
  tahunBerdiri: z.coerce.number({ invalid_type_error: "Isi tahun berdiri" }).int().min(1900, "Tahun berdiri tidak valid").max(tahunIni, "Tahun berdiri tidak boleh melewati tahun ini"),
  jumlahKaryawan: z.string().refine((v) => JUMLAH_KARYAWAN.includes(v), "Pilih jumlah karyawan"),
  deskripsiPerusahaan: z.string().trim().min(50, "Deskripsi minimal 50 karakter supaya pelamar mengenal perusahaanmu").max(2000),
  websitePerusahaan: opsional(200),
  logoUrl: opsional(1000),
});

const alamat = z.object({
  bagian: z.literal("alamat"),
  provinsiPerusahaan: z.string().refine((v) => PROVINSI_LIST.includes(v), "Pilih provinsi"),
  kotaPerusahaan: z.string().trim().min(3, "Tulis kota atau kabupaten").max(100),
  kecamatanPerusahaan: opsional(100),
  kodePosPerusahaan: z.string().trim().refine((v) => /^\d{5}$/.test(v), "Kode pos terdiri dari 5 angka"),
  alamatPerusahaan: z.string().trim().min(10, "Tulis alamat lengkap: jalan, nomor, kelurahan").max(300),
  teleponKantor: z.string().trim().refine((v) => angka(v).length >= 6 && angka(v).length <= 15, "Nomor telepon kantor tidak valid"),
  emailPerusahaan: z.string().trim().toLowerCase().email("Format email perusahaan tidak valid"),
});

const legalitas = z.object({
  bagian: z.literal("legalitas"),
  nib: opsional(20),
  npwpPerusahaan: opsional(25),
  noAktaPendirian: opsional(60),
  tanggalAktaPendirian: opsional(20),
  notarisAkta: opsional(120),
  noSkKemenkumham: opsional(80),
  name: z.string().trim().min(3, "Tulis nama lengkap penanggung jawab").max(100),
  jabatan: z.string().trim().min(2, "Tulis jabatan penanggung jawab").max(80),
  nikPenanggungJawab: z.string().trim().transform(angka).refine((v) => v.length === 16, "NIK terdiri dari 16 angka sesuai KTP"),
});

const schema = z.discriminatedUnion("bagian", [profil, alamat, legalitas]);

/** Simpan satu bagian data perusahaan (dipakai wizard verifikasi). */
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Hanya akun perusahaan yang bisa mengubah data ini" }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue?.message ?? "Data tidak valid", field: issue?.path[0] }, { status: 400 });
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });

  const terkunci = user.statusVerifikasi === "MENUNGGU" || user.statusVerifikasi === "DISETUJUI";
  if (user.statusVerifikasi === "MENUNGGU") {
    return NextResponse.json({ error: "Data terkunci selama admin meninjau pengajuanmu." }, { status: 409 });
  }

  const { bagian, ...d } = parsed.data;
  let data: Record<string, unknown> = d;

  if (bagian === "legalitas") {
    const l = parsed.data as z.infer<typeof legalitas>;
    const s = syaratBentuk(user.bentukUsaha);
    const err = (field: string, error: string) => NextResponse.json({ error, field }, { status: 400 });
    const nib = angka(l.nib ?? "");
    const npwp = angka(l.npwpPerusahaan ?? "");
    if (s.nib && nib.length !== 13) return err("nib", "NIB terdiri dari 13 angka, lihat di dokumen NIB dari OSS");
    if (!s.nib && nib && nib.length !== 13) return err("nib", "NIB terdiri dari 13 angka. Kosongkan kalau tidak punya.");
    if (s.npwp && !(npwp.length === 15 || npwp.length === 16)) return err("npwpPerusahaan", "NPWP terdiri dari 15 atau 16 angka");
    if (s.akta) {
      if (!l.noAktaPendirian) return err("noAktaPendirian", "Isi nomor akta pendirian");
      if (!l.tanggalAktaPendirian || Number.isNaN(Date.parse(l.tanggalAktaPendirian))) return err("tanggalAktaPendirian", "Isi tanggal akta pendirian");
      if (new Date(l.tanggalAktaPendirian) > new Date()) return err("tanggalAktaPendirian", "Tanggal akta tidak boleh di masa depan");
      if (!l.notarisAkta) return err("notarisAkta", "Isi nama notaris pembuat akta");
    }
    if (s.sk && !l.noSkKemenkumham) return err("noSkKemenkumham", `Isi nomor ${s.labelSk}`);
    data = {
      ...l,
      nib: nib || null,
      npwpPerusahaan: npwp || null,
      tanggalAktaPendirian: l.tanggalAktaPendirian ? new Date(l.tanggalAktaPendirian) : null,
    };
    delete (data as { bagian?: string }).bagian;
  }

  if (bagian === "profil") {
    const w = (d as { websitePerusahaan: string | null }).websitePerusahaan;
    if (w && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(w)) {
      return NextResponse.json({ error: "Alamat website tidak valid, contoh: namaperusahaan.com", field: "websitePerusahaan" }, { status: 400 });
    }
  }

  // Setelah disetujui, data legal tidak bisa diubah sendiri
  if (terkunci) {
    for (const f of FIELD_LEGAL) {
      if (f in data) {
        const lama = (user as Record<string, unknown>)[f];
        const baru = data[f];
        const sama = lama instanceof Date && baru instanceof Date ? lama.getTime() === baru.getTime() : (lama ?? null) === (baru ?? null);
        if (!sama) {
          return NextResponse.json(
            { error: "Data legal perusahaan yang sudah terverifikasi tidak bisa diubah sendiri. Hubungi admin.", field: f },
            { status: 409 }
          );
        }
      }
    }
  }

  await prisma.user.update({ where: { id: user.id }, data });
  return NextResponse.json({ ok: true });
}
