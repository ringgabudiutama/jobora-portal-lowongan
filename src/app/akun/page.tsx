import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { GantiPasswordForm, ProfilForm } from "@/components/AkunForms";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { formatWaktu } from "@/lib/utils";
import { KeyRound, ShieldCheck, UserRound } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Akun saya" };

const LABEL_ROLE = { ADMIN: "Admin", MARKETER: "Perusahaan", PENCARI_KERJA: "Pencari kerja" };

export default async function AkunPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login?redirect=/akun");

  const u = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!u) redirect("/auth/login");
  const perusahaan = u.role === "MARKETER";
  const verif = LABEL_VERIFIKASI[u.statusVerifikasi];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-page max-w-4xl py-10">
        <h1 className="page-title sm:text-[2.25rem]">Akun saya</h1>
        <p className="page-subtitle">Nama, nomor WhatsApp, dan keamanan akun.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_17rem]">
          <div className="space-y-6">
            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold"><UserRound size={18} className="text-oranye-500" /> Data akun</h2>
              <div className="mt-5">
                <ProfilForm awal={{ name: u.name, whatsapp: u.whatsapp ?? "" }} />
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={18} className="text-oranye-500" /> Ganti password</h2>
              <p className="mt-1 text-sm text-tinta-500">
                Setelah diganti, semua perangkat lain yang sedang masuk akan otomatis keluar.
              </p>
              <div className="mt-5"><GantiPasswordForm email={u.email} /></div>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="card p-5 text-sm">
              <h2 className="text-base font-bold">Info akun</h2>
              <dl className="mt-3 space-y-2">
                <Row k="Email" v={u.email} />
                <Row k="Jenis akun" v={LABEL_ROLE[u.role]} />
                <Row k="Terdaftar" v={formatWaktu(u.createdAt)} />
              </dl>
              <p className="mt-3 text-xs text-tinta-500">Email tidak bisa diubah sendiri. Hubungi halo@jobora.id bila perlu.</p>
            </div>
            {perusahaan && (
              <div className="card p-5 text-sm">
                <h2 className="flex items-center gap-2 text-base font-bold"><ShieldCheck size={16} /> Verifikasi perusahaan</h2>
                <p className="mt-2 font-medium text-tinta">{u.companyName}</p>
                <span className={`${verif.badge} mt-2`}>{verif.label}</span>
                <Link href="/dashboard/verifikasi" className="btn-outline mt-4 w-full">Data & dokumen perusahaan</Link>
              </div>
            )}
            {u.role === "PENCARI_KERJA" && (
              <div className="card p-5 text-sm">
                <h2 className="flex items-center gap-2 text-base font-bold"><UserRound size={16} /> Profil pelamar</h2>
                <p className="mt-2 text-tinta-500">Data pribadi, pendidikan, pengalaman, dan dokumen (CV, KTP, ijazah) dikelola di halaman Profil.</p>
                <Link href="/profil" className="btn-outline mt-4 w-full">Buka profil saya</Link>
              </div>
            )}
            <div className="rounded-xl2 bg-kertas-dark p-4 text-xs leading-relaxed text-tinta-700">
              <b>Tips keamanan.</b> Gunakan password yang berbeda dari akun lain. Setelah 5 kali salah password, akun dikunci 15 menit.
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
