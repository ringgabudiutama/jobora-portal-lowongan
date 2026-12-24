import Link from "next/link";
import { initials } from "@/lib/utils";

const WARNA = [
  "bg-kobalt-600 text-white",
  "bg-oranye-400 text-tinta",
  "bg-tinta text-white",
  "bg-sky-600 text-white",
  "bg-emerald-600 text-white",
  "bg-violet-600 text-white",
];

function warnaDari(nama: string) {
  let h = 0;
  for (const c of nama) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return WARNA[h % WARNA.length];
}

export type Perusahaan = { nama: string; lokerAktif: number; logoUrl?: string | null };

/** Strip nama perusahaan yang terdaftar di Jobora. Bergulir otomatis kalau jumlahnya banyak. */
export default function LogoPerusahaan({ daftar }: { daftar: Perusahaan[] }) {
  if (daftar.length === 0) return null;
  const gulir = daftar.length > 5;
  const items = gulir ? [...daftar, ...daftar] : daftar;

  return (
    <div className={`group relative ${gulir ? "overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" : ""}`}>
      <ul className={`flex items-center gap-4 ${gulir ? "w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none" : "flex-wrap justify-center"}`}>
        {items.map((p, i) => (
          <li key={`${p.nama}-${i}`} aria-hidden={gulir && i >= daftar.length ? true : undefined}>
            <Link
              href={`/loker?q=${encodeURIComponent(p.nama)}`}
              tabIndex={gulir && i >= daftar.length ? -1 : undefined}
              className="flex items-center gap-3 rounded-xl border border-garis bg-white px-4 py-3 grayscale transition hover:border-kobalt-300 hover:grayscale-0"
            >
              {p.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-contain" />
              ) : (
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${warnaDari(p.nama)}`}>
                  {initials(p.nama)}
                </span>
              )}
              <span className="leading-tight">
                <span className="block whitespace-nowrap text-sm font-semibold text-tinta">{p.nama}</span>
                <span className="block text-xs text-tinta-500">
                  {p.lokerAktif > 0 ? `${p.lokerAktif} loker aktif` : "Terdaftar di Jobora"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
