import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

/** Tandai satu notifikasi ({ id }) atau semuanya ({ semua: true }) sebagai sudah dibaca. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { id?: string; semua?: boolean };
  if (body.semua) {
    await prisma.notifikasi.updateMany({ where: { userId: session.userId, dibaca: false }, data: { dibaca: true } });
  } else if (typeof body.id === "string") {
    await prisma.notifikasi.updateMany({ where: { id: body.id, userId: session.userId }, data: { dibaca: true } });
  } else {
    return NextResponse.json({ error: "Permintaan tidak valid" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
