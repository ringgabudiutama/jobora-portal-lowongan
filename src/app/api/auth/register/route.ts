import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSessionCookie } from "@/lib/auth";
import { cekPassword } from "@/lib/password";
import { kirimNotifikasi } from "@/lib/notifikasi";

const teks = (min: number, pesan: string) => z.string().trim().min(min, pesan);
const opsional = z.string().trim().max(300).optional().or(z.literal(""));

const schema = z
  .object({
    name: teks(3, "Nama minimal 3 karakter"),
    email: z.string().trim().toLowerCase().email("Format email tidak valid"),
    password: z.string().max(128),
    role: z.enum(["MARKETER", "PENCARI_KERJA"], { errorMap: () => ({ message: "Pilih jenis akun" }) }),
    whatsapp: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 9, "Nomor WhatsApp tidak valid"),
    // Data perusahaan
    companyName: opsional,
    jabatan: opsional,
    setuju: z.literal(true, { errorMap: () => ({ message: "Setujui syarat penggunaan terlebih dahulu" }) }),
  })
  .superRefine((d, ctx) => {
    const pw = cekPassword(d.password, { email: d.email, nama: d.name });
    if (!pw.ok) ctx.addIssue({ code: "custom", path: ["password"], message: pw.pesan! });
    if (d.role === "MARKETER") {
      const wajib: [keyof typeof d, string][] = [
        ["companyName", "Nama perusahaan wajib diisi"],
        ["jabatan", "Jabatan wajib diisi"],
      ];
      for (const [k, pesan] of wajib) {
        const v = d[k];
        if (typeof v !== "string" || v.trim().length < 2) ctx.addIssue({ code: "custom", path: [k], message: pesan });
      }
    }
  });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue?.message ?? "Data tidak valid", field: issue?.path[0] }, { status: 400 });
  }
  const d = parsed.data;
  const perusahaan = d.role === "MARKETER";

  try {
    const existing = await prisma.user.findFirst({ where: { email: { equals: d.email, mode: "insensitive" } } });
    if (existing) {
      return NextResponse.json(
        { error: "Email ini sudah terdaftar. Silakan masuk, atau gunakan Lupa password.", field: "email" },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: d.name,
        email: d.email,
        passwordHash: await hashPassword(d.password),
        role: d.role,
        whatsapp: d.whatsapp,
        ...(perusahaan
          ? {
              companyName: d.companyName,
              jabatan: d.jabatan,
              statusVerifikasi: "BELUM_DIAJUKAN",
            }
          : { statusVerifikasi: "DISETUJUI" }),
      },
    });

    await kirimNotifikasi(
      perusahaan
        ? {
            userId: user.id,
            judul: "Selamat datang di Jobora",
            pesan: "Lengkapi profil perusahaan, data legalitas, dan dokumen (NIB, NPWP, akta, SK), lalu ajukan verifikasi supaya kamu bisa memasang lowongan.",
            link: "/dashboard/verifikasi",
          }
        : {
            userId: user.id,
            judul: "Selamat datang di Jobora",
            pesan: "Akunmu sudah aktif. Lengkapi profil, pendidikan, dan dokumen (CV, KTP, ijazah) supaya bisa melamar dengan sekali klik.",
            link: "/profil",
          }
    );

    await createSessionCookie(user);
    return NextResponse.json({ ok: true, redirect: perusahaan ? "/dashboard/verifikasi" : "/profil" });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
