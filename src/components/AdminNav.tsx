"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Briefcase, Flag, Users, ExternalLink } from "lucide-react";
import Logo from "@/components/Logo";

const LINKS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/admin/perusahaan", label: "Verifikasi perusahaan", short: "Perusahaan", icon: Building2, badgeKey: "menunggu" },
  { href: "/admin/laporan", label: "Laporan lowongan", short: "Laporan", icon: Flag, badgeKey: "laporan" },
  { href: "/admin/lowongan", label: "Semua lowongan", short: "Lowongan", icon: Briefcase },
  { href: "/admin/pengguna", label: "Pengguna", icon: Users },
] as const;

type Badge = { menunggu: number; laporan: number };

const aktif = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

export function AdminSidebar({ badge }: { badge: Badge }) {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-tinta text-white lg:flex">
      <div className="flex h-16 items-center px-5">
        <Link href="/"><Logo size="sm" onDark /></Link>
      </div>
      <div className="mx-5 border-y border-white/15 py-4">
        <p className="text-xs text-tinta-300">Panel</p>
        <p className="mt-0.5 text-lg font-semibold leading-tight">Admin Jobora</p>
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Menu admin">
        {LINKS.map((l) => {
          const Icon = l.icon;
          const on = aktif(pathname, l.href);
          const n = "badgeKey" in l ? badge[l.badgeKey] : 0;
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold ${on ? "bg-white text-tinta" : "text-tinta-300 hover:bg-white/10 hover:text-white"}`}
            >
              <Icon size={18} className={on ? "text-oranye-500" : ""} />
              <span className="flex-1">{l.label}</span>
              {n > 0 && <span className="rounded-full bg-oranye-400 px-1.5 text-xs font-bold text-tinta">{n}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="p-3">
        <Link href="/" className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold text-tinta-300 hover:bg-white/10 hover:text-white">
          <ExternalLink size={18} /> Lihat situs publik
        </Link>
      </div>
    </aside>
  );
}

export function AdminMobileNav({ badge }: { badge: Badge }) {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-garis bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Menu admin">
      {LINKS.map((l) => {
        const Icon = l.icon;
        const on = aktif(pathname, l.href);
        const n = "badgeKey" in l ? badge[l.badgeKey] : 0;
        return (
          <Link key={l.href} href={l.href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${on ? "text-kobalt-600" : "text-tinta-500"}`}>
            <Icon size={20} />
            {"short" in l ? l.short : l.label}
            {n > 0 && <span className="absolute right-[22%] top-1.5 h-2 w-2 rounded-full bg-oranye-500" />}
          </Link>
        );
      })}
    </nav>
  );
}
