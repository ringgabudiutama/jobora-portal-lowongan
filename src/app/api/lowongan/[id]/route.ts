import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, getVerifikasiPerusahaan } from "@/lib/auth";
import { lowonganSchema, toLowonganData } from "@/lib/validation";

async function ownedBy(id: string, userId: string) {
  const lowongan = await prisma.lowongan.findUnique({ where: { id }, select: { marketerId: true } });
  return !!lowongan && lowongan.marketerId === userId;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }
  if (!(await ownedBy(id, session.userId))) {
    return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = lowonganSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }

  if (parsed.data.status === "PUBLISH") {
    const [verif, l] = await Promise.all([
      getVerifikasiPerusahaan(session.userId),
      prisma.lowongan.findUnique({ where: { id }, select: { alasanDitutupAdmin: true } }),
    ]);
    if (verif?.statusVerifikasi !== "DISETUJUI") {
      return NextResponse.json({ error: "Perusahaanmu belum terverifikasi, jadi lowongan belum bisa dibuka" }, { status: 403 });
    }
    if (l?.alasanDitutupAdmin) {
      return NextResponse.json(
        { error: "Lowongan ini ditutup admin dan hanya bisa dibuka kembali oleh admin. Hubungi halo@jobora.id." },
        { status: 403 }
      );
    }
  }

  try {
    await prisma.lowongan.update({
      where: { id },
      data: toLowonganData(parsed.data) as Prisma.LowonganUpdateInput,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update lowongan error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }
  if (!(await ownedBy(id, session.userId))) {
    return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });
  }

  try {
    await prisma.lowongan.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete lowongan error:", err);
    return NextResponse.json({ error: "Gagal menghapus lowongan" }, { status: 500 });
  }
}
