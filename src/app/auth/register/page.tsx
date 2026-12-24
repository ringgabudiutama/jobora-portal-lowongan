"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Building2, UserSearch, Loader2, AlertCircle, Check, ArrowLeft, ArrowRight, Mail, Phone, User, Briefcase,
  Lock, ShieldCheck,
} from "lucide-react";
import AuthShell from "@/components/AuthShell";
import TextField from "@/components/form/TextField";
import PasswordStrength from "@/components/PasswordStrength";
import { cekPassword } from "@/lib/password";
import { readJson, safeRedirect } from "@/lib/utils";

type Role = "MARKETER" | "PENCARI_KERJA";
type Langkah = "jenis" | "diri" | "password";

const FORM_AWAL = {
  name: "", jabatan: "", companyName: "", email: "", whatsapp: "",
  password: "", konfirmasi: "",
};
type Form = typeof FORM_AWAL;
type Errors = Partial<Record<keyof Form | "setuju", string>>;

const JUDUL_LANGKAH: Record<Langkah, string> = {
  jenis: "Pilih jenis akun",
  diri: "Data akun",
  password: "Buat password",
};

// Kolom mana ada di langkah mana (untuk mengarahkan error dari server)
const LANGKAH_KOLOM: Record<string, Langkah> = {
  name: "diri", jabatan: "diri", companyName: "diri", email: "diri", whatsapp: "diri",
  password: "password", setuju: "password",
};

// Seluruh tahap pendaftaran, termasuk yang dilakukan setelah akun dibuat
const TAHAP_LANJUT = {
  MARKETER: [
    { judul: "Profil perusahaan", isi: "Bentuk usaha, bidang, tahun berdiri, jumlah karyawan, deskripsi, logo" },
    { judul: "Alamat & kontak kantor", isi: "Alamat lengkap, kode pos, telepon, email resmi" },
    { judul: "Legalitas & penanggung jawab", isi: "NIB, NPWP, akta pendirian, SK Kemenkumham, NIK" },
    { judul: "Unggah dokumen", isi: "Scan NIB, NPWP, akta, SK, dan KTP penanggung jawab" },
    { judul: "Ajukan & diverifikasi admin", isi: "Biasanya 1×24 jam kerja, kabar via notifikasi & email" },
  ],
  PENCARI_KERJA: [
    { judul: "Data pribadi", isi: "NIK, tempat & tanggal lahir, jenis kelamin, alamat domisili" },
    { judul: "Riwayat pendidikan", isi: "Jenjang, sekolah/kampus, jurusan, tahun lulus, nilai" },
    { judul: "Pengalaman & keahlian", isi: "Riwayat kerja, keahlian, bahasa, ekspektasi gaji" },
    { judul: "Unggah dokumen", isi: "CV, KTP, ijazah, transkrip, pas foto, sertifikat" },
  ],
} as const;

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterWizard />
    </Suspense>
  );
}

function RegisterWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const roleParam = params.get("role");
  const redirectParam = params.get("redirect");

  const [role, setRole] = useState<Role | null>(roleParam === "MARKETER" ? "MARKETER" : roleParam === "PENCARI_KERJA" ? "PENCARI_KERJA" : null);
  const [langkah, setLangkah] = useState<Langkah>(role ? "diri" : "jenis");
  const [f, setF] = useState<Form>({ ...FORM_AWAL, email: params.get("email") ?? "", companyName: params.get("company") ?? "" });
  const [setuju, setSetuju] = useState(false);
  const [err, setErr] = useState<Errors>({});
  const [errUmum, setErrUmum] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const perusahaan = role === "MARKETER";
  const urutan: Langkah[] = ["jenis", "diri", "password"];
  const posisi = urutan.indexOf(langkah);

  const ubah = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };

  function validasi(l: Langkah): Errors {
    const e: Errors = {};
    if (l === "diri") {
      if (f.name.trim().length < 3) e.name = "Tulis nama lengkap (minimal 3 huruf)";
      if (perusahaan && f.jabatan.trim().length < 2) e.jabatan = "Tulis jabatanmu di perusahaan";
      if (perusahaan && f.companyName.trim().length < 3) e.companyName = "Tulis nama perusahaan sesuai akta atau NIB";
      if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = "Format email belum benar, contoh: nama@email.com";
      if (f.whatsapp.replace(/\D/g, "").length < 9) e.whatsapp = "Nomor WhatsApp minimal 9 angka, contoh: 081234567890";
    }
    if (l === "password") {
      const pw = cekPassword(f.password, { email: f.email, nama: f.name });
      if (!pw.ok) e.password = pw.pesan!;
      if (f.konfirmasi !== f.password) e.konfirmasi = "Password belum sama dengan yang di atas";
      if (!setuju) e.setuju = "Centang persetujuan ini untuk melanjutkan";
    }
    return e;
  }

  function lanjut() {
    setErrUmum(null);
    if (langkah === "jenis") {
      if (!role) return setErrUmum("Pilih salah satu jenis akun dulu.");
      return setLangkah("diri");
    }
    const e = validasi(langkah);
    setErr(e);
    if (Object.keys(e).length) return;
    setLangkah(urutan[posisi + 1]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function kembali() {
    setErrUmum(null);
    setLangkah(urutan[posisi - 1]);
  }

  async function kirim(ev: React.FormEvent) {
    ev.preventDefault();
    if (langkah !== "password") return lanjut();
    const e = validasi("password");
    setErr(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    setErrUmum(null);
    try {
      const { konfirmasi: _k, ...data } = f;
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, role, setuju }),
      });
      const hasil = await readJson<{ redirect: string; field?: string }>(res);
      if (!res.ok) {
        const kolom = hasil.field as keyof Errors | undefined;
        if (kolom && LANGKAH_KOLOM[kolom]) {
          setLangkah(LANGKAH_KOLOM[kolom]);
          setErr({ [kolom]: hasil.error });
        } else {
          setErrUmum(hasil.error ?? "Pendaftaran gagal, coba lagi");
        }
        return;
      }
      toast.success(perusahaan ? "Akun dibuat. Lanjut lengkapi data perusahaan." : "Akun dibuat. Lanjut lengkapi profilmu.");
      // Pencari kerja tetap diarahkan ke profil dulu; tujuan semula disimpan untuk setelah profil lengkap
      const tujuan = !perusahaan && redirectParam ? `${hasil.redirect}?redirect=${encodeURIComponent(safeRedirect(redirectParam, "/loker"))}` : hasil.redirect;
      router.push(tujuan);
      router.refresh();
    } catch {
      setErrUmum("Koneksi bermasalah. Periksa internetmu lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Buat akun Jobora"
      subtitle={langkah === "jenis" ? "Gratis. Pilih dulu kamu mendaftar sebagai apa." : perusahaan ? "Akun perusahaan untuk memasang lowongan." : "Akun pencari kerja untuk melamar lowongan."}
      wide
      aside={<PanelTahap role={role} posisi={posisi} />}
    >
      {langkah !== "jenis" && (
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm">
            <p className="font-bold text-tinta">{JUDUL_LANGKAH[langkah]}</p>
            <p className="font-medium text-tinta-500">Langkah {posisi + 1} dari 3 · buat akun</p>
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5">
            {urutan.map((l, i) => (
              <span key={l} className={`h-1.5 rounded-full ${i <= posisi ? "bg-kobalt-600" : "bg-garis"}`} />
            ))}
          </div>
        </div>
      )}

      {errUmum && (
        <p className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {errUmum}
        </p>
      )}

      <form onSubmit={kirim} noValidate>
        {langkah === "jenis" && (
          <fieldset>
            <legend className="sr-only">Jenis akun</legend>
            <div className="grid gap-4">
              <PilihanJenis
                aktif={role === "PENCARI_KERJA"}
                onPilih={() => { setRole("PENCARI_KERJA"); setErrUmum(null); }}
                icon={UserSearch}
                judul="Saya pencari kerja"
                isi="Cari lowongan, kirim lamaran dengan CV, dan pantau statusnya."
                catatan="Akun langsung aktif. Lengkapi profil & dokumen (CV, KTP, ijazah) untuk melamar."
              />
              <PilihanJenis
                aktif={role === "MARKETER"}
                onPilih={() => { setRole("MARKETER"); setErrUmum(null); }}
                icon={Building2}
                judul="Saya mewakili perusahaan"
                isi="Pasang lowongan dan proses pelamar dari dashboard perusahaan."
                catatan="Perlu data legalitas (NIB, NPWP, akta, SK) dan verifikasi admin sebelum memasang lowongan."
              />
            </div>
          </fieldset>
        )}

        {langkah === "diri" && (
          <div className="space-y-5">
            <div className={perusahaan ? "grid gap-5 sm:grid-cols-2" : ""}>
              <TextField id="name" label={perusahaan ? "Nama lengkap penanggung jawab" : "Nama lengkap"} icon={User} autoComplete="name" value={f.name} onChange={ubah("name")} placeholder="Sesuai KTP" error={err.name} autoFocus />
              {perusahaan && <TextField id="jabatan" label="Jabatan" icon={Briefcase} value={f.jabatan} onChange={ubah("jabatan")} placeholder="Contoh: HR Manager" error={err.jabatan} />}
            </div>
            {perusahaan && (
              <TextField id="companyName" label="Nama perusahaan" icon={Building2} autoComplete="organization" value={f.companyName} onChange={ubah("companyName")} placeholder="Contoh: PT Maju Bersama Indonesia" hint="Tulis persis seperti di akta atau NIB. Data legal lainnya diisi setelah akun dibuat." error={err.companyName} />
            )}
            <TextField
              id="email"
              label={perusahaan ? "Email kerja" : "Email"}
              icon={Mail}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={f.email}
              onChange={ubah("email")}
              placeholder={perusahaan ? "hrd@namaperusahaan.com" : "nama@email.com"}
              hint={perusahaan ? "Disarankan memakai email dengan domain perusahaan. Notifikasi dikirim ke email ini." : "Dipakai untuk masuk dan menerima kabar lamaran."}
              error={err.email}
            />
            <TextField id="whatsapp" label="Nomor WhatsApp" icon={Phone} type="tel" inputMode="tel" autoComplete="tel" value={f.whatsapp} onChange={ubah("whatsapp")} placeholder="081234567890" error={err.whatsapp} />
          </div>
        )}


        {langkah === "password" && (
          <div className="space-y-5">
            <TextField
              id="password"
              label="Password"
              icon={Lock}
              toggle
              autoComplete="new-password"
              value={f.password}
              onChange={ubah("password")}
              placeholder="Minimal 8 karakter, huruf dan angka"
              error={err.password}
              after={<PasswordStrength password={f.password} email={f.email} />}
              autoFocus
            />
            <TextField id="konfirmasi" label="Ulangi password" icon={Lock} toggle autoComplete="new-password" value={f.konfirmasi} onChange={ubah("konfirmasi")} placeholder="Ketik ulang password" error={err.konfirmasi} />

            <div className="rounded-xl border border-garis bg-kertas p-4 lg:hidden">
              <p className="flex items-center gap-2 text-sm font-bold text-tinta"><ShieldCheck size={17} className="text-kobalt-600" /> Setelah akun dibuat</p>
              <ol className="mt-3 space-y-2 text-sm text-tinta-700">
                {TAHAP_LANJUT[perusahaan ? "MARKETER" : "PENCARI_KERJA"].map((t, i) => (
                  <li key={t.judul} className="flex gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-kobalt-600 text-[11px] font-bold text-white">{i + 4}</span>
                    <span><b className="font-semibold text-tinta">{t.judul}.</b> {t.isi}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm ${err.setuju ? "border-red-300 bg-red-50" : "border-garis"}`}>
                <input type="checkbox" checked={setuju} onChange={(e) => { setSetuju(e.target.checked); setErr((x) => ({ ...x, setuju: undefined })); }} className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-kobalt-600" />
                <span className="text-tinta-700">
                  Saya menyetujui syarat penggunaan Jobora dan menyatakan data yang saya isi benar.
                  {perusahaan && " Perusahaan tidak akan memungut biaya apa pun dari pelamar."}
                </span>
              </label>
              {err.setuju && <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-red-600"><AlertCircle size={15} /> {err.setuju}</p>}
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center gap-3">
          {posisi > 0 && !(posisi === 1 && roleParam) && (
            <button type="button" onClick={kembali} className="btn-outline h-12 px-5">
              <ArrowLeft size={18} /> Kembali
            </button>
          )}
          {langkah === "password" ? (
            <button key="kirim" type="submit" disabled={loading} className="btn-primary h-12 flex-1 text-[15px]">
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
              {loading ? "Membuat akun..." : "Buat akun & lanjut"}
            </button>
          ) : (
            <button key="lanjut" type="button" onClick={lanjut} className="btn-primary h-12 flex-1 text-[15px]">
              Lanjut <ArrowRight size={18} />
            </button>
          )}
        </div>

        {posisi === 1 && roleParam && (
          <p className="mt-4 text-center text-sm text-tinta-500">
            Bukan {perusahaan ? "perusahaan" : "pencari kerja"}?{" "}
            <button type="button" onClick={() => { setRole(perusahaan ? "PENCARI_KERJA" : "MARKETER"); setErr({}); }} className="font-bold text-kobalt-600 hover:underline">
              Daftar sebagai {perusahaan ? "pencari kerja" : "perusahaan"}
            </button>
          </p>
        )}
      </form>

      <p className="mt-8 border-t border-garis pt-6 text-center text-sm text-tinta-500">
        Sudah punya akun?{" "}
        <Link href={redirectParam ? `/auth/login?redirect=${encodeURIComponent(redirectParam)}` : "/auth/login"} className="font-bold text-kobalt-600 hover:underline">
          Masuk di sini
        </Link>
      </p>
    </AuthShell>
  );
}

function PilihanJenis({
  aktif, onPilih, icon: Icon, judul, isi, catatan,
}: { aktif: boolean; onPilih: () => void; icon: typeof User; judul: string; isi: string; catatan: string }) {
  return (
    <button
      type="button"
      onClick={onPilih}
      aria-pressed={aktif}
      className={`flex w-full items-start gap-4 rounded-xl border-2 p-5 text-left transition-colors ${aktif ? "border-kobalt-600 bg-kobalt-50" : "border-garis hover:border-tinta-300"}`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${aktif ? "bg-kobalt-600 text-white" : "bg-kertas text-kobalt-600"}`}>
        <Icon size={24} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold text-tinta">{judul}</span>
        <span className="mt-1 block text-sm leading-relaxed text-tinta-700">{isi}</span>
        <span className="mt-2 block text-xs font-semibold text-tinta-500">{catatan}</span>
      </span>
      <span className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${aktif ? "border-kobalt-600 bg-kobalt-600 text-white" : "border-garis"}`}>
        {aktif && <Check size={14} strokeWidth={3} />}
      </span>
    </button>
  );
}

function PanelTahap({ role, posisi }: { role: Role | null; posisi: number }) {
  const awal = [
    { judul: "Pilih jenis akun", isi: "Pencari kerja atau perusahaan" },
    { judul: "Data akun", isi: role === "MARKETER" ? "Nama, jabatan, nama perusahaan, email kerja, WhatsApp" : "Nama, email, WhatsApp" },
    { judul: "Buat password", isi: "Minimal 8 karakter, huruf dan angka" },
  ];
  const lanjut = TAHAP_LANJUT[role ?? "PENCARI_KERJA"];
  return (
    <div className="text-white">
      <p className="text-sm font-bold text-oranye-300">Tahapan pendaftaran</p>
      <h2 className="mt-3 max-w-md text-[2rem] font-extrabold leading-[1.15] text-white">
        {role === "MARKETER" ? "Siapkan dokumen legal perusahaanmu." : role === "PENCARI_KERJA" ? "Profil lengkap, melamar tinggal sekali klik." : "Daftar dalam beberapa tahap singkat."}
      </h2>
      <ol className="mt-8 space-y-4">
        {awal.map((t, i) => (
          <Baris key={t.judul} no={i + 1} judul={t.judul} isi={t.isi} status={i < posisi ? "selesai" : i === posisi ? "aktif" : "nanti"} />
        ))}
        <li className="flex items-center gap-3 py-1 text-xs font-bold uppercase tracking-wider text-kobalt-200">
          <span className="h-px flex-1 bg-white/20" /> Setelah akun dibuat <span className="h-px flex-1 bg-white/20" />
        </li>
        {lanjut.map((t, i) => (
          <Baris key={t.judul} no={i + 4} judul={t.judul} isi={t.isi} status="nanti" />
        ))}
      </ol>
      {role === "MARKETER" && (
        <p className="mt-8 max-w-md rounded-xl bg-white/10 p-4 text-sm leading-relaxed text-kobalt-100">
          Siapkan scan <b className="text-white">NIB, NPWP perusahaan, akta pendirian, SK Kemenkumham</b>, dan <b className="text-white">KTP penanggung jawab</b> dalam PDF/JPG, maksimal 5 MB per file.
        </p>
      )}
      {role === "PENCARI_KERJA" && (
        <p className="mt-8 max-w-md rounded-xl bg-white/10 p-4 text-sm leading-relaxed text-kobalt-100">
          Siapkan <b className="text-white">CV (PDF), KTP, ijazah terakhir</b>, dan <b className="text-white">transkrip nilai</b>. Masih kuliah? Ganti ijazah dengan surat keterangan aktif atau KTM.
        </p>
      )}
    </div>
  );
}

function Baris({ no, judul, isi, status }: { no: number; judul: string; isi: string; status: "selesai" | "aktif" | "nanti" }) {
  return (
    <li className="flex max-w-md gap-4">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          status === "selesai" ? "bg-emerald-500 text-white" : status === "aktif" ? "bg-oranye-400 text-tinta" : "border border-white/30 text-kobalt-100"
        }`}
      >
        {status === "selesai" ? <Check size={16} strokeWidth={3} /> : no}
      </span>
      <div className={status === "nanti" ? "opacity-80" : ""}>
        <p className="font-bold">{judul}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-kobalt-100">{isi}</p>
      </div>
    </li>
  );
}
