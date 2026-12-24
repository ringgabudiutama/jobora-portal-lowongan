import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const { nama, fileUrl } = await req.json().catch(() => ({}));
  if (typeof nama !== "string" || !nama.trim() || typeof fileUrl !== "string" || !fileUrl) {
    return NextResponse.json({ error: "Nama dokumen dan file wajib diisi" }, { status: 400 });
  }

  const dokumen = await prisma.dokumen.create({
    data: { userId: session.userId, nama: nama.trim().slice(0, 120), fileUrl },
  });
  return NextResponse.json({ ok: true, dokumen });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  const { id } = await req.json().catch(() => ({ id: null }));
  if (typeof id !== "string" || !id) {
    return NextResponse.json({ error: "Dokumen tidak valid" }, { status: 400 });
  }
  const dokumen = await prisma.dokumen.findUnique({ where: { id } });
  if (!dokumen || dokumen.userId !== session.userId) {
    return NextResponse.json({ error: "Dokumen tidak ditemukan" }, { status: 404 });
  }

  await prisma.dokumen.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
