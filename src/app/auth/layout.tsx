import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { homeForRole } from "@/lib/session";

// Pengguna yang sudah login tidak perlu melihat halaman masuk/daftar lagi.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (session) redirect(homeForRole(session.role));
  return children;
}
