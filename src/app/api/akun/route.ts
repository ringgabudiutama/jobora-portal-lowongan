import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession, createSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter"),
  whatsapp: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 9, "Nomor WhatsApp tidak valid"),
});

/** Ubah nama & WhatsApp akun. Data perusahaan diubah di halaman Verifikasi, data pelamar di halaman Profil. */
export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const d = parsed.data;

  const user = await prisma.user.update({
    where: { id: session.userId },
    data: {
      name: d.name,
      whatsapp: d.whatsapp,
    },
  });
  await createSessionCookie(user); // nama di sesi ikut diperbarui
  return NextResponse.json({ ok: true });
}
