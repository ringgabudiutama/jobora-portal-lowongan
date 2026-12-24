import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** 10 notifikasi terbaru + jumlah yang belum dibaca (untuk ikon lonceng). */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk" }, { status: 401 });

  const [items, belumDibaca] = await Promise.all([
    prisma.notifikasi.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.notifikasi.count({ where: { userId: session.userId, dibaca: false } }),
  ]);
  return NextResponse.json({ items, belumDibaca });
}
