import { LayoutDashboard, PlusCircle, ListChecks, FolderOpen, Trophy, Users } from "lucide-react";

export const DASHBOARD_LINKS = [
  { href: "/dashboard", label: "Ringkasan", short: "Ringkasan", icon: LayoutDashboard },
  { href: "/dashboard/lowongan-saya", label: "Lowongan saya", short: "Lowongan", icon: ListChecks },
  { href: "/dashboard/pelamar", label: "Pelamar", short: "Pelamar", icon: Users },
  { href: "/dashboard/input-lowongan", label: "Pasang lowongan", short: "Pasang", icon: PlusCircle },
  { href: "/dashboard/dokumen", label: "Dokumen", short: "Dokumen", icon: FolderOpen },
  { href: "/dashboard/leaderboard", label: "Peringkat", short: "Peringkat", icon: Trophy },
];

export function isDashboardLinkActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}
