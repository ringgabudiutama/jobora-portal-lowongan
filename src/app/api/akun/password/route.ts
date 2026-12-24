import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, createSessionCookie, hashPassword, verifyPassword } from "@/lib/auth";
import { cekPassword } from "@/lib/password";
import { kirimNotifikasi } from "@/lib/notifikasi";

const schema = z.object({ passwordLama: z.string().min(1, "Isi password saat ini"), passwordBaru: z.string().max(128) });

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { passwordLama, passwordBaru } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });

  if (!(await verifyPassword(passwordLama, user.passwordHash))) {
    return NextResponse.json({ error: "Password saat ini salah" }, { status: 400 });
  }
  if (passwordLama === passwordBaru) {
    return NextResponse.json({ error: "Password baru harus berbeda dari password saat ini" }, { status: 400 });
  }
  const cek = cekPassword(passwordBaru, { email: user.email, nama: user.name });
  if (!cek.ok) return NextResponse.json({ error: cek.pesan }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(passwordBaru), sessionVersion: { increment: 1 } },
  });
  // Perangkat ini tetap masuk dengan sesi versi baru; perangkat lain otomatis keluar
  await createSessionCookie(updated);

  await kirimNotifikasi({
    userId: user.id,
    judul: "Password akunmu sudah diganti",
    pesan: "Password diganti dari halaman Akun. Perangkat lain otomatis keluar. Kalau ini bukan kamu, segera gunakan Lupa password dan hubungi halo@jobora.id.",
    link: "/akun",
    email: true,
  });

  return NextResponse.json({ ok: true });
}
