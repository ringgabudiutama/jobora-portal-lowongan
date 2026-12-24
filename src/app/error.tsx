"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
        <AlertTriangle size={26} />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Terjadi kendala</h1>
      <p className="mt-2 max-w-md text-sm text-ink-500">
        Halaman ini gagal dimuat. Biasanya karena koneksi ke server sedang terganggu. Coba muat ulang
        beberapa saat lagi.
      </p>
      <div className="mt-6 flex gap-2">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCw size={16} /> Coba lagi
        </button>
        <Link href="/" className="btn-outline">Ke beranda</Link>
      </div>
    </div>
  );
}
