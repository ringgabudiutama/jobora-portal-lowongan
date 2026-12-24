import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { activeWhere } from "@/lib/queries";
import { formatAngka, formatRelatif } from "@/lib/utils";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { Building2, Flag } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ringkasan" };

export default async function AdminHome() {
  const [menunggu, laporanBaru, pencari, perusahaan, lowonganAktif, lamaran, antrean, laporan] = await Promise.all([
    prisma.user.count({ where: { role: "MARKETER", statusVerifikasi: "MENUNGGU" } }),
    prisma.laporan.count({ where: { status: "BARU" } }),
    prisma.user.count({ where: { role: "PENCARI_KERJA" } }),
    prisma.user.count({ where: { role: "MARKETER" } }),
    prisma.lowongan.count({ where: activeWhere() }),
    prisma.lamaran.count(),
    prisma.user.findMany({
      where: { role: "MARKETER", statusVerifikasi: "MENUNGGU" },
      orderBy: { diajukanPada: "asc" },
      take: 5,
      select: { id: true, companyName: true, kotaPerusahaan: true, diajukanPada: true, statusVerifikasi: true },
    }),
    prisma.laporan.findMany({
      where: { status: "BARU" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { lowongan: { select: { judul: true, namaPerusahaan: true } } },
    }),
  ]);

  return (
    <div>
      <h1 className="page-title sm:text-[2.25rem]">Ringkasan admin</h1>
      <p className="page-subtitle">Hal yang perlu ditindaklanjuti dan kondisi platform saat ini.</p>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl2 border border-garis bg-garis lg:grid-cols-3">
        <Angka label="Menunggu verifikasi" value={menunggu} sorot={menunggu > 0} href="/admin/perusahaan" />
        <Angka label="Laporan baru" value={laporanBaru} sorot={laporanBaru > 0} href="/admin/laporan" />
        <Angka label="Lowongan aktif" value={lowonganAktif} href="/admin/lowongan" />
        <Angka label="Perusahaan" value={perusahaan} href="/admin/pengguna?role=MARKETER" />
        <Angka label="Pencari kerja" value={pencari} href="/admin/pengguna?role=PENCARI_KERJA" />
        <Angka label="Lamaran terkirim" value={lamaran} />
      </dl>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel judul="Antrean verifikasi" icon={<Building2 size={18} />} href="/admin/perusahaan" kosong="Tidak ada perusahaan yang menunggu verifikasi.">
          {antrean.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/perusahaan/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-kobalt-50/50">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-tinta">{p.companyName}</p>
                  <p className="text-xs text-tinta-500">{p.kotaPerusahaan}, diajukan {p.diajukanPada ? formatRelatif(p.diajukanPada) : "-"}</p>
                </div>
                <span className={LABEL_VERIFIKASI[p.statusVerifikasi].badge}>Tinjau</span>
              </Link>
            </li>
          ))}
        </Panel>
        <Panel judul="Laporan lowongan baru" icon={<Flag size={18} />} href="/admin/laporan" kosong="Tidak ada laporan baru.">
          {laporan.map((r) => (
            <li key={r.id}>
              <Link href="/admin/laporan" className="block px-5 py-3.5 hover:bg-kobalt-50/50">
                <p className="truncate font-semibold text-tinta">{r.lowongan.judul}</p>
                <p className="text-xs text-tinta-500">{r.lowongan.namaPerusahaan}: {r.alasan}, {formatRelatif(r.createdAt)}</p>
              </Link>
            </li>
          ))}
        </Panel>
      </div>
    </div>
  );
}

function Angka({ label, value, sorot, href }: { label: string; value: number; sorot?: boolean; href?: string }) {
  const isi = (
    <>
      <dt className="text-sm text-tinta-500">{label}</dt>
      <dd className={`mt-1 text-[2.25rem] font-semibold leading-none ${sorot ? "text-oranye-600" : "text-tinta"}`}>{formatAngka(value)}</dd>
    </>
  );
  return href ? (
    <Link href={href} className="bg-white p-5 hover:bg-kobalt-50/40 sm:p-6">{isi}</Link>
  ) : (
    <div className="bg-white p-5 sm:p-6">{isi}</div>
  );
}

function Panel({ judul, icon, href, kosong, children }: { judul: string; icon: React.ReactNode; href: string; kosong: string; children: React.ReactNode[] }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-garis px-5 py-4">
        <h2 className="flex items-center gap-2 text-lg font-bold"><span className="text-oranye-500">{icon}</span>{judul}</h2>
        <Link href={href} className="text-sm font-semibold text-kobalt-600 underline underline-offset-4">Lihat semua</Link>
      </div>
      {children.length === 0 ? <p className="px-5 py-10 text-center text-sm text-tinta-500">{kosong}</p> : <ul className="divide-y divide-garis">{children}</ul>}
    </section>
  );
}
