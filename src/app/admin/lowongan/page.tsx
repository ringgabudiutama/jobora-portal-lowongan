import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import StatusBadge from "@/components/StatusBadge";
import { AdminLowonganAksi } from "@/components/AdminAksi";
import { formatRelatif } from "@/lib/utils";
import { Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Semua lowongan" };

export default async function AdminLowonganPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const filter = sp.filter === "ditutup_admin" ? "ditutup_admin" : "semua";
  const where: Prisma.LowonganWhereInput = {
    ...(q ? { OR: [{ judul: { contains: q, mode: "insensitive" } }, { namaPerusahaan: { contains: q, mode: "insensitive" } }] } : {}),
    ...(filter === "ditutup_admin" ? { alasanDitutupAdmin: { not: null } } : {}),
  };
  const list = await prisma.lowongan.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { _count: { select: { lamaran: true, laporan: true } } },
  });

  return (
    <div>
      <h1 className="page-title sm:text-[2.25rem]">Semua lowongan</h1>
      <p className="page-subtitle">Pantau lowongan yang tayang dan tutup yang melanggar aturan.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 rounded-lg border border-garis bg-white p-1">
          {[["semua", "Semua"], ["ditutup_admin", "Ditutup admin"]].map(([k, label]) => (
            <Link key={k} href={`/admin/lowongan?filter=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`rounded-md px-3 py-1.5 text-sm font-semibold ${filter === k ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"}`}>
              {label}
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="filter" value={filter} />
          <label className="relative flex-1 sm:w-72">
            <span className="sr-only">Cari lowongan</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-400" />
            <input name="q" defaultValue={q} placeholder="Judul atau perusahaan" className="input-field pl-9" />
          </label>
          <button className="btn-outline">Cari</button>
        </form>
      </div>

      <ul className="card mt-4 divide-y divide-garis overflow-hidden">
        {list.length === 0 && <li className="p-10 text-center text-sm text-tinta-500">Tidak ada lowongan.</li>}
        {list.map((l) => (
          <li key={l.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <Link href={`/loker/${l.id}`} className="font-semibold text-tinta hover:text-kobalt-600">{l.judul}</Link>
              <p className="truncate text-sm text-tinta-500">
                {l.namaPerusahaan}, {formatRelatif(l.createdAt)}, {l._count.lamaran} pelamar
                {l._count.laporan > 0 && <span className="font-semibold text-red-600">, {l._count.laporan} laporan</span>}
              </p>
              {l.alasanDitutupAdmin && <p className="mt-1 text-xs text-red-700">Ditutup admin: {l.alasanDitutupAdmin}</p>}
            </div>
            <StatusBadge status={l.status} deadline={l.deadline} />
            <AdminLowonganAksi id={l.id} ditutupAdmin={!!l.alasanDitutupAdmin} />
          </li>
        ))}
      </ul>
    </div>
  );
}
