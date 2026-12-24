import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusLamaranBadge } from "@/components/LamaranUI";
import { PENDIDIKAN_LABEL } from "@/lib/categories";
import { formatRelatif } from "@/lib/utils";
import { STATUS_FILTER_PERUSAHAAN, type StatusLamaran } from "@/lib/lamaran";
import { Search, Users, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pelamar" };

type SP = { status?: string; lowongan?: string; q?: string };

export default async function PelamarPage({ searchParams }: { searchParams: Promise<SP> }) {
  const session = await getSession();
  if (!session) return null;
  const sp = await searchParams;
  const status = STATUS_FILTER_PERUSAHAAN.some((s) => s.key === sp.status) ? (sp.status as StatusLamaran | "SEMUA") : "SEMUA";
  const q = sp.q?.trim() ?? "";

  const base: Prisma.LamaranWhereInput = {
    lowongan: { marketerId: session.userId },
    ...(sp.lowongan ? { lowonganId: sp.lowongan } : {}),
    ...(q ? { OR: [{ nama: { contains: q, mode: "insensitive" } }, { domisili: { contains: q, mode: "insensitive" } }] } : {}),
  };

  const [lamaran, counts, lowonganList] = await Promise.all([
    prisma.lamaran.findMany({
      where: { ...base, ...(status !== "SEMUA" ? { status } : {}) },
      orderBy: [{ createdAt: "desc" }],
      include: { lowongan: { select: { judul: true } } },
      take: 200,
    }),
    prisma.lamaran.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
    prisma.lowongan.findMany({
      where: { marketerId: session.userId },
      orderBy: { createdAt: "desc" },
      select: { id: true, judul: true, _count: { select: { lamaran: true } } },
    }),
  ]);

  const countOf = (k: string) =>
    k === "SEMUA" ? counts.reduce((a, c) => a + c._count._all, 0) : counts.find((c) => c.status === k)?._count._all ?? 0;
  const href = (patch: Partial<SP>) => {
    const p = new URLSearchParams();
    const m = { status: status === "SEMUA" ? undefined : status, lowongan: sp.lowongan, q, ...patch };
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/dashboard/pelamar?${s}` : "/dashboard/pelamar";
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title sm:text-[2.25rem]">Pelamar</h1>
        <p className="page-subtitle">
          Proses pelamar tahap demi tahap: tinjau, undang wawancara, lalu putuskan diterima atau tidak.
        </p>
      </div>

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg border border-garis bg-white p-1">
        {STATUS_FILTER_PERUSAHAAN.map((s) => {
          const aktif = status === s.key;
          const n = countOf(s.key);
          return (
            <Link
              key={s.key}
              href={href({ status: s.key === "SEMUA" ? undefined : s.key })}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${aktif ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"}`}
            >
              {s.label}
              <span className={`rounded px-1.5 text-xs ${aktif ? "bg-white/20" : s.key === "DIKIRIM" && n > 0 ? "bg-oranye-400 text-tinta" : "bg-kertas text-tinta-500"}`}>{n}</span>
            </Link>
          );
        })}
      </div>

      <form method="GET" className="mb-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        {status !== "SEMUA" && <input type="hidden" name="status" value={status} />}
        <label className="relative">
          <span className="sr-only">Cari nama atau domisili</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-400" />
          <input name="q" defaultValue={q} placeholder="Cari nama atau domisili pelamar" className="input-field pl-9" />
        </label>
        <label>
          <span className="sr-only">Lowongan</span>
          <select name="lowongan" defaultValue={sp.lowongan ?? ""} className="input-field">
            <option value="">Semua lowongan</option>
            {lowonganList.map((l) => (
              <option key={l.id} value={l.id}>{l.judul} ({l._count.lamaran})</option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-outline">Terapkan</button>
      </form>

      {lamaran.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <Users size={26} className="text-tinta-300" />
          <p className="text-lg font-semibold">
            {countOf("SEMUA") === 0 && !q && !sp.lowongan ? "Belum ada pelamar" : "Tidak ada pelamar yang cocok"}
          </p>
          <p className="max-w-sm text-sm text-tinta-500">
            {countOf("SEMUA") === 0 && !q && !sp.lowongan
              ? "Pelamar akan muncul di sini setelah pencari kerja menekan Lamar sekarang di lowonganmu. Bagikan link lowongan supaya lebih banyak yang melihat."
              : "Coba pilih status atau lowongan lain."}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.3fr_1.3fr_0.8fr_0.8fr_0.9fr_1.5rem] gap-4 border-b border-garis bg-kertas px-5 py-3 text-sm font-semibold text-tinta-500 md:grid">
            <span>Pelamar</span>
            <span>Lowongan</span>
            <span>Pendidikan</span>
            <span>Melamar</span>
            <span>Status</span>
            <span />
          </div>
          <ul className="divide-y divide-garis">
            {lamaran.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/dashboard/pelamar/${l.id}`}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-kobalt-50/50 md:grid-cols-[1.3fr_1.3fr_0.8fr_0.8fr_0.9fr_1.5rem]"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate font-semibold text-tinta">
                      {l.status === "DIKIRIM" && <span className="h-2 w-2 shrink-0 rounded-full bg-oranye-400" aria-label="Belum ditinjau" />}
                      {l.nama}
                    </p>
                    <p className="truncate text-sm text-tinta-500">{l.domisili}</p>
                  </div>
                  <p className="col-span-2 row-start-2 truncate text-sm text-tinta-700 md:col-span-1 md:row-start-auto">{l.lowongan.judul}</p>
                  <p className="hidden text-sm text-tinta-700 md:block">{PENDIDIKAN_LABEL[l.pendidikanTerakhir]}</p>
                  <p className="hidden text-sm text-tinta-500 md:block">{formatRelatif(l.createdAt)}</p>
                  <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
                    <StatusLamaranBadge status={l.status} perusahaan />
                  </div>
                  <ChevronRight size={16} className="hidden text-tinta-300 md:block" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
