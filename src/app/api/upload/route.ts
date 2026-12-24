import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getSession } from "@/lib/auth";

const MAX_BYTES = 8 * 1024 * 1024;
const FOLDERS_PERUSAHAAN = ["pamflet", "evidence", "dokumen", "logo"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const DOC_TYPES = [...IMAGE_TYPES, "application/pdf"];

function safeName(name: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);
  return `${base || "file"}${ext}`;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Silakan masuk terlebih dahulu" }, { status: 401 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const folderRaw = String(form?.get("folder") ?? "");

  // Unggahan publik (pamflet, logo, evidence) hanya untuk perusahaan.
  // Dokumen pribadi (CV, KTP, ijazah, legalitas) lewat /api/berkas yang privat.
  if (session.role !== "MARKETER") {
    return NextResponse.json({ error: "Unggah dokumen lewat halaman profil" }, { status: 403 });
  }
  const folder = FOLDERS_PERUSAHAAN.includes(folderRaw) ? folderRaw : "dokumen";

  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ukuran file maksimal 8MB" }, { status: 400 });
  }
  const allowed = folder === "pamflet" || folder === "logo" ? IMAGE_TYPES : DOC_TYPES;
  if (!allowed.includes(file.type)) {
    const pesan =
      folder === "pamflet" || folder === "logo"
        ? "File harus berupa gambar JPG, PNG, WebP, atau GIF"
        : "Format file harus PDF atau gambar";
    return NextResponse.json({ error: pesan }, { status: 400 });
  }

  const key = `${folder}/${session.userId}-${Date.now()}-${safeName(file.name)}`;

  // Produksi / Vercel: simpan ke Vercel Blob
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(key, file, { access: "public", addRandomSuffix: true });
      return NextResponse.json({ url: blob.url });
    } catch (err) {
      console.error("Upload error:", err);
      return NextResponse.json({ error: "Gagal mengunggah file, coba lagi" }, { status: 500 });
    }
  }

  // Pengembangan lokal (atau server sendiri dengan UPLOAD_LOKAL=1) tanpa token Blob: simpan ke public/uploads
  if (process.env.NODE_ENV !== "production" || process.env.UPLOAD_LOKAL === "1") {
    try {
      const dest = path.join(process.cwd(), "public", "uploads", key);
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, Buffer.from(await file.arrayBuffer()));
      return NextResponse.json({ url: `/uploads/${key}` });
    } catch (err) {
      console.error("Local upload error:", err);
      return NextResponse.json({ error: "Gagal menyimpan file lokal" }, { status: 500 });
    }
  }

  return NextResponse.json(
    { error: "Fitur unggah belum aktif. Admin perlu menghubungkan Vercel Blob (BLOB_READ_WRITE_TOKEN)." },
    { status: 503 }
  );
}
