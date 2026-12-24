import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { BISA_DIBATALKAN, type StatusLamaran } from "@/lib/lamaran";
import { kirimNotifikasi } from "@/lib/notifikasi";

/** Pelamar membatalkan lamarannya sendiri (sebelum tahap wawancara). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "PENCARI_KERJA") {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const lamaran = await prisma.lamaran.findUnique({
    where: { id },
    select: { pelamarId: true, status: true, nama: true, lowongan: { select: { judul: true, marketerId: true } } },
  });
  if (!lamaran || lamaran.pelamarId !== session.userId) {
    return NextResponse.json({ error: "Lamaran tidak ditemukan" }, { status: 404 });
  }
  if (!BISA_DIBATALKAN.includes(lamaran.status as StatusLamaran)) {
    return NextResponse.json({ error: "Lamaran yang sudah masuk tahap wawancara atau selesai tidak bisa dibatalkan" }, { status: 409 });
  }

  await prisma.lamaran.update({
    where: { id },
    data: { status: "DIBATALKAN", riwayat: { create: { status: "DIBATALKAN" } } },
  });
  await kirimNotifikasi({
    userId: lamaran.lowongan.marketerId,
    judul: "Lamaran dibatalkan pelamar",
    pesan: `${lamaran.nama} membatalkan lamarannya untuk ${lamaran.lowongan.judul}.`,
    link: `/dashboard/pelamar/${id}`,
  });
  return NextResponse.json({ ok: true });
}
