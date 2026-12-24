"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { readJson } from "@/lib/utils";

export default function DeleteDokumenButton({ id, nama }: { id: string; nama: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    try {
      const res = await fetch("/api/dokumen", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menghapus dokumen");
        return;
      }
      toast.success("Dokumen dihapus");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
        aria-label={`Hapus ${nama}`}
      >
        <Trash2 size={14} /> <span className="hidden sm:inline">Hapus</span>
      </button>
      <ConfirmDialog
        open={open}
        danger
        loading={loading}
        title="Hapus dokumen?"
        description={<><b>{nama}</b> akan dihapus dari daftar dokumenmu.</>}
        confirmLabel="Hapus"
        onConfirm={handleDelete}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
