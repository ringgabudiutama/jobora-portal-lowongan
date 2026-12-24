"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { UploadCloud, Loader2, Paperclip, X } from "lucide-react";
import { uploadFile } from "@/lib/upload";
import { readJson } from "@/lib/utils";

const SARAN = ["NIB / SIUP", "NPWP Perusahaan", "Akta Pendirian", "Surat Domisili", "Surat Kerja Sama"];

export default function DokumenUploader() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Isi nama dokumen terlebih dahulu");
    if (!file) return toast.error("Pilih file yang akan diunggah");

    setUploading(true);
    try {
      const url = await uploadFile(file, "dokumen");
      const res = await fetch("/api/dokumen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: name.trim(), fileUrl: url }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan dokumen");
      setName("");
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Dokumen berhasil ditambahkan");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 sm:p-6">
      <h2 className="text-base font-bold text-navy-900">Unggah dokumen baru</h2>
      <p className="text-sm text-ink-500">PDF atau gambar, maksimal 8MB. Dokumen hanya terlihat olehmu.</p>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div>
          <label htmlFor="nama-dok" className="label-field">Nama dokumen</label>
          <input
            id="nama-dok"
            list="saran-dokumen"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: NPWP Perusahaan"
            className="input-field"
          />
          <datalist id="saran-dokumen">
            {SARAN.map((s) => <option key={s} value={s} />)}
          </datalist>
        </div>
        <div>
          <span className="label-field">File</span>
          {file ? (
            <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 px-3 py-2.5 text-sm">
              <Paperclip size={15} className="shrink-0 text-ink-400" />
              <span className="flex-1 truncate text-ink-800">{file.name}</span>
              <button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ""; }} className="text-ink-400 hover:text-ink-700" aria-label="Hapus pilihan file">
                <X size={15} />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-ink-300 px-3 py-2.5 text-sm text-ink-500 hover:border-brand-300 hover:bg-brand-50/40">
              <Paperclip size={15} /> Pilih file...
              <input
                ref={fileRef}
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>
        <button type="submit" disabled={uploading} className="btn-primary">
          {uploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
          {uploading ? "Mengunggah..." : "Unggah"}
        </button>
      </div>
    </form>
  );
}
