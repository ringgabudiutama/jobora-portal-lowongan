import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { GagalSimpan, kePublik, namaAman, simpanIsi, tipeAsli } from "@/lib/berkas";
import { JENIS_BERKAS, MAX_BERKAS_MB, META_BERKAS, labelTipe, type JenisBerkas } from "@/lib/berkas-meta";

/** Daftar berkas aktif milik akun yang sedang login. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  const list = await prisma.berkas.findMany({ where: { userId: session.userId, aktif: true }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ berkas: list.map(kePublik) });
}

/** Unggah satu berkas. Berkas sejenis yang lama dinonaktifkan (kecuali jenis yang boleh banyak). */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const jenis = String(form?.get("jenis") ?? "") as JenisBerkas;
  const keterangan = String(form?.get("keterangan") ?? "").trim().slice(0, 120) || null;

  if (!JENIS_BERKAS.includes(jenis)) return NextResponse.json({ error: "Jenis dokumen tidak dikenal" }, { status: 400 });
  const meta = META_BERKAS[jenis];
  if (meta.untuk !== session.role) {
    return NextResponse.json({ error: "Dokumen ini bukan untuk jenis akunmu" }, { status: 403 });
  }
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
  if (file.size > MAX_BERKAS_MB * 1024 * 1024) {
    return NextResponse.json({ error: `Ukuran file maksimal ${MAX_BERKAS_MB} MB. Kompres dulu lalu unggah ulang.` }, { status: 400 });
  }

  const isi = Buffer.from(await file.arrayBuffer());
  const tipe = tipeAsli(isi);
  if (!tipe || !meta.tipe.includes(tipe)) {
    return NextResponse.json({ error: `${meta.label} harus berformat ${labelTipe(meta.tipe)}` }, { status: 400 });
  }

  // Dokumen legal perusahaan terkunci selama ditinjau / setelah disetujui
  if (session.role === "MARKETER") {
    const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { statusVerifikasi: true } });
    if (u?.statusVerifikasi === "MENUNGGU" || u?.statusVerifikasi === "DISETUJUI") {
      return NextResponse.json(
        { error: u.statusVerifikasi === "MENUNGGU" ? "Dokumen terkunci selama admin meninjau pengajuanmu." : "Dokumen perusahaan yang sudah terverifikasi tidak bisa diganti. Hubungi admin bila ada perubahan legalitas." },
        { status: 409 }
      );
    }
  }

  if (meta.banyak) {
    const jumlah = await prisma.berkas.count({ where: { userId: session.userId, jenis, aktif: true } });
    if (jumlah >= 10) return NextResponse.json({ error: "Maksimal 10 file untuk dokumen ini" }, { status: 400 });
  }

  let lokasi: string;
  try {
    lokasi = await simpanIsi(session.userId, namaAman(file.name), isi, tipe);
  } catch (err) {
    if (err instanceof GagalSimpan) return NextResponse.json({ error: err.message }, { status: 503 });
    console.error("Simpan berkas error:", err);
    return NextResponse.json({ error: "Gagal menyimpan file, coba lagi" }, { status: 500 });
  }

  const baru = await prisma.$transaction(async (tx) => {
    if (!meta.banyak) {
      await tx.berkas.updateMany({ where: { userId: session.userId, jenis, aktif: true }, data: { aktif: false } });
    }
    return tx.berkas.create({
      data: { userId: session.userId, jenis, namaFile: file.name.slice(0, 150), mime: tipe, ukuran: file.size, lokasi, keterangan },
    });
  });

  // Dokumen yang tadinya ditandai bermasalah oleh admin dianggap sudah diperbaiki
  if (session.role === "MARKETER") {
    const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { berkasBermasalah: true } });
    if (u?.berkasBermasalah.includes(jenis)) {
      await prisma.user.update({ where: { id: session.userId }, data: { berkasBermasalah: u.berkasBermasalah.filter((j) => j !== jenis) } });
    }
  }

  return NextResponse.json({ ok: true, berkas: kePublik(baru) });
}
