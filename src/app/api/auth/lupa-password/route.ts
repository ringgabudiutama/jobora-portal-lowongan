import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { kirimEmail } from "@/lib/email";
import { buatToken, hashToken, RESET_BERLAKU_MENIT } from "@/lib/token";

const schema = z.object({ email: z.string().trim().toLowerCase().email("Format email tidak valid") });

// Jawaban selalu sama, terdaftar atau tidak, supaya email pengguna tidak bisa ditebak.
const PESAN = "Kalau email tersebut terdaftar, link untuk membuat password baru sudah kami kirim. Cek kotak masuk dan folder spam.";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Email tidak valid" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: parsed.data.email, mode: "insensitive" } },
      select: { id: true, name: true, email: true },
    });
    if (!user) return NextResponse.json({ ok: true, pesan: PESAN });

    // Batasi: maksimal 3 permintaan per 15 menit per akun
    const baruBaru = await prisma.passwordResetToken.count({
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 15 * 60000) } },
    });
    if (baruBaru >= 3) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Tunggu 15 menit lalu coba lagi, atau cek email yang sudah terkirim." },
        { status: 429 }
      );
    }

    // Link lama tidak berlaku lagi begitu link baru dibuat
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    const token = buatToken();
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_BERLAKU_MENIT * 60000),
      },
    });

    const origin = process.env.APP_URL?.replace(/\/$/, "") || req.nextUrl.origin;
    const link = `${origin}/auth/reset-password?token=${token}`;
    const terkirim = await kirimEmail({
      to: user.email,
      subject: "Buat password baru | Jobora",
      judul: "Permintaan membuat password baru",
      isi: [
        `Halo ${user.name},`,
        `Kami menerima permintaan untuk membuat password baru akun Jobora kamu. Link di bawah berlaku ${RESET_BERLAKU_MENIT} menit dan hanya bisa dipakai sekali.`,
        "Kalau kamu tidak meminta ini, abaikan email ini. Password lamamu tetap berlaku.",
      ],
      tombol: { label: "Buat password baru", url: link },
    });

    // Mode development tanpa layanan email: tampilkan link supaya alur tetap bisa diuji
    const devLink = !terkirim && process.env.NODE_ENV !== "production" ? link : undefined;
    return NextResponse.json({ ok: true, pesan: PESAN, devLink });
  } catch (err) {
    console.error("Lupa password error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
