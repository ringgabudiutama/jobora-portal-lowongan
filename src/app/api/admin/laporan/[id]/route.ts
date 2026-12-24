import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { wajibAdmin } from "@/lib/admin";
import { kirimNotifikasi } from "@/lib/notifikasi";

const schema = z.object({
  aksi: z.enum(["tutup_lowongan", "tindaklanjut", "abaikan"]),
  catatan: z.string().trim().max(1000).optional().or(z.literal("")),
});

/** Admin menangani laporan: menutup lowongan, menandai ditindaklanjuti, atau mengabaikan. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tolak } = await wajibAdmin();
  if (tolak) return tolak;
  const { id } = await params;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  const { aksi, catatan } = parsed.data;

  const laporan = await prisma.laporan.findUnique({
    where: { id },
    include: { lowongan: { select: { id: true, judul: true, marketerId: true } } },
  });
  if (!laporan) return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });

  const status = aksi === "abaikan" ? "DIABAIKAN" : "DITINDAKLANJUTI";
  await prisma.laporan.update({ where: { id }, data: { status, catatanAdmin: catatan || null } });

  if (aksi === "tutup_lowongan") {
    const alasan = catatan || `Dilaporkan pengguna: ${laporan.alasan}`;
    await prisma.lowongan.update({
      where: { id: laporan.lowonganId },
      data: { status: "DITUTUP", alasanDitutupAdmin: alasan },
    });
    // Laporan lain untuk lowongan yang sama ikut selesai
    await prisma.laporan.updateMany({
      where: { lowonganId: laporan.lowonganId, status: "BARU" },
      data: { status: "DITINDAKLANJUTI", catatanAdmin: "Lowongan sudah ditutup admin" },
    });
    await kirimNotifikasi({
      userId: laporan.lowongan.marketerId,
      judul: "Lowonganmu ditutup admin",
      pesan: `Lowongan "${laporan.lowongan.judul}" ditutup setelah ditinjau admin. Alasan: ${alasan}.`,
      link: `/dashboard/lowongan-saya/${laporan.lowongan.id}`,
      email: true,
    });
  }

  await kirimNotifikasi({
    userId: laporan.pelaporId,
    judul: "Laporanmu sudah ditinjau",
    pesan:
      aksi === "abaikan"
        ? `Terima kasih. Admin meninjau laporan untuk "${laporan.lowongan.judul}" dan tidak menemukan pelanggaran.`
        : `Terima kasih. Laporanmu untuk "${laporan.lowongan.judul}" sudah ditindaklanjuti admin.`,
    link: `/loker/${laporan.lowongan.id}`,
  });

  return NextResponse.json({ ok: true });
}
