import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TandaiSemuaButton from "@/components/TandaiSemuaButton";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatRelatif } from "@/lib/utils";
import { BellOff } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notifikasi" };

export default async function NotifikasiPage() {
  const session = await getSession();
  if (!session) return null;

  const items = await prisma.notifikasi.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const belum = items.filter((n) => !n.dibaca).length;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-page max-w-3xl py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="page-title sm:text-[2.25rem]">Notifikasi</h1>
            <p className="page-subtitle">{belum > 0 ? `${belum} belum dibaca` : "Semua notifikasi sudah dibaca"}</p>
          </div>
          {belum > 0 && <TandaiSemuaButton />}
        </div>

        {items.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center gap-3 p-12 text-center">
            <BellOff size={26} className="text-tinta-300" />
            <p className="text-sm text-tinta-500">Belum ada notifikasi. Kabar tentang lamaran, pelamar, dan verifikasi akan muncul di sini.</p>
          </div>
        ) : (
          <ul className="card mt-6 divide-y divide-garis overflow-hidden">
            {items.map((n) => {
              const isi = (
                <div className={`flex gap-3 px-5 py-4 ${n.dibaca ? "" : "bg-kobalt-50/60"}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.dibaca ? "bg-transparent" : "bg-oranye-500"}`} />
                  <div className="min-w-0">
                    <p className="font-semibold text-tinta">{n.judul}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-tinta-700">{n.pesan}</p>
                    <p className="mt-1 text-xs text-tinta-400">{formatRelatif(n.createdAt)}</p>
                  </div>
                </div>
              );
              return <li key={n.id}>{n.link ? <Link href={n.link} className="block hover:bg-kertas">{isi}</Link> : isi}</li>;
            })}
          </ul>
        )}
      </div>
      <Footer />
    </div>
  );
}
