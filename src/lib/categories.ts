type Kategori = { nama: string; icon: string; alias?: readonly string[] };

// `alias` menampung nama kategori lama yang mungkin sudah tersimpan di database,
// supaya data lama tetap muncul saat difilter tanpa perlu migrasi.
export const KATEGORI_LOWONGAN: readonly Kategori[] = [
  { nama: "Teknologi & IT", icon: "cpu" },
  { nama: "Komunikasi & Marketing", icon: "megaphone" },
  { nama: "Administrasi & Sekretaris", icon: "clipboard-list" },
  { nama: "Keuangan & Akuntansi", icon: "landmark" },
  { nama: "Retail & Perdagangan", icon: "shopping-bag" },
  { nama: "Perhotelan, F&B & Pariwisata", icon: "hotel", alias: ["Perhotelan & Perhotelan"] },
  { nama: "Pelayanan Pelanggan", icon: "headset", alias: ["Pelayanan Pelanggan & Hospitality"] },
  { nama: "Manufaktur & Produksi", icon: "factory" },
  { nama: "Transportasi & Logistik", icon: "truck", alias: ["Logistik"] },
  { nama: "Pendidikan & Pelatihan", icon: "graduation-cap" },
  { nama: "Kesehatan & Medis", icon: "heart-pulse" },
  { nama: "Konstruksi & Teknik", icon: "hard-hat" },
  { nama: "Pertanian & Perikanan", icon: "sprout" },
];

/** Semua nilai di DB yang termasuk dalam satu kategori (nama + alias lama). */
export function kategoriValues(nama: string): string[] {
  const k = KATEGORI_LOWONGAN.find((x) => x.nama === nama);
  return k ? [k.nama, ...(k.alias ?? [])] : [nama];
}

/** Ubah nama kategori lama di DB menjadi nama kategori saat ini. */
export function normalizeKategori(nama: string): string {
  const k = KATEGORI_LOWONGAN.find((x) => x.nama === nama || x.alias?.includes(nama));
  return k?.nama ?? nama;
}

export const PROVINSI_LIST = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Bengkulu",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Lampung",
  "Banten",
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
];

export const TIPE_PEKERJAAN_LABEL: Record<string, string> = {
  FULL_TIME: "Full Time",
  PART_TIME: "Part Time",
  KONTRAK: "Kontrak",
  MAGANG: "Magang",
  FREELANCE: "Freelance",
};

export const PENGALAMAN_LABEL: Record<string, string> = {
  FRESH_GRADUATE: "Fresh Graduate",
  KURANG_1_TAHUN: "Kurang dari 1 tahun",
  SATU_TIGA_TAHUN: "1 – 3 tahun",
  TIGA_LIMA_TAHUN: "3 – 5 tahun",
  LEBIH_5_TAHUN: "Lebih dari 5 tahun",
};

export const PENDIDIKAN_LABEL: Record<string, string> = {
  SMA_SMK: "SMA / SMK",
  D3: "D3",
  D4_S1: "D4 / S1",
  S2: "S2",
  TIDAK_DITENTUKAN: "Tidak ditentukan",
};
