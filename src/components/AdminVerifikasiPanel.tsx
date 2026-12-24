"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { readJson } from "@/lib/utils";

const ALASAN_CEPAT = [
  "Dokumen tidak terbaca atau terpotong",
  "Nama perusahaan tidak sama di semua dokumen",
  "NIB tidak ditemukan di OSS",
  "Nomor SK tidak cocok di AHU Online",
  "Nama/NIK di KTP tidak sesuai penanggung jawab",
  "Alamat tidak sesuai dokumen",
];

export default function AdminVerifikasiPanel({ id, status, dokumen = [] }: { id: string; status: string; dokumen?: { jenis: string; label: string }[] }) {
  const [tandai, setTandai] = useState<string[]>([]);
  const router = useRouter();
  const [mode, setMode] = useState<"setujui" | "tolak" | null>(null);
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);

  async function kirim() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/perusahaan/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: mode, catatan, berkasBermasalah: mode === "tolak" ? tandai : [] }),
      });
      const data = await readJson(res);
      if (!res.ok) return toast.error(data.error ?? "Gagal menyimpan");
      toast.success(mode === "setujui" ? "Perusahaan disetujui, notifikasi terkirim" : "Keputusan disimpan, notifikasi terkirim");
      setMode(null);
      setCatatan("");
      setTandai([]);
      router.refresh();
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  if (status === "BELUM_DIAJUKAN") {
    return <p className="text-sm text-tinta-500">Perusahaan belum melengkapi data dan mengajukan verifikasi. Belum ada yang bisa diputuskan.</p>;
  }

  if (!mode) {
    return (
      <div className="grid gap-2">
        {status !== "DISETUJUI" && (
          <button type="button" onClick={() => setMode("setujui")} className="btn bg-emerald-600 text-white hover:bg-emerald-700">Setujui perusahaan</button>
        )}
        <button type="button" onClick={() => setMode("tolak")} className="btn border border-red-200 bg-white text-red-700 hover:bg-red-50">
          {status === "DISETUJUI" ? "Cabut verifikasi" : "Tolak pengajuan"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-tinta">
        {mode === "setujui" ? "Setujui perusahaan" : status === "DISETUJUI" ? "Cabut verifikasi" : "Tolak pengajuan"}
      </p>
      {mode === "tolak" && (
        <div className="flex flex-wrap gap-1.5">
          {ALASAN_CEPAT.map((a) => (
            <button key={a} type="button" onClick={() => setCatatan((c) => (c ? `${c}. ${a}` : a))} className="rounded-md border border-garis px-2 py-1 text-xs text-tinta-700 hover:border-tinta-400">{a}</button>
          ))}
        </div>
      )}
      {mode === "tolak" && dokumen.length > 0 && (
        <fieldset className="rounded-lg border border-garis p-3">
          <legend className="px-1 text-xs font-bold text-tinta-700">Tandai dokumen yang harus diganti</legend>
          <div className="space-y-1.5">
            {dokumen.map((d) => (
              <label key={d.jenis} className="flex cursor-pointer items-center gap-2 text-sm text-tinta-700">
                <input
                  type="checkbox"
                  checked={tandai.includes(d.jenis)}
                  onChange={(e) => setTandai((t) => (e.target.checked ? [...t, d.jenis] : t.filter((x) => x !== d.jenis)))}
                  className="h-4 w-4 accent-red-600"
                />
                {d.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <textarea
        rows={3}
        value={catatan}
        onChange={(e) => setCatatan(e.target.value)}
        className="input-field"
        placeholder={mode === "setujui" ? "Catatan untuk perusahaan (opsional)" : "Alasan penolakan (wajib, dikirim ke perusahaan)"}
      />
      {mode === "tolak" && status === "DISETUJUI" && (
        <p className="text-xs text-red-700">Semua lowongan aktif perusahaan ini akan ikut ditutup.</p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode(null)} className="btn-outline flex-1" disabled={loading}>Batal</button>
        <button type="button" onClick={kirim} disabled={loading} className={`flex-1 ${mode === "setujui" ? "btn bg-emerald-600 text-white hover:bg-emerald-700" : "btn-danger"}`}>
          {loading && <Loader2 size={16} className="animate-spin" />} Simpan keputusan
        </button>
      </div>
      <p className="text-xs text-tinta-500">Perusahaan menerima notifikasi dan email berisi keputusan ini.</p>
    </div>
  );
}
