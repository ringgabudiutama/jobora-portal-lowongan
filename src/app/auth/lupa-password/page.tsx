"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Mail, MailCheck } from "lucide-react";
import TextField from "@/components/form/TextField";
import AuthShell from "@/components/AuthShell";
import { readJson } from "@/lib/utils";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasil, setHasil] = useState<{ pesan: string; devLink?: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/lupa-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await readJson<{ pesan: string; devLink?: string }>(res);
      if (!res.ok) return setError(data.error ?? "Permintaan gagal, coba lagi");
      setHasil({ pesan: data.pesan, devLink: data.devLink });
    } catch {
      setError("Koneksi bermasalah, periksa internetmu lalu coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Lupa password" subtitle="Masukkan email akunmu. Kami kirim link untuk membuat password baru.">
      {hasil ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <MailCheck size={20} className="shrink-0" />
            <p>{hasil.pesan} Link berlaku 30 menit dan hanya bisa dipakai sekali.</p>
          </div>
          {hasil.devLink && (
            <div className="rounded-lg border border-dashed border-oranye-300 bg-oranye-50 p-4 text-sm text-tinta-700">
              <p className="font-semibold">Mode development</p>
              <p className="mt-1">Layanan email belum diatur (RESEND_API_KEY kosong), jadi link ditampilkan di sini untuk pengujian:</p>
              <Link href={hasil.devLink.replace(/^https?:\/\/[^/]+/, "")} className="mt-2 block break-all font-semibold text-kobalt-600 underline">
                Buka link reset password
              </Link>
            </div>
          )}
          <p className="text-sm text-tinta-500">
            Tidak menerima email? Tunggu beberapa menit, cek folder spam, atau{" "}
            <button type="button" onClick={() => setHasil(null)} className="font-semibold text-kobalt-600 underline">kirim ulang</button>.
          </p>
        </div>
      ) : (
        <>
          {error && (
            <p className="mb-5 flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField id="email" label="Email akun" icon={Mail} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" autoFocus />
            <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[15px]">
              {loading && <Loader2 size={16} className="animate-spin" />}
              Kirim link reset
            </button>
          </form>
        </>
      )}
      <p className="mt-6 text-center text-sm text-tinta-500">
        Ingat password-mu? <Link href="/auth/login" className="font-bold text-kobalt-600 hover:underline">Kembali ke halaman masuk</Link>
      </p>
    </AuthShell>
  );
}
