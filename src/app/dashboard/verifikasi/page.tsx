import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import VerifikasiWizard, { type DataAwalPerusahaan } from "@/components/perusahaan/VerifikasiWizard";
import RingkasanPerusahaan from "@/components/perusahaan/RingkasanPerusahaan";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { formatWaktuLengkap } from "@/lib/lamaran";
import { kePublik } from "@/lib/berkas";
import type { JenisBerkas } from "@/lib/berkas-meta";
import { BadgeCheck, Check, Clock, Pencil } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Data & verifikasi perusahaan" };

export default async function VerifikasiPage({ searchParams }: { searchParams: Promise<{ ubah?: string }> }) {
  const session = await getSession();
  if (!session) return null;
  const { ubah } = await searchParams;
  const u = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { berkas: { where: { aktif: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!u) return null;

  const s = u.statusVerifikasi;
  const berkas = u.berkas.map(kePublik);
  const alur = [
    { label: "Buat akun", selesai: true },
    { label: "Lengkapi data & dokumen", selesai: s === "MENUNGGU" || s === "DISETUJUI", aktif: s === "BELUM_DIAJUKAN" || s === "DITOLAK" },
    { label: "Ditinjau admin", selesai: s === "DISETUJUI", aktif: s === "MENUNGGU" },
    { label: "Terverifikasi", selesai: s === "DISETUJUI" },
  ];

  const awal: DataAwalPerusahaan = {
    companyName: u.companyName ?? "",
    bentukUsaha: u.bentukUsaha ?? "",
    bidangUsaha: u.bidangUsaha ?? "",
    kbli: u.kbli ?? "",
    tahunBerdiri: u.tahunBerdiri ? String(u.tahunBerdiri) : "",
    jumlahKaryawan: u.jumlahKaryawan ?? "",
    deskripsiPerusahaan: u.deskripsiPerusahaan ?? "",
    websitePerusahaan: u.websitePerusahaan ?? "",
    logoUrl: u.logoUrl ?? "",
    provinsiPerusahaan: u.provinsiPerusahaan ?? "",
    kotaPerusahaan: u.kotaPerusahaan ?? "",
    kecamatanPerusahaan: u.kecamatanPerusahaan ?? "",
    kodePosPerusahaan: u.kodePosPerusahaan ?? "",
    alamatPerusahaan: u.alamatPerusahaan ?? "",
    teleponKantor: u.teleponKantor ?? "",
    emailPerusahaan: u.emailPerusahaan ?? "",
    nib: u.nib ?? "",
    npwpPerusahaan: u.npwpPerusahaan ?? "",
    noAktaPendirian: u.noAktaPendirian ?? "",
    tanggalAktaPendirian: u.tanggalAktaPendirian ? u.tanggalAktaPendirian.toISOString().slice(0, 10) : "",
    notarisAkta: u.notarisAkta ?? "",
    noSkKemenkumham: u.noSkKemenkumham ?? "",
    name: u.name,
    jabatan: u.jabatan ?? "",
    nikPenanggungJawab: u.nikPenanggungJawab ?? "",
    email: u.email,
  };

  const tampilWizard = s === "BELUM_DIAJUKAN" || s === "DITOLAK" || (s === "DISETUJUI" && ubah === "1");

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title sm:text-[2.25rem]">{tampilWizard && s !== "DISETUJUI" ? "Lengkapi data perusahaan" : "Data & verifikasi perusahaan"}</h1>
          <p className="page-subtitle">Hanya perusahaan yang datanya lengkap dan terverifikasi admin yang bisa memasang lowongan.</p>
        </div>
        <span className={LABEL_VERIFIKASI[s].badge}>{LABEL_VERIFIKASI[s].label}</span>
      </div>

      <ol className="card mb-6 grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
        {alur.map((l, i) => (
          <li key={l.label} className="flex items-center gap-3">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                l.selesai ? "bg-emerald-600 text-white" : l.aktif ? "bg-kobalt-600 text-white" : "bg-kertas-dark text-tinta-500"
              }`}
            >
              {l.selesai ? <Check size={16} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`text-sm font-semibold ${l.selesai || l.aktif ? "text-tinta" : "text-tinta-400"}`}>{l.label}</span>
          </li>
        ))}
      </ol>

      {tampilWizard ? (
        <VerifikasiWizard
          awal={awal}
          berkasAwal={berkas}
          status={s as "BELUM_DIAJUKAN" | "DITOLAK" | "DISETUJUI"}
          bermasalah={u.berkasBermasalah as JenisBerkas[]}
          catatan={u.catatanVerifikasi}
        />
      ) : (
        <div className="space-y-6">
          <section className="card flex flex-wrap items-center gap-5 p-5 sm:p-6">
            {s === "DISETUJUI" ? (
              <BadgeCheck size={40} className="shrink-0 text-emerald-600" />
            ) : (
              <Clock size={40} className="shrink-0 text-sky-600" />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold">{s === "DISETUJUI" ? "Perusahaanmu sudah terverifikasi" : "Sedang ditinjau admin"}</h2>
              <p className="mt-1 text-sm text-tinta-500">
                {s === "DISETUJUI"
                  ? `Disetujui ${u.diverifikasiPada ? formatWaktuLengkap(u.diverifikasiPada) : ""}. Lowonganmu tampil dengan tanda terverifikasi.`
                  : `Diajukan ${u.diajukanPada ? formatWaktuLengkap(u.diajukanPada) : ""}. Biasanya selesai dalam 1×24 jam kerja. Keputusan dikirim lewat notifikasi dan email. Data terkunci selama ditinjau.`}
              </p>
              {s === "DISETUJUI" && u.catatanVerifikasi && <p className="mt-1 text-sm text-tinta-700">Catatan admin: {u.catatanVerifikasi}</p>}
            </div>
            {s === "DISETUJUI" && (
              <div className="flex flex-wrap gap-2">
                <Link href="/dashboard/verifikasi?ubah=1" className="btn-outline"><Pencil size={16} /> Ubah profil</Link>
                <Link href="/dashboard/input-lowongan" className="btn-primary">Pasang lowongan</Link>
              </div>
            )}
          </section>
          <RingkasanPerusahaan u={u} berkas={berkas} />
        </div>
      )}
    </div>
  );
}
