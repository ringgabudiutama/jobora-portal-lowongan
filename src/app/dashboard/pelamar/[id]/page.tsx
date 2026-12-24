import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import LamaranAksiPanel from "@/components/LamaranAksiPanel";
import TeksRapi from "@/components/TeksRapi";
import { LamaranStepper, LamaranTimeline, StatusLamaranBadge } from "@/components/LamaranUI";
import { PENDIDIKAN_LABEL } from "@/lib/categories";
import { formatJadwal, formatWaktuLengkap, type StatusLamaran } from "@/lib/lamaran";
import ProfilPelamarView from "@/components/pelamar/ProfilPelamarView";
import { kePublik } from "@/lib/berkas";
import { ArrowLeft, CalendarClock, Download, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail pelamar" };

export default async function DetailPelamarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;

  const l = await prisma.lamaran.findUnique({
    where: { id },
    include: {
      lowongan: { select: { id: true, judul: true, namaPerusahaan: true, marketerId: true } },
      riwayat: { orderBy: { createdAt: "desc" } },
      pelamar: {
        select: {
          name: true, email: true, whatsapp: true, profilPelamar: true,
          pendidikan: { orderBy: { urutan: "asc" } },
          pengalamanKerja: { orderBy: { urutan: "asc" } },
          berkas: { where: { aktif: true }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
  if (!l || l.lowongan.marketerId !== session.userId) notFound();

  const status = l.status as StatusLamaran;
  const isPdf = /\.pdf(\?|$)/i.test(l.cvUrl) || l.cvUrl.startsWith("/api/berkas/");

  return (
    <div>
      <Link href={`/dashboard/pelamar?lowongan=${l.lowongan.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-tinta-500 hover:text-tinta">
        <ArrowLeft size={15} /> Pelamar {l.lowongan.judul}
      </Link>

      <div className="card mb-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="page-title">{l.nama}</h1>
            <p className="page-subtitle">
              Melamar <Link href={`/dashboard/lowongan-saya/${l.lowongan.id}`} className="font-semibold text-kobalt-600 hover:underline">{l.lowongan.judul}</Link>{" "}
              pada {formatWaktuLengkap(l.createdAt)}
            </p>
          </div>
          <StatusLamaranBadge status={status} perusahaan />
        </div>
        <div className="mt-5 max-w-2xl"><LamaranStepper status={status} /></div>
        {status === "WAWANCARA" && l.jadwalWawancara && (
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1.5 rounded-lg bg-violet-50 px-4 py-3 text-sm text-violet-900">
            <span className="flex items-center gap-1.5"><CalendarClock size={15} /> {formatJadwal(l.jadwalWawancara)}</span>
            {l.lokasiWawancara && <span className="flex items-center gap-1.5"><MapPin size={15} /> {l.lokasiWawancara}</span>}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {l.pelamar.profilPelamar ? (
            <ProfilPelamarView
              d={{ ...l.pelamar, name: l.nama, email: l.email, whatsapp: l.whatsapp }}
              berkas={l.pelamar.berkas.filter((b) => b.jenis !== "CV").map(kePublik)}
              judulDokumen="Dokumen pendukung"
            />
          ) : (
            <section className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Data pelamar</h2>
              <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                <Row k="Nama" v={l.nama} />
                <Row k="Domisili" v={l.domisili} />
                <Row k="Pendidikan" v={PENDIDIKAN_LABEL[l.pendidikanTerakhir]} />
                <Row k="WhatsApp" v={l.whatsapp} />
                <Row k="Email" v={l.email} />
              </dl>
            </section>
          )}

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Surat lamaran</h2>
            <div className="mt-3">
              {l.suratLamaran ? <TeksRapi teks={l.suratLamaran} /> : <p className="text-sm text-tinta-500">Pelamar tidak menyertakan surat lamaran.</p>}
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <h2 className="text-lg font-bold">CV yang dikirim</h2>
              <a href={l.cvUrl} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">
                <Download size={14} /> Buka / unduh
              </a>
            </div>
            {isPdf && <iframe src={l.cvUrl} title={`CV ${l.nama}`} className="h-[640px] w-full border-t border-garis bg-kertas" />}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">Riwayat</h2>
            <div className="mt-5"><LamaranTimeline riwayat={l.riwayat} perusahaan /></div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <LamaranAksiPanel
            id={l.id}
            status={status}
            nama={l.nama}
            email={l.email}
            whatsapp={l.whatsapp}
            judul={l.lowongan.judul}
            perusahaan={l.lowongan.namaPerusahaan}
            catatanInternal={l.catatanInternal ?? ""}
            jadwalWawancara={l.jadwalWawancara ? l.jadwalWawancara.toISOString() : null}
            lokasiWawancara={l.lokasiWawancara ?? ""}
          />
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-tinta-500">{k}</dt>
      <dd className="min-w-0 break-words font-medium text-tinta">{v}</dd>
    </div>
  );
}
