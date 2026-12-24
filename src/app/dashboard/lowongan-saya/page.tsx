import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { deadlineThreshold, formatTanggal, isExpired } from "@/lib/utils";
import DeleteLowonganButton from "@/components/DeleteLowonganButton";
import ShareLowonganButton from "@/components/ShareLowonganButton";
import StatusToggleButton from "@/components/StatusToggleButton";
import StatusBadge from "@/components/StatusBadge";
import { Plus, Search, Pencil, Eye, Bookmark, Inbox, Users } from "lucide-react";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lowongan Saya" };

type Tab = "semua" | "aktif" | "berakhir" | "ditutup";
type SearchParams = { q?: string; tab?: string };

export default async function LowonganSayaPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await getSession();
  if (!session) return null;
  const sp = await searchParams;
  const tab: Tab = (["semua", "aktif", "berakhir", "ditutup"] as const).includes(sp.tab as Tab) ? (sp.tab as Tab) : "semua";
  const q = sp.q?.trim() ?? "";
  const thr = deadlineThreshold();

  const base: Prisma.LowonganWhereInput = { marketerId: session.userId };
  const tabWhere: Record<Tab, Prisma.LowonganWhereInput> = {
    semua: {},
    aktif: { status: "PUBLISH", deadline: { gte: thr } },
    berakhir: { status: "PUBLISH", deadline: { lt: thr } },
    ditutup: { status: "DITUTUP" },
  };
  const searchWhere: Prisma.LowonganWhereInput = q ? { judul: { contains: q, mode: "insensitive" } } : {};

  const [lowongan, ...counts] = await Promise.all([
    prisma.lowongan.findMany({
      where: { ...base, ...searchWhere, ...tabWhere[tab] },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { savedBy: true, lamaran: true } } },
    }),
    ...(["semua", "aktif", "berakhir", "ditutup"] as Tab[]).map((t) =>
      prisma.lowongan.count({ where: { ...base, ...searchWhere, ...tabWhere[t] } })
    ),
  ]);

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "semua", label: "Semua", count: counts[0] as number },
    { key: "aktif", label: "Aktif", count: counts[1] as number },
    { key: "berakhir", label: "Berakhir", count: counts[2] as number },
    { key: "ditutup", label: "Ditutup", count: counts[3] as number },
  ];
  const tabHref = (t: Tab) => `/dashboard/lowongan-saya?tab=${t}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title sm:text-[2.25rem]">Lowongan saya</h1>
          <p className="page-subtitle">Kelola, tutup, atau bagikan lowongan yang sudah kamu pasang.</p>
        </div>
        <Link href="/dashboard/input-lowongan" className="btn-primary">
          <Plus size={16} /> Pasang lowongan
        </Link>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg border border-garis bg-white p-1">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={tabHref(t.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === t.key ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-xs ${tab === t.key ? "bg-white/20" : "bg-ink-100 text-ink-500"}`}>{t.count}</span>
            </Link>
          ))}
        </div>
        <form method="GET" className="flex gap-2">
          <input type="hidden" name="tab" value={tab} />
          <label className="relative flex-1 lg:w-72">
            <span className="sr-only">Cari judul</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input name="q" defaultValue={q} placeholder="Cari judul lowongan" className="input-field pl-9" />
          </label>
          <button type="submit" className="btn-outline">Cari</button>
        </form>
      </div>

      {lowongan.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-ink-400">
            <Inbox size={22} />
          </span>
          <p className="font-semibold text-ink-900">{q || tab !== "semua" ? "Tidak ada lowongan yang cocok" : "Belum ada lowongan"}</p>
          <p className="text-sm text-ink-500">
            {q || tab !== "semua" ? "Coba ubah kata kunci atau pilih tab lain." : "Pasang lowongan pertamamu untuk mulai menerima pelamar."}
          </p>
          {!q && tab === "semua" && (
            <Link href="/dashboard/input-lowongan" className="btn-primary mt-2"><Plus size={16} /> Pasang lowongan</Link>
          )}
        </div>
      ) : (
        <div className="card divide-y divide-ink-100 overflow-hidden">
          <div className="hidden grid-cols-[1fr_130px_110px_150px] gap-4 bg-kertas px-5 py-3 text-sm font-semibold text-tinta-500 md:grid">
            <span>Lowongan</span>
            <span>Batas daftar</span>
            <span>Status</span>
            <span className="text-right">Statistik</span>
          </div>
          {lowongan.map((l) => (
            <div key={l.id} className="px-5 py-4">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_130px_110px_150px] md:items-center md:gap-4">
                <div className="min-w-0">
                  <Link href={`/dashboard/lowongan-saya/${l.id}`} className="font-display text-lg font-semibold text-tinta hover:text-kobalt-600">
                    {l.judul}
                  </Link>
                  <p className="truncate text-xs text-ink-500">
                    {l.namaPerusahaan}, {l.kabupatenKota ? `${l.kabupatenKota}, ` : ""}{l.provinsi}
                  </p>
                </div>
                <p className="text-sm text-ink-700">
                  <span className="text-xs text-ink-500 md:hidden">Batas daftar: </span>
                  {formatTanggal(l.deadline)}
                </p>
                <div><StatusBadge status={l.status} deadline={l.deadline} /></div>
                <p className="flex gap-3 text-xs text-ink-500 md:justify-end">
                  <span className="flex items-center gap-1 font-semibold text-tinta" title="Pelamar"><Users size={13} /> {l._count.lamaran}</span>
                  <span className="flex items-center gap-1" title="Dilihat"><Eye size={13} /> {l.views}</span>
                  <span className="flex items-center gap-1" title="Disimpan"><Bookmark size={13} /> {l._count.savedBy}</span>
                </p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1">
                <Link href={`/dashboard/lowongan-saya/${l.id}`} className="btn-ghost btn-sm">
                  <Eye size={14} /> Detail
                </Link>
                <Link href={`/dashboard/pelamar?lowongan=${l.id}`} className="btn-ghost btn-sm">
                  <Users size={14} /> Pelamar ({l._count.lamaran})
                </Link>
                <Link href={`/dashboard/lowongan-saya/${l.id}/edit`} className="btn-ghost btn-sm">
                  <Pencil size={14} /> Edit
                </Link>
                <StatusToggleButton id={l.id} status={l.status} expired={isExpired(l.deadline)} />
                <ShareLowonganButton id={l.id} />
                <DeleteLowonganButton id={l.id} judul={l.judul} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
