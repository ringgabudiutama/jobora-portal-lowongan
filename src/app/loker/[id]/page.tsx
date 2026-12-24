/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SaveButton from "@/components/SaveButton";
import ShareLowonganButton from "@/components/ShareLowonganButton";
import LogoBox from "@/components/LogoBox";
import StatusBadge from "@/components/StatusBadge";
import LaporkanButton from "@/components/LaporkanButton";
import { StatusLamaranBadge } from "@/components/LamaranUI";
import TeksRapi from "@/components/TeksRapi";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { TIPE_PEKERJAAN_LABEL, PENGALAMAN_LABEL, PENDIDIKAN_LABEL, normalizeKategori } from "@/lib/categories";
import {
  formatTanggal, formatRelatif, formatGaji, waLink, normalizeUrl, displayUrl, instagramUrl,
  statusLowongan, sisaHari,
} from "@/lib/utils";
import { Globe, Instagram, Mail, MessageCircle, ChevronLeft, ExternalLink, ShieldAlert, Send, BadgeCheck } from "lucide-react";

export const dynamic = "force-dynamic";

async function getLowongan(id: string) {
  return prisma.lowongan.findUnique({
    where: { id },
    include: {
      marketer: {
        select: {
          statusVerifikasi: true, logoUrl: true, deskripsiPerusahaan: true, bentukUsaha: true, jumlahKaryawan: true,
          tahunBerdiri: true, bidangUsaha: true, kotaPerusahaan: true, provinsiPerusahaan: true,
        },
      },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const l = await getLowongan(id).catch(() => null);
  if (!l) return { title: "Loker tidak ditemukan" };
  return { title: `${l.judul} di ${l.namaPerusahaan}`, description: l.deskripsi.slice(0, 155) };
}

export default async function LokerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lowongan = await getLowongan(id);
  if (!lowongan) notFound();

  const session = await getSession();
  const isOwner = session?.userId === lowongan.marketerId;

  // Hitung kunjungan, kecuali pemilik lowongan sendiri yang membuka
  if (!isOwner) {
    await prisma.lowongan.update({ where: { id }, data: { views: { increment: 1 } } }).catch(() => {});
  }

  let initialSaved = false;
  let lamaranSaya: { id: string; status: string } | null = null;
  if (session?.role === "PENCARI_KERJA") {
    const [saved, lamaran] = await Promise.all([
      prisma.savedJob.findUnique({ where: { userId_lowonganId: { userId: session.userId, lowonganId: id } } }),
      prisma.lamaran.findUnique({
        where: { lowonganId_pelamarId: { lowonganId: id, pelamarId: session.userId } },
        select: { id: true, status: true },
      }),
    ]);
    initialSaved = !!saved;
    lamaranSaya = lamaran;
  }

  const terverifikasi = lowongan.marketer.statusVerifikasi === "DISETUJUI";
  const status = statusLowongan(lowongan);
  const terbuka = status === "AKTIF" && terverifikasi;
  const sisa = sisaHari(lowongan.deadline);
  const gaji = formatGaji(lowongan.gaji);
  const kategori = normalizeKategori(lowongan.kategori);
  const website = normalizeUrl(lowongan.websitePerusahaan);
  const instagram = instagramUrl(lowongan.instagramPerusahaan);
  const sumber = normalizeUrl(lowongan.linkSumber);
  const lokasi = lowongan.kabupatenKota ? `${lowongan.kabupatenKota}, ${lowongan.provinsi}` : lowongan.provinsi;
  const pesanWa = `Halo ${lowongan.namaPIC}, saya ingin bertanya tentang lowongan ${lowongan.judul} di ${lowongan.namaPerusahaan} yang saya lihat di Jobora.`;

  const fakta: [string, string][] = [
    ["Lokasi", lokasi],
    ["Tipe", TIPE_PEKERJAAN_LABEL[lowongan.tipePekerjaan]],
    ["Pengalaman", PENGALAMAN_LABEL[lowongan.pengalaman]],
    ["Pendidikan", PENDIDIKAN_LABEL[lowongan.pendidikanMinimal]],
    ["Bidang", lowongan.subkategori ? `${kategori}, ${lowongan.subkategori}` : kategori],
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <div className="papan">
        <div className="container-page pb-28 pt-6">
          <Link href="/loker" className="inline-flex items-center gap-1 text-sm font-semibold text-kobalt-100 hover:text-white">
            <ChevronLeft size={16} /> Semua loker
          </Link>
        </div>
      </div>

      <div className="container-page -mt-24 grid gap-6 pb-14 lg:grid-cols-[1fr_20rem] lg:items-start">
        {/* Pamflet utama */}
        <article className="rounded-xl2 border border-garis bg-white px-5 pb-8 pt-8 shadow-kertas sm:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-bold text-oranye-600">Lowongan kerja</p>
            <StatusBadge status={lowongan.status} deadline={lowongan.deadline} />
          </div>
          <div className="mt-3 flex items-start gap-4">
          <LogoBox nama={lowongan.namaPerusahaan} logoUrl={lowongan.marketer.logoUrl} className="hidden h-16 w-16 sm:flex" teks="text-lg" />
          <div className="min-w-0">
          <h1 className="text-[2.1rem] font-extrabold leading-[1.05] sm:text-[2.75rem]">{lowongan.judul}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-lg font-semibold text-kobalt-700">
            {lowongan.namaPerusahaan}
            {terverifikasi && (
              <span className="badge-success" title="Legalitas perusahaan sudah diperiksa admin Jobora">
                <BadgeCheck size={13} /> Perusahaan terverifikasi
              </span>
            )}
          </p>
          </div>
          </div>

          <p className="mt-5 font-display text-2xl font-semibold">
            {gaji ? <span className="stabilo">{gaji}</span> : <span className="text-lg font-semibold text-tinta-400">Gaji tidak dicantumkan</span>}
          </p>

          <dl className="mt-6 grid gap-x-8 gap-y-3 border-y-2 border-dashed border-garis py-5 text-sm sm:grid-cols-2">
            {fakta.map(([k, v]) => (
              <div key={k} className="flex gap-3">
                <dt className="w-24 shrink-0 text-tinta-500">{k}</dt>
                <dd className="font-semibold text-tinta">{v}</dd>
              </div>
            ))}
          </dl>

          {!terbuka && (
            <div className="mt-6 flex items-start gap-3 rounded-lg bg-oranye-50 p-4 text-sm text-oranye-600">
              <ShieldAlert size={18} className="mt-0.5 shrink-0" />
              <p>
                Loker ini{" "}
                {lowongan.alasanDitutupAdmin
                  ? "ditutup oleh admin Jobora setelah peninjauan"
                  : !terverifikasi
                    ? "sedang tidak tersedia karena verifikasi perusahaan belum selesai"
                    : status === "DITUTUP"
                      ? "sudah ditutup perusahaan"
                      : "sudah lewat batas pendaftaran"}
                .{" "}
                <Link href="/loker" className="font-bold underline">Lihat loker lain yang masih buka</Link>
              </p>
            </div>
          )}

          <section className="mt-8">
            <h2 className="text-2xl font-bold">Tugas dan tanggung jawab</h2>
            <div className="mt-3"><TeksRapi teks={lowongan.deskripsi} /></div>
          </section>

          <section className="mt-8">
            <h2 className="text-2xl font-bold">Persyaratan</h2>
            <div className="mt-3"><TeksRapi teks={lowongan.persyaratan} /></div>
          </section>

          {lowongan.fotoUrl && (
            <section className="mt-8">
              <h2 className="text-2xl font-bold">Pamflet asli</h2>
              <a href={lowongan.fotoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 block overflow-hidden rounded-md border border-garis bg-kertas">
                <img src={lowongan.fotoUrl} alt={`Pamflet lowongan ${lowongan.judul}`} className="mx-auto max-h-[640px] w-auto object-contain" />
              </a>
            </section>
          )}

          <section className="mt-8">
            <h2 className="text-2xl font-bold">Tentang {lowongan.namaPerusahaan}</h2>
            {lowongan.marketer.deskripsiPerusahaan && (
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-tinta-700">{lowongan.marketer.deskripsiPerusahaan}</p>
            )}
            {(lowongan.marketer.bentukUsaha || lowongan.marketer.jumlahKaryawan || lowongan.marketer.tahunBerdiri) && (
              <dl className="mt-4 grid gap-3 rounded-xl border border-garis bg-kertas p-4 text-sm sm:grid-cols-3">
                {lowongan.marketer.bidangUsaha && <div><dt className="text-tinta-500">Bidang</dt><dd className="font-semibold">{lowongan.marketer.bidangUsaha}</dd></div>}
                {lowongan.marketer.jumlahKaryawan && <div><dt className="text-tinta-500">Karyawan</dt><dd className="font-semibold">{lowongan.marketer.jumlahKaryawan} orang</dd></div>}
                {lowongan.marketer.tahunBerdiri && <div><dt className="text-tinta-500">Berdiri</dt><dd className="font-semibold">{lowongan.marketer.tahunBerdiri}</dd></div>}
              </dl>
            )}
            {website || instagram || lowongan.emailPerusahaan || sumber ? (
              <ul className="mt-3 space-y-2 text-[15px]">
                {website && <KontakLink href={website} icon={<Globe size={16} />} label={displayUrl(website)} />}
                {instagram && <KontakLink href={instagram} icon={<Instagram size={16} />} label={lowongan.instagramPerusahaan!} />}
                {lowongan.emailPerusahaan && <KontakLink href={`mailto:${lowongan.emailPerusahaan}`} icon={<Mail size={16} />} label={lowongan.emailPerusahaan} />}
                {sumber && <KontakLink href={sumber} icon={<ExternalLink size={16} />} label="Postingan sumber loker" />}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-tinta-500">Perusahaan belum menambahkan website atau media sosial.</p>
            )}
          </section>

          <p className="mt-8 text-xs text-tinta-400">Dipasang {formatRelatif(lowongan.createdAt)}</p>
        </article>

        {/* Panel aksi */}
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <p className="text-sm text-tinta-500">Batas pendaftaran</p>
            <p className="font-display text-2xl font-semibold">{formatTanggal(lowongan.deadline)}</p>
            {terbuka && sisa <= 7 && (
              <p className="text-sm font-semibold text-oranye-600">{sisa <= 1 ? "Hari ini terakhir" : `${sisa} hari lagi`}</p>
            )}

            <div className="mt-5 space-y-2">
              {lamaranSaya ? (
                <div className="rounded-lg bg-kobalt-50 p-3 text-sm">
                  <p className="flex items-center justify-between gap-2 font-semibold text-tinta">
                    Kamu sudah melamar <StatusLamaranBadge status={lamaranSaya.status} />
                  </p>
                  <Link href={`/lamaran/${lamaranSaya.id}`} className="btn-primary mt-3 w-full">Lihat status lamaran</Link>
                </div>
              ) : terbuka && session?.role !== "MARKETER" && session?.role !== "ADMIN" ? (
                <Link href={`/loker/${lowongan.id}/lamar`} className="btn-primary w-full !py-3 text-[15px]">
                  <Send size={16} /> Lamar sekarang
                </Link>
              ) : !terbuka ? (
                <button type="button" disabled className="btn w-full bg-kertas-dark !py-3 text-tinta-500">
                  Pendaftaran sudah ditutup
                </button>
              ) : null}
              {terbuka && !isOwner && (
                <a href={waLink(lowongan.whatsappPIC, pesanWa)} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
                  <MessageCircle size={16} className="text-[#1FA855]" /> Tanya HRD via WhatsApp
                </a>
              )}
              {session?.role !== "MARKETER" && session?.role !== "ADMIN" && (
                <SaveButton lowonganId={lowongan.id} initialSaved={initialSaved} loggedIn={!!session} />
              )}
              {isOwner && (
                <Link href={`/dashboard/lowongan-saya/${lowongan.id}`} className="btn-outline w-full">Kelola loker ini</Link>
              )}
              <ShareLowonganButton id={lowongan.id} judul={lowongan.judul} variant="full" />
              {!isOwner && session?.role !== "ADMIN" && (
                <div className="border-t border-garis pt-3">
                  <LaporkanButton lowonganId={lowongan.id} loggedIn={!!session} />
                </div>
              )}
            </div>

            <p className="mt-4 border-t border-garis pt-4 text-sm text-tinta-500">
              Kontak: <span className="font-semibold text-tinta">{lowongan.namaPIC}</span>
            </p>
          </div>

          <p className="rounded-xl2 bg-kertas-dark p-4 text-xs leading-relaxed text-tinta-700">
            <b>Hati-hati penipuan.</b> Rekrutmen resmi tidak memungut biaya. Jangan transfer uang atau
            memberikan kode OTP kepada siapa pun.
          </p>
        </aside>
      </div>

      <Footer />
    </div>
  );
}

function KontakLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-kobalt-600 underline decoration-garis underline-offset-4 hover:decoration-oranye-400">
        {icon} {label}
      </a>
    </li>
  );
}
