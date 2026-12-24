"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  AlertCircle, ArrowLeft, ArrowRight, Building2, Calendar, CheckCircle2, Circle, Globe, Hash, ImagePlus, Loader2, Lock, Mail,
  MapPin, Phone, Send, ShieldX, User, Briefcase, Fingerprint, FileSignature, Landmark,
} from "lucide-react";
import TextField from "@/components/form/TextField";
import { CekBox, SelectField, SubJudul, TextAreaField } from "@/components/form/Fields";
import BerkasSlot from "@/components/BerkasSlot";
import { KartuTahap, WizardNav, type TahapWizard } from "@/components/Wizard";
import { KATEGORI_LOWONGAN, PROVINSI_LIST } from "@/lib/categories";
import {
  BENTUK_USAHA, JUMLAH_KARYAWAN, cekKelengkapanPerusahaan, slotDokumenPerusahaan, syaratBentuk, type BentukUsaha,
} from "@/lib/perusahaan";
import { META_BERKAS, type BerkasPublik, type JenisBerkas } from "@/lib/berkas-meta";
import { uploadFile } from "@/lib/upload";
import { readJson } from "@/lib/utils";

export type DataAwalPerusahaan = {
  companyName: string; bentukUsaha: string; bidangUsaha: string; kbli: string; tahunBerdiri: string; jumlahKaryawan: string;
  deskripsiPerusahaan: string; websitePerusahaan: string; logoUrl: string;
  provinsiPerusahaan: string; kotaPerusahaan: string; kecamatanPerusahaan: string; kodePosPerusahaan: string; alamatPerusahaan: string;
  teleponKantor: string; emailPerusahaan: string;
  nib: string; npwpPerusahaan: string; noAktaPendirian: string; tanggalAktaPendirian: string; notarisAkta: string; noSkKemenkumham: string;
  name: string; jabatan: string; nikPenanggungJawab: string; email: string;
};

type Tahap = "profil" | "alamat" | "legalitas" | "dokumen" | "tinjau";
type Errors = Partial<Record<keyof DataAwalPerusahaan | "pernyataan", string>>;

const KOLOM_TAHAP: Record<string, Tahap> = {
  companyName: "profil", bentukUsaha: "profil", bidangUsaha: "profil", kbli: "profil", tahunBerdiri: "profil", jumlahKaryawan: "profil",
  deskripsiPerusahaan: "profil", websitePerusahaan: "profil",
  provinsiPerusahaan: "alamat", kotaPerusahaan: "alamat", kecamatanPerusahaan: "alamat", kodePosPerusahaan: "alamat", alamatPerusahaan: "alamat",
  teleponKantor: "alamat", emailPerusahaan: "alamat",
  nib: "legalitas", npwpPerusahaan: "legalitas", noAktaPendirian: "legalitas", tanggalAktaPendirian: "legalitas", notarisAkta: "legalitas",
  noSkKemenkumham: "legalitas", name: "legalitas", jabatan: "legalitas", nikPenanggungJawab: "legalitas",
};

const angka = (v: string) => v.replace(/\D/g, "");

export default function VerifikasiWizard({
  awal, berkasAwal, status, bermasalah, catatan,
}: {
  awal: DataAwalPerusahaan;
  berkasAwal: BerkasPublik[];
  status: "BELUM_DIAJUKAN" | "DITOLAK" | "DISETUJUI";
  bermasalah: JenisBerkas[];
  catatan: string | null;
}) {
  const router = useRouter();
  const disetujui = status === "DISETUJUI";
  const [f, setF] = useState(awal);
  const [berkas, setBerkas] = useState(berkasAwal);
  const [masalah, setMasalah] = useState(bermasalah);
  // Kalau admin menandai dokumen bermasalah, langsung buka tahap Dokumen
  const [tahap, setTahap] = useState<Tahap>(bermasalah.length ? "dokumen" : "profil");
  const [err, setErr] = useState<Errors>({});
  const [errUmum, setErrUmum] = useState<string | null>(null);
  const [simpan, setSimpan] = useState(false);
  const [pernyataan, setPernyataan] = useState(false);
  const [logoProses, setLogoProses] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const atasRef = useRef<HTMLDivElement>(null);

  const bentuk = (f.bentukUsaha || null) as BentukUsaha | null;
  const syarat = syaratBentuk(bentuk);
  const slot = slotDokumenPerusahaan(bentuk);

  const cek = useMemo(
    () =>
      cekKelengkapanPerusahaan(
        {
          ...f,
          bentukUsaha: bentuk,
          tahunBerdiri: f.tahunBerdiri ? Number(f.tahunBerdiri) : null,
          tanggalAktaPendirian: f.tanggalAktaPendirian || null,
          nib: angka(f.nib),
          npwpPerusahaan: angka(f.npwpPerusahaan),
          nikPenanggungJawab: angka(f.nikPenanggungJawab),
        },
        berkas.map((b) => b.jenis)
      ),
    [f, bentuk, berkas]
  );
  const selesaiBagian = (b: string) => cek.filter((i) => i.bagian === b).every((i) => i.selesai);

  const urutan: Tahap[] = disetujui ? ["profil", "alamat", "legalitas", "dokumen"] : ["profil", "alamat", "legalitas", "dokumen", "tinjau"];
  const daftarTahap: TahapWizard[] = [
    { kunci: "profil", judul: "Profil perusahaan", ket: "Nama, bentuk usaha, bidang, deskripsi", selesai: selesaiBagian("profil") },
    { kunci: "alamat", judul: "Alamat & kontak", ket: "Alamat kantor, telepon, email", selesai: selesaiBagian("alamat") },
    { kunci: "legalitas", judul: "Legalitas & penanggung jawab", ket: "NIB, NPWP, akta, SK, NIK", selesai: selesaiBagian("legalitas") },
    { kunci: "dokumen", judul: "Dokumen", ket: "Unggah scan dokumen legal", selesai: selesaiBagian("dokumen") && masalah.length === 0 },
    ...(disetujui ? [] : [{ kunci: "tinjau", judul: "Tinjau & ajukan", ket: "Periksa lalu kirim ke admin", selesai: false }]),
  ];
  const posisi = urutan.indexOf(tahap);

  const ubah = (k: keyof DataAwalPerusahaan, saring?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = saring ? saring(e.target.value) : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };
  const legalTerkunci = disetujui;

  function pindah(t: Tahap) {
    setErr({});
    setErrUmum(null);
    setTahap(t);
    atasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function validasiLokal(t: Tahap): Errors {
    const e: Errors = {};
    if (t === "profil") {
      if (f.companyName.trim().length < 3) e.companyName = "Tulis nama resmi perusahaan sesuai akta/NIB";
      if (!f.bentukUsaha) e.bentukUsaha = "Pilih bentuk badan usaha";
      if (!f.bidangUsaha) e.bidangUsaha = "Pilih bidang usaha";
      if (f.kbli && !/^\d{5}$/.test(f.kbli)) e.kbli = "KBLI terdiri dari 5 angka. Kosongkan kalau tidak tahu.";
      const th = Number(f.tahunBerdiri);
      if (!th || th < 1900 || th > new Date().getFullYear()) e.tahunBerdiri = "Isi tahun berdiri, contoh: 2015";
      if (!f.jumlahKaryawan) e.jumlahKaryawan = "Pilih perkiraan jumlah karyawan";
      if (f.deskripsiPerusahaan.trim().length < 50) e.deskripsiPerusahaan = `Ceritakan perusahaanmu minimal 50 karakter (sekarang ${f.deskripsiPerusahaan.trim().length})`;
    }
    if (t === "alamat") {
      if (!f.provinsiPerusahaan) e.provinsiPerusahaan = "Pilih provinsi";
      if (f.kotaPerusahaan.trim().length < 3) e.kotaPerusahaan = "Tulis kota atau kabupaten";
      if (!/^\d{5}$/.test(f.kodePosPerusahaan)) e.kodePosPerusahaan = "Kode pos 5 angka";
      if (f.alamatPerusahaan.trim().length < 10) e.alamatPerusahaan = "Tulis alamat lengkap: jalan, nomor, kelurahan";
      const tel = angka(f.teleponKantor);
      if (tel.length < 6 || tel.length > 15) e.teleponKantor = "Nomor telepon kantor, contoh: 0341551234";
      if (!/^\S+@\S+\.\S+$/.test(f.emailPerusahaan.trim())) e.emailPerusahaan = "Format email belum benar, contoh: info@perusahaan.co.id";
    }
    if (t === "legalitas") {
      if (syarat.nib && angka(f.nib).length !== 13) e.nib = "NIB terdiri dari 13 angka";
      if (syarat.npwp && ![15, 16].includes(angka(f.npwpPerusahaan).length)) e.npwpPerusahaan = "NPWP terdiri dari 15 atau 16 angka";
      if (syarat.akta) {
        if (!f.noAktaPendirian.trim()) e.noAktaPendirian = "Isi nomor akta pendirian";
        if (!f.tanggalAktaPendirian) e.tanggalAktaPendirian = "Isi tanggal akta";
        if (!f.notarisAkta.trim()) e.notarisAkta = "Isi nama notaris";
      }
      if (syarat.sk && !f.noSkKemenkumham.trim()) e.noSkKemenkumham = `Isi nomor ${syarat.labelSk}`;
      if (f.name.trim().length < 3) e.name = "Tulis nama lengkap sesuai KTP";
      if (f.jabatan.trim().length < 2) e.jabatan = "Tulis jabatan";
      if (angka(f.nikPenanggungJawab).length !== 16) e.nikPenanggungJawab = "NIK terdiri dari 16 angka sesuai KTP";
    }
    return e;
  }

  async function simpanTahap(lanjut = true) {
    setErrUmum(null);
    if (tahap === "dokumen") {
      const kurang = slot.filter((s) => s.wajib && !berkas.some((b) => b.jenis === s.jenis));
      if (kurang.length && lanjut && !disetujui) {
        setErrUmum(`Dokumen wajib yang belum diunggah: ${kurang.map((k) => k.label ?? META_BERKAS[k.jenis].label).join(", ")}.`);
        return;
      }
      if (lanjut && urutan[posisi + 1]) pindah(urutan[posisi + 1]);
      return;
    }
    const e = validasiLokal(tahap);
    setErr(e);
    if (Object.keys(e).length) {
      setErrUmum("Ada isian yang perlu diperbaiki. Lihat pesan merah di bawah kolomnya.");
      return;
    }
    setSimpan(true);
    try {
      const body: Record<string, unknown> = { bagian: tahap };
      for (const [k, t] of Object.entries(KOLOM_TAHAP)) if (t === tahap) body[k] = f[k as keyof DataAwalPerusahaan];
      if (tahap === "profil") body.logoUrl = f.logoUrl;
      const res = await fetch("/api/perusahaan/profil", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await readJson<{ field?: string }>(res);
      if (!res.ok) {
        if (data.field && KOLOM_TAHAP[data.field]) setErr({ [data.field]: data.error });
        setErrUmum(data.error ?? "Gagal menyimpan, coba lagi");
        return;
      }
      toast.success("Tersimpan");
      router.refresh();
      if (lanjut && urutan[posisi + 1]) pindah(urutan[posisi + 1]);
    } catch {
      setErrUmum("Koneksi bermasalah. Periksa internetmu lalu coba lagi.");
    } finally {
      setSimpan(false);
    }
  }

  async function ajukan() {
    if (!pernyataan) {
      setErr({ pernyataan: "Centang pernyataan ini untuk mengajukan" });
      return;
    }
    setSimpan(true);
    setErrUmum(null);
    try {
      const res = await fetch("/api/perusahaan/verifikasi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pernyataan }) });
      const data = await readJson(res);
      if (!res.ok) {
        setErrUmum(data.error ?? "Pengajuan gagal");
        return;
      }
      toast.success("Pengajuan terkirim ke admin");
      router.refresh();
    } catch {
      setErrUmum("Koneksi bermasalah. Periksa internetmu lalu coba lagi.");
    } finally {
      setSimpan(false);
    }
  }

  async function gantiLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoProses(true);
    try {
      const url = await uploadFile(file, "logo");
      setF((x) => ({ ...x, logoUrl: url }));
      toast.success("Logo diunggah. Klik Simpan untuk menyimpan.");
    } catch (er) {
      toast.error((er as Error).message);
    } finally {
      setLogoProses(false);
    }
  }

  const kurangTotal = cek.filter((i) => !i.selesai);

  const tombolNav = (
    <>
      {posisi > 0 ? (
        <button type="button" onClick={() => pindah(urutan[posisi - 1])} className="btn-outline h-11 px-4">
          <ArrowLeft size={17} /> Kembali
        </button>
      ) : <span />}
      {tahap === "tinjau" ? (
        <button type="button" onClick={ajukan} disabled={simpan || kurangTotal.length > 0} className="btn-primary h-11 px-5">
          {simpan ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} {status === "DITOLAK" ? "Ajukan ulang verifikasi" : "Ajukan verifikasi"}
        </button>
      ) : disetujui && tahap === "dokumen" ? (
        <span />
      ) : (
        <button type="button" onClick={() => simpanTahap(true)} disabled={simpan} className="btn-primary h-11 px-5">
          {simpan ? <Loader2 size={17} className="animate-spin" /> : null}
          {tahap === "dokumen" ? "Lanjut ke tinjauan" : "Simpan & lanjut"}
          {!simpan && <ArrowRight size={17} />}
        </button>
      )}
    </>
  );

  return (
    <div ref={atasRef} className="grid scroll-mt-24 gap-6 lg:grid-cols-[17rem_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <WizardNav tahap={daftarTahap} aktif={tahap} onPilih={(k) => pindah(k as Tahap)} />
        </div>
        <div className="mt-4 hidden rounded-xl bg-kertas-dark p-4 text-xs leading-relaxed text-tinta-700 lg:block">
          Data tersimpan per tahap. Kamu boleh berhenti dan melanjutkan kapan saja dari menu <b>Verifikasi</b>.
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
        {status === "DITOLAK" && catatan && (
          <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <ShieldX size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Pengajuan sebelumnya ditolak admin</p>
              <p className="mt-0.5">Alasan: {catatan}</p>
              {masalah.length > 0 && <p className="mt-1">Dokumen yang harus diganti: <b>{masalah.map((j) => META_BERKAS[j].label).join(", ")}</b>.</p>}
            </div>
          </div>
        )}
        {disetujui && (
          <div className="flex gap-3 rounded-xl border border-garis bg-white p-4 text-sm text-tinta-700">
            <Lock size={18} className="mt-0.5 shrink-0 text-tinta-500" />
            <p>Perusahaan sudah terverifikasi. Profil, alamat, dan kontak bisa diubah. Data legal dan dokumen terkunci; hubungi admin bila ada perubahan legalitas.</p>
          </div>
        )}
        {errUmum && (
          <p className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            <AlertCircle size={18} className="mt-0.5 shrink-0" /> {errUmum}
          </p>
        )}

        {tahap === "profil" && (
          <KartuTahap judul="Profil perusahaan" ket="Tampil di halaman lowongan supaya pelamar mengenal perusahaanmu. Tulis nama persis seperti di akta atau NIB." aksi={tombolNav}>
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-garis bg-kertas">
                  {f.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.logoUrl} alt="Logo perusahaan" className="h-full w-full object-contain p-1.5" />
                  ) : (
                    <Building2 size={28} className="text-tinta-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-tinta">Logo perusahaan <span className="font-medium text-tinta-400">(opsional)</span></p>
                  <p className="text-xs text-tinta-500">Persegi, JPG/PNG, minimal 200×200 piksel.</p>
                  <button type="button" onClick={() => logoRef.current?.click()} disabled={logoProses} className="btn-outline btn-sm mt-2">
                    {logoProses ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {f.logoUrl ? "Ganti logo" : "Unggah logo"}
                  </button>
                  <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={gantiLogo} />
                </div>
              </div>

              <TextField id="companyName" label="Nama resmi perusahaan" icon={Building2} value={f.companyName} onChange={ubah("companyName")} disabled={legalTerkunci} placeholder={bentuk ? BENTUK_USAHA[bentuk].contoh : "Contoh: PT Maju Bersama Indonesia"} hint="Sama persis dengan akta pendirian atau NIB." error={err.companyName} />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField id="bentukUsaha" label="Bentuk badan usaha" value={f.bentukUsaha} onChange={ubah("bentukUsaha")} disabled={legalTerkunci} pilihan={Object.entries(BENTUK_USAHA).map(([value, v]) => ({ value, label: v.label }))} placeholder="Pilih bentuk usaha" hint="Menentukan dokumen yang wajib diunggah." error={err.bentukUsaha} />
                <SelectField id="bidangUsaha" label="Bidang usaha" value={f.bidangUsaha} onChange={ubah("bidangUsaha")} pilihan={[...KATEGORI_LOWONGAN.map((k) => k.nama), "Lainnya"]} placeholder="Pilih bidang usaha" error={err.bidangUsaha} />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField id="kbli" label="Kode KBLI" opsional icon={Hash} inputMode="numeric" maxLength={5} value={f.kbli} onChange={ubah("kbli", angka)} placeholder="62019" hint="Ada di dokumen NIB." error={err.kbli} />
                <TextField id="tahunBerdiri" label="Tahun berdiri" icon={Calendar} inputMode="numeric" maxLength={4} value={f.tahunBerdiri} onChange={ubah("tahunBerdiri", angka)} placeholder="2015" error={err.tahunBerdiri} />
                <SelectField id="jumlahKaryawan" label="Jumlah karyawan" value={f.jumlahKaryawan} onChange={ubah("jumlahKaryawan")} pilihan={JUMLAH_KARYAWAN.map((j) => ({ value: j, label: `${j} orang` }))} error={err.jumlahKaryawan} />
              </div>
              <TextAreaField id="deskripsiPerusahaan" label="Tentang perusahaan" rows={5} maxLength={2000} hitung={2000} value={f.deskripsiPerusahaan} onChange={ubah("deskripsiPerusahaan")} placeholder="Apa yang dikerjakan perusahaan, produk/layanan utama, budaya kerja, dan lokasi operasional." error={err.deskripsiPerusahaan} hint="Minimal 50 karakter. Tampil di halaman lowongan." />
              <TextField id="websitePerusahaan" label="Website" opsional icon={Globe} value={f.websitePerusahaan} onChange={ubah("websitePerusahaan")} placeholder="namaperusahaan.co.id" error={err.websitePerusahaan} />
            </div>
          </KartuTahap>
        )}

        {tahap === "alamat" && (
          <KartuTahap judul="Alamat & kontak kantor" ket="Alamat yang sama dengan dokumen legal. Kontak kantor dipakai admin untuk konfirmasi." aksi={tombolNav}>
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField id="provinsiPerusahaan" label="Provinsi" value={f.provinsiPerusahaan} onChange={ubah("provinsiPerusahaan")} pilihan={[...PROVINSI_LIST]} placeholder="Pilih provinsi" error={err.provinsiPerusahaan} />
                <TextField id="kotaPerusahaan" label="Kota / kabupaten" icon={MapPin} value={f.kotaPerusahaan} onChange={ubah("kotaPerusahaan")} placeholder="Kota Malang" error={err.kotaPerusahaan} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="kecamatanPerusahaan" label="Kecamatan" opsional value={f.kecamatanPerusahaan} onChange={ubah("kecamatanPerusahaan")} placeholder="Lowokwaru" />
                <TextField id="kodePosPerusahaan" label="Kode pos" inputMode="numeric" maxLength={5} value={f.kodePosPerusahaan} onChange={ubah("kodePosPerusahaan", angka)} placeholder="65141" error={err.kodePosPerusahaan} />
              </div>
              <TextAreaField id="alamatPerusahaan" label="Alamat lengkap" rows={3} maxLength={300} value={f.alamatPerusahaan} onChange={ubah("alamatPerusahaan")} placeholder="Jl. Soekarno Hatta No. 9, Kel. Jatimulyo" error={err.alamatPerusahaan} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="teleponKantor" label="Telepon kantor" icon={Phone} type="tel" inputMode="tel" value={f.teleponKantor} onChange={ubah("teleponKantor")} placeholder="0341 551234" error={err.teleponKantor} />
                <TextField id="emailPerusahaan" label="Email resmi perusahaan" icon={Mail} type="email" value={f.emailPerusahaan} onChange={ubah("emailPerusahaan")} placeholder="info@perusahaan.co.id" error={err.emailPerusahaan} />
              </div>
            </div>
          </KartuTahap>
        )}

        {tahap === "legalitas" && (
          <KartuTahap
            judul="Legalitas & penanggung jawab"
            ket={bentuk ? `Isian untuk ${BENTUK_USAHA[bentuk].label}. Nomor harus sama dengan dokumen yang diunggah di tahap berikutnya.` : "Pilih bentuk badan usaha di tahap Profil dulu supaya isian menyesuaikan."}
            aksi={tombolNav}
          >
            <div className="space-y-6">
              <SubJudul judul="Nomor izin & pajak" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="nib" label="NIB (Nomor Induk Berusaha)" opsional={!syarat.nib} icon={Hash} inputMode="numeric" maxLength={13} value={f.nib} onChange={ubah("nib", angka)} disabled={legalTerkunci} placeholder="13 angka dari OSS" hint="Cek di oss.go.id" error={err.nib} />
                <TextField id="npwpPerusahaan" label="NPWP perusahaan" icon={Landmark} inputMode="numeric" maxLength={16} value={f.npwpPerusahaan} onChange={ubah("npwpPerusahaan", angka)} disabled={legalTerkunci} placeholder="15 atau 16 angka, tanpa titik" error={err.npwpPerusahaan} />
              </div>

              {syarat.akta && (
                <>
                  <SubJudul judul="Akta pendirian" ket="Lihat halaman pertama akta notaris." />
                  <div className="grid gap-5 sm:grid-cols-3">
                    <TextField id="noAktaPendirian" label="Nomor akta" icon={FileSignature} value={f.noAktaPendirian} onChange={ubah("noAktaPendirian")} disabled={legalTerkunci} placeholder="12" error={err.noAktaPendirian} />
                    <TextField id="tanggalAktaPendirian" label="Tanggal akta" type="date" value={f.tanggalAktaPendirian} onChange={ubah("tanggalAktaPendirian")} disabled={legalTerkunci} error={err.tanggalAktaPendirian} />
                    <TextField id="notarisAkta" label="Nama notaris" value={f.notarisAkta} onChange={ubah("notarisAkta")} disabled={legalTerkunci} placeholder="Nama, S.H., M.Kn." error={err.notarisAkta} />
                  </div>
                </>
              )}
              {syarat.sk && (
                <TextField id="noSkKemenkumham" label={`Nomor ${syarat.labelSk}`} icon={FileSignature} value={f.noSkKemenkumham} onChange={ubah("noSkKemenkumham")} disabled={legalTerkunci} placeholder="AHU-0012345.AH.01.01.Tahun 2019" error={err.noSkKemenkumham} />
              )}

              <SubJudul judul="Penanggung jawab akun" ket="Orang yang mengelola rekrutmen dan bertanggung jawab atas lowongan di Jobora." />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="name" label="Nama lengkap sesuai KTP" icon={User} value={f.name} onChange={ubah("name")} disabled={legalTerkunci} error={err.name} />
                <TextField id="jabatan" label="Jabatan" icon={Briefcase} value={f.jabatan} onChange={ubah("jabatan")} placeholder="HR Manager" error={err.jabatan} />
              </div>
              <TextField id="nikPenanggungJawab" label="NIK penanggung jawab" icon={Fingerprint} inputMode="numeric" maxLength={16} value={f.nikPenanggungJawab} onChange={ubah("nikPenanggungJawab", angka)} disabled={legalTerkunci} placeholder="16 angka sesuai KTP" hint="Hanya dilihat admin untuk mencocokkan dengan KTP." error={err.nikPenanggungJawab} />
            </div>
          </KartuTahap>
        )}

        {tahap === "dokumen" && (
          <KartuTahap judul="Dokumen legalitas" ket="Scan asli berwarna, semua tulisan terbaca. Dokumen disimpan privat dan hanya dibuka admin." aksi={tombolNav}>
            {!bentuk ? (
              <p className="text-sm text-tinta-500">Pilih bentuk badan usaha di tahap Profil dulu.</p>
            ) : (
              <div className="space-y-3">
                {slot.map((s) => (
                  <BerkasSlot
                    key={s.jenis}
                    jenis={s.jenis}
                    wajib={s.wajib}
                    label={s.label}
                    berkas={berkas}
                    terkunci={disetujui}
                    bermasalah={masalah.includes(s.jenis)}
                    onUbah={(list) => {
                      // File baru untuk jenis yang ditandai bermasalah = sudah diganti
                      const baru = list.filter((b) => !berkas.some((x) => x.id === b.id)).map((b) => b.jenis);
                      setMasalah((m) => m.filter((j) => !baru.includes(j)));
                      setBerkas(list);
                    }}
                  />
                ))}
              </div>
            )}
          </KartuTahap>
        )}

        {tahap === "tinjau" && (
          <KartuTahap judul="Tinjau & ajukan verifikasi" ket="Admin memeriksa kecocokan data dengan dokumen, biasanya 1×24 jam kerja. Selama ditinjau, data terkunci." aksi={tombolNav}>
            <div className="space-y-6">
              <div>
                <p className="text-sm font-bold text-tinta">
                  {kurangTotal.length === 0 ? "Semua data lengkap" : `${kurangTotal.length} hal masih kurang`}
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {cek.map((i) => (
                    <li key={i.label} className="flex items-start gap-2 text-sm">
                      {i.selesai ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={17} className="mt-0.5 shrink-0 text-red-500" />}
                      <span className={i.selesai ? "text-tinta-700" : "font-semibold text-red-700"}>
                        {i.label}
                        {!i.selesai && (
                          <button type="button" onClick={() => pindah(i.bagian)} className="ml-1.5 font-bold text-kobalt-600 underline">Lengkapi</button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="grid gap-x-8 gap-y-2.5 rounded-xl border border-garis bg-kertas p-4 text-sm sm:grid-cols-2">
                <Ringkas k="Perusahaan" v={f.companyName} />
                <Ringkas k="Bentuk" v={bentuk ? BENTUK_USAHA[bentuk].label : ""} />
                <Ringkas k="NIB" v={f.nib} />
                <Ringkas k="NPWP" v={f.npwpPerusahaan} />
                <Ringkas k="Alamat" v={[f.alamatPerusahaan, f.kotaPerusahaan, f.provinsiPerusahaan].filter(Boolean).join(", ")} />
                <Ringkas k="Penanggung jawab" v={`${f.name}${f.jabatan ? `, ${f.jabatan}` : ""}`} />
                <Ringkas k="Dokumen" v={`${berkas.length} file terunggah`} />
              </dl>

              <CekBox checked={pernyataan} onChange={(v) => { setPernyataan(v); setErr((x) => ({ ...x, pernyataan: undefined })); }} error={err.pernyataan}>
                Saya menyatakan data dan dokumen yang saya kirim <b>benar dan sah</b>, saya berwenang mewakili {f.companyName || "perusahaan ini"},
                dan perusahaan tidak akan memungut biaya apa pun dari pelamar. Data palsu dapat membuat akun ditutup permanen.
              </CekBox>
            </div>
          </KartuTahap>
        )}
      </div>
    </div>
  );
}

function Ringkas({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-32 shrink-0 text-tinta-500">{k}</dt>
      <dd className="min-w-0 break-words font-semibold text-tinta">{v || "-"}</dd>
    </div>
  );
}
