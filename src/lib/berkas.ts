import { put, del } from "@vercel/blob";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { BerkasPublik, JenisBerkas } from "@/lib/berkas-meta";

// Folder penyimpanan lokal (pengembangan). Di luar /public supaya tidak bisa dibuka langsung.
const LOKAL = path.join(process.cwd(), "storage", "berkas");

export class GagalSimpan extends Error {}

/** Simpan isi file, kembalikan `lokasi` (URL Blob atau kunci lokal "lokal:..."). */
export async function simpanIsi(userId: string, namaAman: string, isi: Buffer, mime: string): Promise<string> {
  const kunci = `${userId}/${Date.now()}-${randomBytes(6).toString("hex")}-${namaAman}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    // URL Blob berisi akhiran acak dan tidak pernah dikirim ke browser; file dibuka lewat /api/berkas/[id]
    const blob = await put(`berkas/${kunci}`, isi, { access: "public", addRandomSuffix: true, contentType: mime });
    return blob.url;
  }
  if (process.env.NODE_ENV === "production" && process.env.UPLOAD_LOKAL !== "1") {
    throw new GagalSimpan("Penyimpanan berkas belum aktif. Admin perlu menghubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN).");
  }
  const tujuan = path.join(LOKAL, kunci);
  await mkdir(path.dirname(tujuan), { recursive: true });
  await writeFile(tujuan, isi);
  return `lokal:${kunci}`;
}

/** Baca isi file dari lokasi penyimpanannya. */
export async function bacaIsi(lokasi: string): Promise<Buffer | null> {
  try {
    if (lokasi.startsWith("lokal:")) {
      const p = path.normalize(path.join(LOKAL, lokasi.slice(6)));
      if (!p.startsWith(LOKAL)) return null;
      return await readFile(p);
    }
    if (lokasi.startsWith("contoh:")) {
      // Berkas contoh dari seed (folder prisma/contoh-berkas)
      const dir = path.join(process.cwd(), "prisma", "contoh-berkas");
      const p = path.normalize(path.join(dir, lokasi.slice(7)));
      if (!p.startsWith(dir)) return null;
      return await readFile(p);
    }
    if (/^https:\/\//.test(lokasi)) {
      const res = await fetch(lokasi, { cache: "no-store" });
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    }
  } catch {
    return null;
  }
  return null;
}

export async function hapusIsi(lokasi: string) {
  if (/^https:\/\//.test(lokasi) && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(lokasi).catch(() => {});
  }
  // File lokal dibiarkan; lamaran lama mungkin masih merujuknya.
}

export function namaAman(name: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 6);
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);
  return `${base || "berkas"}${ext}`;
}

/** Cek tanda tangan file (magic bytes) supaya tipe tidak bisa dipalsukan lewat nama/MIME. */
export function tipeAsli(isi: Buffer): string | null {
  if (isi.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (isi[0] === 0xff && isi[1] === 0xd8 && isi[2] === 0xff) return "image/jpeg";
  if (isi.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

export const kePublik = (b: { id: string; jenis: JenisBerkas; namaFile: string; mime: string; ukuran: number; keterangan: string | null; createdAt: Date }): BerkasPublik => ({
  id: b.id,
  jenis: b.jenis,
  namaFile: b.namaFile,
  mime: b.mime,
  ukuran: b.ukuran,
  keterangan: b.keterangan,
  createdAt: b.createdAt.toISOString(),
});

export async function berkasAktif(userId: string) {
  const list = await prisma.berkas.findMany({ where: { userId, aktif: true }, orderBy: { createdAt: "asc" } });
  return list.map(kePublik);
}

/**
 * Siapa boleh membuka berkas:
 * - pemiliknya dan admin;
 * - perusahaan, untuk berkas pencari kerja yang pernah melamar ke lowongannya.
 */
export async function bolehBuka(
  viewer: { userId: string; role: string },
  berkas: { userId: string; user: { role: string } }
): Promise<boolean> {
  if (viewer.userId === berkas.userId || viewer.role === "ADMIN") return true;
  if (viewer.role === "MARKETER" && berkas.user.role === "PENCARI_KERJA") {
    const ada = await prisma.lamaran.findFirst({
      where: { pelamarId: berkas.userId, lowongan: { marketerId: viewer.userId } },
      select: { id: true },
    });
    return !!ada;
  }
  return false;
}
