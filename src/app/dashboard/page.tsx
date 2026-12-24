import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import StatusBadge from "@/components/StatusBadge";
import { StatusLamaranBadge } from "@/components/LamaranUI";
import LowonganTrendChart, { type TrendPoint } from "@/components/charts/LowonganTrendChart";
import { Plus, Users } from "lucide-react";
import { deadlineThreshold, formatAngka, formatRelatif } from "@/lib/utils";
import { STATUS_LAMARAN, type StatusLamaran } from "@/lib/lamaran";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ringkasan" };

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const TAHAP_FUNNEL: StatusLamaran[] = ["DIKIRIM", "DITINJAU", "WAWANCARA", "DITERIMA", "DITOLAK"];
const WARNA_FUNNEL: Record<string, string> = {
  DIKIRIM: "bg-oranye-400",
  DITINJAU: "bg-sky-500",
  WAWANCARA: "bg-violet-500",
  DITERIMA: "bg-emerald-500",
  DITOLAK: "bg-red-400",
};

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) return null;
  const mine = { marketerId: session.userId };
  const lamaranMine = { lowongan: mine };

  const enamBulanLalu = new Date();
  enamBulanLalu.setMonth(enamBulanLalu.getMonth() - 5, 1);
  enamBulanLalu.setHours(0, 0, 0, 0);

  const [total, aktif, agg, statusCounts, pelamarTerbaru, lowonganTerbaru, lamaranBulanan] = await Promise.all([
    prisma.lowongan.count({ where: mine }),
    prisma.lowongan.count({ where: { ...mine, status: "PUBLISH", deadline: { gte: deadlineThreshold() } } }),
    prisma.lowongan.aggregate({ where: mine, _sum: { views: true } }),
    prisma.lamaran.groupBy({ by: ["status"], where: lamaranMine, _count: { _all: true } }),
    prisma.lamaran.findMany({
      where: lamaranMine,
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { lowongan: { select: { judul: true } } },
    }),
    prisma.lowongan.findMany({
      where: mine,
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { lamaran: true } } },
    }),
    prisma.lamaran.findMany({ where: { ...lamaranMine, createdAt: { gte: enamBulanLalu } }, select: { createdAt: true } }),
  ]);

  const jumlah = (s: string) => statusCounts.find((c) => c.status === s)?._count._all ?? 0;
  const totalPelamar = statusCounts.reduce((a, c) => a + c._count._all, 0);
  const baru = jumlah("DIKIRIM");
  const maxFunnel = Math.max(1, ...TAHAP_FUNNEL.map(jumlah));

  const now = new Date();
  const trend: TrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const count = lamaranBulanan.filter((l) => {
      const c = new Date(l.createdAt);
      return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
    }).length;
    trend.push({ bulan: BULAN[d.getMonth()], total: count });
  }

  const firstName = session.name.split(" ")[0];

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="page-title sm:text-[2.25rem]">Halo, {firstName}</h1>
          <p className="page-subtitle">Ringkasan lowongan dan pelamar perusahaanmu.</p>
        </div>
        <Link href="/dashboard/input-lowongan" className="btn-primary">
          <Plus size={16} /> Pasang lowongan
        </Link>
      </div>

      {baru > 0 && (
        <Link
          href="/dashboard/pelamar?status=DIKIRIM"
          className="mb-6 flex items-center justify-between gap-4 rounded-xl2 border border-oranye-200 bg-oranye-50 px-5 py-4 transition-colors hover:border-oranye-300"
        >
          <span className="flex items-center gap-3 text-sm text-tinta">
            <Users size={18} className="text-oranye-600" />
            <span><b>{baru} pelamar baru</b> belum ditinjau.</span>
          </span>
          <span className="text-sm font-semibold text-kobalt-600 underline underline-offset-4">Tinjau sekarang</span>
        </Link>
      )}

      {total === 0 ? (
        <div className="card p-8 sm:p-10">
          <h2 className="text-2xl font-bold">Pasang lowongan pertamamu</h2>
          <p className="mt-2 max-w-xl text-sm text-tinta-500">
            Lowongan langsung tayang setelah disimpan. Pencari kerja bisa melamar langsung, dan semua pelamar masuk ke menu Pelamar.
          </p>
          <ol className="mt-6 grid gap-px overflow-hidden rounded-lg bg-garis sm:grid-cols-4">
            {[
              ["Pasang lowongan", "Isi posisi, syarat, lokasi, dan kontak PIC."],
              ["Terima lamaran", "Pelamar mengirim data diri dan CV lewat Jobora."],
              ["Tinjau & wawancara", "Ubah status pelamar dan kirim jadwal wawancara."],
              ["Putuskan", "Terima atau tolak. Pelamar langsung melihat hasilnya."],
            ].map(([judul, isi], i) => (
              <li key={judul} className="bg-white p-4">
                <span className="text-2xl font-semibold text-oranye-500">{i + 1}</span>
                <p className="mt-2 text-sm font-semibold text-tinta">{judul}</p>
                <p className="mt-1 text-xs text-tinta-500">{isi}</p>
              </li>
            ))}
          </ol>
          <Link href="/dashboard/input-lowongan" className="btn-primary mt-6">
            <Plus size={16} /> Pasang lowongan sekarang
          </Link>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl2 border border-garis bg-garis lg:grid-cols-4">
            <Angka label="Lowongan aktif" value={formatAngka(aktif)} catatan={`dari ${formatAngka(total)} lowongan`} />
            <Angka label="Total pelamar" value={formatAngka(totalPelamar)} />
            <Angka label="Perlu ditinjau" value={formatAngka(baru)} sorot={baru > 0} />
            <Angka label="Lowongan dilihat" value={formatAngka(agg._sum.views ?? 0)} catatan="kali" />
          </dl>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Lamaran masuk per bulan</h2>
              <p className="mt-0.5 text-xs text-tinta-500">6 bulan terakhir</p>
              <div className="mt-3"><LowonganTrendChart data={trend} satuan="lamaran" /></div>
            </div>
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Tahapan pelamar</h2>
              <p className="mt-0.5 text-xs text-tinta-500">Posisi semua pelamar saat ini</p>
              <ul className="mt-5 space-y-3.5">
                {TAHAP_FUNNEL.map((s) => {
                  const n = jumlah(s);
                  return (
                    <li key={s}>
                      <Link href={`/dashboard/pelamar?status=${s}`} className="group block">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-tinta group-hover:text-kobalt-600">{STATUS_LAMARAN[s].labelPerusahaan}</span>
                          <span className="tabular-nums text-tinta-500">{n}</span>
                        </div>
                        <div className="mt-1.5 h-2 rounded-full bg-kertas">
                          <div className={`h-2 rounded-full ${WARNA_FUNNEL[s]}`} style={{ width: `${(n / maxFunnel) * 100}%` }} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-garis px-5 py-4">
                <h2 className="text-lg font-bold">Pelamar terbaru</h2>
                <Link href="/dashboard/pelamar" className="text-sm font-semibold text-kobalt-600 underline underline-offset-4">Semua pelamar</Link>
              </div>
              {pelamarTerbaru.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-tinta-500">Belum ada lamaran masuk.</p>
              ) : (
                <ul className="divide-y divide-garis">
                  {pelamarTerbaru.map((p) => (
                    <li key={p.id}>
                      <Link href={`/dashboard/pelamar/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-kobalt-50/50">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-tinta">{p.nama}</p>
                          <p className="truncate text-xs text-tinta-500">{p.lowongan.judul}, {formatRelatif(p.createdAt)}</p>
                        </div>
                        <StatusLamaranBadge status={p.status} perusahaan />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-garis px-5 py-4">
                <h2 className="text-lg font-bold">Lowongan terbaru</h2>
                <Link href="/dashboard/lowongan-saya" className="text-sm font-semibold text-kobalt-600 underline underline-offset-4">Kelola lowongan</Link>
              </div>
              <ul className="divide-y divide-garis">
                {lowonganTerbaru.map((l) => (
                  <li key={l.id}>
                    <Link href={`/dashboard/lowongan-saya/${l.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-kobalt-50/50">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-tinta">{l.judul}</p>
                        <p className="text-xs text-tinta-500">{l._count.lamaran} pelamar, {l.views} kali dilihat</p>
                      </div>
                      <StatusBadge status={l.status} deadline={l.deadline} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Angka({ label, value, catatan, sorot }: { label: string; value: string; catatan?: string; sorot?: boolean }) {
  return (
    <div className="bg-white p-5 sm:p-6">
      <dt className="text-sm text-tinta-500">{label}</dt>
      <dd className={`mt-1 text-[2.25rem] font-semibold leading-none tabular-nums ${sorot ? "text-oranye-600" : "text-tinta"}`}>{value}</dd>
      {catatan && <dd className="mt-1.5 text-xs text-tinta-500">{catatan}</dd>}
    </div>
  );
}
