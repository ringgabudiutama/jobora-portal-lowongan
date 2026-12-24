import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { lamaranSchema } from "@/lib/validation";
import { statusLowongan } from "@/lib/utils";
import { kirimNotifikasi } from "@/lib/notifikasi";
import { ambilProfilPelamar } from "@/lib/profil-server";
import { keEnumLamaran } from "@/lib/profil";
import { urlBerkas } from "@/lib/berkas-meta";

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  if (session.role !== "PENCARI_KERJA") {
    return NextResponse.json({ error: "Hanya akun pencari kerja yang bisa melamar" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = lamaranSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const d = parsed.data;

  try {
    const lowongan = await prisma.lowongan.findUnique({
      where: { id: d.lowonganId },
      select: { id: true, judul: true, status: true, deadline: true, marketerId: true, marketer: { select: { statusVerifikasi: true } } },
    });
    if (!lowongan) return NextResponse.json({ error: "Lowongan tidak ditemukan" }, { status: 404 });
    if (statusLowongan(lowongan) !== "AKTIF" || lowongan.marketer.statusVerifikasi !== "DISETUJUI") {
      return NextResponse.json({ error: "Lowongan ini sudah tidak menerima lamaran" }, { status: 409 });
    }

    const sudah = await prisma.lamaran.findUnique({
      where: { lowonganId_pelamarId: { lowonganId: d.lowonganId, pelamarId: session.userId } },
      select: { id: true },
    });
    if (sudah) {
      return NextResponse.json({ error: "Kamu sudah melamar lowongan ini", id: sudah.id }, { status: 409 });
    }

    // Data lamaran diambil dari profil; profil & dokumen wajib harus lengkap
    const pr = await ambilProfilPelamar(session.userId);
    if (!pr || !pr.siapMelamar || !pr.profil) {
      return NextResponse.json({ error: "Lengkapi profil dan dokumen wajibmu dulu sebelum melamar.", profil: false }, { status: 409 });
    }
    const cv = pr.user.berkas.find((b) => b.jenis === "CV");
    if (!cv) return NextResponse.json({ error: "Unggah CV di profilmu terlebih dahulu.", profil: false }, { status: 409 });

    const lamaran = await prisma.lamaran.create({
      data: {
        lowonganId: d.lowonganId,
        pelamarId: session.userId,
        nama: pr.user.name,
        email: pr.user.email,
        whatsapp: pr.user.whatsapp ?? "",
        pendidikanTerakhir: keEnumLamaran(pr.tertinggi),
        domisili: `${pr.profil.kota}, ${pr.profil.provinsi}`,
        cvUrl: urlBerkas(cv.id),
        suratLamaran: d.suratLamaran || null,
        riwayat: { create: { status: "DIKIRIM" } },
      },
    });

    // Lowongan yang sudah dilamar otomatis masuk simpanan supaya mudah dipantau
    await prisma.savedJob
      .upsert({
        where: { userId_lowonganId: { userId: session.userId, lowonganId: d.lowonganId } },
        update: {},
        create: { userId: session.userId, lowonganId: d.lowonganId },
      })
      .catch(() => {});

    await kirimNotifikasi({
      userId: lowongan.marketerId,
      judul: "Pelamar baru",
      pesan: `${pr.user.name} melamar posisi ${lowongan.judul}.`,
      link: `/dashboard/pelamar/${lamaran.id}`,
      email: true,
    });
    await kirimNotifikasi({
      userId: session.userId,
      judul: "Lamaran terkirim",
      pesan: `Lamaranmu untuk ${lowongan.judul} sudah diterima dan menunggu ditinjau perusahaan.`,
      link: `/lamaran/${lamaran.id}`,
    });

    return NextResponse.json({ ok: true, id: lamaran.id });
  } catch (err) {
    console.error("Kirim lamaran error:", err);
    return NextResponse.json({ error: pesanErrorServer(err) }, { status: 500 });
  }
}
