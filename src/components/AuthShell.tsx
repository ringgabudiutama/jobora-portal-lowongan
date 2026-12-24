import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, FileCheck2, BellRing } from "lucide-react";
import Logo from "@/components/Logo";

const POIN = [
  { icon: BadgeCheck, judul: "Perusahaan terverifikasi", isi: "Setiap perusahaan diperiksa legalitasnya oleh admin." },
  { icon: FileCheck2, judul: "Lamar dengan satu klik", isi: "Data diri dan CV tersimpan, tinggal kirim ke lowongan berikutnya." },
  { icon: BellRing, judul: "Kabar langsung masuk", isi: "Status lamaran dan jadwal wawancara dikirim lewat notifikasi dan email." },
];

/** Kerangka halaman masuk & daftar: form di kiri, panel informasi di kanan (desktop). */
export default function AuthShell({
  title,
  subtitle,
  children,
  wide = false,
  aside,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  wide?: boolean;
  /** Ganti isi panel kanan (misal daftar tahapan pendaftaran). */
  aside?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_minmax(0,34rem)] xl:grid-cols-[1fr_minmax(0,40rem)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Jobora, ke beranda"><Logo /></Link>
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-tinta-500 hover:bg-kertas hover:text-tinta">
            <ArrowLeft size={16} /> Kembali ke beranda
          </Link>
        </div>

        <main className="flex flex-1 items-center justify-center py-10">
          <div className={`w-full ${wide ? "max-w-xl" : "max-w-md"}`}>
            <h1 className="text-[2rem] font-extrabold leading-tight text-tinta sm:text-[2.25rem]">{title}</h1>
            {subtitle && <p className="mt-2 text-[15px] leading-relaxed text-tinta-500">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </main>

        <p className="text-center text-xs text-tinta-400">
          © {new Date().getFullYear()} Jobora. Butuh bantuan? <a href="mailto:halo@jobora.id" className="font-semibold text-tinta-500 hover:text-tinta">halo@jobora.id</a>
        </p>
      </div>

      <aside className="relative hidden overflow-hidden bg-kobalt-700 lg:flex lg:flex-col">
        {aside ? (
          <div className="relative z-10 px-12 py-16 xl:px-16">{aside}</div>
        ) : (
        <>
        <div className="relative z-10 px-12 pt-16 xl:px-16">
          <p className="text-sm font-bold text-oranye-300">Jobora</p>
          <h2 className="mt-3 max-w-md text-[2.25rem] font-extrabold leading-[1.12] text-white">
            Satu akun untuk mencari kerja dan merekrut karyawan.
          </h2>
          <ul className="mt-10 space-y-6">
            {POIN.map(({ icon: Icon, judul, isi }) => (
              <li key={judul} className="flex max-w-md gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-oranye-300">
                  <Icon size={22} />
                </span>
                <div>
                  <p className="font-bold text-white">{judul}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-kobalt-100">{isi}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-auto flex justify-end">
          <div className="absolute bottom-0 right-10 h-72 w-72 rounded-t-full bg-oranye-400" />
          <Image src="/hero-person.png" alt="" width={499} height={499} className="relative z-10 w-[22rem] xl:w-[26rem]" priority />
        </div>
        </>
        )}
      </aside>
    </div>
  );
}
