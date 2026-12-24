import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LowonganRow from "@/components/LowonganRow";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { statusLowongan } from "@/lib/utils";
import { Bookmark, Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Loker Tersimpan" };

export default async function LokerSayaPage() {
  const session = await getSession();
  if (!session) return null; // dijaga middleware

  const saved = await prisma.savedJob.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: { lowongan: { include: { marketer: { select: { logoUrl: true } } } } },
  });

  const aktif = saved.filter((s) => statusLowongan(s.lowongan) === "AKTIF");
  const tidakAktif = saved.filter((s) => statusLowongan(s.lowongan) !== "AKTIF");

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <section className="container-page max-w-4xl py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="page-title sm:text-[2.25rem]">Loker tersimpan</h1>
            <p className="page-subtitle">
              {saved.length > 0
                ? `${saved.length} loker kamu simpan, ${aktif.length} masih buka.`
                : "Lowongan yang kamu simpan akan muncul di sini."}
            </p>
          </div>
          <Link href="/loker" className="btn-outline">
            <Search size={16} /> Cari loker lain
          </Link>
        </div>

        {saved.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center gap-3 p-14 text-center">
            <Bookmark size={26} className="text-kobalt-600" />
            <p className="font-display text-xl font-semibold">Belum ada loker tersimpan</p>
            <p className="max-w-sm text-sm text-ink-500">
              Buka detail loker, lalu tekan <b>Simpan loker</b> supaya gampang ditemukan lagi.
            </p>
            <Link href="/loker" className="btn-primary mt-2">Cari loker</Link>
          </div>
        ) : (
          <>
            {aktif.length > 0 && (
              <ul className="card mt-6 divide-y divide-garis overflow-hidden">
                {aktif.map((s) => (
                  <LowonganRow key={s.id} {...s.lowongan} />
                ))}
              </ul>
            )}
            {tidakAktif.length > 0 && (
              <>
                <h2 className="mt-10 text-xl font-bold">Sudah tutup</h2>
                <ul className="card mt-3 divide-y divide-garis overflow-hidden">
                  {tidakAktif.map((s) => (
                    <LowonganRow key={s.id} {...s.lowongan} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
      <Footer />
    </div>
  );
}
