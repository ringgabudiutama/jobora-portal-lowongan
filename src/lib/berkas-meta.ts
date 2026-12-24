// Metadata jenis berkas. Aman dipakai di server maupun browser.

export type JenisBerkas =
  | "NIB"
  | "NPWP_PERUSAHAAN"
  | "AKTA_PENDIRIAN"
  | "AKTA_PERUBAHAN"
  | "SK_KEMENKUMHAM"
  | "KTP_PENANGGUNG_JAWAB"
  | "SURAT_KUASA"
  | "CV"
  | "KTP"
  | "IJAZAH"
  | "TRANSKRIP"
  | "KETERANGAN_STUDI"
  | "PAS_FOTO"
  | "SERTIFIKAT"
  | "SKCK"
  | "PORTOFOLIO";

export const MAX_BERKAS_MB = 5;

const PDF = ["application/pdf"];
const GAMBAR = ["image/jpeg", "image/png"];
const PDF_GAMBAR = [...PDF, ...GAMBAR];

export type MetaBerkas = {
  label: string;
  ket: string;
  untuk: "MARKETER" | "PENCARI_KERJA";
  tipe: string[];
  /** Boleh lebih dari satu file aktif (misal sertifikat). */
  banyak?: boolean;
};

export const META_BERKAS: Record<JenisBerkas, MetaBerkas> = {
  NIB: {
    label: "NIB (Nomor Induk Berusaha)",
    ket: "Unduh dari oss.go.id. Nama dan nomor harus sama dengan isian.",
    untuk: "MARKETER",
    tipe: PDF_GAMBAR,
  },
  NPWP_PERUSAHAAN: {
    label: "NPWP perusahaan",
    ket: "Kartu atau surat keterangan terdaftar NPWP badan.",
    untuk: "MARKETER",
    tipe: PDF_GAMBAR,
  },
  AKTA_PENDIRIAN: {
    label: "Akta pendirian",
    ket: "Salinan akta notaris pendirian, semua halaman dalam satu PDF.",
    untuk: "MARKETER",
    tipe: PDF,
  },
  AKTA_PERUBAHAN: {
    label: "Akta perubahan terakhir",
    ket: "Kalau ada perubahan pengurus, alamat, atau modal setelah pendirian.",
    untuk: "MARKETER",
    tipe: PDF,
  },
  SK_KEMENKUMHAM: {
    label: "SK Kemenkumham",
    ket: "SK pengesahan atau surat keterangan terdaftar dari AHU Kemenkumham.",
    untuk: "MARKETER",
    tipe: PDF_GAMBAR,
  },
  KTP_PENANGGUNG_JAWAB: {
    label: "KTP penanggung jawab",
    ket: "KTP orang yang mendaftarkan akun ini. Hanya dilihat admin.",
    untuk: "MARKETER",
    tipe: PDF_GAMBAR,
  },
  SURAT_KUASA: {
    label: "Surat kuasa / surat tugas",
    ket: "Bermeterai dan ditandatangani pimpinan, menunjukmu mengelola rekrutmen di Jobora.",
    untuk: "MARKETER",
    tipe: PDF_GAMBAR,
  },
  CV: { label: "CV / daftar riwayat hidup", ket: "PDF, maksimal 2 halaman lebih baik.", untuk: "PENCARI_KERJA", tipe: PDF },
  KTP: { label: "KTP", ket: "Foto jelas, tidak terpotong. Hanya dibuka perusahaan yang kamu lamar.", untuk: "PENCARI_KERJA", tipe: PDF_GAMBAR },
  IJAZAH: { label: "Ijazah terakhir", ket: "Scan ijazah pendidikan terakhir yang sudah lulus.", untuk: "PENCARI_KERJA", tipe: PDF_GAMBAR },
  TRANSKRIP: { label: "Transkrip nilai", ket: "Transkrip nilai pendidikan terakhir.", untuk: "PENCARI_KERJA", tipe: PDF_GAMBAR },
  KETERANGAN_STUDI: {
    label: "Surat keterangan aktif kuliah / KTM",
    ket: "Pengganti ijazah kalau kamu masih kuliah atau sekolah.",
    untuk: "PENCARI_KERJA",
    tipe: PDF_GAMBAR,
  },
  PAS_FOTO: { label: "Pas foto", ket: "Foto formal latar polos, JPG atau PNG.", untuk: "PENCARI_KERJA", tipe: GAMBAR },
  SERTIFIKAT: {
    label: "Sertifikat pendukung",
    ket: "Pelatihan, kursus, lomba, atau kompetensi. Boleh lebih dari satu.",
    untuk: "PENCARI_KERJA",
    tipe: PDF_GAMBAR,
    banyak: true,
  },
  SKCK: { label: "SKCK", ket: "Kalau sudah punya. Beberapa perusahaan memintanya.", untuk: "PENCARI_KERJA", tipe: PDF_GAMBAR },
  PORTOFOLIO: { label: "Portofolio", ket: "Contoh hasil kerja dalam PDF.", untuk: "PENCARI_KERJA", tipe: PDF },
};

export const JENIS_BERKAS = Object.keys(META_BERKAS) as JenisBerkas[];

export function labelTipe(tipe: string[]) {
  const pdf = tipe.includes("application/pdf");
  const img = tipe.some((t) => t.startsWith("image/"));
  return pdf && img ? "PDF, JPG, atau PNG" : pdf ? "PDF" : "JPG atau PNG";
}

export function formatUkuran(byte: number) {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Data berkas yang boleh dikirim ke browser (tanpa lokasi penyimpanan). */
export type BerkasPublik = {
  id: string;
  jenis: JenisBerkas;
  namaFile: string;
  mime: string;
  ukuran: number;
  keterangan: string | null;
  createdAt: string;
};

export const urlBerkas = (id: string) => `/api/berkas/${id}`;
