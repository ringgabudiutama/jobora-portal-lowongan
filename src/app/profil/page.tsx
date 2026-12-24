import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProfilWizard from "@/components/pelamar/ProfilWizard";
import { getSession } from "@/lib/auth";
import { ambilProfilPelamar } from "@/lib/profil-server";
import { kePublik } from "@/lib/berkas";
import { safeRedirect } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profil pelamar" };

const bulan = (d: Date | null) => (d ? d.toISOString().slice(0, 7) : "");

export default async function ProfilPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/auth/login?redirect=/profil");
  if (session.role !== "PENCARI_KERJA") redirect("/akun");
  const sp = await searchParams;
  const data = await ambilProfilPelamar(session.userId);
  if (!data) redirect("/auth/login");
  const { user, profil } = data;
  const tujuan = sp.redirect ? safeRedirect(sp.redirect, "/loker") : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container-page py-8 sm:py-10">
        <div className="mb-6">
          <h1 className="page-title sm:text-[2.25rem]">{data.siapMelamar ? "Profil pelamar" : "Lengkapi profil pelamar"}</h1>
          <p className="page-subtitle">
            Isi sekali, dipakai untuk semua lamaran. Profil lengkap dan dokumen wajib (CV, KTP, ijazah/keterangan studi, transkrip) diperlukan untuk melamar.
          </p>
        </div>
        <ProfilWizard
          redirect={tujuan}
          adaProfil={!!profil}
          berkasAwal={user.berkas.map(kePublik)}
          pribadiAwal={{
            name: user.name,
            whatsapp: user.whatsapp ?? "",
            nik: profil?.nik ?? "",
            tempatLahir: profil?.tempatLahir ?? "",
            tanggalLahir: profil?.tanggalLahir ? profil.tanggalLahir.toISOString().slice(0, 10) : "",
            jenisKelamin: profil?.jenisKelamin ?? "",
            provinsi: profil?.provinsi ?? "",
            kota: profil?.kota ?? "",
            alamat: profil?.alamat ?? "",
            kodePos: profil?.kodePos ?? "",
          }}
          pendidikanAwal={user.pendidikan.map((p) => ({
            jenjang: p.jenjang,
            institusi: p.institusi,
            jurusan: p.jurusan ?? "",
            tahunMasuk: String(p.tahunMasuk),
            tahunLulus: p.tahunLulus ? String(p.tahunLulus) : "",
            masihStudi: p.masihStudi,
            nilai: p.nilai ?? "",
          }))}
          pengalamanAwal={{
            tanpaPengalaman: profil?.tanpaPengalaman ?? false,
            daftar: user.pengalamanKerja.map((k) => ({
              posisi: k.posisi,
              perusahaan: k.perusahaan,
              tipe: k.tipe,
              mulai: bulan(k.mulai),
              selesai: bulan(k.selesai),
              masihBekerja: k.masihBekerja,
              deskripsi: k.deskripsi ?? "",
            })),
            keahlian: profil?.keahlian ?? [],
            ringkasan: profil?.ringkasan ?? "",
            bahasa: profil?.bahasa ?? "",
            linkedin: profil?.linkedin ?? "",
            portofolioUrl: profil?.portofolioUrl ?? "",
            ekspektasiGaji: profil?.ekspektasiGaji ?? "",
            siapBekerja: profil?.siapBekerja ?? "",
          }}
        />
      </div>
      <Footer />
    </div>
  );
}
