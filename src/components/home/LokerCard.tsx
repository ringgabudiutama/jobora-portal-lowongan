import Link from "next/link";
import { MapPin, Briefcase, CalendarDays } from "lucide-react";
import { TIPE_PEKERJAAN_LABEL, normalizeKategori } from "@/lib/categories";
import { formatGaji, formatTanggal, sisaHari } from "@/lib/utils";
import LogoBox from "@/components/LogoBox";
import type { LowonganRingkas } from "@/components/LowonganRow";

export default function LokerCard({ job }: { job: LowonganRingkas & { kategori: string } }) {
  const gaji = formatGaji(job.gaji);
  const sisa = sisaHari(job.deadline);
  return (
    <Link href={`/loker/${job.id}`} className="group flex h-full flex-col overflow-hidden rounded-xl2 border border-garis bg-white transition hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative bg-kobalt-700 px-5 pb-10 pt-5 text-white">
        <span className="inline-block rounded-md bg-oranye-400 px-2 py-0.5 text-xs font-semibold text-tinta">
          {normalizeKategori(job.kategori)}
        </span>
        <p className="mt-3 line-clamp-2 text-lg font-semibold leading-snug">{job.judul}</p>
        <span className="absolute -bottom-7 left-5 rounded-xl bg-white p-1 shadow-card">
          <LogoBox nama={job.namaPerusahaan} logoUrl={job.marketer?.logoUrl} className="h-12 w-12" teks="text-sm" />
        </span>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-9">
        <p className="truncate font-semibold text-tinta">{job.namaPerusahaan}</p>
        <div className="mt-2 space-y-1 text-sm text-tinta-500">
          <p className="flex items-center gap-1.5 truncate"><MapPin size={14} /> {job.kabupatenKota ? `${job.kabupatenKota}, ` : ""}{job.provinsi}</p>
          <p className="flex items-center gap-1.5"><Briefcase size={14} /> {TIPE_PEKERJAAN_LABEL[job.tipePekerjaan]}</p>
          <p className={`flex items-center gap-1.5 ${sisa <= 3 ? "font-semibold text-oranye-600" : ""}`}>
            <CalendarDays size={14} /> {sisa <= 1 ? "Hari terakhir" : `Batas ${formatTanggal(job.deadline)}`}
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-garis pt-4">
          <span className={`text-[15px] font-semibold ${gaji ? "text-tinta" : "text-tinta-400"}`}>{gaji ?? "Gaji dirahasiakan"}</span>
          <span className="text-sm font-semibold text-kobalt-600 group-hover:underline">Lihat detail</span>
        </div>
      </div>
    </Link>
  );
}
