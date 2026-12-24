import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { idAdmin, kirimNotifikasi } from "@/lib/notifikasi";
import { cekKelengkapanPerusahaan } from "@/lib/perusahaan";

const schema = z.object({
  pernyataan: z.literal(true, { errorMap: () => ({ message: "Centang pernyataan kebenaran data terlebih dahulu" }) }),
});

/** Perusahaan mengajukan (atau mengajukan ulang) verifikasi ke admin. Semua data & dokumen wajib harus lengkap. */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Hanya akun perusahaan yang bisa mengajukan verifikasi" }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { berkas: { where: { aktif: true }, select: { jenis: true } } },
  });
  if (!user) return NextResponse.json({ error: "Akun tidak ditemukan" }, { status: 404 });
  if (user.statusVerifikasi === "DISETUJUI") {
    return NextResponse.json({ error: "Perusahaanmu sudah terverifikasi" }, { status: 409 });
  }
  if (user.statusVerifikasi === "MENUNGGU") {
    return NextResponse.json({ error: "Pengajuan sedang ditinjau admin. Tunggu hasilnya, ya." }, { status: 409 });
  }

  const kurang = cekKelengkapanPerusahaan(user, user.berkas.map((b) => b.jenis)).filter((i) => !i.selesai);
  if (kurang.length) {
    return NextResponse.json(
      { error: `Masih ada ${kurang.length} data yang belum lengkap: ${kurang.map((k) => k.label).join(", ")}.`, kurang: kurang.map((k) => k.label) },
      { status: 400 }
    );
  }
  if (user.berkasBermasalah.length) {
    return NextResponse.json({ error: "Ganti dulu dokumen yang ditandai bermasalah oleh admin." }, { status: 400 });
  }

  const ulang = user.statusVerifikasi === "DITOLAK";
  await prisma.user.update({
    where: { id: user.id },
    data: { statusVerifikasi: "MENUNGGU", diajukanPada: new Date(), catatanVerifikasi: null },
  });

  await kirimNotifikasi({
    userId: await idAdmin(),
    judul: ulang ? "Pengajuan ulang verifikasi" : "Pengajuan verifikasi perusahaan",
    pesan: `${user.companyName ?? user.name} ${ulang ? "mengajukan ulang" : "mengajukan"} verifikasi dan menunggu ditinjau.`,
    link: `/admin/perusahaan/${user.id}`,
    email: true,
  });
  await kirimNotifikasi({
    userId: user.id,
    judul: "Pengajuan verifikasi terkirim",
    pesan: "Admin akan meninjau data dan dokumen perusahaanmu, biasanya 1×24 jam kerja. Hasilnya dikirim lewat notifikasi dan email.",
    link: "/dashboard/verifikasi",
  });

  return NextResponse.json({ ok: true });
}
