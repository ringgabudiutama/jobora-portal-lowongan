import Link from "next/link";
import Logo from "@/components/Logo";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Link href="/" className="mb-10"><Logo /></Link>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <SearchX size={26} />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        Lowongan atau halaman yang kamu cari mungkin sudah dihapus atau alamatnya salah.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/loker" className="btn-primary">Cari lowongan</Link>
        <Link href="/" className="btn-outline">Ke beranda</Link>
      </div>
    </div>
  );
}
