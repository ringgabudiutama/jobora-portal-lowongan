import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

// Sesi dicek ke database (bukan hanya token), jadi sesi lama setelah ganti password ditolak di sini.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/auth/login?redirect=/notifikasi");
  return children;
}
