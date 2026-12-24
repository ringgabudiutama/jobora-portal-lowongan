"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Clock, ShieldAlert, ShieldX } from "lucide-react";

/** Banner di semua halaman dashboard selama perusahaan belum terverifikasi. */
export default function VerifikasiBanner({ status, catatan }: { status: string; catatan?: string | null }) {
  const pathname = usePathname();
  if (pathname.startsWith("/dashboard/verifikasi")) return null;
  const isi =
    status === "MENUNGGU"
      ? {
          icon: Clock,
          kelas: "border-sky-200 bg-sky-50 text-sky-900",
          judul: "Verifikasi sedang ditinjau admin",
          teks: "Kamu sudah bisa melihat dashboard. Memasang lowongan bisa dilakukan setelah perusahaan disetujui. Hasilnya dikirim lewat notifikasi dan email.",
          cta: "Lihat status",
        }
      : status === "DITOLAK"
        ? {
            icon: ShieldX,
            kelas: "border-red-200 bg-red-50 text-red-900",
            judul: "Verifikasi ditolak",
            teks: catatan ? `Alasan dari admin: ${catatan}` : "Perbaiki data atau dokumen, lalu ajukan ulang.",
            cta: "Perbaiki dan ajukan ulang",
          }
        : {
            icon: ShieldAlert,
            kelas: "border-oranye-200 bg-oranye-50 text-tinta",
            judul: "Lengkapi data perusahaan",
            teks: "Isi profil, alamat, legalitas (NIB, NPWP, akta, SK) dan unggah dokumennya, lalu ajukan verifikasi supaya bisa memasang lowongan.",
            cta: "Lengkapi sekarang",
          };
  const Icon = isi.icon;
  return (
    <div className={`mb-6 flex flex-col gap-3 rounded-xl2 border p-4 sm:flex-row sm:items-center sm:justify-between ${isi.kelas}`}>
      <div className="flex gap-3">
        <Icon size={20} className="mt-0.5 shrink-0" />
        <div className="text-sm">
          <p className="font-semibold">{isi.judul}</p>
          <p className="mt-0.5 opacity-90">{isi.teks}</p>
        </div>
      </div>
      <Link href="/dashboard/verifikasi" className="btn-primary shrink-0">{isi.cta}</Link>
    </div>
  );
}
