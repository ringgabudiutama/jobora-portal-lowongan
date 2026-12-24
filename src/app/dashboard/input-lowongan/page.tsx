import LowonganForm from "@/components/LowonganForm";
import Link from "next/link";
import { Lock } from "lucide-react";
import { getSession, getVerifikasiPerusahaan } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pasang Lowongan" };

export default async function InputLowonganPage() {
  const session = await getSession();
  if (!session) return null;

  const verif = await getVerifikasiPerusahaan(session.userId);
  if (verif?.statusVerifikasi !== "DISETUJUI") {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <Lock size={30} className="mx-auto text-tinta-400" />
        <h1 className="mt-3 text-2xl font-extrabold">Pasang lowongan belum tersedia</h1>
        <p className="mt-2 text-sm text-tinta-500">
          Perusahaanmu perlu terverifikasi admin dulu supaya lowongan yang tayang di Jobora terjamin berasal dari perusahaan resmi.
        </p>
        <Link href="/dashboard/verifikasi" className="btn-primary mt-5">Buka halaman verifikasi</Link>
      </div>
    );
  }

  // Isi otomatis data perusahaan dari profil / lowongan terakhir supaya tidak mengetik ulang
  const [user, terakhir] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, whatsapp: true, companyName: true, email: true, websitePerusahaan: true, kotaPerusahaan: true },
    }),
    prisma.lowongan.findFirst({
      where: { marketerId: session.userId },
      orderBy: { createdAt: "desc" },
      select: {
        namaPerusahaan: true, websitePerusahaan: true, instagramPerusahaan: true, emailPerusahaan: true,
        namaPIC: true, whatsappPIC: true,
      },
    }),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title sm:text-[2.25rem]">Pasang lowongan baru</h1>
        <p className="page-subtitle">Lowongan langsung tayang di halaman publik setelah dipublikasikan.</p>
      </div>
      <div className="max-w-3xl">
        <LowonganForm
          mode="create"
          initialData={{
            namaPerusahaan: terakhir?.namaPerusahaan ?? user?.companyName ?? "",
            websitePerusahaan: terakhir?.websitePerusahaan ?? user?.websitePerusahaan ?? "",
            instagramPerusahaan: terakhir?.instagramPerusahaan ?? "",
            emailPerusahaan: terakhir?.emailPerusahaan ?? user?.email ?? "",
            namaPIC: terakhir?.namaPIC ?? user?.name ?? "",
            whatsappPIC: terakhir?.whatsappPIC ?? user?.whatsapp ?? "",
          }}
        />
      </div>
    </div>
  );
}
