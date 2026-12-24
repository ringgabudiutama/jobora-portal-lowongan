import { cache } from "react";
import { SignJWT } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, secretKey, verifyToken, type Role, type SessionPayload } from "@/lib/session";

export type { SessionPayload } from "@/lib/session";
export { SESSION_COOKIE } from "@/lib/session";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionCookie(user: {
  id: string;
  name: string;
  email: string;
  role: Role;
  sessionVersion: number;
}) {
  const payload: SessionPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    sv: user.sessionVersion,
  };
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey());

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/**
 * Sesi yang valid: token sah DAN akun masih ada DAN versi sesi cocok
 * (sesi lama otomatis gugur setelah password diganti/di-reset).
 * Dibungkus cache() supaya hanya 1 query per request.
 */
export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user
    .findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true, sessionVersion: true },
    })
    .catch(() => null);
  if (!user || user.sessionVersion !== (payload.sv ?? 0)) return null;

  return { userId: user.id, name: user.name, email: user.email, role: user.role, sv: user.sessionVersion };
});

/** Data verifikasi perusahaan untuk akun yang sedang login (null kalau bukan perusahaan). */
export const getVerifikasiPerusahaan = cache(async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      companyName: true,
      statusVerifikasi: true,
      catatanVerifikasi: true,
      logoUrl: true,
      diajukanPada: true,
    },
  });
});
