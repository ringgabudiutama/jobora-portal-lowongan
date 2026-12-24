import Link from "next/link";
import { redirect } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import MobileNav from "@/components/MobileNav";
import LogoutButton from "@/components/LogoutButton";
import NotificationBell from "@/components/NotificationBell";
import VerifikasiBanner from "@/components/VerifikasiBanner";
import Logo from "@/components/Logo";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = { title: { default: "Dashboard", template: "%s | Dashboard Jobora" } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "MARKETER") redirect("/auth/login?redirect=/dashboard");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { companyName: true, statusVerifikasi: true, catatanVerifikasi: true },
  });

  return (
    <div className="flex min-h-screen bg-kertas">
      <Sidebar companyName={user?.companyName} statusVerifikasi={user?.statusVerifikasi ?? "DISETUJUI"} />
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-garis bg-white px-4 sm:px-6">
          <Link href="/" className="lg:hidden">
            <Logo size="sm" />
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell />
            <Link href="/akun" className="hidden rounded-lg px-2 py-1 text-right leading-tight hover:bg-kertas sm:block" title="Akun saya">
              <p className="text-sm font-semibold text-tinta">{session.name}</p>
              <p className="text-xs text-tinta-500">{session.email}</p>
            </Link>
            <LogoutButton compact />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {user && user.statusVerifikasi !== "DISETUJUI" && (
            <VerifikasiBanner status={user.statusVerifikasi} catatan={user.catatanVerifikasi} />
          )}
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
