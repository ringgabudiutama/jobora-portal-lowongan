"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DASHBOARD_LINKS, isDashboardLinkActive } from "@/components/dashboardNav";

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-garis bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Menu dashboard"
    >
      {DASHBOARD_LINKS.map((link) => {
        const Icon = link.icon;
        const active = isDashboardLinkActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ${active ? "text-kobalt-600" : "text-tinta-500"}`}
          >
            <Icon size={20} />
            {link.short}
          </Link>
        );
      })}
    </nav>
  );
}
