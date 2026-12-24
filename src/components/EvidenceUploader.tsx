"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Upload, Loader2 } from "lucide-react";
import { uploadFile } from "@/lib/upload";
import { readJson } from "@/lib/utils";

export default function EvidenceUploader({ lowonganId }: { lowonganId: string }) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFile(file, "evidence");
      const res = await fetch(`/api/lowongan/${lowonganId}/evidence`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileUrl: url }),
      });
      const data = await readJson(res);
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan evidence");
      toast.success("Evidence berhasil ditambahkan");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <label className={`btn-outline btn-sm shrink-0 cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}>
      {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
      {uploading ? "Mengunggah..." : "Unggah evidence"}
      <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFile} disabled={uploading} />
    </label>
  );
}
