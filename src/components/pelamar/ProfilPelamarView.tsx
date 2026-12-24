import { Briefcase, ExternalLink, FileText, GraduationCap, ImageIcon, Mail, Phone } from "lucide-react";
import { JENIS_KELAMIN, JENJANG, formatBulan, hitungUsia, type Jenjang } from "@/lib/profil";
import { META_BERKAS, formatUkuran, urlBerkas, type BerkasPublik } from "@/lib/berkas-meta";
import { samarkanNik } from "@/lib/perusahaan";
import { TIPE_PEKERJAAN_LABEL } from "@/lib/categories";
import { formatTanggal, normalizeUrl } from "@/lib/utils";

type Data = {
  name: string;
  email: string;
  whatsapp: string | null;
  profilPelamar: {
    nik: string; tempatLahir: string; tanggalLahir: Date; jenisKelamin: string; provinsi: string; kota: string; alamat: string; kodePos: string | null;
    ringkasan: string | null; keahlian: string[]; bahasa: string | null; linkedin: string | null; portofolioUrl: string | null;
    ekspektasiGaji: string | null; siapBekerja: string | null; tanpaPengalaman: boolean;
  } | null;
  pendidikan: { id: string; jenjang: string; institusi: string; jurusan: string | null; tahunMasuk: number; tahunLulus: number | null; masihStudi: boolean; nilai: string | null }[];
  pengalamanKerja: { id: string; posisi: string; perusahaan: string; tipe: string; mulai: Date; selesai: Date | null; masihBekerja: boolean; deskripsi: string | null }[];
};

/** Tampilan profil pelamar lengkap: dipakai perusahaan (detail pelamar) dan pelamar sendiri (pratinjau). */
export default function ProfilPelamarView({ d, berkas, nikPenuh = false, judulDokumen = "Dokumen pelamar" }: { d: Data; berkas: BerkasPublik[]; nikPenuh?: boolean; judulDokumen?: string }) {
  const p = d.profilPelamar;
  const foto = berkas.find((b) => b.jenis === "PAS_FOTO");
  const linkedin = normalizeUrl(p?.linkedin);
  const porto = normalizeUrl(p?.portofolioUrl);

  return (
    <div className="space-y-6">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex h-24 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-garis bg-kertas">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={urlBerkas(foto.id)} alt={`Pas foto ${d.name}`} className="h-full w-full object-cover" />
            ) : (
              <span className="text-xl font-extrabold text-tinta-300">{d.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold">{d.name}</h2>
            {p && (
              <p className="mt-0.5 text-sm text-tinta-500">
                {JENIS_KELAMIN[p.jenisKelamin as keyof typeof JENIS_KELAMIN]}, {hitungUsia(p.tanggalLahir)} tahun · {p.kota}, {p.provinsi}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-tinta-700">
              <span className="flex items-center gap-1.5"><Mail size={15} className="text-tinta-400" /> {d.email}</span>
              {d.whatsapp && <span className="flex items-center gap-1.5"><Phone size={15} className="text-tinta-400" /> {d.whatsapp}</span>}
            </div>
          </div>
        </div>
        {p?.ringkasan && <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-tinta-700">{p.ringkasan}</p>}

        {p && (
          <dl className="mt-5 grid gap-x-8 gap-y-2.5 border-t border-garis pt-5 text-sm sm:grid-cols-2">
            <Row k="NIK" v={nikPenuh ? p.nik : samarkanNik(p.nik)} />
            <Row k="Tempat, tgl lahir" v={`${p.tempatLahir}, ${formatTanggal(p.tanggalLahir)}`} />
            <Row k="Alamat" v={[p.alamat, p.kodePos].filter(Boolean).join(", ")} />
            <Row k="Bahasa" v={p.bahasa} />
            <Row k="Bisa mulai" v={p.siapBekerja} />
            <Row k="Ekspektasi gaji" v={p.ekspektasiGaji ? `Rp${p.ekspektasiGaji}` : null} />
            {linkedin && <Row k="LinkedIn" v={p.linkedin} href={linkedin} />}
            {porto && <Row k="Portofolio" v={p.portofolioUrl} href={porto} />}
          </dl>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold"><GraduationCap size={19} className="text-kobalt-600" /> Pendidikan</h2>
        {d.pendidikan.length === 0 ? (
          <p className="mt-3 text-sm text-tinta-500">Belum diisi.</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {d.pendidikan.map((x) => (
              <li key={x.id} className="border-l-2 border-kobalt-200 pl-4">
                <p className="font-bold text-tinta">{x.institusi}</p>
                <p className="text-sm text-tinta-700">{[JENJANG[x.jenjang as Jenjang]?.label, x.jurusan].filter(Boolean).join(" · ")}</p>
                <p className="text-xs text-tinta-500">
                  {x.tahunMasuk} – {x.masihStudi ? "sekarang (masih studi)" : x.tahunLulus}
                  {x.nilai ? ` · Nilai/IPK ${x.nilai}` : ""}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Briefcase size={19} className="text-kobalt-600" /> Pengalaman kerja</h2>
        {d.pengalamanKerja.length === 0 ? (
          <p className="mt-3 text-sm text-tinta-500">{p?.tanpaPengalaman ? "Belum punya pengalaman kerja (fresh graduate)." : "Belum diisi."}</p>
        ) : (
          <ol className="mt-4 space-y-4">
            {d.pengalamanKerja.map((k) => (
              <li key={k.id} className="border-l-2 border-oranye-300 pl-4">
                <p className="font-bold text-tinta">{k.posisi}</p>
                <p className="text-sm text-tinta-700">{k.perusahaan} · {TIPE_PEKERJAAN_LABEL[k.tipe]}</p>
                <p className="text-xs text-tinta-500">{formatBulan(k.mulai)} – {k.masihBekerja || !k.selesai ? "sekarang" : formatBulan(k.selesai)}</p>
                {k.deskripsi && <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-tinta-700">{k.deskripsi}</p>}
              </li>
            ))}
          </ol>
        )}
        {p && p.keahlian.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-bold uppercase tracking-wide text-tinta-500">Keahlian</h3>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {p.keahlian.map((k) => <li key={k} className="rounded-full bg-kobalt-50 px-3 py-1 text-sm font-semibold text-kobalt-700">{k}</li>)}
            </ul>
          </>
        )}
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-5 py-4 text-lg font-bold sm:px-6">{judulDokumen}</h2>
        {berkas.length === 0 ? (
          <p className="border-t border-garis px-6 py-5 text-sm text-tinta-500">Belum ada dokumen.</p>
        ) : (
          <ul className="divide-y divide-garis border-t border-garis">
            {berkas.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
                {b.mime.startsWith("image/") ? <ImageIcon size={18} className="text-kobalt-600" /> : <FileText size={18} className="text-kobalt-600" />}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-tinta">{META_BERKAS[b.jenis].label}{b.keterangan && b.jenis === "SERTIFIKAT" ? `: ${b.keterangan}` : ""}</span>
                  <span className="block truncate text-xs text-tinta-500">{b.namaFile} · {formatUkuran(b.ukuran)}</span>
                </span>
                <a href={urlBerkas(b.id)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><ExternalLink size={13} /> Buka</a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Row({ k, v, href }: { k: string; v?: string | null; href?: string | null }) {
  return (
    <div className="flex gap-3">
      <dt className="w-32 shrink-0 text-tinta-500">{k}</dt>
      <dd className="min-w-0 break-words font-semibold text-tinta">
        {v ? href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-kobalt-600 underline">{v}</a> : v : <span className="font-normal text-tinta-400">-</span>}
      </dd>
    </div>
  );
}
