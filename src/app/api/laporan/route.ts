import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { ALASAN_LAPORAN } from "@/lib/laporan";
import { idAdmin, kirimNotifikasi } from "@/lib/notifikasi";

const schema = z.object({
  lowonganId: z.string().min(1),
  alasan: z.enum(ALASAN_LAPORAN, { errorMap: () => ({ message: "Pilih alasan laporan" }) }),
  detail: z.string().trim().max(1000).optional().or(z.literal("")),
});

/** Pengguna melaporkan lowongan mencurigakan ke admin. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Masuk dulu untuk melaporkan lowongan" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const d = parsed.data;

  const l = await prisma.lowongan.findUnique({ where: { id: d.lowonganId }, select: { judul: true, marketerId: true } });
  if (!l) return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });
  if (l.marketerId === session.userId) {
    return NextResponse.json({ error: "Kamu tidak bisa melaporkan lowongan milikmu sendiri" }, { status: 400 });
  }

  const ada = await prisma.laporan.findFirst({
    where: { lowonganId: d.lowonganId, pelaporId: session.userId, status: "BARU" },
    select: { id: true },
  });
  if (ada) return NextResponse.json({ error: "Laporanmu untuk lowongan ini masih ditinjau admin" }, { status: 409 });

  await prisma.laporan.create({
    data: { lowonganId: d.lowonganId, pelaporId: session.userId, alasan: d.alasan, detail: d.detail || null },
  });

  await kirimNotifikasi({
    userId: await idAdmin(),
    judul: "Laporan lowongan baru",
    pesan: `"${l.judul}" dilaporkan: ${d.alasan}.`,
    link: "/admin/laporan",
    email: true,
  });
  return NextResponse.json({ ok: true });
}
