"use client";

import { forwardRef, useState } from "react";
import { AlertCircle, Eye, EyeOff, type LucideIcon } from "lucide-react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon?: LucideIcon;
  hint?: string;
  error?: string | null;
  opsional?: boolean;
  /** Tampilkan tombol lihat/sembunyikan untuk password */
  toggle?: boolean;
  after?: React.ReactNode;
};

/** Input dengan label, ikon, petunjuk, dan pesan error tepat di bawah kolomnya. */
const TextField = forwardRef<HTMLInputElement, Props>(function TextField(
  { id, label, icon: Icon, hint, error, opsional, toggle, after, type, className, ...rest },
  ref
) {
  const [lihat, setLihat] = useState(false);
  const tipe = toggle ? (lihat ? "text" : "password") : type;
  const descId = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between text-sm font-bold text-tinta">
        <span>{label}</span>
        {opsional && <span className="text-xs font-medium text-tinta-400">Opsional</span>}
      </label>
      <div className="relative">
        {Icon && <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta-400" />}
        <input
          ref={ref}
          id={id}
          type={tipe}
          aria-invalid={!!error}
          aria-describedby={descId}
          className={`h-12 w-full rounded-lg border bg-white text-[15px] text-tinta placeholder:text-tinta-400 transition focus:outline-none focus:ring-4 ${
            error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-garis focus:border-kobalt-600 focus:ring-kobalt-100"
          } ${Icon ? "pl-11" : "pl-3.5"} ${toggle ? "pr-12" : "pr-3.5"} ${className ?? ""}`}
          {...rest}
        />
        {toggle && (
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-tinta-400 hover:bg-kertas hover:text-tinta"
            aria-label={lihat ? "Sembunyikan password" : "Tampilkan password"}
          >
            {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {after}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-600">
          <AlertCircle size={15} className="mt-0.5 shrink-0" /> {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-tinta-500">{hint}</p>
      ) : null}
    </div>
  );
});

export default TextField;
