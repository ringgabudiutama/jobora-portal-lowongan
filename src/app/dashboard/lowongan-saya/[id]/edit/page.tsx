import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import LowonganForm from "@/components/LowonganForm";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { normalizeKategori } from "@/lib/categories";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit Lowongan" };

export default async function EditLowonganPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return null;

  const l = await prisma.lowongan.findUnique({ where: { id } });
  if (!l || l.marketerId !== session.userId) notFound();

  return (
    <div>
      <Link href={`/dashboard/lowongan-saya/${l.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-brand-600">
        <ArrowLeft size={15} /> Kembali ke detail lowongan
      </Link>
      <div className="mb-6">
        <h1 className="page-title sm:text-[2.25rem]">Edit lowongan</h1>
        <p className="page-subtitle">{l.judul}</p>
      </div>
      <div className="max-w-3xl">
        <LowonganForm
          mode="edit"
          lowonganId={l.id}
          initialData={{
            namaPerusahaan: l.namaPerusahaan,
            websitePerusahaan: l.websitePerusahaan ?? "",
            instagramPerusahaan: l.instagramPerusahaan ?? "",
            emailPerusahaan: l.emailPerusahaan ?? "",
            namaPIC: l.namaPIC,
            whatsappPIC: l.whatsappPIC,
            judul: l.judul,
            tipePekerjaan: l.tipePekerjaan,
            pengalaman: l.pengalaman,
            pendidikanMinimal: l.pendidikanMinimal,
            deadline: new Date(l.deadline).toISOString().slice(0, 10),
            gaji: l.gaji ?? "",
            kategori: normalizeKategori(l.kategori),
            subkategori: l.subkategori ?? "",
            provinsi: l.provinsi,
            kabupatenKota: l.kabupatenKota ?? "",
            deskripsi: l.deskripsi,
            persyaratan: l.persyaratan,
            linkSumber: l.linkSumber,
            fotoUrl: l.fotoUrl ?? "",
            status: l.status,
          }}
        />
      </div>
    </div>
  );
}
