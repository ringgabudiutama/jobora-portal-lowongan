import { pesanErrorServer } from "@/lib/error-server";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { prosesLamaranSchema } from "@/lib/validation";
import { TRANSISI, STATUS_LAMARAN, formatJadwal, type StatusLamaran } from "@/lib/lamaran";
import { kirimNotifikasi } from "@/lib/notifikasi";

/** Perusahaan memproses lamaran: ubah status, kirim pesan ke pelamar, atau simpan catatan internal. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session || session.role !== "MARKETER") {
    return NextResponse.json({ error: "Tidak diizinkan" }, { status: 403 });
  }

  const lamaran = await prisma.lamaran.findUnique({
    where: { id },
    select: { status: true, pelamarId: true, lowongan: { select: { marketerId: true, judul: true, namaPerusahaan: true } } },
  });
  if (!lamaran || lamaran.lowongan.marketerId !== session.userId) {
    return NextResponse.json({ error: "Lamaran tidak ditemukan" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = prosesLamaranSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Data tidak valid" }, { status: 400 });
  }
  const d = parsed.data;
  const dari = lamaran.status as StatusLamaran;

  const data: Prisma.LamaranUpdateInput = {};
  if (d.catatanInternal !== undefined) data.catatanInternal = d.catatanInternal || null;

  if (d.status) {
    if (!TRANSISI[dari].includes(d.status)) {
      return NextResponse.json(
        { error: `Lamaran berstatus "${STATUS_LAMARAN[dari].labelPerusahaan}" tidak bisa diubah ke "${STATUS_LAMARAN[d.status].labelPerusahaan}"` },
        { status: 409 }
      );
    }
    data.status = d.status;
    data.pesanUntukPelamar = d.pesanUntukPelamar || null;
    if (d.status === "WAWANCARA") {
      data.jadwalWawancara = new Date(d.jadwalWawancara!);
      data.lokasiWawancara = d.lokasiWawancara;
    }
    data.riwayat = { create: { status: d.status, catatan: d.pesanUntukPelamar || null } };
  }

  try {
    await prisma.lamaran.update({ where: { id }, data });

    if (d.status) {
      const judul = lamaran.lowongan.judul;
      const perusahaan = lamaran.lowongan.namaPerusahaan;
      const ringkas: Record<string, string> = {
        DITINJAU: `${perusahaan} sedang meninjau lamaranmu untuk ${judul}.`,
        WAWANCARA: `Kamu diundang wawancara untuk ${judul} di ${perusahaan} pada ${d.jadwalWawancara ? formatJadwal(d.jadwalWawancara) : "-"}. Lokasi: ${d.lokasiWawancara}.`,
        DITERIMA: `Selamat! Kamu diterima untuk posisi ${judul} di ${perusahaan}.`,
        DITOLAK: `${perusahaan} belum bisa melanjutkan lamaranmu untuk ${judul}.`,
      };
      await kirimNotifikasi({
        userId: lamaran.pelamarId,
        judul: `Status lamaran: ${STATUS_LAMARAN[d.status].label}`,
        pesan: ringkas[d.status] + (d.pesanUntukPelamar ? ` Pesan perusahaan: ${d.pesanUntukPelamar}` : ""),
        link: `/lamaran/${id}`,
        email: d.status !== "DITINJAU",
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Proses lamaran error:", err);
    return NextResponse.json({ error: pesanErrorServer(err, "Server sedang bermasalah, coba lagi") }, { status: 500 });
  }
}
