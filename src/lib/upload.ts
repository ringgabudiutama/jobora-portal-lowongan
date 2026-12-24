import { readJson } from "@/lib/utils";

export const MAX_UPLOAD_MB = 8;

/** Unggah file lewat /api/upload, kembalikan URL publiknya. Lempar Error berisi pesan ramah. */
export async function uploadFile(file: File, folder: "pamflet" | "evidence" | "dokumen" | "logo"): Promise<string> {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`Ukuran file maksimal ${MAX_UPLOAD_MB}MB`);
  }
  const form = new FormData();
  form.append("file", file);
  form.append("folder", folder);
  let res: Response;
  try {
    res = await fetch("/api/upload", { method: "POST", body: form });
  } catch {
    throw new Error("Koneksi bermasalah saat mengunggah");
  }
  const data = await readJson<{ url: string }>(res);
  if (!res.ok || !data.url) throw new Error(data.error ?? "Gagal mengunggah file");
  return data.url;
}

/** Unggah dokumen privat lewat /api/berkas. */
export async function uploadBerkas(file: File, jenis: string, keterangan?: string) {
  const { MAX_BERKAS_MB } = await import("@/lib/berkas-meta");
  if (file.size > MAX_BERKAS_MB * 1024 * 1024) throw new Error(`Ukuran file maksimal ${MAX_BERKAS_MB} MB`);
  const form = new FormData();
  form.append("file", file);
  form.append("jenis", jenis);
  if (keterangan) form.append("keterangan", keterangan);
  let res: Response;
  try {
    res = await fetch("/api/berkas", { method: "POST", body: form });
  } catch {
    throw new Error("Koneksi bermasalah saat mengunggah");
  }
  const data = await readJson<{ berkas: import("@/lib/berkas-meta").BerkasPublik }>(res);
  if (!res.ok || !data.berkas) throw new Error(data.error ?? "Gagal mengunggah file");
  return data.berkas;
}
