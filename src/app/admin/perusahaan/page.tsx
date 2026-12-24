import Link from "next/link";
import type { Prisma, StatusVerifikasi } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { formatRelatif } from "@/lib/utils";
import { ChevronRight, Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verifikasi perusahaan" };

const TABS: { key: StatusVerifikasi; label: string }[] = [
  { key: "MENUNGGU", label: "Menunggu" },
  { key: "DITOLAK", label: "Ditolak" },
  { key: "DISETUJUI", label: "Terverifikasi" },
  { key: "BELUM_DIAJUKAN", label: "Belum mengajukan" },
];

export default async function AdminPerusahaanPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const status = (TABS.find((t) => t.key === sp.status)?.key ?? "MENUNGGU") as StatusVerifikasi;
  const q = sp.q?.trim() ?? "";
  const cari: Prisma.UserWhereInput = q
    ? { OR: [{ companyName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] }
    : {};

  const [list, counts] = await Promise.all([
    prisma.user.findMany({
      where: { role: "MARKETER", statusVerifikasi: status, ...cari },
      orderBy: status === "MENUNGGU" ? { diajukanPada: "asc" } : { createdAt: "desc" },
      select: { id: true, companyName: true, name: true, email: true, kotaPerusahaan: true, bidangUsaha: true, diajukanPada: true, createdAt: true, statusVerifikasi: true, _count: { select: { lowongan: true } } },
      take: 200,
    }),
    prisma.user.groupBy({ by: ["statusVerifikasi"], where: { role: "MARKETER" }, _count: { _all: true } }),
  ]);
  const hitung = (k: string) => counts.find((c) => c.statusVerifikasi === k)?._count._all ?? 0;

  return (
    <div>
      <h1 className="page-title sm:text-[2.25rem]">Verifikasi perusahaan</h1>
      <p className="page-subtitle">Periksa data dan dokumen legalitas sebelum perusahaan bisa memasang lowongan.</p>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg border border-garis bg-white p-1">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin/perusahaan?status=${t.key}`} className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${status === t.key ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"}`}>
              {t.label}
              <span className={`rounded px-1.5 text-xs ${status === t.key ? "bg-white/20" : t.key === "MENUNGGU" && hitung(t.key) > 0 ? "bg-oranye-400 text-tinta" : "bg-kertas text-tinta-500"}`}>{hitung(t.key)}</span>
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="status" value={status} />
          <label className="relative flex-1 lg:w-72">
            <span className="sr-only">Cari perusahaan</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-400" />
            <input name="q" defaultValue={q} placeholder="Nama perusahaan atau email" className="input-field pl-9" />
          </label>
          <button className="btn-outline">Cari</button>
        </form>
      </div>

      {list.length === 0 ? (
        <p className="card mt-4 p-10 text-center text-sm text-tinta-500">Tidak ada perusahaan di kategori ini.</p>
      ) : (
        <ul className="card mt-4 divide-y divide-garis overflow-hidden">
          {list.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/perusahaan/${p.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-kobalt-50/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-tinta">{p.companyName ?? "(tanpa nama)"}</p>
                  <p className="truncate text-sm text-tinta-500">
                    {[p.bidangUsaha, p.kotaPerusahaan].filter(Boolean).join(", ") || "Data belum lengkap"}. PIC {p.name} ({p.email})
                  </p>
                  <p className="text-xs text-tinta-400">
                    {p.diajukanPada ? `Diajukan ${formatRelatif(p.diajukanPada)}` : `Daftar ${formatRelatif(p.createdAt)}`}, {p._count.lowongan} lowongan
                  </p>
                </div>
                <span className={LABEL_VERIFIKASI[p.statusVerifikasi].badge}>{LABEL_VERIFIKASI[p.statusVerifikasi].label}</span>
                <ChevronRight size={16} className="text-tinta-300" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
