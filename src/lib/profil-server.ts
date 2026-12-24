import { prisma } from "@/lib/prisma";
import { cekKelengkapanPelamar, pendidikanTertinggi } from "@/lib/profil";
import type { JenisBerkas } from "@/lib/berkas-meta";

/** Ambil profil lengkap pencari kerja beserta status kelengkapannya. */
export async function ambilProfilPelamar(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profilPelamar: true,
      pendidikan: { orderBy: { urutan: "asc" } },
      pengalamanKerja: { orderBy: { urutan: "asc" } },
      berkas: { where: { aktif: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!user) return null;
  const p = user.profilPelamar;
  const cek = cekKelengkapanPelamar({
    pribadi: !!p,
    pendidikan: user.pendidikan,
    pengalamanAda: user.pengalamanKerja.length > 0,
    tanpaPengalaman: p?.tanpaPengalaman ?? false,
    keahlian: p?.keahlian ?? [],
    berkasAda: user.berkas.map((b) => b.jenis as JenisBerkas),
  });
  return { user, profil: p, tertinggi: pendidikanTertinggi(user.pendidikan), ...cek };
}
