import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroSearchBar from "@/components/HeroSearchBar";
import KategoriIcon from "@/components/KategoriIcon";
import LogoPerusahaan, { type Perusahaan } from "@/components/home/LogoPerusahaan";
import LokerCard from "@/components/home/LokerCard";
import Faq from "@/components/home/Faq";
import { prisma } from "@/lib/prisma";
import { activeWhere } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import { KATEGORI_LOWONGAN, normalizeKategori } from "@/lib/categories";
import { formatAngka } from "@/lib/utils";
import {
  Briefcase, Building2, Users, Send, CheckCircle2, Search, FileText, CalendarCheck, BadgeCheck,
  ShieldCheck, BarChart3, Zap, ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

const sertaLogo = { marketer: { select: { logoUrl: true } } } as const;
type Latest = Awaited<ReturnType<typeof prisma.lowongan.findMany<{ include: typeof sertaLogo }>>>;

export default async function HomePage() {
  let totalLowongan = 0;
  let totalPencari = 0;
  let totalLamaran = 0;
  let latest: Latest = [];
  let perusahaan: Perusahaan[] = [];
  const kategoriCount: Record<string, number> = {};
  let dbError = false;

  try {
    const [totalL, pencari, lamaran, latestJobs, kategoriRows, aktifPerPerusahaan, marketer, semuaNama] = await Promise.all([
      prisma.lowongan.count({ where: activeWhere() }),
      prisma.user.count({ where: { role: "PENCARI_KERJA" } }),
      prisma.lamaran.count(),
      prisma.lowongan.findMany({ where: activeWhere(), orderBy: { createdAt: "desc" }, take: 6, include: sertaLogo }),
      prisma.lowongan.groupBy({ by: ["kategori"], where: activeWhere(), _count: { _all: true } }),
      prisma.lowongan.groupBy({ by: ["namaPerusahaan"], where: activeWhere(), _count: { _all: true } }),
      prisma.user.findMany({ where: { role: "MARKETER", companyName: { not: null } }, select: { companyName: true, logoUrl: true } }),
      prisma.lowongan.groupBy({ by: ["namaPerusahaan"] }),
    ]);
    totalLowongan = totalL;
    totalPencari = pencari;
    totalLamaran = lamaran;
    latest = latestJobs;
    for (const row of kategoriRows) {
      const nama = normalizeKategori(row.kategori);
      kategoriCount[nama] = (kategoriCount[nama] ?? 0) + row._count._all;
    }

    // Gabungkan nama perusahaan dari akun perusahaan dan dari lowongan yang pernah dipasang
    const peta = new Map<string, Perusahaan>();
    const tambah = (nama: string | null | undefined, logoUrl?: string | null) => {
      const n = nama?.trim();
      if (!n) return;
      const key = n.toLowerCase();
      const ada = peta.get(key);
      if (!ada) peta.set(key, { nama: n, lokerAktif: 0, logoUrl: logoUrl ?? null });
      else if (logoUrl && !ada.logoUrl) ada.logoUrl = logoUrl;
    };
    marketer.forEach((m) => tambah(m.companyName, m.logoUrl));
    semuaNama.forEach((r) => tambah(r.namaPerusahaan));
    aktifPerPerusahaan.forEach((r) => {
      const p = peta.get(r.namaPerusahaan.trim().toLowerCase());
      if (p) p.lokerAktif = r._count._all;
    });
    perusahaan = [...peta.values()].sort((a, b) => b.lokerAktif - a.lokerAktif || a.nama.localeCompare(b.nama));
  } catch (error) {
    dbError = true;
    console.error("Gagal memuat data beranda:", error);
  }

  const session = await getSession();
  const kategoriTeratas = [...KATEGORI_LOWONGAN]
    .sort((a, b) => (kategoriCount[b.nama] ?? 0) - (kategoriCount[a.nama] ?? 0))
    .slice(0, 6);
  const pasangHref = session?.role === "MARKETER" ? "/dashboard/input-lowongan" : "/auth/register?role=MARKETER";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden bg-kobalt-800 [clip-path:polygon(0_0,100%_0,100%_100%,0_calc(100%-4rem))]">
        <div className="papan pointer-events-none absolute inset-0 opacity-40" />
        <div className="pointer-events-none absolute -right-24 top-10 h-[34rem] w-[34rem] rounded-full border-[3rem] border-oranye-400/20" />
        <div className="container-page relative grid items-center gap-10 pb-32 pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:pb-36 lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-white">
              <Briefcase size={14} className="text-oranye-300" /> Penyedia lowongan pekerjaan
            </span>
            <h1 className="mt-5 text-[2.4rem] font-extrabold leading-[1.08] text-white sm:text-[3.4rem]">
              Hubungkan pencari kerja dengan perusahaan terpercaya.
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-kobalt-100">
              Cari lowongan di seluruh Indonesia, kirim lamaran beserta CV, dan pantau prosesnya sampai ada keputusan dari perusahaan.
            </p>
            <div className="mt-8 max-w-2xl"><HeroSearchBar /></div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/loker" className="btn-accent !px-5 !py-3">
                Lihat semua lowongan <ArrowRight size={16} />
              </Link>
              <Link href={pasangHref} className="btn border border-white/40 !px-5 !py-3 text-white hover:bg-white/10">
                Saya perusahaan
              </Link>
            </div>
          </div>

          <div className="relative mx-auto hidden w-full max-w-md lg:block">
            <div className="absolute inset-x-8 bottom-0 top-12 rounded-t-[12rem] bg-oranye-400" />
            <div className="absolute inset-x-14 bottom-0 top-20 rounded-t-[10rem] bg-kobalt-600" />
            <Image src="/hero-person.png" alt="Pencari kerja membawa laptop" width={499} height={499} priority className="relative z-10 w-full" />
            <div className="absolute -left-6 bottom-20 z-20 rounded-xl bg-white p-4 shadow-kertas">
              <p className="text-3xl font-semibold text-kobalt-700">{formatAngka(totalLowongan)}</p>
              <p className="text-sm text-tinta-500">lowongan aktif</p>
            </div>
            <div className="absolute -right-4 top-28 z-20 flex items-center gap-3 rounded-xl bg-white p-3 pr-4 shadow-kertas">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600"><BadgeCheck size={20} /></span>
              <div className="leading-tight">
                <p className="text-sm font-semibold text-tinta">Lamar langsung</p>
                <p className="text-xs text-tinta-500">Status lamaran transparan</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PERUSAHAAN TERDAFTAR */}
      {perusahaan.length > 0 && (
        <section className="container-page -mt-6 pb-14">
          <p className="mb-5 text-center text-sm font-medium text-tinta-500">
            {formatAngka(perusahaan.length)} perusahaan sudah merekrut lewat Jobora
          </p>
          <LogoPerusahaan daftar={perusahaan} />
        </section>
      )}

      {dbError && (
        <div className="container-page pb-8">
          <p className="rounded-lg bg-oranye-50 px-4 py-3 text-sm text-oranye-600">
            Data lowongan gagal dimuat. Muat ulang halaman ini beberapa saat lagi.
          </p>
        </div>
      )}

      {/* TENTANG */}
      <section className="container-page grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
        <div>
          <Tag>Tentang Jobora</Tag>
          <h2 className="mt-3 text-[2rem] leading-tight sm:text-[2.4rem]">Satu tempat untuk mencari kerja dan merekrut karyawan</h2>
          <p className="mt-4 max-w-xl leading-relaxed text-tinta-700">
            Jobora mempertemukan pencari kerja dengan perusahaan di berbagai bidang. Pencari kerja melamar dan memantau
            statusnya, perusahaan memasang lowongan dan memproses pelamar, semuanya di satu sistem.
          </p>
          <ul className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            {[
              "Lowongan dari berbagai provinsi",
              "Lamar langsung dengan CV PDF",
              "Status lamaran yang transparan",
              "Jadwal wawancara di akunmu",
              "Pasang lowongan tanpa biaya",
              "Kelola pelamar per tahap",
            ].map((t) => (
              <li key={t} className="flex items-center gap-2 font-medium text-tinta">
                <CheckCircle2 size={18} className="shrink-0 text-oranye-500" /> {t}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link href="/auth/register" className="btn-primary !px-5 !py-3">Buat akun gratis</Link>
            <a href="mailto:halo@jobora.id" className="text-sm">
              <span className="block text-tinta-500">Ada pertanyaan?</span>
              <span className="font-semibold text-tinta">halo@jobora.id</span>
            </a>
          </div>
        </div>

        <div className="relative">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-kobalt-700 p-6 text-white">
              <Search size={26} className="text-oranye-300" />
              <p className="mt-6 text-lg font-semibold">Untuk pencari kerja</p>
              <p className="mt-1 text-sm text-kobalt-100">Cari, lamar, dan pantau status lamaran.</p>
            </div>
            <div className="mt-10 rounded-2xl bg-oranye-400 p-6 text-tinta">
              <Building2 size={26} />
              <p className="mt-6 text-lg font-semibold">Untuk perusahaan</p>
              <p className="mt-1 text-sm text-tinta-700">Pasang lowongan dan proses pelamar.</p>
            </div>
            <div className="col-span-2 flex items-center gap-5 rounded-2xl border border-garis bg-kertas p-6">
              <p className="text-5xl font-semibold text-kobalt-700">{formatAngka(totalLamaran)}</p>
              <p className="text-sm leading-snug text-tinta-700">lamaran sudah dikirim dan diproses lewat Jobora</p>
            </div>
          </div>
        </div>
      </section>

      {/* STATISTIK */}
      <section className="bg-kobalt-900">
        <div className="container-page grid grid-cols-2 gap-px py-10 lg:grid-cols-4">
          {[
            { icon: Briefcase, n: totalLowongan, l: "Lowongan aktif" },
            { icon: Building2, n: perusahaan.length, l: "Perusahaan terdaftar" },
            { icon: Users, n: totalPencari, l: "Pencari kerja" },
            { icon: Send, n: totalLamaran, l: "Lamaran terkirim" },
          ].map(({ icon: Icon, n, l }) => (
            <div key={l} className="flex items-center gap-4 px-2 py-4 lg:px-6">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-oranye-400/60 text-oranye-300">
                <Icon size={24} />
              </span>
              <div>
                <p className="text-3xl font-semibold text-white">{formatAngka(n)}</p>
                <p className="text-sm text-kobalt-200">{l}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BIDANG */}
      <section className="bg-kertas py-14 lg:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <Tag>Bidang pekerjaan</Tag>
            <h2 className="mt-3 text-[2rem] leading-tight sm:text-[2.4rem]">Lowongan dari berbagai bidang</h2>
            <p className="mt-3 text-tinta-700">Pilih bidang yang sesuai dengan keahlianmu untuk melihat lowongan yang masih dibuka.</p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {kategoriTeratas.map((k) => {
              const n = kategoriCount[k.nama] ?? 0;
              return (
                <Link key={k.nama} href={`/loker?kategori=${encodeURIComponent(k.nama)}`} className="group relative rounded-xl2 border border-garis bg-white p-6 pt-8 transition hover:-translate-y-1 hover:shadow-card-hover">
                  <span className="absolute -top-5 left-6 flex h-12 w-12 items-center justify-center rounded-xl bg-oranye-400 text-tinta shadow-kertas transition-colors group-hover:bg-kobalt-600 group-hover:text-white">
                    <KategoriIcon icon={k.icon} size={22} />
                  </span>
                  <p className="mt-2 text-lg font-semibold text-tinta">{k.nama}</p>
                  <p className="mt-1 text-sm text-tinta-500">{n > 0 ? `${n} lowongan aktif` : "Belum ada lowongan aktif"}</p>
                  <p className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-kobalt-600">
                    Lihat lowongan <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </p>
                </Link>
              );
            })}
          </div>
          <div className="mt-8 text-center">
            <Link href="/loker" className="btn-outline">Lihat semua bidang</Link>
          </div>
        </div>
      </section>

      {/* LOWONGAN TERBARU */}
      <section className="container-page py-14 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Tag>Lowongan terbaru</Tag>
            <h2 className="mt-3 text-[2rem] leading-tight sm:text-[2.4rem]">Baru dipasang perusahaan</h2>
          </div>
          <Link href="/loker" className="btn-primary">Lihat semua lowongan</Link>
        </div>
        {latest.length === 0 ? (
          <p className="mt-8 rounded-xl2 border border-garis p-10 text-center text-tinta-500">Belum ada lowongan aktif. Cek lagi nanti, ya.</p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((job) => <LokerCard key={job.id} job={job} />)}
          </div>
        )}
      </section>

      {/* ALUR */}
      <section id="alur" className="scroll-mt-24 bg-kertas py-14 lg:py-20">
        <div className="container-page">
          <div className="max-w-2xl">
            <Tag>Cara kerja</Tag>
            <h2 className="mt-3 text-[2rem] leading-tight sm:text-[2.4rem]">Alur melamar di Jobora</h2>
            <p className="mt-3 text-tinta-700">Empat langkah dari menemukan lowongan sampai mendapat keputusan.</p>
          </div>
          <ol className="relative mt-12 grid gap-10 md:grid-cols-4 md:gap-6">
            <svg className="pointer-events-none absolute left-0 right-0 top-7 hidden h-10 w-full md:block" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden>
              <path d="M60 20 C 200 -10, 300 50, 375 20 S 560 -10, 625 20 S 820 50, 940 20" fill="none" stroke="#FF914D" strokeWidth="2" strokeDasharray="6 7" />
            </svg>
            {[
              { icon: Search, t: "Cari lowongan", d: "Gunakan filter posisi, bidang, provinsi, dan tipe pekerjaan." },
              { icon: FileText, t: "Kirim lamaran", d: "Isi data diri, unggah CV PDF, dan tulis surat lamaran singkat." },
              { icon: BarChart3, t: "Pantau status", d: "Lihat kapan lamaranmu ditinjau di halaman Lamaran saya." },
              { icon: CalendarCheck, t: "Wawancara & keputusan", d: "Jadwal wawancara dan hasil akhirnya muncul di akunmu." },
            ].map(({ icon: Icon, t, d }, i) => (
              <li key={t} className="relative">
                <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-kertas bg-kobalt-600 text-white">
                  <Icon size={22} />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-oranye-400 text-xs font-bold text-tinta">{i + 1}</span>
                </span>
                <p className="mt-4 text-lg font-semibold text-tinta">{t}</p>
                <p className="mt-1 text-sm leading-relaxed text-tinta-700">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* UNTUK PERUSAHAAN */}
      <section id="perusahaan" className="scroll-mt-24">
        <div className="grid lg:grid-cols-2">
          <div className="bg-white px-4 py-14 sm:px-6 lg:py-20">
            <div className="ml-auto max-w-xl lg:pr-12">
              <div className="rounded-2xl bg-oranye-400 p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-tinta sm:text-[1.75rem]">Pasang lowongan gratis</h2>
                <p className="mt-1 text-sm text-tinta-700">Isi data singkat ini untuk membuat akun perusahaan.</p>
                <form action="/auth/register" method="GET" className="mt-6 space-y-3">
                  <input type="hidden" name="role" value="MARKETER" />
                  <div>
                    <label htmlFor="cta-perusahaan" className="mb-1 block text-sm font-semibold text-tinta">Nama perusahaan</label>
                    <input id="cta-perusahaan" name="company" required className="input-field border-white" placeholder="Contoh: PT Maju Bersama" />
                  </div>
                  <div>
                    <label htmlFor="cta-email" className="mb-1 block text-sm font-semibold text-tinta">Email HRD</label>
                    <input id="cta-email" name="email" type="email" required className="input-field border-white" placeholder="hrd@perusahaan.com" />
                  </div>
                  <button type="submit" className="btn w-full bg-kobalt-700 !py-3 text-white hover:bg-kobalt-800">
                    Lanjut buat akun perusahaan
                  </button>
                </form>
                <p className="mt-5 text-center text-sm text-tinta-700">
                  Sudah punya akun? <Link href="/auth/login" className="font-semibold text-tinta underline underline-offset-2">Masuk</Link>
                </p>
              </div>
            </div>
          </div>
          <div className="bg-kobalt-700 px-4 py-14 text-white sm:px-6 lg:py-20">
            <div className="max-w-xl lg:pl-12">
              <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-oranye-300">Untuk perusahaan</span>
              <h2 className="mt-3 text-[2rem] leading-tight text-white sm:text-[2.4rem]">Rekrut lebih teratur, dari lowongan sampai keputusan</h2>
              <ul className="mt-8 space-y-6">
                {[
                  { icon: Zap, t: "Langsung tayang", d: "Lowongan muncul di pencarian begitu disimpan, tanpa antre persetujuan." },
                  { icon: Users, t: "Pelamar terkumpul di satu tempat", d: "Lihat data diri, CV, dan surat lamaran setiap pelamar di menu Pelamar." },
                  { icon: CalendarCheck, t: "Proses per tahap", d: "Tinjau, undang wawancara dengan jadwal dan lokasi, lalu terima atau tolak." },
                  { icon: ShieldCheck, t: "Data tetap milik perusahaan", d: "Hanya akun perusahaanmu yang bisa melihat pelamar dan catatan internal." },
                ].map(({ icon: Icon, t, d }) => (
                  <li key={t} className="flex gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/10 text-oranye-300"><Icon size={20} /></span>
                    <div>
                      <p className="font-semibold">{t}</p>
                      <p className="mt-0.5 text-sm text-kobalt-100">{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-page grid scroll-mt-24 gap-10 py-14 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
        <div>
          <Tag>Pertanyaan umum</Tag>
          <h2 className="mt-3 text-[2rem] leading-tight sm:text-[2.4rem]">Ada pertanyaan? Cek jawabannya di sini</h2>
          <p className="mt-3 text-tinta-700">
            Tidak menemukan jawabannya? Kirim email ke{" "}
            <a href="mailto:halo@jobora.id" className="font-semibold text-kobalt-600 underline underline-offset-2">halo@jobora.id</a>.
          </p>
        </div>
        <Faq />
      </section>

      <Footer />
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="inline-block rounded-full bg-oranye-50 px-3 py-1 text-sm font-semibold text-oranye-600">{children}</span>;
}
