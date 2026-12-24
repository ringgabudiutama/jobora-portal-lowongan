"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import { readJson } from "@/lib/utils";

export default function DeleteLowonganButton({
  id,
  judul,
  redirectTo,
  size = "sm",
}: {
  id: string;
  judul: string;
  redirectTo?: string;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setLoading(true);
    try {
      const res = await fetch(`/api/lowongan/${id}`, { method: "DELETE" });
      const data = await readJson(res);
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menghapus lowongan");
        return;
      }
      toast.success("Lowongan dihapus");
      setOpen(false);
      if (redirectTo) router.push(redirectTo);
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
        className={`btn-ghost ${size === "sm" ? "btn-sm" : ""} text-red-600 hover:bg-red-50 hover:text-red-700`}
        title="Hapus lowongan"
      >
        <Trash2 size={size === "sm" ? 14 : 16} /> Hapus
      </button>
      <ConfirmDialog
        open={open}
        danger
        loading={loading}
        title="Hapus lowongan ini?"
        description={
          <>
            <b>{judul}</b> akan dihapus permanen, termasuk semua lamaran yang masuk, evidence, dan simpanan pelamar. Jika hanya ingin berhenti menerima pelamar, pilih <b>Tutup</b>.
          </>
        }
        confirmLabel="Hapus permanen"
        onConfirm={handleDelete}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
