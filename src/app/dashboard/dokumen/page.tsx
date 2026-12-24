import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import DokumenUploader from "@/components/DokumenUploader";
import DeleteDokumenButton from "@/components/DeleteDokumenButton";
import { formatWaktu } from "@/lib/utils";
import { FileText, FolderOpen, ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dokumen" };

export default async function DokumenPage() {
  const session = await getSession();
  if (!session) return null;

  const dokumen = await prisma.dokumen.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title sm:text-[2.25rem]">Dokumen perusahaan</h1>
        <p className="page-subtitle">Simpan dokumen pendukung seperti NIB/SIUP, NPWP, atau surat kerja sama di satu tempat.</p>
      </div>

      <DokumenUploader />

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-ink-100 px-5 py-4">
          <h2 className="text-base font-bold text-navy-900">Dokumen tersimpan <span className="font-normal text-ink-500">({dokumen.length})</span></h2>
        </div>
        {dokumen.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <FolderOpen size={28} className="text-ink-300" />
            <p className="text-sm text-ink-500">Belum ada dokumen yang diunggah.</p>
          </div>
        ) : (
          <ul className="divide-y divide-ink-100">
            {dokumen.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <FileText size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-ink-900 group-hover:text-brand-700">
                      {d.nama} <ExternalLink size={12} className="shrink-0 opacity-0 transition group-hover:opacity-100" />
                    </span>
                    <span className="block text-xs text-ink-500">Diunggah {formatWaktu(d.createdAt)}</span>
                  </span>
                </a>
                <DeleteDokumenButton id={d.id} nama={d.nama} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
