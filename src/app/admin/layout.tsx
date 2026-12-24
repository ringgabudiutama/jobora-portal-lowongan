import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminMobileNav, AdminSidebar } from "@/components/AdminNav";
import LogoutButton from "@/components/LogoutButton";
import NotificationBell from "@/components/NotificationBell";
import Logo from "@/components/Logo";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: { default: "Admin", template: "%s | Admin Jobora" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/auth/login?redirect=/admin");

  const [menunggu, laporan] = await Promise.all([
    prisma.user.count({ where: { role: "MARKETER", statusVerifikasi: "MENUNGGU" } }),
    prisma.laporan.count({ where: { status: "BARU" } }),
  ]);
  const badge = { menunggu, laporan };

  return (
    <div className="flex min-h-screen bg-kertas">
      <AdminSidebar badge={badge} />
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-garis bg-white px-4 sm:px-6">
          <Link href="/" className="lg:hidden"><Logo size="sm" /></Link>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
            <Link href="/akun" className="hidden rounded-lg px-2 py-1 text-right leading-tight hover:bg-kertas sm:block">
              <p className="text-sm font-semibold text-tinta">{session.name}</p>
              <p className="text-xs text-tinta-500">Admin</p>
            </Link>
            <LogoutButton compact />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
      <AdminMobileNav badge={badge} />
    </div>
  );
}
