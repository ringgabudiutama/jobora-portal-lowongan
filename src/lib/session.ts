// Edge-safe: hanya memakai `jose`, sehingga aman di-import oleh middleware.
import { jwtVerify } from "jose";

export const SESSION_COOKIE = "jobora_session";

export type Role = "MARKETER" | "PENCARI_KERJA" | "ADMIN";

export type SessionPayload = {
  userId: string;
  name: string;
  email: string;
  role: Role;
  /** Versi sesi; kalau password diganti, versi naik dan token lama ditolak. */
  sv: number;
};

const PLACEHOLDER = ["", "replace-with-a-long-random-string"];

export const secretKey = () => {
  const secret = process.env.AUTH_SECRET ?? "";
  if (PLACEHOLDER.includes(secret) || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "AUTH_SECRET belum diatur. Isi dengan string acak minimal 32 karakter (contoh: openssl rand -base64 32)."
      );
    }
    return new TextEncoder().encode("dev-only-fallback-secret-change-me-0123456789");
  }
  return new TextEncoder().encode(secret);
};

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/** Halaman awal setelah login sesuai role. */
export function homeForRole(role: Role) {
  return role === "ADMIN" ? "/admin" : role === "MARKETER" ? "/dashboard" : "/loker";
}
