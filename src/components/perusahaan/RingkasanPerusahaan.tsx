import { AlertTriangle, ExternalLink, FileText, ImageIcon } from "lucide-react";
import { BENTUK_USAHA, formatNpwp, slotDokumenPerusahaan, type BentukUsaha } from "@/lib/perusahaan";
import { META_BERKAS, formatUkuran, urlBerkas, type BerkasPublik, type JenisBerkas } from "@/lib/berkas-meta";
import { formatTanggal, normalizeUrl } from "@/lib/utils";

type U = {
  companyName: string | null; bentukUsaha: string | null; bidangUsaha: string | null; kbli: string | null; tahunBerdiri: number | null;
  jumlahKaryawan: string | null; deskripsiPerusahaan: string | null; websitePerusahaan: string | null; logoUrl: string | null;
  provinsiPerusahaan: string | null; kotaPerusahaan: string | null; kecamatanPerusahaan: string | null; kodePosPerusahaan: string | null;
  alamatPerusahaan: string | null; teleponKantor: string | null; emailPerusahaan: string | null;
  nib: string | null; npwpPerusahaan: string | null; noAktaPendirian: string | null; tanggalAktaPendirian: Date | null; notarisAkta: string | null;
  noSkKemenkumham: string | null; name: string; jabatan: string | null; nikPenanggungJawab: string | null; email: string; whatsapp: string | null;
  berkasBermasalah: string[];
};

/** Ringkasan seluruh data & dokumen perusahaan (dipakai halaman verifikasi dan admin). */
export default function RingkasanPerusahaan({ u, berkas, pratinjau = false }: { u: U; berkas: BerkasPublik[]; pratinjau?: boolean }) {
  const bentuk = u.bentukUsaha as BentukUsaha | null;
  const web = normalizeUrl(u.websitePerusahaan);
  const slot = slotDokumenPerusahaan(bentuk);
  const lain = berkas.filter((b) => !slot.some((s) => s.jenis === b.jenis));

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-garis bg-kertas">
            {u.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={u.logoUrl} alt="" className="h-full w-full object-contain p-1" />
            ) : (
              <span className="text-lg font-extrabold text-tinta-400">{(u.companyName ?? "?").slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold">{u.companyName ?? "(nama belum diisi)"}</h2>
            <p className="text-sm text-tinta-500">{[bentuk ? BENTUK_USAHA[bentuk].label : null, u.bidangUsaha].filter(Boolean).join(" · ")}</p>
          </div>
        </div>
        {u.deskripsiPerusahaan && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-tinta-700">{u.deskripsiPerusahaan}</p>}

        <Grup judul="Profil">
          <Row k="Tahun berdiri" v={u.tahunBerdiri ? String(u.tahunBerdiri) : null} />
          <Row k="Karyawan" v={u.jumlahKaryawan ? `${u.jumlahKaryawan} orang` : null} />
          <Row k="KBLI" v={u.kbli} />
          <Row k="Website" v={u.websitePerusahaan} href={web} />
        </Grup>
        <Grup judul="Alamat & kontak">
          <Row k="Alamat" v={[u.alamatPerusahaan, u.kecamatanPerusahaan && `Kec. ${u.kecamatanPerusahaan}`, u.kotaPerusahaan, u.provinsiPerusahaan, u.kodePosPerusahaan].filter(Boolean).join(", ")} />
          <Row k="Telepon" v={u.teleponKantor} />
          <Row k="Email kantor" v={u.emailPerusahaan} />
        </Grup>
        <Grup judul="Legalitas">
          <Row k="NIB" v={u.nib} />
          <Row k="NPWP" v={u.npwpPerusahaan ? formatNpwp(u.npwpPerusahaan) : null} />
          <Row k="Akta pendirian" v={u.noAktaPendirian ? `No. ${u.noAktaPendirian}${u.tanggalAktaPendirian ? `, ${formatTanggal(u.tanggalAktaPendirian)}` : ""}` : null} />
          <Row k="Notaris" v={u.notarisAkta} />
          <Row k="SK / AHU" v={u.noSkKemenkumham} />
        </Grup>
        <Grup judul="Penanggung jawab">
          <Row k="Nama" v={u.name} />
          <Row k="Jabatan" v={u.jabatan} />
          <Row k="NIK" v={u.nikPenanggungJawab} />
          <Row k="Email akun" v={u.email} />
          <Row k="WhatsApp" v={u.whatsapp} />
        </Grup>
      </section>

      <section className="card overflow-hidden">
        <div className="px-5 py-4 sm:px-6">
          <h2 className="text-lg font-bold">Dokumen</h2>
          <p className="text-sm text-tinta-500">{berkas.length} file. Dokumen disimpan privat, hanya pemilik dan admin yang bisa membuka.</p>
        </div>
        <ul className="divide-y divide-garis border-t border-garis">
          {[...slot.map((s) => ({ jenis: s.jenis, wajib: s.wajib, label: s.label })), ...lain.map((b) => ({ jenis: b.jenis, wajib: false, label: undefined }))]
            .filter((v, i, arr) => arr.findIndex((x) => x.jenis === v.jenis) === i)
            .map((s) => {
              const file = berkas.filter((b) => b.jenis === s.jenis);
              const masalah = u.berkasBermasalah.includes(s.jenis);
              return (
                <li key={s.jenis} className="px-5 py-3.5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-semibold text-tinta">
                        {masalah && <AlertTriangle size={15} className="text-red-600" />}
                        {s.label ?? META_BERKAS[s.jenis as JenisBerkas].label}
                        {s.wajib && <span className="text-xs font-bold text-tinta-400">WAJIB</span>}
                      </span>
                      {file.length === 0 && <span className="text-sm text-tinta-400">Belum diunggah</span>}
                    </span>
                  </div>
                  {file.map((b) => (
                    <div key={b.id} className="mt-2">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {b.mime.startsWith("image/") ? <ImageIcon size={15} className="text-kobalt-600" /> : <FileText size={15} className="text-kobalt-600" />}
                        <span className="min-w-0 flex-1 truncate">{b.namaFile}</span>
                        <span className="text-xs text-tinta-500">{formatUkuran(b.ukuran)}</span>
                        <a href={urlBerkas(b.id)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><ExternalLink size={13} /> Buka</a>
                      </div>
                      {pratinjau && (
                        <details className="mt-2 rounded-lg border border-garis">
                          <summary className="cursor-pointer px-3 py-2 text-xs font-bold text-kobalt-600">Pratinjau di sini</summary>
                          {b.mime === "application/pdf" ? (
                            <iframe src={urlBerkas(b.id)} title={b.namaFile} className="h-[520px] w-full border-t border-garis bg-kertas" />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={urlBerkas(b.id)} alt={b.namaFile} className="max-h-[520px] w-full border-t border-garis bg-kertas object-contain" />
                          )}
                        </details>
                      )}
                    </div>
                  ))}
                </li>
              );
            })}
        </ul>
      </section>
    </div>
  );
}

function Grup({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="mb-3 border-b border-garis pb-2 text-sm font-bold uppercase tracking-wide text-tinta-500">{judul}</h3>
      <dl className="grid gap-x-8 gap-y-2.5 text-sm sm:grid-cols-2">{children}</dl>
    </div>
  );
}

function Row({ k, v, href }: { k: string; v?: string | null; href?: string | null }) {
  return (
    <div className="flex gap-3">
      <dt className="w-28 shrink-0 text-tinta-500">{k}</dt>
      <dd className="min-w-0 break-words font-semibold text-tinta">
        {v ? href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-kobalt-600 underline">{v}</a> : v : <span className="font-normal text-tinta-400">-</span>}
      </dd>
    </div>
  );
}
