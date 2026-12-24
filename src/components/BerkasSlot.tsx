"use client";

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, CheckCircle2, Eye, FileText, ImageIcon, Loader2, Lock, RefreshCw, Trash2, Upload } from "lucide-react";
import { META_BERKAS, MAX_BERKAS_MB, formatUkuran, labelTipe, urlBerkas, type BerkasPublik, type JenisBerkas } from "@/lib/berkas-meta";
import { uploadBerkas } from "@/lib/upload";
import { readJson } from "@/lib/utils";

type Props = {
  jenis: JenisBerkas;
  wajib: boolean;
  label?: string;
  berkas: BerkasPublik[];
  onUbah: (list: BerkasPublik[]) => void;
  terkunci?: boolean;
  bermasalah?: boolean;
};

/** Satu baris dokumen: status, nama file, tombol lihat / ganti / hapus. */
export default function BerkasSlot({ jenis, wajib, label, berkas, onUbah, terkunci, bermasalah }: Props) {
  const meta = META_BERKAS[jenis];
  const ref = useRef<HTMLInputElement>(null);
  const [proses, setProses] = useState(false);
  const milik = berkas.filter((b) => b.jenis === jenis);
  const ada = milik.length > 0;

  async function pilih(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!meta.tipe.includes(file.type)) return toast.error(`${label ?? meta.label} harus berformat ${labelTipe(meta.tipe)}`);
    if (file.size > MAX_BERKAS_MB * 1024 * 1024) return toast.error(`Ukuran maksimal ${MAX_BERKAS_MB} MB`);
    setProses(true);
    try {
      const baru = await uploadBerkas(file, jenis, meta.banyak ? file.name.replace(/\.[^.]+$/, "") : undefined);
      onUbah(meta.banyak ? [...berkas, baru] : [...berkas.filter((b) => b.jenis !== jenis), baru]);
      toast.success(`${label ?? meta.label} tersimpan`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setProses(false);
    }
  }

  async function hapus(id: string) {
    setProses(true);
    try {
      const res = await fetch(`/api/berkas/${id}`, { method: "DELETE" });
      const data = await readJson(res);
      if (!res.ok) return toast.error(data.error ?? "Gagal menghapus");
      onUbah(berkas.filter((b) => b.id !== id));
    } finally {
      setProses(false);
    }
  }

  const status = bermasalah ? "masalah" : ada ? "ok" : "kosong";

  return (
    <div className={`rounded-xl border p-4 ${status === "masalah" ? "border-red-300 bg-red-50/60" : status === "ok" ? "border-emerald-200 bg-white" : "border-garis bg-white"}`}>
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            status === "masalah" ? "bg-red-100 text-red-700" : status === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-kertas text-tinta-500"
          }`}
        >
          {status === "masalah" ? <AlertTriangle size={18} /> : status === "ok" ? <CheckCircle2 size={18} /> : <FileText size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-bold text-tinta">{label ?? meta.label}</p>
            {wajib ? (
              <span className="rounded bg-tinta px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Wajib</span>
            ) : (
              <span className="rounded bg-kertas-dark px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-tinta-500">Opsional</span>
            )}
          </div>
          <p className="mt-0.5 text-sm leading-relaxed text-tinta-500">{meta.ket}</p>
          {status === "masalah" && <p className="mt-1 text-sm font-semibold text-red-700">Ditandai bermasalah oleh admin. Unggah file pengganti.</p>}
          <p className="mt-1 text-xs text-tinta-400">{labelTipe(meta.tipe)}, maks. {MAX_BERKAS_MB} MB</p>

          {milik.length > 0 && (
            <ul className="mt-3 space-y-2">
              {milik.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-garis bg-kertas px-3 py-2 text-sm">
                  {b.mime.startsWith("image/") ? <ImageIcon size={16} className="text-kobalt-600" /> : <FileText size={16} className="text-kobalt-600" />}
                  <span className="min-w-0 flex-1 truncate font-semibold text-tinta">{b.namaFile}</span>
                  <span className="text-xs text-tinta-500">{formatUkuran(b.ukuran)}</span>
                  <a href={urlBerkas(b.id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-kobalt-600 hover:bg-white">
                    <Eye size={14} /> Lihat
                  </a>
                  {!terkunci && (
                    <button type="button" onClick={() => hapus(b.id)} disabled={proses} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold text-red-600 hover:bg-white" aria-label={`Hapus ${b.namaFile}`}>
                      <Trash2 size={14} /> Hapus
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="shrink-0">
          {terkunci ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-tinta-400"><Lock size={13} /> Terkunci</span>
          ) : (
            <button type="button" onClick={() => ref.current?.click()} disabled={proses} className={ada && !meta.banyak ? "btn-outline btn-sm" : "btn-primary btn-sm"}>
              {proses ? <Loader2 size={15} className="animate-spin" /> : ada && !meta.banyak ? <RefreshCw size={15} /> : <Upload size={15} />}
              {proses ? "Memproses" : ada && !meta.banyak ? "Ganti" : meta.banyak && ada ? "Tambah" : "Unggah"}
            </button>
          )}
          <input ref={ref} type="file" accept={meta.tipe.join(",")} className="hidden" onChange={pilih} />
        </div>
      </div>
    </div>
  );
}
