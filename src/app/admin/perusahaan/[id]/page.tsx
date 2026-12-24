import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminVerifikasiPanel from "@/components/AdminVerifikasiPanel";
import StatusBadge from "@/components/StatusBadge";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { formatWaktuLengkap } from "@/lib/lamaran";
import RingkasanPerusahaan from "@/components/perusahaan/RingkasanPerusahaan";
import { kePublik } from "@/lib/berkas";
import { META_BERKAS } from "@/lib/berkas-meta";
import { cekKelengkapanPerusahaan, slotDokumenPerusahaan } from "@/lib/perusahaan";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail perusahaan" };

export default async function AdminPerusahaanDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await prisma.user.findUnique({
    where: { id },
    include: {
      lowongan: { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, judul: true, status: true, deadline: true } },
      berkas: { where: { aktif: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!u || u.role !== "MARKETER") notFound();

  const verif = LABEL_VERIFIKASI[u.statusVerifikasi];
  const berkas = u.berkas.map(kePublik);
  const cek = cekKelengkapanPerusahaan(u, berkas.map((b) => b.jenis));
  const slot = slotDokumenPerusahaan(u.bentukUsaha).filter((x) => berkas.some((b) => b.jenis === x.jenis));

  return (
    <div>
      <Link href={`/admin/perusahaan?status=${u.statusVerifikasi}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-tinta-500 hover:text-tinta">
        <ArrowLeft size={15} /> Daftar perusahaan
      </Link>
      <div className="card mb-6 flex flex-wrap items-start justify-between gap-3 p-5 sm:p-6">
        <div>
          <h1 className="page-title">{u.companyName ?? "(tanpa nama)"}</h1>
          <p className="page-subtitle">
            Daftar {formatWaktuLengkap(u.createdAt)}
            {u.diajukanPada ? `, diajukan ${formatWaktuLengkap(u.diajukanPada)}` : ""}
          </p>
        </div>
        <span className={verif.badge}>{verif.label}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <RingkasanPerusahaan u={u} berkas={berkas} pratinjau />

          <section className="card overflow-hidden">
            <h2 className="px-5 py-4 text-lg font-bold sm:px-6">Lowongan perusahaan ini</h2>
            {u.lowongan.length === 0 ? (
              <p className="border-t border-garis px-6 py-6 text-sm text-tinta-500">Belum ada lowongan.</p>
            ) : (
              <ul className="divide-y divide-garis border-t border-garis">
                {u.lowongan.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6">
                    <Link href={`/loker/${l.id}`} className="truncate font-medium text-tinta hover:text-kobalt-600">{l.judul}</Link>
                    <StatusBadge status={l.status} deadline={l.deadline} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="mb-3 text-base font-bold">Keputusan verifikasi</h2>
            {u.catatanVerifikasi && (
              <p className="mb-3 rounded-lg bg-kertas p-3 text-sm text-tinta-700">Catatan terakhir: {u.catatanVerifikasi}</p>
            )}
            <AdminVerifikasiPanel
              id={u.id}
              status={u.statusVerifikasi}
              dokumen={slot.map((x) => ({ jenis: x.jenis, label: x.label ?? META_BERKAS[x.jenis].label }))}
            />
          </div>
          <div className="card p-5">
            <h2 className="mb-3 text-base font-bold">Kelengkapan data</h2>
            <ul className="space-y-1.5 text-sm">
              {cek.map((i) => (
                <li key={i.label} className="flex items-start gap-2">
                  {i.selesai ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={16} className="mt-0.5 shrink-0 text-red-500" />}
                  <span className={i.selesai ? "text-tinta-700" : "font-semibold text-red-700"}>{i.label}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl2 bg-kertas-dark p-4 text-xs leading-relaxed text-tinta-700">
            <b>Yang perlu dicek:</b> nama perusahaan sama di akta, NIB, NPWP, dan SK; NIB 13 digit dapat dicek di oss.go.id; nomor SK
            cocok di AHU Online; NIK dan nama di KTP sama dengan penanggung jawab; alamat sama dengan dokumen.
          </div>
        </aside>
      </div>
    </div>
  );
}

