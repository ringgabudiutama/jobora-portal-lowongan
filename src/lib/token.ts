import { createHash, randomBytes } from "node:crypto";

/** Token acak untuk link reset password (dikirim via email). */
export function buatToken() {
  return randomBytes(32).toString("base64url");
}

/** Yang disimpan di database hanya hash-nya, jadi bocornya database tidak membocorkan link reset. */
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export const RESET_BERLAKU_MENIT = 30;
