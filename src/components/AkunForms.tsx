"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import PasswordInput from "@/components/PasswordInput";
import PasswordStrength from "@/components/PasswordStrength";
import { cekPassword } from "@/lib/password";
import { readJson } from "@/lib/utils";

type Profil = {
  name: string;
  whatsapp: string;
};

export function ProfilForm({ awal }: { awal: Profil }) {
  const router = useRouter();
  const [f, setF] = useState(awal);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof Profil) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/akun", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const data = await readJson(res);
      if (!res.ok) return toast.error(data.error ?? "Gagal menyimpan");
      toast.success("Profil disimpan");
      router.refresh();
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nama" className="label-field">Nama lengkap</label>
          <input id="nama" required minLength={3} value={f.name} onChange={set("name")} className="input-field" />
        </div>
        <div>
          <label htmlFor="wa" className="label-field">Nomor WhatsApp</label>
          <input id="wa" required type="tel" value={f.whatsapp} onChange={set("whatsapp")} className="input-field" />
        </div>
      </div>
      <button type="submit" disabled={loading} className="btn-primary">
        {loading && <Loader2 size={16} className="animate-spin" />} Simpan profil
      </button>
    </form>
  );
}

export function GantiPasswordForm({ email }: { email: string }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cek = cekPassword(baru, { email });
    if (!cek.ok) return setError(cek.pesan);
    if (baru !== ulang) return setError("Konfirmasi password baru tidak sama");
    setLoading(true);
    try {
      const res = await fetch("/api/akun/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passwordLama: lama, passwordBaru: baru }),
      });
      const data = await readJson(res);
      if (!res.ok) return setError(data.error ?? "Gagal mengganti password");
      toast.success("Password diganti. Perangkat lain otomatis keluar.");
      setLama("");
      setBaru("");
      setUlang("");
    } catch {
      setError("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={simpan} className="space-y-4">
      {error && <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{error}</p>}
      <div>
        <label htmlFor="pw-lama" className="label-field">Password saat ini</label>
        <PasswordInput id="pw-lama" required autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pw-baru" className="label-field">Password baru</label>
          <PasswordInput id="pw-baru" required autoComplete="new-password" value={baru} onChange={(e) => setBaru(e.target.value)} />
          <PasswordStrength password={baru} email={email} />
        </div>
        <div>
          <label htmlFor="pw-ulang" className="label-field">Ulangi password baru</label>
          <PasswordInput id="pw-ulang" required autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} />
        </div>
      </div>
      <button type="submit" disabled={loading} className="btn-primary">
        {loading && <Loader2 size={16} className="animate-spin" />} Ganti password
      </button>
    </form>
  );
}
