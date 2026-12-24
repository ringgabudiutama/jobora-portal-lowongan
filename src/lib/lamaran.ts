export type StatusLamaran = "DIKIRIM" | "DITINJAU" | "WAWANCARA" | "DITERIMA" | "DITOLAK" | "DIBATALKAN";

export const STATUS_LAMARAN: Record<
  StatusLamaran,
  { label: string; labelPerusahaan: string; pesanPelamar: string; badge: string; final: boolean }
> = {
  DIKIRIM: {
    label: "Terkirim",
    labelPerusahaan: "Baru",
    pesanPelamar: "Lamaranmu sudah diterima sistem dan menunggu ditinjau perusahaan.",
    badge: "badge-brand",
    final: false,
  },
  DITINJAU: {
    label: "Sedang ditinjau",
    labelPerusahaan: "Ditinjau",
    pesanPelamar: "Perusahaan sedang meninjau CV dan data dirimu.",
    badge: "badge bg-sky-50 text-sky-800",
    final: false,
  },
  WAWANCARA: {
    label: "Undangan wawancara",
    labelPerusahaan: "Wawancara",
    pesanPelamar: "Kamu diundang wawancara. Cek jadwal dan lokasinya di bawah.",
    badge: "badge bg-violet-50 text-violet-800",
    final: false,
  },
  DITERIMA: {
    label: "Diterima",
    labelPerusahaan: "Diterima",
    pesanPelamar: "Selamat, kamu diterima. Perusahaan akan menghubungimu untuk langkah selanjutnya.",
    badge: "badge-success",
    final: true,
  },
  DITOLAK: {
    label: "Tidak dilanjutkan",
    labelPerusahaan: "Ditolak",
    pesanPelamar: "Perusahaan belum bisa melanjutkan lamaranmu untuk posisi ini.",
    badge: "badge-danger",
    final: true,
  },
  DIBATALKAN: {
    label: "Dibatalkan",
    labelPerusahaan: "Dibatalkan pelamar",
    pesanPelamar: "Kamu membatalkan lamaran ini.",
    badge: "badge-muted",
    final: true,
  },
};

/** Status berikutnya yang boleh dipilih perusahaan dari status saat ini. */
export const TRANSISI: Record<StatusLamaran, StatusLamaran[]> = {
  DIKIRIM: ["DITINJAU", "DITOLAK"],
  DITINJAU: ["WAWANCARA", "DITERIMA", "DITOLAK"],
  WAWANCARA: ["DITERIMA", "DITOLAK", "WAWANCARA"],
  DITERIMA: [],
  DITOLAK: [],
  DIBATALKAN: [],
};

/** Label tombol aksi perusahaan untuk tiap status tujuan. */
export const AKSI_LABEL: Record<StatusLamaran, string> = {
  DIKIRIM: "Kirim",
  DITINJAU: "Mulai tinjau",
  WAWANCARA: "Undang wawancara",
  DITERIMA: "Terima",
  DITOLAK: "Tolak",
  DIBATALKAN: "Batalkan",
};

/** Pelamar boleh membatalkan selama belum masuk tahap wawancara. */
export const BISA_DIBATALKAN: StatusLamaran[] = ["DIKIRIM", "DITINJAU"];

/** Tahapan yang ditampilkan di stepper. */
export const TAHAPAN = [
  { key: "DIKIRIM", label: "Terkirim" },
  { key: "DITINJAU", label: "Ditinjau" },
  { key: "WAWANCARA", label: "Wawancara" },
  { key: "HASIL", label: "Keputusan" },
] as const;

export function indexTahap(status: StatusLamaran) {
  return { DIKIRIM: 0, DITINJAU: 1, WAWANCARA: 2, DITERIMA: 3, DITOLAK: 3, DIBATALKAN: 3 }[status];
}

export const STATUS_FILTER_PERUSAHAAN: { key: StatusLamaran | "SEMUA"; label: string }[] = [
  { key: "SEMUA", label: "Semua" },
  { key: "DIKIRIM", label: "Baru" },
  { key: "DITINJAU", label: "Ditinjau" },
  { key: "WAWANCARA", label: "Wawancara" },
  { key: "DITERIMA", label: "Diterima" },
  { key: "DITOLAK", label: "Ditolak" },
  { key: "DIBATALKAN", label: "Dibatalkan" },
];

export function formatJadwal(date: Date | string) {
  const d = new Date(date);
  const tanggal = d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const jam = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  return `${tanggal}, pukul ${jam} WIB`;
}

export function formatWaktuLengkap(date: Date | string) {
  const d = new Date(date);
  return `${d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })}, ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}`;
}
