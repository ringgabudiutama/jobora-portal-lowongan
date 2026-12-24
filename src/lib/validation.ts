import { z } from "zod";

const opsional = z.string().trim().max(300).optional().or(z.literal(""));

export const lowonganSchema = z.object({
  namaPerusahaan: z.string().trim().min(2, "Nama perusahaan minimal 2 karakter"),
  websitePerusahaan: opsional,
  instagramPerusahaan: opsional,
  emailPerusahaan: z.string().trim().email("Format email perusahaan tidak valid").optional().or(z.literal("")),
  namaPIC: z.string().trim().min(2, "Nama PIC minimal 2 karakter"),
  whatsappPIC: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 9, "Nomor WhatsApp PIC tidak valid"),

  judul: z.string().trim().min(3, "Judul lowongan minimal 3 karakter"),
  tipePekerjaan: z.enum(["FULL_TIME", "PART_TIME", "KONTRAK", "MAGANG", "FREELANCE"], {
    errorMap: () => ({ message: "Pilih tipe pekerjaan" }),
  }),
  pengalaman: z.enum(
    ["FRESH_GRADUATE", "KURANG_1_TAHUN", "SATU_TIGA_TAHUN", "TIGA_LIMA_TAHUN", "LEBIH_5_TAHUN"],
    { errorMap: () => ({ message: "Pilih pengalaman" }) }
  ),
  pendidikanMinimal: z.enum(["SMA_SMK", "D3", "D4_S1", "S2", "TIDAK_DITENTUKAN"], {
    errorMap: () => ({ message: "Pilih pendidikan minimal" }),
  }),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal deadline wajib diisi")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "Tanggal deadline tidak valid"),
  gaji: opsional,
  kategori: z.string().trim().min(2, "Pilih kategori lowongan"),
  subkategori: opsional,
  provinsi: z.string().trim().min(2, "Pilih provinsi"),
  kabupatenKota: opsional,
  deskripsi: z.string().trim().min(20, "Deskripsi pekerjaan minimal 20 karakter"),
  persyaratan: z.string().trim().min(10, "Persyaratan minimal 10 karakter"),
  linkSumber: opsional,
  fotoUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  status: z.enum(["PUBLISH", "DITUTUP"]).optional(),
});

export type LowonganInput = z.infer<typeof lowonganSchema>;

/** Ubah input form menjadi data Prisma (string kosong → null). */
export function toLowonganData(d: Partial<LowonganInput>) {
  const nullable = (v?: string) => (v && v.trim() ? v.trim() : null);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(d)) {
    if (value === undefined) continue;
    if (key === "deadline") out.deadline = new Date(value as string);
    else if (
      [
        "websitePerusahaan",
        "instagramPerusahaan",
        "emailPerusahaan",
        "gaji",
        "subkategori",
        "kabupatenKota",
        "fotoUrl",
      ].includes(key)
    )
      out[key] = nullable(value as string);
    else if (key === "linkSumber") out.linkSumber = (value as string).trim();
    else out[key] = value;
  }
  return out;
}

export const lamaranSchema = z.object({
  lowonganId: z.string().min(1, "Lowongan tidak valid"),
  suratLamaran: z.string().trim().max(3000, "Surat lamaran maksimal 3000 karakter").optional().or(z.literal("")),
  setuju: z.literal(true, { errorMap: () => ({ message: "Setujui pengiriman data & dokumen ke perusahaan" }) }),
});

export const prosesLamaranSchema = z
  .object({
    status: z.enum(["DITINJAU", "WAWANCARA", "DITERIMA", "DITOLAK"]).optional(),
    pesanUntukPelamar: z.string().trim().max(2000).optional().or(z.literal("")),
    catatanInternal: z.string().trim().max(3000).optional().or(z.literal("")),
    jadwalWawancara: z.string().datetime({ offset: true, message: "Jadwal wawancara tidak valid" }).optional(),
    lokasiWawancara: z.string().trim().max(300).optional().or(z.literal("")),
  })
  .refine((d) => d.status !== "WAWANCARA" || (d.jadwalWawancara && d.lokasiWawancara), {
    message: "Isi jadwal dan lokasi/link wawancara",
  });
