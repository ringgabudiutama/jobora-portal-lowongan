import { Check, X } from "lucide-react";
import { STATUS_LAMARAN, TAHAPAN, indexTahap, formatWaktuLengkap, type StatusLamaran } from "@/lib/lamaran";

export function StatusLamaranBadge({ status, perusahaan = false }: { status: string; perusahaan?: boolean }) {
  const meta = STATUS_LAMARAN[status as StatusLamaran];
  if (!meta) return null;
  return <span className={meta.badge}>{perusahaan ? meta.labelPerusahaan : meta.label}</span>;
}

/** Stepper 4 tahap: Terkirim → Ditinjau → Wawancara → Keputusan. */
export function LamaranStepper({ status }: { status: string }) {
  const s = status as StatusLamaran;
  const aktif = indexTahap(s);
  const gagal = s === "DITOLAK" || s === "DIBATALKAN";

  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Tahapan lamaran">
      {TAHAPAN.map((t, i) => {
        const selesai = i < aktif || (i === aktif && STATUS_LAMARAN[s].final);
        const sekarang = i === aktif;
        const label = t.key === "HASIL" && STATUS_LAMARAN[s].final ? STATUS_LAMARAN[s].label : t.label;
        const merah = gagal && i === 3;
        return (
          <li key={t.key} className="min-w-0">
            <div
              className={`h-1.5 rounded-full ${
                merah ? "bg-red-400" : selesai || sekarang ? "bg-kobalt-600" : "bg-garis"
              }`}
            />
            <p className={`mt-2 flex items-center gap-1 text-xs font-semibold ${sekarang ? "text-tinta" : "text-tinta-400"}`}>
              {selesai && !merah && <Check size={12} className="shrink-0 text-kobalt-600" />}
              {merah && <X size={12} className="shrink-0 text-red-500" />}
              <span className="truncate">{label}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function LamaranTimeline({
  riwayat,
  perusahaan = false,
}: {
  riwayat: { id: string; status: string; catatan: string | null; createdAt: Date }[];
  perusahaan?: boolean;
}) {
  return (
    <ol className="relative space-y-5 border-l-2 border-garis pl-5">
      {riwayat.map((r, i) => {
        const meta = STATUS_LAMARAN[r.status as StatusLamaran];
        return (
          <li key={r.id} className="relative">
            <span
              className={`absolute -left-[1.6rem] top-1 h-3 w-3 rounded-full border-2 border-white ${
                i === 0 ? "bg-kobalt-600 ring-2 ring-kobalt-100" : "bg-tinta-300"
              }`}
            />
            <p className="text-sm font-semibold text-tinta">{perusahaan ? meta?.labelPerusahaan : meta?.label}</p>
            <p className="text-xs text-tinta-500">{formatWaktuLengkap(r.createdAt)}</p>
            {r.catatan && (
              <p className="mt-1.5 whitespace-pre-line rounded-md bg-kertas px-3 py-2 text-sm text-tinta-700">{r.catatan}</p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
