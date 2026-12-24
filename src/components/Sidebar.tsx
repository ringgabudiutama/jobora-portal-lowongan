"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import Logo from "@/components/Logo";
import { DASHBOARD_LINKS, isDashboardLinkActive } from "@/components/dashboardNav";

export default function Sidebar({ companyName, statusVerifikasi }: { companyName?: string | null; statusVerifikasi: string }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-kobalt-700 text-white lg:flex">
      <div className="flex h-16 items-center px-5">
        <Link href="/"><Logo size="sm" onDark /></Link>
      </div>

      <div className="mx-5 border-y border-white/15 py-4">
        <p className="text-xs text-kobalt-200">Dashboard perusahaan</p>
        <p className="mt-0.5 font-display text-lg font-semibold leading-tight">{companyName || "Perusahaan"}</p>
        <span className={`mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${statusVerifikasi === "DISETUJUI" ? "bg-emerald-400/20 text-emerald-100" : "bg-oranye-400 text-tinta"}`}>
          <ShieldCheck size={12} /> {LABEL_VERIFIKASI[statusVerifikasi]?.label}
        </span>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Menu dashboard">
        {DASHBOARD_LINKS.map((link) => {
          const Icon = link.icon;
          const active = isDashboardLinkActive(pathname, link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-white text-tinta" : "text-kobalt-100 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={18} className={active ? "text-oranye-500" : ""} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3">
        <Link
          href="/dashboard/verifikasi"
          className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold ${pathname.startsWith("/dashboard/verifikasi") ? "bg-white text-tinta" : "text-kobalt-100 hover:bg-white/10 hover:text-white"}`}
        >
          <ShieldCheck size={18} /> Data &amp; verifikasi
        </Link>
        <Link href="/loker" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-kobalt-100 hover:bg-white/10 hover:text-white">
          <ExternalLink size={18} /> Lihat situs publik
        </Link>
      </div>
    </aside>
  );
}
