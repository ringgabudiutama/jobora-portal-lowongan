import Link from "next/link";
import type { StatusLaporan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AdminLaporanAksi } from "@/components/AdminAksi";
import { LABEL_STATUS_LAPORAN } from "@/lib/laporan";
import { formatRelatif } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Laporan lowongan" };

const TABS: { key: StatusLaporan; label: string }[] = [
  { key: "BARU", label: "Baru" },
  { key: "DITINDAKLANJUTI", label: "Ditindaklanjuti" },
  { key: "DIABAIKAN", label: "Diabaikan" },
];

export default async function AdminLaporanPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = (TABS.find((t) => t.key === sp.status)?.key ?? "BARU") as StatusLaporan;
  const [list, counts] = await Promise.all([
    prisma.laporan.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        lowongan: { select: { id: true, judul: true, namaPerusahaan: true, status: true } },
        pelapor: { select: { name: true, email: true } },
      },
    }),
    prisma.laporan.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const hitung = (k: string) => counts.find((c) => c.status === k)?._count._all ?? 0;

  return (
    <div>
      <h1 className="page-title sm:text-[2.25rem]">Laporan lowongan</h1>
      <p className="page-subtitle">Laporan pengguna tentang lowongan mencurigakan. Pelapor diberi tahu setelah laporan diproses.</p>

      <div className="mt-6 flex w-fit gap-1 rounded-lg border border-garis bg-white p-1">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/laporan?status=${t.key}`} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${status === t.key ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"}`}>
            {t.label}
            <span className={`rounded px-1.5 text-xs ${status === t.key ? "bg-white/20" : "bg-kertas text-tinta-500"}`}>{hitung(t.key)}</span>
          </Link>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="card mt-4 p-10 text-center text-sm text-tinta-500">Tidak ada laporan di kategori ini.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((r) => (
            <li key={r.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/loker/${r.lowongan.id}`} className="text-lg font-semibold text-tinta hover:text-kobalt-600">{r.lowongan.judul}</Link>
                  <p className="text-sm text-tinta-500">{r.lowongan.namaPerusahaan}</p>
                </div>
                <span className={LABEL_STATUS_LAPORAN[r.status].badge}>{LABEL_STATUS_LAPORAN[r.status].label}</span>
              </div>
              <div className="mt-3 rounded-lg bg-kertas p-3 text-sm">
                <p className="font-semibold text-red-700">{r.alasan}</p>
                {r.detail && <p className="mt-1 text-tinta-700">{r.detail}</p>}
                <p className="mt-2 text-xs text-tinta-500">Dilaporkan oleh {r.pelapor.name} ({r.pelapor.email}), {formatRelatif(r.createdAt)}</p>
              </div>
              {r.catatanAdmin && <p className="mt-2 text-sm text-tinta-700">Catatan admin: {r.catatanAdmin}</p>}
              {r.status === "BARU" && <div className="mt-4"><AdminLaporanAksi id={r.id} /></div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
