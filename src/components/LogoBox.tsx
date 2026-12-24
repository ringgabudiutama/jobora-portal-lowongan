import { initials } from "@/lib/utils";

/** Logo perusahaan; jatuh ke inisial bila belum ada logo. */
export default function LogoBox({ nama, logoUrl, className = "h-11 w-11", teks = "text-base" }: { nama: string; logoUrl?: string | null; className?: string; teks?: string }) {
  if (logoUrl) {
    return (
      <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-garis bg-white ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt={`Logo ${nama}`} className="h-full w-full object-contain p-1" loading="lazy" />
      </span>
    );
  }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-lg border border-garis bg-kertas font-bold text-kobalt-700 ${teks} ${className}`}>
      {initials(nama)}
    </span>
  );
}
