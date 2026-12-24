"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { AlertCircle, Loader2, Send } from "lucide-react";
import { CekBox, TextAreaField } from "@/components/form/Fields";
import { readJson } from "@/lib/utils";

/** Form kirim lamaran. Data diri & dokumen diambil dari profil; di sini cukup surat lamaran dan persetujuan. */
export default function LamaranForm({ lowonganId, perusahaan }: { lowonganId: string; perusahaan: string }) {
  const router = useRouter();
  const [surat, setSurat] = useState("");
  const [setuju, setSetuju] = useState(false);
  const [errSetuju, setErrSetuju] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!setuju) {
      setErrSetuju("Centang persetujuan ini untuk mengirim lamaran");
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/lamaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lowonganId, suratLamaran: surat, setuju }),
      });
      const result = await readJson<{ id: string }>(res);
      if (!res.ok) {
        if (res.status === 409 && result.id) return router.push(`/lamaran/${result.id}`);
        setError(result.error ?? "Lamaran gagal dikirim");
        return;
      }
      toast.success("Lamaran terkirim");
      router.push(`/lamaran/${result.id}?baru=1`);
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Periksa internetmu lalu kirim ulang.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={kirim} className="card space-y-5 p-5 sm:p-6">
      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-700" role="alert">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
      <TextAreaField
        id="surat"
        label="Surat lamaran singkat"
        opsional
        rows={6}
        maxLength={3000}
        hitung={3000}
        value={surat}
        onChange={(e) => setSurat(e.target.value)}
        placeholder="Perkenalkan dirimu, kenapa kamu cocok untuk posisi ini, dan kapan bisa mulai bekerja."
        hint="Disarankan diisi. Surat yang ditulis khusus untuk lowongan ini lebih menarik perhatian perekrut."
      />
      <CekBox checked={setuju} onChange={(v) => { setSetuju(v); setErrSetuju(null); }} error={errSetuju}>
        Saya setuju profil, CV, dan dokumen saya (KTP, ijazah/keterangan studi, transkrip, dan dokumen pendukung) dapat dilihat oleh{" "}
        <b className="text-tinta">{perusahaan}</b> untuk keperluan rekrutmen.
      </CekBox>
      <div className="flex justify-end">
        <button type="submit" disabled={sending} className="btn-primary h-12 px-6 text-[15px]">
          {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} {sending ? "Mengirim..." : "Kirim lamaran"}
        </button>
      </div>
    </form>
  );
}
