"use client";

import { AlertCircle } from "lucide-react";

const kelas = (error?: string | null) =>
  `w-full rounded-lg border bg-white text-[15px] text-tinta placeholder:text-tinta-400 transition focus:outline-none focus:ring-4 ${
    error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-garis focus:border-kobalt-600 focus:ring-kobalt-100"
  }`;

export function Label({ htmlFor, label, opsional, wajib }: { htmlFor: string; label: string; opsional?: boolean; wajib?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-bold text-tinta">
      <span>
        {label}
        {wajib && <span className="text-red-600"> *</span>}
      </span>
      {opsional && <span className="text-xs font-medium text-tinta-400">Opsional</span>}
    </label>
  );
}

export function Pesan({ id, error, hint }: { id: string; error?: string | null; hint?: string }) {
  if (error)
    return (
      <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-600">
        <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
      </p>
    );
  if (hint) return <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-tinta-500">{hint}</p>;
  return null;
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  error?: string | null;
  hint?: string;
  opsional?: boolean;
  placeholder?: string;
  pilihan: (string | { value: string; label: string })[];
};

export function SelectField({ id, label, error, hint, opsional, placeholder = "Pilih", pilihan, className, ...rest }: SelectProps) {
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} opsional={opsional} />
      <select id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={`h-12 px-3.5 ${kelas(error)}`} {...rest}>
        <option value="">{placeholder}</option>
        {pilihan.map((p) => {
          const o = typeof p === "string" ? { value: p, label: p } : p;
          return <option key={o.value} value={o.value}>{o.label}</option>;
        })}
      </select>
      <Pesan id={id} error={error} hint={hint} />
    </div>
  );
}

type AreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string | null;
  hint?: string;
  opsional?: boolean;
  hitung?: number;
};

export function TextAreaField({ id, label, error, hint, opsional, hitung, className, value, ...rest }: AreaProps) {
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} opsional={opsional} />
      <textarea id={id} value={value} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined} className={`px-3.5 py-3 leading-relaxed ${kelas(error)}`} {...rest} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1"><Pesan id={id} error={error} hint={hint} /></div>
        {hitung != null && <p className="mt-1.5 shrink-0 text-xs text-tinta-400">{String(value ?? "").length}/{hitung}</p>}
      </div>
    </div>
  );
}

export function CekBox({ checked, onChange, children, error }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; error?: string | null }) {
  return (
    <div>
      <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm ${error ? "border-red-300 bg-red-50" : "border-garis bg-white"}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-kobalt-600" />
        <span className="text-tinta-700">{children}</span>
      </label>
      {error && <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-red-600"><AlertCircle size={15} /> {error}</p>}
    </div>
  );
}

/** Judul bagian di dalam form panjang. */
export function SubJudul({ judul, ket }: { judul: string; ket?: string }) {
  return (
    <div className="border-b border-garis pb-3">
      <h3 className="text-base font-bold text-tinta">{judul}</h3>
      {ket && <p className="mt-0.5 text-sm text-tinta-500">{ket}</p>}
    </div>
  );
}
