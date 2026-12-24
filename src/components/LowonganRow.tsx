import Link from "next/link";
import { MapPin, Briefcase, CalendarDays } from "lucide-react";
import { TIPE_PEKERJAAN_LABEL } from "@/lib/categories";
import { formatGaji, formatRelatif, formatTanggal, isExpired, sisaHari } from "@/lib/utils";
import LogoBox from "@/components/LogoBox";

export type LowonganRingkas = {
  id: string;
  judul: string;
  namaPerusahaan: string;
  kabupatenKota?: string | null;
  provinsi: string;
  tipePekerjaan: string;
  deadline: Date | string;
  createdAt: Date | string;
  gaji?: string | null;
  status?: string;
  marketer?: { logoUrl: string | null } | null;
};

/** Satu baris lowongan. Dipakai di dalam <ul className="divide-y"> pada panel putih. */
export default function LowonganRow(props: LowonganRingkas) {
  const ditutup = props.status === "DITUTUP" || isExpired(props.deadline);
  const sisa = sisaHari(props.deadline);
  const gaji = formatGaji(props.gaji);
  const lokasi = props.kabupatenKota ? `${props.kabupatenKota}, ${props.provinsi}` : props.provinsi;

  return (
    <li>
      <Link
        href={`/loker/${props.id}`}
        className={`group grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-4 py-5 transition-colors hover:bg-kobalt-50/60 sm:px-6 md:grid-cols-[auto_1fr_auto] ${ditutup ? "opacity-60" : ""}`}
      >
        <LogoBox nama={props.namaPerusahaan} logoUrl={props.marketer?.logoUrl} className="row-span-2 h-12 w-12 md:row-span-1" />

        <div className="min-w-0">
          <h3 className="font-display text-xl font-bold leading-snug text-tinta group-hover:text-kobalt-600 group-hover:underline group-hover:decoration-oranye-400 group-hover:decoration-2 group-hover:underline-offset-4">
            {props.judul}
          </h3>
          <p className="mt-0.5 truncate text-sm font-medium text-tinta-700">{props.namaPerusahaan}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-tinta-500">
            <span className="inline-flex items-center gap-1"><MapPin size={13} /> {lokasi}</span>
            <span className="inline-flex items-center gap-1"><Briefcase size={13} /> {TIPE_PEKERJAAN_LABEL[props.tipePekerjaan] ?? props.tipePekerjaan}</span>
            <span>{formatRelatif(props.createdAt)}</span>
          </p>
        </div>

        <div className="col-start-2 flex flex-wrap items-center justify-between gap-2 md:col-start-3 md:flex-col md:items-end md:justify-start md:text-right">
          <p className={`font-display text-lg font-semibold leading-none ${gaji ? "text-tinta" : "text-tinta-400"}`}>
            {gaji ? <span className="stabilo">{gaji}</span> : <span className="text-sm font-semibold">Gaji tidak dicantumkan</span>}
          </p>
          {ditutup ? (
            <span className="badge-muted">Sudah ditutup</span>
          ) : sisa <= 3 ? (
            <span className="badge-warning"><CalendarDays size={12} /> {sisa <= 1 ? "Hari terakhir" : `Tutup ${sisa} hari lagi`}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-tinta-500">
              <CalendarDays size={12} /> Batas {formatTanggal(props.deadline)}
            </span>
          )}
        </div>
      </Link>
    </li>
  );
}
