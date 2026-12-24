// Aturan profil pencari kerja. Aman dipakai di server maupun browser.
import type { JenisBerkas } from "@/lib/berkas-meta";

export type Jenjang = "SMA" | "SMK" | "D1" | "D2" | "D3" | "D4" | "S1" | "S2" | "S3";

export const JENJANG: Record<Jenjang, { label: string; tingkat: number }> = {
  SMA: { label: "SMA / MA", tingkat: 1 },
  SMK: { label: "SMK", tingkat: 1 },
  D1: { label: "Diploma 1 (D1)", tingkat: 2 },
  D2: { label: "Diploma 2 (D2)", tingkat: 2 },
  D3: { label: "Diploma 3 (D3)", tingkat: 3 },
  D4: { label: "Sarjana Terapan (D4)", tingkat: 4 },
  S1: { label: "Sarjana (S1)", tingkat: 4 },
  S2: { label: "Magister (S2)", tingkat: 5 },
  S3: { label: "Doktor (S3)", tingkat: 6 },
};

export const JENIS_KELAMIN = { LAKI_LAKI: "Laki-laki", PEREMPUAN: "Perempuan" } as const;
export type JenisKelamin = keyof typeof JENIS_KELAMIN;

export const SIAP_BEKERJA = ["Segera", "Dalam 2 minggu", "Dalam 1 bulan", "Lebih dari 1 bulan"];

export type Pendidikan = {
  jenjang: Jenjang;
  institusi: string;
  jurusan?: string | null;
  tahunMasuk: number;
  tahunLulus?: number | null;
  masihStudi: boolean;
  nilai?: string | null;
};

/** Pendidikan tertinggi (yang sudah lulus diutamakan bila tingkatnya sama). */
export function pendidikanTertinggi<T extends Pendidikan>(list: T[]): T | null {
  if (!list.length) return null;
  return [...list].sort((a, b) => JENJANG[b.jenjang].tingkat - JENJANG[a.jenjang].tingkat || Number(a.masihStudi) - Number(b.masihStudi))[0];
}

/** Konversi ke enum pendidikan pada lamaran/lowongan (SMA_SMK, D3, D4_S1, S2). */
export function keEnumLamaran(p: Pendidikan | null): "SMA_SMK" | "D3" | "D4_S1" | "S2" | "TIDAK_DITENTUKAN" {
  if (!p) return "TIDAK_DITENTUKAN";
  // Yang masih studi dihitung dari jenjang sebelumnya; disederhanakan ke jenjang di bawahnya
  const t = JENJANG[p.jenjang].tingkat - (p.masihStudi ? 1 : 0);
  if (t >= 5) return "S2";
  if (t >= 4) return "D4_S1";
  if (t >= 3) return "D3";
  return "SMA_SMK";
}

/** Slot dokumen pencari kerja; ijazah atau keterangan studi tergantung status pendidikan tertinggi. */
export function slotDokumenPelamar(tertinggi: Pendidikan | null): { jenis: JenisBerkas; wajib: boolean }[] {
  const masih = tertinggi?.masihStudi ?? false;
  const kuliah = tertinggi ? JENJANG[tertinggi.jenjang].tingkat >= 2 : false;
  return [
    { jenis: "CV", wajib: true },
    { jenis: "KTP", wajib: true },
    masih ? { jenis: "KETERANGAN_STUDI", wajib: true } : { jenis: "IJAZAH", wajib: true },
    { jenis: "TRANSKRIP", wajib: kuliah },
    { jenis: "PAS_FOTO", wajib: false },
    { jenis: "SERTIFIKAT", wajib: false },
    { jenis: "SKCK", wajib: false },
    { jenis: "PORTOFOLIO", wajib: false },
  ];
}

export type ItemCekPelamar = { bagian: "pribadi" | "pendidikan" | "pengalaman" | "dokumen"; label: string; selesai: boolean; wajib: boolean };

export function cekKelengkapanPelamar(opts: {
  pribadi: boolean;
  pendidikan: Pendidikan[];
  pengalamanAda: boolean;
  tanpaPengalaman: boolean;
  keahlian: string[];
  berkasAda: JenisBerkas[];
}): { item: ItemCekPelamar[]; persen: number; siapMelamar: boolean } {
  const tertinggi = pendidikanTertinggi(opts.pendidikan);
  const item: ItemCekPelamar[] = [
    { bagian: "pribadi", label: "Data pribadi & alamat", selesai: opts.pribadi, wajib: true },
    { bagian: "pendidikan", label: "Riwayat pendidikan", selesai: opts.pendidikan.length > 0, wajib: true },
    { bagian: "pengalaman", label: "Pengalaman kerja (atau tandai fresh graduate)", selesai: opts.pengalamanAda || opts.tanpaPengalaman, wajib: true },
    { bagian: "pengalaman", label: "Minimal 3 keahlian", selesai: opts.keahlian.length >= 3, wajib: true },
  ];
  for (const s of slotDokumenPelamar(tertinggi)) {
    item.push({ bagian: "dokumen", label: s.jenis, selesai: opts.berkasAda.includes(s.jenis), wajib: s.wajib });
  }
  const wajib = item.filter((i) => i.wajib);
  const selesaiWajib = wajib.filter((i) => i.selesai).length;
  const bonus = item.filter((i) => !i.wajib && i.selesai).length;
  const persen = Math.min(100, Math.round((selesaiWajib / wajib.length) * 90 + Math.min(bonus, 2) * 5));
  return { item, persen, siapMelamar: selesaiWajib === wajib.length };
}

export function hitungUsia(lahir: Date) {
  const now = new Date();
  let u = now.getFullYear() - lahir.getFullYear();
  const m = now.getMonth() - lahir.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < lahir.getDate())) u--;
  return u;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const formatBulan = (d: Date | string) => {
  const x = new Date(d);
  return `${BULAN[x.getUTCMonth()]} ${x.getUTCFullYear()}`;
};
