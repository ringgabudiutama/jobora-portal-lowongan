import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BatalLamaranButton from "@/components/BatalLamaranButton";
import { LamaranStepper, LamaranTimeline, StatusLamaranBadge } from "@/components/LamaranUI";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { PENDIDIKAN_LABEL } from "@/lib/categories";
import { initials, waLink } from "@/lib/utils";
import { BISA_DIBATALKAN, STATUS_LAMARAN, formatJadwal, formatWaktuLengkap, type StatusLamaran } from "@/lib/lamaran";
import { CalendarClock, CheckCircle2, ChevronLeft, FileText, MapPin, MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Status lamaran" };

export default async function DetailLamaranPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ baru?: string }>;
}) {
  const { id } = await params;
  const { baru } = await searchParams;
  const session = await getSession();
  if (!session) return null;

  const l = await prisma.lamaran.findUnique({
    where: { id },
    include: {
      lowongan: { select: { id: true, judul: true, namaPerusahaan: true, namaPIC: true, whatsappPIC: true } },
      riwayat: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!l || l.pelamarId !== session.userId) notFound();

  const status = l.status as StatusLamaran;
  const meta = STATUS_LAMARAN[status];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-page max-w-4xl py-8">
        <Link href="/lamaran" className="inline-flex items-center gap-1 text-sm font-semibold text-tinta-500 hover:text-tinta">
          <ChevronLeft size={16} /> Semua lamaran
        </Link>

        {baru && (
          <div className="mt-4 flex items-start gap-3 rounded-xl2 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>
              <b>Lamaran berhasil dikirim.</b> Perusahaan akan meninjau lamaranmu. Status terbaru selalu muncul di halaman ini.
            </p>
          </div>
        )}

        <div className="card mt-4 p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-kobalt-50 text-base font-bold text-kobalt-700">
              {initials(l.lowongan.namaPerusahaan)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-extrabold leading-tight">{l.lowongan.judul}</h1>
                  <p className="text-tinta-700">{l.lowongan.namaPerusahaan}</p>
                </div>
                <StatusLamaranBadge status={status} />
              </div>
            </div>
          </div>
          <div className="mt-6"><LamaranStepper status={status} /></div>
          <p className="mt-5 text-[15px] text-tinta-700">{meta.pesanPelamar}</p>

          {status === "WAWANCARA" && l.jadwalWawancara && (
            <div className="mt-5 rounded-lg border border-violet-200 bg-violet-50 p-4">
              <p className="font-semibold text-violet-900">Jadwal wawancara</p>
              <p className="mt-2 flex items-start gap-2 text-sm text-violet-900">
                <CalendarClock size={16} className="mt-0.5 shrink-0" /> {formatJadwal(l.jadwalWawancara)}
              </p>
              {l.lokasiWawancara && (
                <p className="mt-1.5 flex items-start gap-2 text-sm text-violet-900">
                  <MapPin size={16} className="mt-0.5 shrink-0" />
                  {/^https?:\/\//.test(l.lokasiWawancara) ? (
                    <a href={l.lokasiWawancara} target="_blank" rel="noopener noreferrer" className="break-all font-semibold underline">{l.lokasiWawancara}</a>
                  ) : (
                    l.lokasiWawancara
                  )}
                </p>
              )}
            </div>
          )}

          {l.pesanUntukPelamar && (
            <div className="mt-5 rounded-lg bg-kertas p-4">
              <p className="text-sm font-semibold text-tinta">Pesan dari {l.lowongan.namaPerusahaan}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-tinta-700">{l.pesanUntukPelamar}</p>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_18rem]">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Riwayat lamaran</h2>
            <div className="mt-5"><LamaranTimeline riwayat={l.riwayat} /></div>
          </section>

          <aside className="space-y-4">
            <div className="card p-5 text-sm">
              <h2 className="text-base font-bold">Data yang kamu kirim</h2>
              <dl className="mt-3 space-y-2">
                <Row k="Nama" v={l.nama} />
                <Row k="Email" v={l.email} />
                <Row k="WhatsApp" v={l.whatsapp} />
                <Row k="Pendidikan" v={PENDIDIKAN_LABEL[l.pendidikanTerakhir]} />
                <Row k="Domisili" v={l.domisili} />
                <Row k="Dikirim" v={formatWaktuLengkap(l.createdAt)} />
              </dl>
              <a href={l.cvUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4 w-full">
                <FileText size={16} /> Lihat CV
              </a>
            </div>

            <div className="card space-y-2 p-5">
              <Link href={`/loker/${l.lowongan.id}`} className="btn-outline w-full">Lihat lowongan</Link>
              {!meta.final && (
                <a
                  href={waLink(l.lowongan.whatsappPIC, `Halo ${l.lowongan.namaPIC}, saya ${l.nama} yang melamar posisi ${l.lowongan.judul} lewat Jobora.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost w-full"
                >
                  <MessageCircle size={16} /> Tanya HRD via WhatsApp
                </a>
              )}
              {BISA_DIBATALKAN.includes(status) && <BatalLamaranButton id={l.id} judul={l.lowongan.judul} />}
            </div>
          </aside>
        </div>
      </div>
      <Footer />
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="shrink-0 text-tinta-500">{k}</dt>
      <dd className="truncate text-right font-medium text-tinta">{v}</dd>
    </div>
  );
}
