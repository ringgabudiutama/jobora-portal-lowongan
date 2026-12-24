"use client";

import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, lanjutkan",
  danger = false,
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !loading && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-[2px]" onClick={() => !loading && onClose()} />
      <div className="relative w-full max-w-md rounded-xl2 bg-white p-6 text-left shadow-card-hover">
        <h2 id="confirm-title" className="text-lg font-bold text-navy-900">{title}</h2>
        {description && <div className="mt-2 text-sm leading-relaxed text-ink-600">{description}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button ref={cancelRef} type="button" onClick={onClose} disabled={loading} className="btn-outline">
            Batal
          </button>
          <button type="button" onClick={onConfirm} disabled={loading} className={danger ? "btn-danger" : "btn-primary"}>
            {loading && <Loader2 size={16} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
