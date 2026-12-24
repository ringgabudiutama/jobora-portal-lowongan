import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { cekPassword } from "@/lib/password";
import { hashToken } from "@/lib/token";
import { kirimNotifikasi } from "@/lib/notifikasi";

const schema = z.object({ token: z.string().min(20, "Link tidak valid"), password: z.string().max(128) });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Link tidak valid" }, { status: 400 });

  try {
    const rec = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(parsed.data.token) },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
    if (!rec || rec.usedAt || rec.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Link sudah kedaluwarsa atau sudah dipakai. Minta link baru dari halaman Lupa password." },
        { status: 410 }
      );
    }

    const cek = cekPassword(parsed.data.password, { email: rec.user.email, nama: rec.user.name });
    if (!cek.ok) return NextResponse.json({ error: cek.pesan }, { status: 400 });

    await prisma.$transaction([
      prisma.user.update({
        where: { id: rec.userId },
        data: {
          passwordHash: await hashPassword(parsed.data.password),
          sessionVersion: { increment: 1 }, // keluarkan semua sesi lama
          loginGagal: 0,
          terkunciHingga: null,
        },
      }),
      prisma.passwordResetToken.updateMany({ where: { userId: rec.userId, usedAt: null }, data: { usedAt: new Date() } }),
    ]);

    await kirimNotifikasi({
      userId: rec.userId,
      judul: "Password akunmu sudah diganti",
      pesan: "Password diganti lewat link Lupa password. Semua perangkat lain otomatis keluar. Kalau ini bukan kamu, segera hubungi halo@jobora.id.",
      link: "/akun",
      email: true,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
