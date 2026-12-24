// Deadline disimpan sebagai tanggal (00:00 UTC). Lowongan dianggap masih buka
// sampai akhir hari tersebut waktu Indonesia Barat (00:00 UTC + 17 jam = 24:00 WIB).
const DEADLINE_GRACE_MS = 17 * 60 * 60 * 1000;

export function deadlineThreshold() {
  return new Date(Date.now() - DEADLINE_GRACE_MS);
}

export function isExpired(deadline: Date | string) {
  return new Date(deadline).getTime() + DEADLINE_GRACE_MS <= Date.now();
}

export function sisaHari(deadline: Date | string) {
  const end = new Date(deadline).getTime() + DEADLINE_GRACE_MS;
  return Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
}

/** Format tanggal deadline (disimpan sebagai tanggal UTC). */
export function formatTanggal(date: Date | string) {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Format waktu kejadian (createdAt dll) dalam WIB. */
export function formatWaktu(date: Date | string) {
  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export function formatRelatif(date: Date | string) {
  const diffMs = Date.now() - new Date(date).getTime();
  const menit = Math.floor(diffMs / 60000);
  if (menit < 1) return "Baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.floor(jam / 24);
  if (hari === 1) return "Kemarin";
  if (hari < 30) return `${hari} hari lalu`;
  return formatWaktu(date);
}

export function formatAngka(n: number) {
  return n.toLocaleString("id-ID");
}

/** Tampilkan gaji. Angka polos seperti "3500000" diformat jadi "Rp 3.500.000". */
export function formatGaji(gaji?: string | null) {
  if (!gaji || !gaji.trim()) return null;
  const g = gaji.trim();
  if (/^rp/i.test(g)) return g;
  if (/^[\d.\s,–-]+$/.test(g)) {
    const parts = g.split(/\s*[–-]\s*/).map((p) => {
      const digits = p.replace(/\D/g, "");
      return digits ? Number(digits).toLocaleString("id-ID") : p;
    });
    return `Rp ${parts.join(" – ")}`;
  }
  return g;
}

export function waLink(nomor: string, pesan?: string) {
  const cleaned = nomor.replace(/\D/g, "").replace(/^0/, "62");
  const text = pesan ? `?text=${encodeURIComponent(pesan)}` : "";
  return `https://wa.me/${cleaned}${text}`;
}

/** Pastikan URL punya protokol supaya link eksternal bisa diklik. */
export function normalizeUrl(url?: string | null) {
  if (!url || !url.trim()) return null;
  const u = url.trim();
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

export function displayUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

export function instagramUrl(handle?: string | null) {
  if (!handle || !handle.trim()) return null;
  const h = handle.trim();
  if (/instagram\.com/i.test(h)) return normalizeUrl(h);
  return `https://instagram.com/${h.replace(/^@/, "")}`;
}

export function initials(nama: string) {
  const words = nama
    .replace(/^(PT|CV|UD|PD)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return (words[0]?.[0] ?? "K").concat(words[1]?.[0] ?? "").toUpperCase();
}

/** Baca JSON response dengan aman (server error kadang mengembalikan HTML). */
export async function readJson<T = Record<string, unknown>>(res: Response): Promise<T & { error?: string }> {
  try {
    return (await res.json()) as T & { error?: string };
  } catch {
    return { error: res.ok ? undefined : `Terjadi kesalahan server (${res.status})` } as T & { error?: string };
  }
}

export type StatusTampil = "AKTIF" | "BERAKHIR" | "DITUTUP";

export function statusLowongan(l: { status: string; deadline: Date | string }): StatusTampil {
  if (l.status === "DITUTUP") return "DITUTUP";
  if (isExpired(l.deadline)) return "BERAKHIR";
  return "AKTIF";
}

/** Hanya izinkan redirect ke path internal (mencegah open redirect). */
export function safeRedirect(path: string | null | undefined, fallback: string) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return fallback;
  return path;
}
