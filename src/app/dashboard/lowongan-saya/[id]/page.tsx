/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import EvidenceUploader from "@/components/EvidenceUploader";
import DeleteLowonganButton from "@/components/DeleteLowonganButton";
import StatusToggleButton from "@/components/StatusToggleButton";
import ShareLowonganButton from "@/components/ShareLowonganButton";
import StatusBadge from "@/components/StatusBadge";
import { formatTanggal, formatWaktu, formatRelatif, formatGaji, isExpired, normalizeUrl } from "@/lib/utils";
import { TIPE_PEKERJAAN_LABEL, PENGALAMAN_LABEL, PENDIDIKAN_LABEL, normalizeKategori } from "@/lib/categories";
import { Eye, Bookmark, ArrowLeft, Paperclip, Pencil, ExternalLink, FileImage, Users } from "lucide-react";
import { STATUS_LAMARAN, type StatusLamaran } from "@/lib/lamaran";

export const dynamic = "force-dynamic";
export const metadata = { title: "Detail Lowongan" };

export default async function LowonganDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { id } = await params;
  const { edit } = await searchParams;
  if (edit === "1") redirect(`/dashboard/lowongan-saya/${id}/edit`);

  const session = await getSession();
  if (!session) return null;

  const l = await prisma.lowongan.findUnique({
    where: { id },
    include: { evidence: { orderBy: { createdAt: "desc" } }, _count: { select: { savedBy: true, lamaran: true } } },
  });
  if (!l || l.marketerId !== session.userId) notFound();

  const expired = isExpired(l.deadline);
  const grup = await prisma.lamaran.groupBy({ by: ["status"], where: { lowonganId: l.id }, _count: { _all: true } });
  const pelamarPerStatus = (["DIKIRIM", "DITINJAU", "WAWANCARA", "DITERIMA", "DITOLAK"] as StatusLamaran[]).map(
    (s) => [s, grup.find((g) => g.status === s)?._count._all ?? 0] as const
  );
  const sumber = normalizeUrl(l.linkSumber);

  return (
    <div>
      <Link href="/dashboard/lowongan-saya" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-600">
        <ArrowLeft size={15} /> Kembali ke Lowongan Saya
      </Link>

      <div className="card mb-6 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={l.status} deadline={l.deadline} />
              <span className="text-xs text-ink-500">Diposting {formatRelatif(l.createdAt)}</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-navy-900">{l.judul}</h1>
            <p className="mt-1 text-sm text-ink-500">{l.namaPerusahaan}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/loker/${l.id}`} target="_blank" className="btn-outline">
              <ExternalLink size={16} /> Lihat halaman publik
            </Link>
            <Link href={`/dashboard/lowongan-saya/${l.id}/edit`} className="btn-primary">
              <Pencil size={16} /> Edit
            </Link>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-1 border-t border-ink-100 pt-4">
          <StatusToggleButton id={l.id} status={l.status} expired={expired} />
          <ShareLowonganButton id={l.id} />
          <DeleteLowonganButton id={l.id} judul={l.judul} redirectTo="/dashboard/lowongan-saya" />
        </div>
        {l.alasanDitutupAdmin && (
          <p className="mt-3 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            <b>Ditutup admin.</b> Alasan: {l.alasanDitutupAdmin}. Lowongan ini hanya bisa dibuka kembali oleh admin; hubungi halo@jobora.id.
          </p>
        )}
        {l.status === "PUBLISH" && expired && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
            Batas pendaftaran sudah lewat sehingga lowongan tidak tampil di pencarian.{" "}
            <Link href={`/dashboard/lowongan-saya/${l.id}/edit`} className="font-semibold underline">Perpanjang deadline</Link>{" "}
            untuk menayangkannya lagi.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="text-base font-bold text-navy-900">Deskripsi pekerjaan</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">{l.deskripsi}</p>
          </div>
          <div className="card p-6">
            <h2 className="text-base font-bold text-navy-900">Persyaratan</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">{l.persyaratan}</p>
          </div>
          {l.fotoUrl && (
            <div className="card overflow-hidden">
              <h2 className="px-6 pt-6 text-base font-bold text-navy-900">Pamflet</h2>
              <div className="mt-4 bg-ink-50">
                <img src={l.fotoUrl} alt={`Pamflet ${l.judul}`} className="mx-auto max-h-[560px] w-auto object-contain" />
              </div>
            </div>
          )}

          <div className="card p-6">
            <div className="mb-1 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-navy-900">Evidence</h2>
                <p className="text-sm text-ink-500">Bukti penyebaran lowongan (screenshot posting, dll). Hanya terlihat olehmu.</p>
              </div>
              <EvidenceUploader lowonganId={l.id} />
            </div>
            {l.evidence.length === 0 ? (
              <p className="mt-4 rounded-lg bg-ink-50 px-4 py-6 text-center text-sm text-ink-500">Belum ada evidence yang diunggah.</p>
            ) : (
              <ul className="mt-4 divide-y divide-ink-100 rounded-lg border border-ink-200/70">
                {l.evidence.map((ev, i) => (
                  <li key={ev.id}>
                    <a href={ev.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-ink-50">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                        {/\.(png|jpe?g|webp|gif)(\?|$)/i.test(ev.fileUrl) ? <FileImage size={15} /> : <Paperclip size={15} />}
                      </span>
                      <span className="flex-1 font-medium text-ink-800">Evidence #{l.evidence.length - i}</span>
                      <span className="text-xs text-ink-500">{formatWaktu(ev.createdAt)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Pelamar</h3>
              <span className="text-2xl font-semibold text-tinta">{l._count.lamaran}</span>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm">
              {pelamarPerStatus.map(([s, n]) => (
                <li key={s} className="flex justify-between">
                  <span className="text-tinta-500">{STATUS_LAMARAN[s].labelPerusahaan}</span>
                  <span className="font-medium tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
            <Link href={`/dashboard/pelamar?lowongan=${l.id}`} className="btn-primary mt-4 w-full">
              <Users size={16} /> Kelola pelamar
            </Link>
          </div>

          <div className="card grid grid-cols-2 divide-x divide-garis p-5 text-center">
            <div>
              <p className="flex items-center justify-center gap-1.5 font-display text-2xl font-semibold text-navy-900"><Eye size={18} className="text-ink-400" /> {l.views}</p>
              <p className="mt-1 text-xs text-ink-500">Kali dilihat</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1.5 font-display text-2xl font-semibold text-navy-900"><Bookmark size={18} className="text-ink-400" /> {l._count.savedBy}</p>
              <p className="mt-1 text-xs text-ink-500">Disimpan pelamar</p>
            </div>
          </div>

          <div className="card p-6 text-sm">
            <h3 className="font-bold text-navy-900">Ringkasan</h3>
            <dl className="mt-3 space-y-2.5">
              <Row label="Batas daftar" value={formatTanggal(l.deadline)} />
              <Row label="Gaji" value={formatGaji(l.gaji) ?? "Tidak dicantumkan"} />
              <Row label="Tipe" value={TIPE_PEKERJAAN_LABEL[l.tipePekerjaan]} />
              <Row label="Pengalaman" value={PENGALAMAN_LABEL[l.pengalaman]} />
              <Row label="Pendidikan" value={PENDIDIKAN_LABEL[l.pendidikanMinimal]} />
              <Row label="Kategori" value={normalizeKategori(l.kategori)} />
              <Row label="Lokasi" value={`${l.kabupatenKota ? l.kabupatenKota + ", " : ""}${l.provinsi}`} />
              <Row label="PIC" value={l.namaPIC} />
              <Row label="WhatsApp PIC" value={l.whatsappPIC} />
            </dl>
            {sumber && (
              <a href={sumber} target="_blank" rel="noopener noreferrer" className="mt-4 flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline">
                <ExternalLink size={14} /> Buka link sumber
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="text-right font-medium text-ink-900">{value}</dd>
    </div>
  );
}
