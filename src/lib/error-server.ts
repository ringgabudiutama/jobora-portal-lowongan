/**
 * Pesan error server yang ramah. Saat dijalankan di komputer sendiri (bukan production),
 * penyebab umum ditulis jelas supaya pengembang langsung tahu cara memperbaikinya.
 */
export function pesanErrorServer(err: unknown, umum = "Server sedang bermasalah, coba beberapa saat lagi"): string {
  if (process.env.NODE_ENV === "production") return umum;
  const e = err as { code?: string; name?: string; message?: string } | null;
  const msg = e?.message ?? "";
  // Kolom/tabel belum ada di database (schema baru belum diterapkan)
  if (e?.code === "P2021" || e?.code === "P2022" || /does not exist in the current database|column .* does not exist|relation .* does not exist/i.test(msg)) {
    return "Database belum diperbarui ke versi terbaru. Hentikan server (Ctrl+C), jalankan `npx prisma db push`, lalu `npm run dev` lagi.";
  }
  // Nilai enum baru belum ada di database
  if (/invalid input value for enum|Value .* not found in enum/i.test(msg)) {
    return "Database belum diperbarui ke versi terbaru. Jalankan `npx prisma db push`, lalu restart server.";
  }
  // Tidak bisa terhubung ke database
  if (e?.name === "PrismaClientInitializationError" || /Can't reach database|DATABASE_URL|P1001|P1000/i.test(msg)) {
    return "Tidak bisa terhubung ke database. Pastikan file .env ada dan DATABASE_URL benar, lalu restart server.";
  }
  // Prisma Client lama (belum digenerate ulang setelah update)
  if (/Unknown (arg|argument|field)|Invalid `prisma\./i.test(msg)) {
    return "Prisma Client belum diperbarui. Hentikan server, jalankan `npx prisma generate`, lalu `npm run dev` lagi.";
  }
  return `${umum} (detail di terminal: ${msg.split("\n").filter(Boolean).slice(-1)[0]?.slice(0, 160) ?? "tidak diketahui"})`;
}
