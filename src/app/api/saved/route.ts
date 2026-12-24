import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }
  if (session.role !== "PENCARI_KERJA") {
    return NextResponse.json({ error: "Fitur simpan hanya untuk akun pencari kerja" }, { status: 403 });
  }

  const { lowonganId } = await req.json().catch(() => ({ lowonganId: null }));
  if (typeof lowonganId !== "string" || !lowonganId) {
    return NextResponse.json({ error: "Lowongan tidak valid" }, { status: 400 });
  }

  try {
    const lowongan = await prisma.lowongan.findUnique({ where: { id: lowonganId }, select: { id: true } });
    if (!lowongan) return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });

    const key = { userId_lowonganId: { userId: session.userId, lowonganId } };
    const existing = await prisma.savedJob.findUnique({ where: key });
    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      return NextResponse.json({ ok: true, saved: false });
    }
    await prisma.savedJob.create({ data: { userId: session.userId, lowonganId } });
    return NextResponse.json({ ok: true, saved: true });
  } catch (err) {
    console.error("Saved job error:", err);
    return NextResponse.json({ error: pesanErrorServer(err, "Server sedang bermasalah, coba lagi") }, { status: 500 });
  }
}
