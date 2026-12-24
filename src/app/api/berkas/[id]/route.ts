import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { bacaIsi, bolehBuka } from "@/lib/berkas";

/** Buka berkas setelah cek hak akses. File tidak pernah punya URL publik. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  const { id } = await params;

  const b = await prisma.berkas.findUnique({ where: { id }, include: { user: { select: { role: true } } } });
  if (!b || !(await bolehBuka(session, b))) {
    return NextResponse.json({ error: "Dokumen tidak ditemukan atau kamu tidak punya akses" }, { status: 404 });
  }

  const isi = await bacaIsi(b.lokasi);
  if (!isi) return NextResponse.json({ error: "File tidak ditemukan di penyimpanan" }, { status: 404 });

  const unduh = req.nextUrl.searchParams.get("unduh") === "1";
  const nama = b.namaFile.replace(/[^\w.\- ]+/g, "_");
  return new NextResponse(new Uint8Array(isi), {
    headers: {
      "Content-Type": b.mime,
      "Content-Length": String(isi.length),
      "Content-Disposition": `${unduh ? "attachment" : "inline"}; filename="${nama}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** Hapus (nonaktifkan) berkas milik sendiri. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  const { id } = await params;

  const b = await prisma.berkas.findUnique({ where: { id } });
  if (!b || b.userId !== session.userId || !b.aktif) return NextResponse.json({ error: "Dokumen tidak ditemukan" }, { status: 404 });

  if (session.role === "MARKETER") {
    const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { statusVerifikasi: true } });
    if (u?.statusVerifikasi === "MENUNGGU" || u?.statusVerifikasi === "DISETUJUI") {
      return NextResponse.json({ error: "Dokumen perusahaan terkunci dan tidak bisa dihapus." }, { status: 409 });
    }
  }

  // Dinonaktifkan, bukan dihapus fisik: lamaran yang sudah terkirim mungkin masih merujuknya
  await prisma.berkas.update({ where: { id }, data: { aktif: false } });
  return NextResponse.json({ ok: true });
}
