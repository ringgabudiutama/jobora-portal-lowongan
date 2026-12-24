"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { readJson } from "@/lib/utils";

async function patch(url: string, body: unknown) {
  const res = await fetch(url, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await readJson(res);
  if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan");
}

/** Admin menutup / membuka kembali lowongan. */
export function AdminLowonganAksi({ id, ditutupAdmin }: { id: string; ditutupAdmin: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [loading, setLoading] = useState(false);

  async function jalan(aksi: "tutup" | "buka") {
    setLoading(true);
    try {
      await patch(`/api/admin/lowongan/${id}`, { aksi, alasan });
      toast.success(aksi === "tutup" ? "Lowongan ditutup, perusahaan diberi tahu" : "Lowongan dibuka kembali");
      setForm(false);
      setAlasan("");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (ditutupAdmin) {
    return (
      <button type="button" disabled={loading} onClick={() => jalan("buka")} className="btn-outline btn-sm">
        {loading && <Loader2 size={14} className="animate-spin" />} Buka kembali
      </button>
    );
  }
  if (!form) {
    return <button type="button" onClick={() => setForm(true)} className="btn-ghost btn-sm text-red-600 hover:bg-red-50">Tutup lowongan</button>;
  }
  return (
    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
      <input value={alasan} onChange={(e) => setAlasan(e.target.value)} className="input-field !py-1.5 sm:w-64" placeholder="Alasan (dikirim ke perusahaan)" />
      <button type="button" disabled={loading} onClick={() => jalan("tutup")} className="btn-danger btn-sm">
        {loading && <Loader2 size={14} className="animate-spin" />} Tutup
      </button>
      <button type="button" onClick={() => setForm(false)} className="btn-ghost btn-sm">Batal</button>
    </div>
  );
}

/** Admin menindaklanjuti laporan. */
export function AdminLaporanAksi({ id }: { id: string }) {
  const router = useRouter();
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  async function jalan(aksi: "tutup_lowongan" | "tindaklanjut" | "abaikan") {
    setLoading(aksi);
    try {
      await patch(`/api/admin/laporan/${id}`, { aksi, catatan });
      toast.success("Laporan diproses, pelapor diberi tahu");
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-2">
      <input value={catatan} onChange={(e) => setCatatan(e.target.value)} className="input-field !py-2" placeholder="Catatan admin (opsional)" />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!loading} onClick={() => jalan("tutup_lowongan")} className="btn-danger btn-sm">
          {loading === "tutup_lowongan" && <Loader2 size={14} className="animate-spin" />} Tutup lowongan
        </button>
        <button type="button" disabled={!!loading} onClick={() => jalan("tindaklanjut")} className="btn-outline btn-sm">
          {loading === "tindaklanjut" && <Loader2 size={14} className="animate-spin" />} Tandai ditindaklanjuti
        </button>
        <button type="button" disabled={!!loading} onClick={() => jalan("abaikan")} className="btn-ghost btn-sm">
          {loading === "abaikan" && <Loader2 size={14} className="animate-spin" />} Abaikan
        </button>
      </div>
    </div>
  );
}
