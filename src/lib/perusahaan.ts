// Aturan data & dokumen perusahaan. Aman dipakai di server maupun browser.
import type { JenisBerkas } from "@/lib/berkas-meta";

export type BentukUsaha =
  | "PT"
  | "PT_PERORANGAN"
  | "CV"
  | "FIRMA"
  | "KOPERASI"
  | "YAYASAN"
  | "BUMN_BUMD"
  | "USAHA_PERSEORANGAN"
  | "INSTANSI_PEMERINTAH";

export const BENTUK_USAHA: Record<BentukUsaha, { label: string; contoh: string }> = {
  PT: { label: "Perseroan Terbatas (PT)", contoh: "PT Maju Bersama Indonesia" },
  PT_PERORANGAN: { label: "PT Perorangan", contoh: "PT Kopi Rakyat Nusantara" },
  CV: { label: "Persekutuan Komanditer (CV)", contoh: "CV Berkah Jaya Abadi" },
  FIRMA: { label: "Firma", contoh: "Firma Hukum Santoso & Rekan" },
  KOPERASI: { label: "Koperasi", contoh: "Koperasi Karyawan Sejahtera" },
  YAYASAN: { label: "Yayasan", contoh: "Yayasan Pendidikan Harapan" },
  BUMN_BUMD: { label: "BUMN / BUMD", contoh: "PT Air Minum Kota (Perseroda)" },
  USAHA_PERSEORANGAN: { label: "Usaha perseorangan / UMKM", contoh: "Mie Sinar Terang" },
  INSTANSI_PEMERINTAH: { label: "Instansi pemerintah", contoh: "Dinas Tenaga Kerja Kota Malang" },
};

export const JUMLAH_KARYAWAN = ["1–10", "11–50", "51–200", "201–500", "501–1.000", "Lebih dari 1.000"];

export type Syarat = {
  akta: boolean;
  sk: boolean;
  nib: boolean;
  npwp: boolean;
  suratKuasa: boolean;
  labelSk: string;
};

/** Dokumen legal yang wajib menurut bentuk usaha. */
export function syaratBentuk(b: BentukUsaha | null | undefined): Syarat {
  switch (b) {
    case "PT_PERORANGAN":
      return { akta: false, sk: true, nib: true, npwp: true, suratKuasa: false, labelSk: "Sertifikat pendaftaran PT Perorangan (AHU)" };
    case "USAHA_PERSEORANGAN":
      return { akta: false, sk: false, nib: true, npwp: true, suratKuasa: false, labelSk: "SK Kemenkumham" };
    case "INSTANSI_PEMERINTAH":
      return { akta: false, sk: false, nib: false, npwp: true, suratKuasa: true, labelSk: "SK Kemenkumham" };
    case "CV":
    case "FIRMA":
      return { akta: true, sk: true, nib: true, npwp: true, suratKuasa: false, labelSk: "Surat keterangan terdaftar (AHU)" };
    case "KOPERASI":
      return { akta: true, sk: true, nib: true, npwp: true, suratKuasa: false, labelSk: "SK pengesahan badan hukum koperasi" };
    default:
      return { akta: true, sk: true, nib: true, npwp: true, suratKuasa: false, labelSk: "SK pengesahan Kemenkumham" };
  }
}

/** Urutan slot dokumen untuk perusahaan, beserta wajib/tidaknya. */
export function slotDokumenPerusahaan(b: BentukUsaha | null | undefined): { jenis: JenisBerkas; wajib: boolean; label?: string }[] {
  const s = syaratBentuk(b);
  const slot: { jenis: JenisBerkas; wajib: boolean; label?: string }[] = [];
  if (s.nib) slot.push({ jenis: "NIB", wajib: s.nib });
  slot.push({ jenis: "NPWP_PERUSAHAAN", wajib: s.npwp });
  if (s.akta) slot.push({ jenis: "AKTA_PENDIRIAN", wajib: true });
  if (s.akta) slot.push({ jenis: "AKTA_PERUBAHAN", wajib: false });
  if (s.sk) slot.push({ jenis: "SK_KEMENKUMHAM", wajib: true, label: s.labelSk });
  slot.push({ jenis: "KTP_PENANGGUNG_JAWAB", wajib: true });
  slot.push({ jenis: "SURAT_KUASA", wajib: s.suratKuasa });
  return slot;
}

export type DataPerusahaan = {
  companyName: string | null;
  bentukUsaha: BentukUsaha | null;
  bidangUsaha: string | null;
  tahunBerdiri: number | null;
  jumlahKaryawan: string | null;
  deskripsiPerusahaan: string | null;
  provinsiPerusahaan: string | null;
  kotaPerusahaan: string | null;
  alamatPerusahaan: string | null;
  kodePosPerusahaan: string | null;
  teleponKantor: string | null;
  emailPerusahaan: string | null;
  nib: string | null;
  npwpPerusahaan: string | null;
  noAktaPendirian: string | null;
  tanggalAktaPendirian: Date | string | null;
  notarisAkta: string | null;
  noSkKemenkumham: string | null;
  name: string;
  jabatan: string | null;
  nikPenanggungJawab: string | null;
};

export type ItemCek = { bagian: "profil" | "alamat" | "legalitas" | "dokumen"; label: string; selesai: boolean };

/** Daftar periksa kelengkapan sebelum perusahaan bisa mengajukan verifikasi. */
export function cekKelengkapanPerusahaan(d: DataPerusahaan, berkasAda: JenisBerkas[]): ItemCek[] {
  const s = syaratBentuk(d.bentukUsaha);
  const ada = (v: unknown) => (typeof v === "string" ? v.trim().length > 0 : v != null);
  const item: ItemCek[] = [
    { bagian: "profil", label: "Nama resmi & bentuk usaha", selesai: ada(d.companyName) && ada(d.bentukUsaha) },
    { bagian: "profil", label: "Bidang usaha, tahun berdiri & jumlah karyawan", selesai: ada(d.bidangUsaha) && ada(d.tahunBerdiri) && ada(d.jumlahKaryawan) },
    { bagian: "profil", label: "Deskripsi perusahaan", selesai: (d.deskripsiPerusahaan ?? "").trim().length >= 50 },
    { bagian: "alamat", label: "Alamat lengkap & kode pos", selesai: ada(d.provinsiPerusahaan) && ada(d.kotaPerusahaan) && ada(d.alamatPerusahaan) && ada(d.kodePosPerusahaan) },
    { bagian: "alamat", label: "Telepon & email kantor", selesai: ada(d.teleponKantor) && ada(d.emailPerusahaan) },
  ];
  if (s.nib) item.push({ bagian: "legalitas", label: "Nomor NIB", selesai: /^\d{13}$/.test(d.nib ?? "") });
  if (s.npwp) item.push({ bagian: "legalitas", label: "Nomor NPWP perusahaan", selesai: /^\d{15,16}$/.test(d.npwpPerusahaan ?? "") });
  if (s.akta) item.push({ bagian: "legalitas", label: "Data akta pendirian", selesai: ada(d.noAktaPendirian) && ada(d.tanggalAktaPendirian) && ada(d.notarisAkta) });
  if (s.sk) item.push({ bagian: "legalitas", label: `Nomor ${s.labelSk}`, selesai: ada(d.noSkKemenkumham) });
  item.push({ bagian: "legalitas", label: "Data penanggung jawab (jabatan & NIK)", selesai: ada(d.jabatan) && /^\d{16}$/.test(d.nikPenanggungJawab ?? "") });
  for (const slot of slotDokumenPerusahaan(d.bentukUsaha)) {
    if (slot.wajib) item.push({ bagian: "dokumen", label: `Dokumen ${slot.label ?? labelJenis(slot.jenis)}`, selesai: berkasAda.includes(slot.jenis) });
  }
  return item;
}

const LABEL_SINGKAT: Partial<Record<JenisBerkas, string>> = {
  NIB: "NIB",
  NPWP_PERUSAHAAN: "NPWP",
  AKTA_PENDIRIAN: "akta pendirian",
  SK_KEMENKUMHAM: "SK Kemenkumham",
  KTP_PENANGGUNG_JAWAB: "KTP penanggung jawab",
  SURAT_KUASA: "surat tugas",
};
const labelJenis = (j: JenisBerkas) => LABEL_SINGKAT[j] ?? j;

/** Field yang dikunci saat verifikasi sedang ditinjau atau sudah disetujui. */
export const FIELD_LEGAL = [
  "companyName",
  "bentukUsaha",
  "nib",
  "npwpPerusahaan",
  "noAktaPendirian",
  "tanggalAktaPendirian",
  "notarisAkta",
  "noSkKemenkumham",
  "nikPenanggungJawab",
] as const;

export const formatNpwp = (v: string | null | undefined) => {
  const d = (v ?? "").replace(/\D/g, "");
  if (d.length === 15) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}.${d.slice(8, 9)}-${d.slice(9, 12)}.${d.slice(12)}`;
  return d || "-";
};

/** Tampilkan NIK dengan sebagian angka disamarkan. */
export const samarkanNik = (v: string | null | undefined) => (v && v.length === 16 ? `${v.slice(0, 6)}******${v.slice(12)}` : v || "-");
