export const ALASAN_LAPORAN = [
  "Meminta biaya / transfer uang",
  "Informasi palsu atau menyesatkan",
  "Perusahaan tidak jelas / mencurigakan",
  "Konten tidak pantas",
  "Lowongan sudah tidak tersedia",
  "Lainnya",
] as const;

export const LABEL_STATUS_LAPORAN: Record<string, { label: string; badge: string }> = {
  BARU: { label: "Baru", badge: "badge-warning" },
  DITINDAKLANJUTI: { label: "Ditindaklanjuti", badge: "badge-success" },
  DIABAIKAN: { label: "Diabaikan", badge: "badge-muted" },
};

export const LABEL_VERIFIKASI: Record<string, { label: string; badge: string }> = {
  BELUM_DIAJUKAN: { label: "Belum mengajukan", badge: "badge-muted" },
  MENUNGGU: { label: "Menunggu verifikasi", badge: "badge-warning" },
  DISETUJUI: { label: "Terverifikasi", badge: "badge-success" },
  DITOLAK: { label: "Ditolak", badge: "badge-danger" },
};
