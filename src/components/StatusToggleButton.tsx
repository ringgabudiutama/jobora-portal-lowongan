"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Lock, Unlock, Loader2 } from "lucide-react";
import { readJson } from "@/lib/utils";

export default function StatusToggleButton({
  id,
  status,
  expired,
  size = "sm",
}: {
  id: string;
  status: "PUBLISH" | "DITUTUP";
  expired: boolean;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const closing = status === "PUBLISH";

  async function toggle() {
    if (!closing && expired) {
      toast.error("Deadline sudah lewat. Edit lowongan dan perpanjang tanggal batas pendaftaran dulu.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/lowongan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: closing ? "DITUTUP" : "PUBLISH" }),
      });
      const data = await readJson(res);
      if (!res.ok) {
        toast.error(data.error ?? "Gagal mengubah status");
        return;
      }
      toast.success(closing ? "Lowongan ditutup" : "Lowongan dibuka kembali");
      router.refresh();
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  const Icon = loading ? Loader2 : closing ? Lock : Unlock;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={size === "sm" ? "btn-ghost btn-sm" : "btn-outline"}
      title={closing ? "Sembunyikan dari pencarian publik" : "Tampilkan lagi di pencarian publik"}
    >
      <Icon size={size === "sm" ? 14 : 16} className={loading ? "animate-spin" : ""} />
      {closing ? "Tutup" : "Buka lagi"}
    </button>
  );
}
