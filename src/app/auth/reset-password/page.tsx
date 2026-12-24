"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import TextField from "@/components/form/TextField";
import PasswordStrength from "@/components/PasswordStrength";
import { cekPassword } from "@/lib/password";
import { readJson } from "@/lib/utils";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetForm />
    </Suspense>
  );
}

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cek = cekPassword(password);
    if (!cek.ok) return setError(cek.pesan);
    if (password !== konfirmasi) return setError("Konfirmasi password tidak sama");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await readJson(res);
      if (!res.ok) return setError(data.error ?? "Gagal menyimpan password");
      setSelesai(true);
    } catch {
      setError("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthShell title="Link tidak valid" subtitle="Link reset password tidak lengkap.">
        <Link href="/auth/lupa-password" className="btn-primary w-full">Minta link baru</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Buat password baru" subtitle="Setelah disimpan, semua perangkat yang sedang masuk akan otomatis keluar.">
      {selesai ? (
        <div className="space-y-4">
          <div className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 size={20} className="shrink-0" />
            <p>Password baru sudah disimpan. Silakan masuk dengan password baru.</p>
          </div>
          <Link href="/auth/login" className="btn-primary h-12 w-full text-[15px]">Masuk sekarang</Link>
        </div>
      ) : (
        <>
          {error && (
            <p className="mb-5 flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>
                {error}{" "}
                {/kedaluwarsa/.test(error) && <Link href="/auth/lupa-password" className="font-semibold underline">Minta link baru</Link>}
              </span>
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField id="password" label="Password baru" icon={Lock} toggle autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 8 karakter, huruf dan angka" after={<PasswordStrength password={password} />} autoFocus />
            <TextField id="konfirmasi" label="Ulangi password baru" icon={Lock} toggle autoComplete="new-password" value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} placeholder="Ketik ulang password baru" />
            <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[15px]">
              {loading && <Loader2 size={16} className="animate-spin" />}
              Simpan password baru
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
