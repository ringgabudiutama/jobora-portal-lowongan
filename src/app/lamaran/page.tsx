import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { LamaranStepper, StatusLamaranBadge } from "@/components/LamaranUI";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatRelatif, initials } from "@/lib/utils";
import { formatJadwal, STATUS_LAMARAN, type StatusLamaran } from "@/lib/lamaran";
import { CalendarClock, FileSearch, Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Lamaran saya" };

const TAB = [
  { key: "proses", label: "Dalam proses", status: ["DIKIRIM", "DITINJAU", "WAWANCARA"] },
  { key: "selesai", label: "Selesai", status: ["DITERIMA", "DITOLAK", "DIBATALKAN"] },
] as const;

export default async function LamaranSayaPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const { tab: tabRaw } = await searchParams;
  const tab = TAB.find((t) => t.key === tabRaw) ?? TAB[0];

  const [lamaran, counts] = await Promise.all([
    prisma.lamaran.findMany({
      where: { pelamarId: session.userId, status: { in: [...tab.status] } },
      orderBy: { updatedAt: "desc" },
      include: { lowongan: { select: { id: true, judul: true, namaPerusahaan: true } } },
    }),
    prisma.lamaran.groupBy({ by: ["status"], where: { pelamarId: session.userId }, _count: { _all: true } }),
  ]);
  const hitung = (st: readonly string[]) => counts.filter((c) => st.includes(c.status)).reduce((a, c) => a + c._count._all, 0);
  const total = hitung(["DIKIRIM", "DITINJAU", "WAWANCARA", "DITERIMA", "DITOLAK", "DIBATALKAN"]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <section className="container-page max-w-4xl py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="page-title sm:text-[2.25rem]">Lamaran saya</h1>
            <p className="page-subtitle">Pantau status setiap lamaran yang sudah kamu kirim.</p>
          </div>
          <Link href="/loker" className="btn-outline"><Search size={16} /> Cari lowongan</Link>
        </div>

        <div className="mt-6 flex gap-6 border-b border-garis">
          {TAB.map((t) => (
            <Link
              key={t.key}
              href={`/lamaran?tab=${t.key}`}
              aria-current={tab.key === t.key ? "page" : undefined}
              className={`-mb-px border-b-2 pb-2.5 text-sm font-semibold ${tab.key === t.key ? "border-oranye-400 text-tinta" : "border-transparent text-tinta-500 hover:text-tinta"}`}
            >
              {t.label} <span className="ml-1 text-tinta-400">{hitung(t.status)}</span>
            </Link>
          ))}
        </div>

        {lamaran.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center gap-3 p-12 text-center">
            <FileSearch size={26} className="text-kobalt-600" />
            <p className="text-lg font-semibold">
              {total === 0 ? "Kamu belum mengirim lamaran" : tab.key === "proses" ? "Tidak ada lamaran yang sedang diproses" : "Belum ada lamaran yang selesai"}
            </p>
            <p className="max-w-sm text-sm text-tinta-500">
              {total === 0 ? "Buka detail lowongan lalu tekan Lamar sekarang. Statusnya akan muncul di sini." : "Lamaran akan pindah ke sini sesuai tahapannya."}
            </p>
            {total === 0 && <Link href="/loker" className="btn-primary mt-2">Cari lowongan</Link>}
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {lamaran.map((l) => (
              <li key={l.id}>
                <Link href={`/lamaran/${l.id}`} className="card card-hover block p-5">
                  <div className="flex items-start gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-kobalt-50 text-sm font-bold text-kobalt-700">
                      {initials(l.lowongan.namaPerusahaan)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-lg font-semibold text-tinta">{l.lowongan.judul}</p>
                          <p className="truncate text-sm text-tinta-700">{l.lowongan.namaPerusahaan}</p>
                        </div>
                        <StatusLamaranBadge status={l.status} />
                      </div>
                      <div className="mt-4"><LamaranStepper status={l.status} /></div>
                      <p className="mt-3 text-sm text-tinta-500">
                        {l.status === "WAWANCARA" && l.jadwalWawancara ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-violet-800">
                            <CalendarClock size={15} /> {formatJadwal(l.jadwalWawancara)}
                          </span>
                        ) : (
                          <>{STATUS_LAMARAN[l.status as StatusLamaran].pesanPelamar}</>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-tinta-400">Pembaruan terakhir: {formatRelatif(l.updatedAt)}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Footer />
    </div>
  );
}
