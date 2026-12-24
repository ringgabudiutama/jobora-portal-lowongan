import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession, getVerifikasiPerusahaan } from "@/lib/auth";
import { lowonganSchema, toLowonganData } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Hanya akun perusahaan yang dapat memasang lowongan" }, { status: 403 });
  }

  const verif = await getVerifikasiPerusahaan(session.userId);
  if (verif?.statusVerifikasi !== "DISETUJUI") {
    return NextResponse.json(
      { error: "Perusahaanmu belum terverifikasi. Lengkapi dan ajukan verifikasi dulu di menu Verifikasi." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = lowonganSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }

  try {
    const data = toLowonganData({ ...parsed.data, status: "PUBLISH" });
    const lowongan = await prisma.lowongan.create({
      data: {
        ...(data as Omit<Prisma.LowonganUncheckedCreateInput, "marketerId">),
        linkSumber: parsed.data.linkSumber?.trim() ?? "",
        marketerId: session.userId,
      },
    });
    return NextResponse.json({ ok: true, id: lowongan.id });
  } catch (err) {
    console.error("Create lowongan error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
