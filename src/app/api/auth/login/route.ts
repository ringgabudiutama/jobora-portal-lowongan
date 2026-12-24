import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSessionCookie, hashPassword } from "@/lib/auth";
import { homeForRole } from "@/lib/session";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

// Hash palsu untuk menyamakan waktu respons saat email tidak terdaftar
let hashPalsu: Promise<string> | null = null;

const MAKS_GAGAL = 5;
const LAMA_KUNCI_MENIT = 15;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
    // Pesan sengaja sama untuk email tidak terdaftar & password salah (tidak membocorkan email terdaftar)
    const salah = NextResponse.json({ error: "Email atau password salah" }, { status: 401 });
    if (!user) {
      hashPalsu ??= hashPassword("akun-tidak-ada");
      await verifyPassword(password, await hashPalsu);
      return salah;
    }

    if (user.terkunciHingga && user.terkunciHingga > new Date()) {
      const menit = Math.ceil((user.terkunciHingga.getTime() - Date.now()) / 60000);
      return NextResponse.json(
        { error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${menit} menit, atau gunakan Lupa password.` },
        { status: 429 }
      );
    }

    if (!(await verifyPassword(password, user.passwordHash))) {
      const gagal = user.loginGagal + 1;
      const kunci = gagal >= MAKS_GAGAL;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          loginGagal: kunci ? 0 : gagal,
          terkunciHingga: kunci ? new Date(Date.now() + LAMA_KUNCI_MENIT * 60000) : null,
        },
      });
      if (kunci) {
        return NextResponse.json(
          { error: `Akun dikunci ${LAMA_KUNCI_MENIT} menit karena ${MAKS_GAGAL} kali salah password. Gunakan Lupa password jika perlu.` },
          { status: 429 }
        );
      }
      const sisa = MAKS_GAGAL - gagal;
      return NextResponse.json(
        { error: sisa <= 2 ? `Email atau password salah. Sisa ${sisa} percobaan sebelum akun dikunci sementara.` : "Email atau password salah" },
        { status: 401 }
      );
    }

    if (user.loginGagal > 0 || user.terkunciHingga) {
      await prisma.user.update({ where: { id: user.id }, data: { loginGagal: 0, terkunciHingga: null } });
    }

    await createSessionCookie(user);
    return NextResponse.json({ ok: true, role: user.role, redirect: homeForRole(user.role) });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
