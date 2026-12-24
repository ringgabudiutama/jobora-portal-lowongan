import { prisma } from "@/lib/prisma";
import { appUrl, kirimEmail } from "@/lib/email";

type Kirim = {
  userId: string | string[];
  judul: string;
  pesan: string;
  link?: string;
  /** Kirim juga lewat email (untuk kejadian penting). */
  email?: boolean;
};

/**
 * Buat notifikasi di aplikasi (lonceng) dan, bila diminta, email.
 * Tidak pernah melempar error: kegagalan notifikasi tidak boleh menggagalkan aksi utama.
 */
export async function kirimNotifikasi({ userId, judul, pesan, link, email }: Kirim) {
  const ids = Array.isArray(userId) ? userId : [userId];
  if (ids.length === 0) return;
  try {
    await prisma.notifikasi.createMany({ data: ids.map((id) => ({ userId: id, judul, pesan, link })) });

    if (email) {
      const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { email: true, name: true } });
      await Promise.all(
        users.map((u) =>
          kirimEmail({
            to: u.email,
            subject: `${judul} | Jobora`,
            judul,
            isi: [`Halo ${u.name},`, pesan],
            tombol: link ? { label: "Buka di Jobora", url: `${appUrl()}${link}` } : undefined,
          })
        )
      );
    }
  } catch (err) {
    console.error("Gagal mengirim notifikasi:", err);
  }
}

/** Semua admin (untuk kejadian yang perlu ditindaklanjuti admin). */
export async function idAdmin() {
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  return admins.map((a) => a.id);
}
