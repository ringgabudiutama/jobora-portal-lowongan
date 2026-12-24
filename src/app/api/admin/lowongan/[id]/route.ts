import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/admin";
import { kirimNotifikasi } from "@/lib/notifikasi";

const schema = z
  .object({ aksi: z.enum(["tutup", "buka"]), alasan: z.string().trim().max(500).optional().or(z.literal("")) })
  .refine((d) => d.aksi !== "tutup" || (d.alasan && d.alasan.length >= 5), {
    message: "Tuliskan alasan menutup lowongan (minimal 5 karakter)",
  });

/** Moderasi admin: menutup lowongan bermasalah atau membukanya kembali. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tolak } = await wajibAdmin();
  if (tolak) return tolak;
  const { id } = await params;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const l = await prisma.lowongan.findUnique({ where: { id }, select: { id: true, judul: true, marketerId: true } });
  if (!l) return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });

  if (parsed.data.aksi === "tutup") {
    await prisma.lowongan.update({ where: { id }, data: { status: "DITUTUP", alasanDitutupAdmin: parsed.data.alasan } });
    await kirimNotifikasi({
      userId: l.marketerId,
      judul: "Lowonganmu ditutup admin",
      pesan: `Lowongan "${l.judul}" ditutup oleh admin. Alasan: ${parsed.data.alasan}. Hubungi halo@jobora.id bila ada pertanyaan.`,
      link: `/dashboard/lowongan-saya/${l.id}`,
      email: true,
    });
  } else {
    await prisma.lowongan.update({ where: { id }, data: { status: "PUBLISH", alasanDitutupAdmin: null } });
    await kirimNotifikasi({
      userId: l.marketerId,
      judul: "Lowonganmu dibuka kembali",
      pesan: `Admin membuka kembali lowongan "${l.judul}". Lowongan kembali tampil di pencarian.`,
      link: `/dashboard/lowongan-saya/${l.id}`,
    });
  }
  return NextResponse.json({ ok: true });
}
