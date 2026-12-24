import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LowonganRow from "@/components/LowonganRow";
import { prisma } from "@/lib/prisma";
import { activeWhere } from "@/lib/queries";
import { KATEGORI_LOWONGAN, PROVINSI_LIST, TIPE_PEKERJAAN_LABEL, kategoriValues } from "@/lib/categories";
import { formatAngka } from "@/lib/utils";
import { SearchX, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import type { Prisma, TipePekerjaan } from "@prisma/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Cari loker" };

const PER_PAGE = 12;

type SearchParams = {
  q?: string;
  kategori?: string;
  provinsi?: string;
  tipe?: string;
  urut?: string;
  page?: string;
};

export default async function LokerPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const tipeValid = sp.tipe && sp.tipe in TIPE_PEKERJAAN_LABEL ? (sp.tipe as TipePekerjaan) : undefined;
  const urut = sp.urut === "deadline" ? "deadline" : "terbaru";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const where: Prisma.LowonganWhereInput = {
    ...activeWhere(),
    ...(q
      ? {
          OR: [
            { judul: { contains: q, mode: "insensitive" } },
            { namaPerusahaan: { contains: q, mode: "insensitive" } },
            { kabupatenKota: { contains: q, mode: "insensitive" } },
            { provinsi: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(sp.kategori ? { kategori: { in: kategoriValues(sp.kategori) } } : {}),
    ...(sp.provinsi ? { provinsi: sp.provinsi } : {}),
    ...(tipeValid ? { tipePekerjaan: tipeValid } : {}),
  };

  const [total, lowongan] = await Promise.all([
    prisma.lowongan.count({ where }),
    prisma.lowongan.findMany({
      where,
      orderBy: urut === "deadline" ? [{ deadline: "asc" }, { createdAt: "desc" }] : { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: { marketer: { select: { logoUrl: true } } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const buildHref = (patch: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const merged = { q, kategori: sp.kategori, provinsi: sp.provinsi, tipe: tipeValid, urut: sp.urut, page: undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, String(v));
    const s = params.toString();
    return s ? `/loker?${s}` : "/loker";
  };

  const chips = [
    q && { label: `"${q}"`, href: buildHref({ q: undefined }) },
    sp.kategori && { label: sp.kategori, href: buildHref({ kategori: undefined }) },
    sp.provinsi && { label: sp.provinsi, href: buildHref({ provinsi: undefined }) },
    tipeValid && { label: TIPE_PEKERJAAN_LABEL[tipeValid], href: buildHref({ tipe: undefined }) },
  ].filter(Boolean) as { label: string; href: string }[];

  const urutLink = (key: "terbaru" | "deadline", label: string) => (
    <Link
      href={buildHref({ urut: key === "deadline" ? "deadline" : undefined })}
      aria-current={urut === key ? "true" : undefined}
      className={`border-b-2 pb-1 ${urut === key ? "border-oranye-400 font-bold text-tinta" : "border-transparent text-tinta-500 hover:text-tinta"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <section className="border-b border-garis bg-white">
        <div className="container-page py-8">
          <h1 className="page-title sm:text-[2.25rem]">Cari loker</h1>
          <form method="GET" action="/loker" className="mt-5 grid grid-cols-1 gap-2 md:grid-cols-[1.6fr_1fr_1fr_0.9fr_auto]">
            <label className="relative">
              <span className="sr-only">Posisi, perusahaan, atau kota</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kobalt-600" />
              <input name="q" defaultValue={q} placeholder="Posisi, perusahaan, atau kota" className="input-field pl-9" />
            </label>
            <label>
              <span className="sr-only">Bidang</span>
              <select name="kategori" defaultValue={sp.kategori ?? ""} className="input-field">
                <option value="">Semua bidang</option>
                {KATEGORI_LOWONGAN.map((k) => (
                  <option key={k.nama} value={k.nama}>{k.nama}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Provinsi</span>
              <select name="provinsi" defaultValue={sp.provinsi ?? ""} className="input-field">
                <option value="">Semua provinsi</option>
                {PROVINSI_LIST.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Tipe pekerjaan</span>
              <select name="tipe" defaultValue={tipeValid ?? ""} className="input-field">
                <option value="">Semua tipe</option>
                {Object.entries(TIPE_PEKERJAAN_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            {urut === "deadline" && <input type="hidden" name="urut" value="deadline" />}
            <button type="submit" className="btn-primary">Cari</button>
          </form>
        </div>
      </section>

      <section className="container-page py-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-tinta-700">
              <b className="font-display text-xl text-tinta">{formatAngka(total)}</b> loker aktif{chips.length > 0 ? " untuk" : ""}
            </p>
            {chips.map((c) => (
              <Link key={c.label} href={c.href} className="badge-brand hover:bg-kobalt-100" aria-label={`Hapus filter ${c.label}`}>
                {c.label} <X size={12} />
              </Link>
            ))}
            {chips.length > 1 && (
              <Link href="/loker" className="text-xs font-semibold text-tinta-500 underline underline-offset-2 hover:text-tinta">
                Hapus semua filter
              </Link>
            )}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-tinta-500">Urutkan</span>
            {urutLink("terbaru", "Terbaru")}
            {urutLink("deadline", "Deadline terdekat")}
          </div>
        </div>

        {lowongan.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-14 text-center">
            <SearchX size={26} className="text-tinta-300" />
            <p className="font-display text-xl font-semibold">Belum ada loker yang cocok</p>
            <p className="max-w-sm text-sm text-tinta-500">Pakai kata kunci lain atau kurangi filter.</p>
            {chips.length > 0 && (
              <Link href="/loker" className="btn-outline mt-2">Lihat semua loker</Link>
            )}
          </div>
        ) : (
          <ul className="card divide-y divide-garis overflow-hidden">
            {lowongan.map((l) => (
              <LowonganRow key={l.id} {...l} />
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Halaman">
            {page > 1 ? (
              <Link href={buildHref({ page: String(page - 1) })} className="btn-outline btn-sm">
                <ChevronLeft size={14} /> Sebelumnya
              </Link>
            ) : (
              <span className="btn-outline btn-sm pointer-events-none opacity-40"><ChevronLeft size={14} /> Sebelumnya</span>
            )}
            <span className="px-3 text-sm text-tinta-500">
              Halaman <b className="text-tinta">{page}</b> dari {totalPages}
            </span>
            {page < totalPages ? (
              <Link href={buildHref({ page: String(page + 1) })} className="btn-outline btn-sm">
                Berikutnya <ChevronRight size={14} />
              </Link>
            ) : (
              <span className="btn-outline btn-sm pointer-events-none opacity-40">Berikutnya <ChevronRight size={14} /></span>
            )}
          </nav>
        )}
      </section>

      <Footer />
    </div>
  );
}
