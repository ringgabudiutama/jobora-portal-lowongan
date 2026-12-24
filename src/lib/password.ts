// Aturan password dipakai di form (client) dan API (server) supaya selalu sama.

export const PASSWORD_MIN = 8;

export type CekPassword = { ok: boolean; pesan: string | null; skor: 0 | 1 | 2 | 3 | 4 };

export function cekPassword(pw: string, konteks: { email?: string; nama?: string } = {}): CekPassword {
  let skor = 0;
  if (pw.length >= PASSWORD_MIN) skor++;
  if (pw.length >= 12) skor++;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) skor++;
  if (/[^a-z0-9]/i.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) skor++;

  const lower = pw.toLowerCase();
  const emailNama = konteks.email?.split("@")[0]?.toLowerCase();

  let pesan: string | null = null;
  if (pw.length < PASSWORD_MIN) pesan = `Password minimal ${PASSWORD_MIN} karakter`;
  else if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) pesan = "Password harus berisi huruf dan angka";
  else if (["password", "12345678", "qwerty", "jobora", "karirku"].some((k) => lower.includes(k)))
    pesan = "Password terlalu mudah ditebak";
  else if (emailNama && emailNama.length >= 4 && lower.includes(emailNama))
    pesan = "Password jangan memuat bagian dari email";

  return { ok: pesan === null, pesan, skor: Math.min(4, skor) as CekPassword["skor"] };
}

export const LABEL_SKOR = ["Sangat lemah", "Lemah", "Cukup", "Kuat", "Sangat kuat"];
