import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LamaranForm from "@/components/LamaranForm";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { TIPE_PEKERJAAN_LABEL } from "@/lib/categories";
import { formatTanggal, statusLowongan } from "@/lib/utils";
import LogoBox from "@/components/LogoBox";
import ProfilPelamarView from "@/components/pelamar/ProfilPelamarView";
import { ambilProfilPelamar } from "@/lib/profil-server";
import { kePublik } from "@/lib/berkas";
import { META_BERKAS } from "@/lib/berkas-meta";
import { CheckCircle2, ChevronLeft, Circle, Pencil, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kirim lamaran" };

export default async function LamarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(`/auth/login?redirect=${encodeURIComponent(`/loker/${id}/lamar`)}`);
  if (session.role !== "PENCARI_KERJA") redirect(`/loker/${id}`);

  const lowongan = await prisma.lowongan.findUnique({ where: { id }, include: { marketer: { select: { logoUrl: true } } } });
  if (!lowongan) notFound();

  const sudah = await prisma.lamaran.findUnique({
    where: { lowonganId_pelamarId: { lowonganId: id, pelamarId: session.userId } },
    select: { id: true },
  });
  if (sudah) redirect(`/lamaran/${sudah.id}`);

  const terbuka = statusLowongan(lowongan) === "AKTIF";

  const pr = await ambilProfilPelamar(session.userId);
  if (!pr) redirect("/auth/login");
  const berkas = pr.user.berkas.map(kePublik);
  const lamarUrl = `/loker/${id}/lamar`;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-page max-w-4xl py-8">
        <Link href={`/loker/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-tinta-500 hover:text-tinta">
          <ChevronLeft size={16} /> Kembali ke detail lowongan
        </Link>

        <div className="mt-4 flex items-center gap-4 rounded-xl2 border border-garis bg-white p-4 sm:p-5">
          <LogoBox nama={lowongan.namaPerusahaan} logoUrl={lowongan.marketer.logoUrl} className="h-12 w-12" />
          <div className="min-w-0">
            <p className="text-sm text-tinta-500">Kamu melamar sebagai</p>
            <p className="truncate text-lg font-semibold text-tinta">{lowongan.judul}</p>
            <p className="truncate text-sm text-tinta-700">
              {lowongan.namaPerusahaan}, {TIPE_PEKERJAAN_LABEL[lowongan.tipePekerjaan]}. Batas daftar {formatTanggal(lowongan.deadline)}.
            </p>
          </div>
        </div>

        <h1 className="page-title mt-8">Kirim lamaran</h1>
        <p className="page-subtitle">Data diri, pendidikan, pengalaman, CV, dan dokumen diambil dari profilmu. Setelah terkirim, pantau statusnya di Lamaran saya.</p>

        <div className="mt-6">
          {terbuka && !pr.siapMelamar ? (
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-bold">Lengkapi profilmu dulu</h2>
              <p className="mt-1 text-sm text-tinta-500">
                Perusahaan membutuhkan data dan dokumen berikut. Profil {pr.persen}% lengkap; setelah selesai kamu langsung kembali ke halaman ini.
              </p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-garis"><div className="h-full rounded-full bg-kobalt-600" style={{ width: `${pr.persen}%` }} /></div>
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {pr.item.filter((i) => i.wajib).map((i) => (
                  <li key={i.label} className="flex items-start gap-2 text-sm">
                    {i.selesai ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={17} className="mt-0.5 shrink-0 text-red-500" />}
                    <span className={i.selesai ? "text-tinta-700" : "font-semibold text-red-700"}>
                      {i.bagian === "dokumen" ? META_BERKAS[i.label as keyof typeof META_BERKAS].label : i.label}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href={`/profil?redirect=${encodeURIComponent(lamarUrl)}`} className="btn-primary mt-6 h-11 px-5">Lengkapi profil sekarang</Link>
            </div>
          ) : terbuka ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <span className="flex items-center gap-2 font-semibold"><CheckCircle2 size={17} /> Profil lengkap. Berikut data yang akan diterima perusahaan.</span>
                <Link href={`/profil?redirect=${encodeURIComponent(lamarUrl)}`} className="inline-flex items-center gap-1.5 font-bold text-emerald-800 underline"><Pencil size={14} /> Ubah profil</Link>
              </div>
              <ProfilPelamarView d={pr.user} berkas={berkas} judulDokumen="Dokumen yang ikut terkirim" />
              <LamaranForm lowonganId={lowongan.id} perusahaan={lowongan.namaPerusahaan} />
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl2 border border-oranye-200 bg-oranye-50 p-5 text-sm text-oranye-600">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <p>
                Lowongan ini sudah tidak menerima lamaran.{" "}
                <Link href="/loker" className="font-bold underline">Cari lowongan lain</Link>
              </p>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
