"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import ConfirmDialog from "@/components/ConfirmDialog";
import { readJson } from "@/lib/utils";

export default function BatalLamaranButton({ id, judul }: { id: string; judul: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function batal() {
    setLoading(true);
    try {
      const res = await fetch(`/api/lamaran/${id}/batal`, { method: "POST" });
      const data = await readJson(res);
      if (!res.ok) {
        toast.error(data.error ?? "Gagal membatalkan lamaran");
        return;
      }
      toast.success("Lamaran dibatalkan");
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
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost w-full text-red-600 hover:bg-red-50 hover:text-red-700">
        Batalkan lamaran
      </button>
      <ConfirmDialog
        open={open}
        danger
        loading={loading}
        title="Batalkan lamaran ini?"
        description={<>Lamaranmu untuk <b>{judul}</b> akan ditarik dan tidak bisa dikirim ulang ke lowongan yang sama.</>}
        confirmLabel="Batalkan lamaran"
        onConfirm={batal}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
