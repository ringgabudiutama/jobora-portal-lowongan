"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";
import { Flag, Loader2, X } from "lucide-react";
import { ALASAN_LAPORAN } from "@/lib/laporan";
import { readJson } from "@/lib/utils";

export default function LaporkanButton({ lowonganId, loggedIn }: { lowonganId: string; loggedIn: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [detail, setDetail] = useState("");
  const [loading, setLoading] = useState(false);

  if (!loggedIn) {
    return (
      <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`} className="flex items-center justify-center gap-1.5 text-xs font-semibold text-tinta-500 hover:text-red-600">
        <Flag size={13} /> Laporkan lowongan ini
      </Link>
    );
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lowonganId, alasan, detail }),
      });
      const data = await readJson(res);
      if (!res.ok) return toast.error(data.error ?? "Laporan gagal dikirim");
      toast.success("Laporan terkirim. Admin akan meninjaunya.");
      setOpen(false);
      setAlasan("");
      setDetail("");
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-tinta-500 hover:text-red-600">
        <Flag size={13} /> Laporkan lowongan ini
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="lapor-judul">
          <div className="absolute inset-0 bg-tinta/50" onClick={() => !loading && setOpen(false)} />
          <form onSubmit={kirim} className="relative w-full max-w-md rounded-xl2 bg-white p-6 shadow-card-hover">
            <div className="flex items-start justify-between gap-3">
              <h2 id="lapor-judul" className="text-lg font-bold">Laporkan lowongan</h2>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm" aria-label="Tutup"><X size={16} /></button>
            </div>
            <p className="mt-1 text-sm text-tinta-500">Laporanmu dikirim ke admin dan identitasmu tidak ditampilkan ke perusahaan.</p>
            <fieldset className="mt-4 space-y-2">
              <legend className="label-field">Alasan</legend>
              {ALASAN_LAPORAN.map((a) => (
                <label key={a} className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm ${alasan === a ? "border-kobalt-600 bg-kobalt-50" : "border-garis hover:border-tinta-400"}`}>
                  <input type="radio" name="alasan" required value={a} checked={alasan === a} onChange={() => setAlasan(a)} className="accent-kobalt-600" />
                  {a}
                </label>
              ))}
            </fieldset>
            <label htmlFor="detail" className="label-field mt-4">Detail <span className="font-normal text-tinta-400">(opsional)</span></label>
            <textarea id="detail" rows={3} maxLength={1000} value={detail} onChange={(e) => setDetail(e.target.value)} className="input-field" placeholder="Contoh: HRD meminta transfer biaya seragam Rp 300.000" />
            <button type="submit" disabled={loading || !alasan} className="btn-danger mt-5 w-full">
              {loading && <Loader2 size={16} className="animate-spin" />} Kirim laporan
            </button>
          </form>
        </div>
      )}
    </>
  );
}
