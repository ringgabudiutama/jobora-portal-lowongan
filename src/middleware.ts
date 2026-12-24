import { NextRequest, NextResponse } from "next/server";
import { verifyToken, SESSION_COOKIE, homeForRole, type Role } from "@/lib/session";

// Area yang wajib login, beserta role yang boleh masuk
const AREA: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/dashboard", roles: ["MARKETER"] },
  { prefix: "/loker-saya", roles: ["PENCARI_KERJA"] },
  { prefix: "/lamaran", roles: ["PENCARI_KERJA"] },
  { prefix: "/profil", roles: ["PENCARI_KERJA"] },
  { prefix: "/akun", roles: ["ADMIN", "MARKETER", "PENCARI_KERJA"] },
  { prefix: "/notifikasi", roles: ["ADMIN", "MARKETER", "PENCARI_KERJA"] },
];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const area = AREA.find((a) => pathname === a.prefix || pathname.startsWith(a.prefix + "/"));
  if (!area) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifyToken(token) : null;

  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    url.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(url);
  }

  if (!area.roles.includes(session.role)) {
    const url = req.nextUrl.clone();
    url.pathname = homeForRole(session.role);
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/loker-saya/:path*",
    "/lamaran/:path*",
    "/profil/:path*",
    "/akun/:path*",
    "/notifikasi/:path*",
  ],
};
