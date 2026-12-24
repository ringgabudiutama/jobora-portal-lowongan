import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/admin";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { JENIS_BERKAS, META_BERKAS, type JenisBerkas } from "@/lib/berkas-meta";

const schema = z
  .object({
    aksi: z.enum(["setujui", "tolak"]),
    catatan: z.string().trim().max(1000).optional().or(z.literal("")),
    berkasBermasalah: z.array(z.enum(JENIS_BERKAS as [JenisBerkas, ...JenisBerkas[]])).max(10).optional(),
  })
  .refine((d) => d.aksi !== "tolak" || (d.catatan && d.catatan.length >= 5), {
    message: "Tuliskan alasan penolakan (minimal 5 karakter) supaya perusahaan tahu apa yang perlu diperbaiki",
  });

/**
 * Admin menyetujui atau menolak verifikasi perusahaan.
 * Menolak perusahaan yang sudah disetujui = mencabut verifikasi: lowongan aktifnya ikut ditutup.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tolak } = await wajibAdmin();
  if (tolak) return tolak;
  const { id } = await params;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { aksi, catatan, berkasBermasalah = [] } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "MARKETER") return NextResponse.json({ error: "Perusahaan tidak ditemukan" }, { status: 404 });

  if (aksi === "setujui") {
    if (user.statusVerifikasi === "DISETUJUI") return NextResponse.json({ error: "Sudah disetujui" }, { status: 409 });
    if (user.statusVerifikasi === "BELUM_DIAJUKAN") {
      return NextResponse.json({ error: "Perusahaan belum mengunggah dokumen legalitas" }, { status: 409 });
    }
    await prisma.user.update({
      where: { id },
      data: { statusVerifikasi: "DISETUJUI", catatanVerifikasi: catatan || null, diverifikasiPada: new Date(), berkasBermasalah: [] },
    });
    await kirimNotifikasi({
      userId: id,
      judul: "Perusahaanmu sudah terverifikasi",
      pesan: `Selamat, ${user.companyName ?? "perusahaanmu"} sudah disetujui admin. Sekarang kamu bisa memasang lowongan dan menerima pelamar.${catatan ? ` Catatan admin: ${catatan}` : ""}`,
      link: "/dashboard/input-lowongan",
      email: true,
    });
    return NextResponse.json({ ok: true });
  }

  // Tolak / cabut verifikasi
  const cabut = user.statusVerifikasi === "DISETUJUI";
  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { statusVerifikasi: "DITOLAK", catatanVerifikasi: catatan, diverifikasiPada: new Date(), berkasBermasalah },
    }),
    ...(cabut
      ? [
          prisma.lowongan.updateMany({
            where: { marketerId: id, status: "PUBLISH" },
            data: { status: "DITUTUP", alasanDitutupAdmin: "Verifikasi perusahaan dicabut admin" },
          }),
        ]
      : []),
  ]);
  await kirimNotifikasi({
    userId: id,
    judul: cabut ? "Verifikasi perusahaanmu dicabut" : "Pengajuan verifikasi ditolak",
    pesan: `Alasan dari admin: ${catatan}.${berkasBermasalah.length ? ` Dokumen yang perlu diganti: ${berkasBermasalah.map((j) => META_BERKAS[j].label).join(", ")}.` : ""} Perbaiki data atau dokumen, lalu ajukan ulang dari halaman Verifikasi.${cabut ? " Lowongan aktifmu ditutup sementara." : ""}`,
    link: "/dashboard/verifikasi",
    email: true,
  });
  return NextResponse.json({ ok: true });
}
