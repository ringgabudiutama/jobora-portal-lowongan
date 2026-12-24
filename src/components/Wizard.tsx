"use client";

import { Check } from "lucide-react";

export type TahapWizard = { kunci: string; judul: string; ket?: string; selesai?: boolean };

/** Navigasi tahap: daftar vertikal di desktop, ringkas + bar progres di HP. */
export function WizardNav({ tahap, aktif, onPilih }: { tahap: TahapWizard[]; aktif: string; onPilih?: (k: string) => void }) {
  const idx = tahap.findIndex((t) => t.kunci === aktif);
  return (
    <>
      <div className="lg:hidden">
        <div className="flex items-center justify-between text-sm">
          <p className="font-bold text-tinta">{tahap[idx]?.judul}</p>
          <p className="font-medium text-tinta-500">Tahap {idx + 1} dari {tahap.length}</p>
        </div>
        <div className="mt-2.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tahap.length}, minmax(0, 1fr))` }}>
          {tahap.map((t, i) => (
            <span key={t.kunci} className={`h-1.5 rounded-full ${i <= idx ? "bg-kobalt-600" : t.selesai ? "bg-emerald-500" : "bg-garis"}`} />
          ))}
        </div>
      </div>
      <ol className="hidden lg:block">
        {tahap.map((t, i) => {
          const isAktif = t.kunci === aktif;
          return (
            <li key={t.kunci} className="relative pb-6 last:pb-0">
              {i < tahap.length - 1 && <span className={`absolute left-[15px] top-9 h-[calc(100%-2.5rem)] w-0.5 ${t.selesai ? "bg-emerald-500" : "bg-garis"}`} />}
              <button
                type="button"
                onClick={() => onPilih?.(t.kunci)}
                disabled={!onPilih}
                className={`flex w-full items-start gap-3 rounded-lg text-left ${onPilih ? "hover:opacity-90" : "cursor-default"}`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    isAktif ? "bg-kobalt-600 text-white ring-4 ring-kobalt-100" : t.selesai ? "bg-emerald-600 text-white" : "border-2 border-garis bg-white text-tinta-500"
                  }`}
                >
                  {t.selesai && !isAktif ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                <span className="pt-1">
                  <span className={`block text-sm font-bold ${isAktif ? "text-kobalt-700" : "text-tinta"}`}>{t.judul}</span>
                  {t.ket && <span className="mt-0.5 block text-xs leading-relaxed text-tinta-500">{t.ket}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Kartu konten satu tahap dengan judul dan keterangan. */
export function KartuTahap({ judul, ket, children, aksi }: { judul: string; ket?: string; children: React.ReactNode; aksi?: React.ReactNode }) {
  return (
    <section className="card overflow-hidden">
      <div className="border-b border-garis px-5 py-5 sm:px-7">
        <h2 className="text-xl font-bold text-tinta">{judul}</h2>
        {ket && <p className="mt-1 text-sm leading-relaxed text-tinta-500">{ket}</p>}
      </div>
      <div className="px-5 py-6 sm:px-7">{children}</div>
      {aksi && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-garis bg-kertas/60 px-5 py-4 sm:px-7">{aksi}</div>}
    </section>
  );
}
