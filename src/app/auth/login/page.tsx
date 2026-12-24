"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Loader2, AlertCircle, Mail, Lock, UserSearch, Building2, Info } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import TextField from "@/components/form/TextField";
import { readJson, safeRedirect } from "@/lib/utils";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

const AREA_ROLE: Record<string, string> = {
  "/admin": "ADMIN",
  "/dashboard": "MARKETER",
  "/loker-saya": "PENCARI_KERJA",
  "/lamaran": "PENCARI_KERJA",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectParam = params.get("redirect");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errEmail, setErrEmail] = useState<string | null>(null);
  const [errPw, setErrPw] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const eEmail = !email.trim() ? "Isi email yang kamu pakai saat daftar" : !/^\S+@\S+\.\S+$/.test(email) ? "Format email belum benar, contoh: nama@email.com" : null;
    const ePw = !password ? "Isi password akunmu" : null;
    setErrEmail(eEmail);
    setErrPw(ePw);
    if (eEmail || ePw) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await readJson<{ redirect: string; role: string }>(res);
      if (!res.ok) {
        setError(data.error ?? "Gagal masuk, coba lagi");
        return;
      }
      toast.success("Berhasil masuk");
      const target = safeRedirect(redirectParam, data.redirect);
      const area = Object.keys(AREA_ROLE).find((p) => target === p || target.startsWith(p + "/"));
      router.push(!area || AREA_ROLE[area] === data.role ? target : data.redirect);
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Periksa internetmu lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Masuk ke Jobora" subtitle="Satu halaman masuk untuk pencari kerja, perusahaan, dan admin.">
      {redirectParam && !error && (
        <p className="mb-6 flex items-start gap-2.5 rounded-lg bg-kobalt-50 px-4 py-3 text-sm text-kobalt-800">
          <Info size={18} className="mt-0.5 shrink-0" /> Masuk dulu untuk melanjutkan ke halaman yang kamu buka.
        </p>
      )}
      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Belum berhasil masuk</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          id="email"
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setErrEmail(null); }}
          placeholder="nama@email.com"
          error={errEmail}
          autoFocus
        />
        <div>
          <TextField
            id="password"
            label="Password"
            icon={Lock}
            toggle
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setErrPw(null); }}
            placeholder="Masukkan password"
            error={errPw}
          />
          <div className="mt-2 text-right">
            <Link href="/auth/lupa-password" className="text-sm font-bold text-kobalt-600 hover:underline">Lupa password?</Link>
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary h-12 w-full text-[15px]">
          {loading && <Loader2 size={18} className="animate-spin" />}
          {loading ? "Memeriksa..." : "Masuk"}
        </button>
      </form>

      <div className="mt-10">
        <div className="flex items-center gap-3 text-sm text-tinta-500">
          <span className="h-px flex-1 bg-garis" /> Belum punya akun? <span className="h-px flex-1 bg-garis" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <DaftarLink href={`/auth/register?role=PENCARI_KERJA${redirectParam ? `&redirect=${encodeURIComponent(redirectParam)}` : ""}`} icon={UserSearch} judul="Daftar pencari kerja" isi="Cari & lamar lowongan" />
          <DaftarLink href="/auth/register?role=MARKETER" icon={Building2} judul="Daftar perusahaan" isi="Pasang lowongan" />
        </div>
      </div>
    </AuthShell>
  );
}

function DaftarLink({ href, icon: Icon, judul, isi }: { href: string; icon: typeof Mail; judul: string; isi: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-garis p-3.5 transition-colors hover:border-kobalt-600 hover:bg-kobalt-50">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-kertas text-kobalt-600"><Icon size={20} /></span>
      <span>
        <span className="block text-sm font-bold text-tinta">{judul}</span>
        <span className="block text-xs text-tinta-500">{isi}</span>
      </span>
    </Link>
  );
}
