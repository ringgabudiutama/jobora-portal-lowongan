"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, Bookmark, Search, Home, LogIn, UserPlus, FileText, Building2, HelpCircle, Route, Mail, ShieldCheck, Megaphone, UserCog, Shield, Bell } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";
import type { Role } from "@/lib/session";

type NavUser = { name: string; email: string; role: Role } | null;

export default function NavbarClient({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: "Beranda", icon: Home, show: true },
    { href: "/loker", label: "Cari loker", icon: Search, show: true },
    { href: "/#perusahaan", label: "Perusahaan", icon: Building2, show: !user },
    { href: "/#alur", label: "Cara kerja", icon: Route, show: !user },
    { href: "/#faq", label: "FAQ", icon: HelpCircle, show: !user },
    { href: "/profil", label: "Profil saya", icon: UserCog, show: user?.role === "PENCARI_KERJA" },
    { href: "/lamaran", label: "Lamaran saya", icon: FileText, show: user?.role === "PENCARI_KERJA" },
    { href: "/loker-saya", label: "Loker tersimpan", icon: Bookmark, show: user?.role === "PENCARI_KERJA" },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, show: user?.role === "MARKETER" },
    { href: "/admin", label: "Panel admin", icon: Shield, show: user?.role === "ADMIN" },
  ].filter((l) => l.show);

  const isActive = (href: string) => (href.includes("#") ? false : href === "/" ? pathname === "/" : pathname.startsWith(href));
  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <>
    <div className="hidden bg-kobalt-800 text-xs text-kobalt-100 md:block">
      <div className="container-page flex h-9 items-center justify-between gap-4">
        <p className="flex items-center gap-1.5">
          <ShieldCheck size={14} className="text-oranye-300" />
          Rekrutmen resmi tidak memungut biaya. Laporkan lowongan mencurigakan ke tim kami.
        </p>
        <div className="flex items-center gap-5">
          <a href="mailto:halo@jobora.id" className="flex items-center gap-1.5 hover:text-white">
            <Mail size={14} /> halo@jobora.id
          </a>
          {(!user || user.role === "MARKETER") && (
            <Link href={user?.role === "MARKETER" ? "/dashboard/input-lowongan" : "/auth/register?role=MARKETER"} className="flex items-center gap-1.5 font-semibold text-white hover:text-oranye-300">
              <Megaphone size={14} /> Pasang lowongan gratis
            </Link>
          )}
        </div>
      </div>
    </div>
    <header className="sticky top-0 z-40 border-b border-garis bg-white">
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-4">
        <div className="flex h-full items-center gap-10">
        <Link href="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden h-full items-stretch gap-6 md:flex" aria-label="Navigasi utama">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`flex items-center border-b-[3px] pt-[3px] text-sm font-semibold transition-colors ${
                isActive(l.href) ? "border-oranye-400 text-tinta" : "border-transparent text-tinta-500 hover:text-tinta"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <NotificationBell />
              <Link href="/akun" className="flex items-center gap-2.5 rounded-lg px-2 py-1 text-right text-sm leading-tight hover:bg-kertas" title="Akun saya">
                <span>
                  <span className="block font-semibold text-tinta">{firstName}</span>
                  <span className="block text-xs text-tinta-500">
                    {user.role === "MARKETER" ? "Akun perusahaan" : user.role === "ADMIN" ? "Admin" : "Pencari kerja"}
                  </span>
                </span>
                <UserCog size={18} className="text-tinta-400" />
              </Link>
              <LogoutButton compact />
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn-ghost">Masuk</Link>
              <Link href="/auth/register" className="btn-accent !px-5">Daftar gratis</Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
        {user && <NotificationBell />}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-ghost -mr-2 !p-2"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-garis bg-white md:hidden">
          <nav className="container-page space-y-1 py-3" aria-label="Navigasi seluler">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive(l.href) ? "bg-kertas text-tinta" : "text-tinta-700 hover:bg-kertas"
                  }`}
                >
                  <Icon size={18} /> {l.label}
                </Link>
              );
            })}
            {user && (
              <>
                <Link href="/notifikasi" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-tinta-700 hover:bg-kertas"><Bell size={18} /> Notifikasi</Link>
                <Link href="/akun" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-tinta-700 hover:bg-kertas"><UserCog size={18} /> Akun saya</Link>
              </>
            )}
          </nav>
          <div className="container-page border-t border-garis py-3">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-tinta">{user.name}</p>
                  <p className="truncate text-xs text-tinta-500">{user.email}</p>
                </div>
                <LogoutButton />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/auth/login" className="btn-outline">
                  <LogIn size={16} /> Masuk
                </Link>
                <Link href="/auth/register" className="btn-primary">
                  <UserPlus size={16} /> Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
    </>
  );
}
