import Link from "next/link";
import Logo from "@/components/Logo";
import { Mail, MapPin, Search, ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-auto bg-kobalt-900 text-kobalt-100">
      {/* Cari cepat */}
      <div className="border-b border-white/10">
        <div className="container-page flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-6">
            <Logo onDark size="lg" />
            <div className="hidden h-10 w-px bg-white/15 sm:block" />
            <div className="hidden sm:block">
              <p className="font-semibold text-white">Cari loker terbaru</p>
              <p className="text-sm">Lowongan baru dipasang perusahaan setiap hari.</p>
            </div>
          </div>
          <form action="/loker" method="GET" className="flex w-full max-w-md gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Posisi, perusahaan, atau kota</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-400" />
              <input name="q" placeholder="Posisi, perusahaan, atau kota" className="input-field border-transparent pl-9" />
            </label>
            <button type="submit" className="btn-accent">Cari</button>
          </form>
        </div>
      </div>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div className="rounded-2xl bg-oranye-400 p-6 text-tinta">
          <p className="text-lg font-semibold">Punya lowongan?</p>
          <p className="mt-1 text-sm text-tinta-700">Pasang gratis dan kelola pelamar langsung dari dashboard perusahaan.</p>
          <Link href="/auth/register?role=MARKETER" className="btn mt-5 bg-white text-tinta hover:bg-kertas">Pasang lowongan</Link>
        </div>
        <FooterCol
          title="Pencari kerja"
          links={[
            ["/loker", "Cari lowongan"],
            ["/lamaran", "Lamaran saya"],
            ["/loker-saya", "Loker tersimpan"],
            ["/auth/register", "Buat akun"],
          ]}
        />
        <FooterCol
          title="Perusahaan"
          links={[
            ["/auth/register?role=MARKETER", "Daftar perusahaan"],
            ["/dashboard/input-lowongan", "Pasang lowongan"],
            ["/dashboard/pelamar", "Kelola pelamar"],
            ["/dashboard", "Dashboard"],
          ]}
        />
        <FooterCol
          title="Bantuan"
          links={[
            ["/#alur", "Cara kerja"],
            ["/#faq", "Pertanyaan umum"],
            ["mailto:halo@jobora.id", "Hubungi kami"],
          ]}
        />
      </div>

      <div className="container-page pb-8">
        <div className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-3">
          <Kontak icon={<Mail size={20} />} label="Email" value="halo@jobora.id" href="mailto:halo@jobora.id" />
          <Kontak icon={<MapPin size={20} />} label="Lokasi" value="Jombang, Jawa Timur" />
          <Kontak icon={<ShieldCheck size={20} />} label="Keamanan" value="Rekrutmen resmi selalu gratis" />
        </div>
        <p className="mt-6 text-xs text-kobalt-200">© {new Date().getFullYear()} Jobora. Penyedia lowongan pekerjaan.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="font-semibold text-white">{title}</p>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="hover:text-oranye-300">{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Kontak({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href?: string }) {
  const isi = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-oranye-400 text-tinta">{icon}</span>
      <span>
        <span className="block text-xs text-kobalt-200">{label}</span>
        <span className="block font-semibold text-white">{value}</span>
      </span>
    </>
  );
  return href ? (
    <a href={href} className="flex items-center gap-3 bg-kobalt-900/60 p-5 hover:bg-kobalt-800">{isi}</a>
  ) : (
    <div className="flex items-center gap-3 bg-kobalt-900/60 p-5">{isi}</div>
  );
}
