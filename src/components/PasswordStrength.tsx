"use client";

import { Check, X } from "lucide-react";
import { cekPassword, LABEL_SKOR, PASSWORD_MIN } from "@/lib/password";

const WARNA = ["bg-red-500", "bg-red-500", "bg-oranye-400", "bg-emerald-500", "bg-emerald-600"];

/** Indikator kekuatan password + syarat yang harus dipenuhi. */
export default function PasswordStrength({ password, email }: { password: string; email?: string }) {
  if (!password) return null;
  const { skor, pesan } = cekPassword(password, { email });
  const syarat = [
    { ok: password.length >= PASSWORD_MIN, label: `Minimal ${PASSWORD_MIN} karakter` },
    { ok: /[a-z]/i.test(password) && /\d/.test(password), label: "Berisi huruf dan angka" },
  ];
  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 rounded-full ${skor >= i ? WARNA[skor] : "bg-garis"}`} />
          ))}
        </div>
        <span className="w-24 text-right text-xs font-semibold text-tinta-700">{LABEL_SKOR[skor]}</span>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {syarat.map((s) => (
          <li key={s.label} className={`flex items-center gap-1 ${s.ok ? "text-emerald-700" : "text-tinta-500"}`}>
            {s.ok ? <Check size={12} /> : <X size={12} />} {s.label}
          </li>
        ))}
      </ul>
      {pesan && syarat.every((s) => s.ok) && <p className="text-xs text-red-600">{pesan}</p>}
    </div>
  );
}
