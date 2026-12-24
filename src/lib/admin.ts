import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

/** Pastikan pemanggil API adalah admin. Mengembalikan sesi, atau response 403. */
export async function wajibAdmin() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return { session: null, tolak: NextResponse.json({ error: "Khusus admin" }, { status: 403 }) } as const;
  }
  return { session, tolak: null } as const;
}
