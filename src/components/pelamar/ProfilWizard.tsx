"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  AlertCircle, ArrowLeft, ArrowRight, Briefcase, Building2, Calendar, CheckCircle2, Circle, Fingerprint, GraduationCap, Linkedin,
  Loader2, MapPin, Phone, Plus, Search, Trash2, User, X, Globe, Wallet, Languages,
} from "lucide-react";
import TextField from "@/components/form/TextField";
import { CekBox, SelectField, SubJudul, TextAreaField } from "@/components/form/Fields";
import BerkasSlot from "@/components/BerkasSlot";
import { KartuTahap, WizardNav, type TahapWizard } from "@/components/Wizard";
import { PROVINSI_LIST, TIPE_PEKERJAAN_LABEL } from "@/lib/categories";
import { JENJANG, JENIS_KELAMIN, SIAP_BEKERJA, cekKelengkapanPelamar, pendidikanTertinggi, slotDokumenPelamar, type Jenjang } from "@/lib/profil";
import { META_BERKAS, type BerkasPublik } from "@/lib/berkas-meta";
import { readJson } from "@/lib/utils";

export type PribadiAwal = {
  name: string; whatsapp: string; nik: string; tempatLahir: string; tanggalLahir: string; jenisKelamin: string;
  provinsi: string; kota: string; alamat: string; kodePos: string;
};
export type PendidikanItem = { jenjang: string; institusi: string; jurusan: string; tahunMasuk: string; tahunLulus: string; masihStudi: boolean; nilai: string };
export type KerjaItem = { posisi: string; perusahaan: string; tipe: string; mulai: string; selesai: string; masihBekerja: boolean; deskripsi: string };
export type PengalamanAwal = {
  tanpaPengalaman: boolean; daftar: KerjaItem[]; keahlian: string[]; ringkasan: string; bahasa: string; linkedin: string;
  portofolioUrl: string; ekspektasiGaji: string; siapBekerja: string;
};

type Tahap = "pribadi" | "pendidikan" | "pengalaman" | "dokumen" | "selesai";
const URUTAN: Tahap[] = ["pribadi", "pendidikan", "pengalaman", "dokumen", "selesai"];
const angka = (v: string) => v.replace(/\D/g, "");
const PENDIDIKAN_KOSONG: PendidikanItem = { jenjang: "", institusi: "", jurusan: "", tahunMasuk: "", tahunLulus: "", masihStudi: false, nilai: "" };
const KERJA_KOSONG: KerjaItem = { posisi: "", perusahaan: "", tipe: "FULL_TIME", mulai: "", selesai: "", masihBekerja: false, deskripsi: "" };
const SARAN_KEAHLIAN = ["Microsoft Excel", "Komunikasi", "Kerja tim", "Public speaking", "Desain grafis", "Bahasa Inggris", "Analisis data", "Pemrograman web", "Customer service", "Manajemen waktu"];

export default function ProfilWizard({
  pribadiAwal, pendidikanAwal, pengalamanAwal, berkasAwal, adaProfil, redirect,
}: {
  pribadiAwal: PribadiAwal;
  pendidikanAwal: PendidikanItem[];
  pengalamanAwal: PengalamanAwal;
  berkasAwal: BerkasPublik[];
  adaProfil: boolean;
  redirect: string | null;
}) {
  const router = useRouter();
  const [p, setP] = useState(pribadiAwal);
  const [pend, setPend] = useState<PendidikanItem[]>(pendidikanAwal.length ? pendidikanAwal : [{ ...PENDIDIKAN_KOSONG }]);
  const [pg, setPg] = useState(pengalamanAwal);
  const [berkas, setBerkas] = useState(berkasAwal);
  const [tersimpan, setTersimpan] = useState({ pribadi: adaProfil, pendidikan: pendidikanAwal.length > 0, pengalaman: adaProfil && (pengalamanAwal.tanpaPengalaman || pengalamanAwal.daftar.length > 0) && pengalamanAwal.keahlian.length >= 3 });
  const [tahap, setTahap] = useState<Tahap>("pribadi");
  const [err, setErr] = useState<Record<string, string | undefined>>({});
  const [errUmum, setErrUmum] = useState<string | null>(null);
  const [simpan, setSimpan] = useState(false);
  const [keahlianBaru, setKeahlianBaru] = useState("");
  const atasRef = useRef<HTMLDivElement>(null);

  const pendValid = pend.filter((x) => x.jenjang && x.institusi && x.tahunMasuk).map((x) => ({
    jenjang: x.jenjang as Jenjang, institusi: x.institusi, tahunMasuk: Number(x.tahunMasuk), masihStudi: x.masihStudi,
  }));
  const tertinggi = pendidikanTertinggi(pendValid);
  const slot = slotDokumenPelamar(tertinggi);
  const cek = useMemo(
    () =>
      cekKelengkapanPelamar({
        pribadi: tersimpan.pribadi,
        pendidikan: tersimpan.pendidikan ? pendValid : [],
        pengalamanAda: tersimpan.pengalaman && pg.daftar.length > 0,
        tanpaPengalaman: tersimpan.pengalaman && pg.tanpaPengalaman,
        keahlian: tersimpan.pengalaman ? pg.keahlian : [],
        berkasAda: berkas.map((b) => b.jenis),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tersimpan, pend, pg, berkas]
  );
  const dokumenWajibOk = slot.filter((s) => s.wajib).every((s) => berkas.some((b) => b.jenis === s.jenis));

  const daftarTahap: TahapWizard[] = [
    { kunci: "pribadi", judul: "Data pribadi", ket: "Identitas & alamat domisili", selesai: tersimpan.pribadi },
    { kunci: "pendidikan", judul: "Pendidikan", ket: "Sekolah, kampus, jurusan", selesai: tersimpan.pendidikan },
    { kunci: "pengalaman", judul: "Pengalaman & keahlian", ket: "Riwayat kerja, skill, preferensi", selesai: tersimpan.pengalaman },
    { kunci: "dokumen", judul: "Dokumen", ket: "CV, KTP, ijazah, transkrip", selesai: dokumenWajibOk },
    { kunci: "selesai", judul: "Ringkasan", ket: "Cek kelengkapan profil", selesai: cek.siapMelamar },
  ];
  const posisi = URUTAN.indexOf(tahap);

  function pindah(t: Tahap) {
    setErr({});
    setErrUmum(null);
    setTahap(t);
    atasRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const ubahP = (k: keyof PribadiAwal, saring?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setP((x) => ({ ...x, [k]: saring ? saring(e.target.value) : e.target.value }));
    setErr((x) => ({ ...x, [k]: undefined }));
  };
  const ubahPend = (i: number, k: keyof PendidikanItem, v: string | boolean) => {
    setPend((list) => list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
    setErr((x) => ({ ...x, [`daftar.${i}.${k}`]: undefined }));
  };
  const ubahKerja = (i: number, k: keyof KerjaItem, v: string | boolean) => {
    setPg((x) => ({ ...x, daftar: x.daftar.map((d, j) => (j === i ? { ...d, [k]: v } : d)) }));
    setErr((x) => ({ ...x, [`daftar.${i}.${k}`]: undefined }));
  };

  function validasi(t: Tahap) {
    const e: Record<string, string> = {};
    const th = new Date().getFullYear();
    if (t === "pribadi") {
      if (p.name.trim().length < 3) e.name = "Tulis nama lengkap sesuai KTP";
      if (angka(p.nik).length !== 16) e.nik = "NIK terdiri dari 16 angka, lihat di KTP";
      if (p.tempatLahir.trim().length < 2) e.tempatLahir = "Isi tempat lahir";
      if (!p.tanggalLahir) e.tanggalLahir = "Isi tanggal lahir";
      if (!p.jenisKelamin) e.jenisKelamin = "Pilih jenis kelamin";
      if (angka(p.whatsapp).length < 9) e.whatsapp = "Nomor WhatsApp minimal 9 angka";
      if (!p.provinsi) e.provinsi = "Pilih provinsi";
      if (p.kota.trim().length < 3) e.kota = "Tulis kota atau kabupaten";
      if (p.alamat.trim().length < 10) e.alamat = "Tulis alamat lengkap: jalan, nomor, RT/RW, kelurahan";
      if (p.kodePos && !/^\d{5}$/.test(p.kodePos)) e.kodePos = "Kode pos 5 angka";
    }
    if (t === "pendidikan") {
      pend.forEach((x, i) => {
        if (!x.jenjang) e[`daftar.${i}.jenjang`] = "Pilih jenjang";
        if (x.institusi.trim().length < 3) e[`daftar.${i}.institusi`] = "Tulis nama sekolah / kampus";
        if (x.jenjang && JENJANG[x.jenjang as Jenjang].tingkat >= 2 && !x.jurusan.trim()) e[`daftar.${i}.jurusan`] = "Isi program studi";
        const m = Number(x.tahunMasuk);
        if (!m || m < 1960 || m > th) e[`daftar.${i}.tahunMasuk`] = "Tahun masuk, contoh: 2021";
        if (!x.masihStudi) {
          const l = Number(x.tahunLulus);
          if (!l) e[`daftar.${i}.tahunLulus`] = "Isi tahun lulus atau centang masih studi";
          else if (m && l < m) e[`daftar.${i}.tahunLulus`] = "Harus setelah tahun masuk";
        }
      });
    }
    if (t === "pengalaman") {
      if (!pg.tanpaPengalaman && pg.daftar.length === 0) e.umum = "Tambahkan pengalaman kerja, atau centang 'Saya belum punya pengalaman kerja'.";
      if (!pg.tanpaPengalaman)
        pg.daftar.forEach((k, i) => {
          if (k.posisi.trim().length < 2) e[`daftar.${i}.posisi`] = "Tulis posisi";
          if (k.perusahaan.trim().length < 2) e[`daftar.${i}.perusahaan`] = "Tulis nama perusahaan";
          if (!k.mulai) e[`daftar.${i}.mulai`] = "Pilih bulan mulai";
          if (!k.masihBekerja && !k.selesai) e[`daftar.${i}.selesai`] = "Pilih bulan selesai";
          if (k.selesai && k.mulai && k.selesai < k.mulai) e[`daftar.${i}.selesai`] = "Harus setelah bulan mulai";
        });
      if (pg.keahlian.length < 3) e.keahlian = `Tambahkan minimal 3 keahlian (sekarang ${pg.keahlian.length})`;
    }
    return e;
  }

  async function simpanTahap() {
    setErrUmum(null);
    if (tahap === "dokumen") {
      const kurang = slot.filter((s) => s.wajib && !berkas.some((b) => b.jenis === s.jenis));
      if (kurang.length) {
        setErrUmum(`Dokumen wajib yang belum diunggah: ${kurang.map((k) => META_BERKAS[k.jenis].label).join(", ")}. Kamu tetap bisa lanjut, tapi belum bisa melamar.`);
      }
      pindah("selesai");
      return;
    }
    const e = validasi(tahap);
    setErr(e);
    if (Object.keys(e).length) {
      setErrUmum(e.umum ?? "Ada isian yang perlu diperbaiki. Lihat pesan merah di bawah kolomnya.");
      return;
    }
    const body =
      tahap === "pribadi"
        ? { bagian: "pribadi", ...p }
        : tahap === "pendidikan"
          ? { bagian: "pendidikan", daftar: pend.map((x) => ({ ...x, tahunMasuk: Number(x.tahunMasuk), tahunLulus: x.masihStudi ? null : Number(x.tahunLulus) })) }
          : { bagian: "pengalaman", ...pg, daftar: pg.tanpaPengalaman ? [] : pg.daftar };
    setSimpan(true);
    try {
      const res = await fetch("/api/profil", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await readJson<{ path?: (string | number)[] }>(res);
      if (!res.ok) {
        const key = (data.path ?? []).join(".");
        if (key) setErr({ [key]: data.error });
        setErrUmum(data.error ?? "Gagal menyimpan, coba lagi");
        return;
      }
      toast.success("Tersimpan");
      setTersimpan((x) => ({ ...x, [tahap]: true }));
      router.refresh();
      pindah(URUTAN[posisi + 1]);
    } catch {
      setErrUmum("Koneksi bermasalah. Periksa internetmu lalu coba lagi.");
    } finally {
      setSimpan(false);
    }
  }

  function tambahKeahlian(v: string) {
    const k = v.trim().replace(/\s+/g, " ");
    if (k.length < 2) return;
    if (pg.keahlian.some((x) => x.toLowerCase() === k.toLowerCase())) return setKeahlianBaru("");
    if (pg.keahlian.length >= 20) return toast.error("Maksimal 20 keahlian");
    setPg((x) => ({ ...x, keahlian: [...x.keahlian, k] }));
    setKeahlianBaru("");
    setErr((x) => ({ ...x, keahlian: undefined }));
  }

  const nav = (
    <>
      {posisi > 0 ? (
        <button type="button" onClick={() => pindah(URUTAN[posisi - 1])} className="btn-outline h-11 px-4"><ArrowLeft size={17} /> Kembali</button>
      ) : <span />}
      {tahap !== "selesai" && (
        <button type="button" onClick={simpanTahap} disabled={simpan || (tahap !== "pribadi" && tahap !== "dokumen" && !tersimpan.pribadi)} className="btn-primary h-11 px-5">
          {simpan && <Loader2 size={17} className="animate-spin" />} {tahap === "dokumen" ? "Lihat ringkasan" : "Simpan & lanjut"} {!simpan && <ArrowRight size={17} />}
        </button>
      )}
    </>
  );

  return (
    <div ref={atasRef} className="grid scroll-mt-24 gap-6 lg:grid-cols-[17rem_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5">
          <div className="mb-5 hidden lg:block">
            <div className="flex items-baseline justify-between">
              <p className="text-sm font-bold text-tinta">Kelengkapan profil</p>
              <p className="text-lg font-extrabold text-kobalt-600">{cek.persen}%</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-garis">
              <div className={`h-full rounded-full ${cek.siapMelamar ? "bg-emerald-500" : "bg-kobalt-600"}`} style={{ width: `${cek.persen}%` }} />
            </div>
          </div>
          <WizardNav tahap={daftarTahap} aktif={tahap} onPilih={(k) => pindah(k as Tahap)} />
        </div>
      </aside>

      <div className="min-w-0 space-y-5">
        {errUmum && (
          <p className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
            <AlertCircle size={18} className="mt-0.5 shrink-0" /> {errUmum}
          </p>
        )}

        {tahap === "pribadi" && (
          <KartuTahap judul="Data pribadi" ket="Sesuai KTP. Data ini dikirim ke perusahaan saat kamu melamar; NIK hanya ditampilkan sebagian." aksi={nav}>
            <div className="space-y-5">
              <TextField id="name" label="Nama lengkap" icon={User} autoComplete="name" value={p.name} onChange={ubahP("name")} error={err.name} />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="nik" label="NIK" icon={Fingerprint} inputMode="numeric" maxLength={16} value={p.nik} onChange={ubahP("nik", angka)} placeholder="16 angka sesuai KTP" error={err.nik} />
                <TextField id="whatsapp" label="Nomor WhatsApp" icon={Phone} type="tel" inputMode="tel" value={p.whatsapp} onChange={ubahP("whatsapp")} placeholder="081234567890" error={err.whatsapp} />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField id="tempatLahir" label="Tempat lahir" value={p.tempatLahir} onChange={ubahP("tempatLahir")} placeholder="Malang" error={err.tempatLahir} />
                <TextField id="tanggalLahir" label="Tanggal lahir" type="date" icon={Calendar} value={p.tanggalLahir} onChange={ubahP("tanggalLahir")} max={new Date().toISOString().slice(0, 10)} error={err.tanggalLahir} />
                <SelectField id="jenisKelamin" label="Jenis kelamin" value={p.jenisKelamin} onChange={ubahP("jenisKelamin")} pilihan={Object.entries(JENIS_KELAMIN).map(([value, label]) => ({ value, label }))} error={err.jenisKelamin} />
              </div>
              <SubJudul judul="Alamat domisili" ket="Tempat tinggal sekarang, bukan alamat KTP kalau berbeda." />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField id="provinsi" label="Provinsi" value={p.provinsi} onChange={ubahP("provinsi")} pilihan={[...PROVINSI_LIST]} placeholder="Pilih provinsi" error={err.provinsi} />
                <TextField id="kota" label="Kota / kabupaten" icon={MapPin} value={p.kota} onChange={ubahP("kota")} placeholder="Kota Malang" error={err.kota} />
              </div>
              <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
                <TextField id="alamat" label="Alamat lengkap" value={p.alamat} onChange={ubahP("alamat")} placeholder="Jl. Kembang Turi No. 5, RT 02/RW 04, Jatimulyo" error={err.alamat} />
                <TextField id="kodePos" label="Kode pos" opsional inputMode="numeric" maxLength={5} value={p.kodePos} onChange={ubahP("kodePos", angka)} placeholder="65141" error={err.kodePos} />
              </div>
            </div>
          </KartuTahap>
        )}

        {tahap === "pendidikan" && (
          <KartuTahap judul="Riwayat pendidikan" ket="Mulai dari yang terakhir. Pendidikan tertinggi menentukan dokumen yang diminta (ijazah atau surat keterangan aktif)." aksi={nav}>
            <div className="space-y-5">
              {pend.map((x, i) => (
                <div key={i} className="rounded-xl border border-garis p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <p className="flex items-center gap-2 font-bold text-tinta"><GraduationCap size={18} className="text-kobalt-600" /> Pendidikan {i + 1}</p>
                    {pend.length > 1 && (
                      <button type="button" onClick={() => setPend((l) => l.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline">
                        <Trash2 size={15} /> Hapus
                      </button>
                    )}
                  </div>
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
                      <SelectField id={`jenjang-${i}`} label="Jenjang" value={x.jenjang} onChange={(e) => ubahPend(i, "jenjang", e.target.value)} pilihan={Object.entries(JENJANG).map(([value, v]) => ({ value, label: v.label }))} error={err[`daftar.${i}.jenjang`]} />
                      <TextField id={`institusi-${i}`} label="Nama sekolah / kampus" icon={Building2} value={x.institusi} onChange={(e) => ubahPend(i, "institusi", e.target.value)} placeholder="Politeknik Negeri Malang" error={err[`daftar.${i}.institusi`]} />
                    </div>
                    <TextField id={`jurusan-${i}`} label="Jurusan / program studi" opsional={!x.jenjang || JENJANG[x.jenjang as Jenjang].tingkat < 2} value={x.jurusan} onChange={(e) => ubahPend(i, "jurusan", e.target.value)} placeholder="D-IV Teknik Informatika" error={err[`daftar.${i}.jurusan`]} />
                    <div className="grid gap-4 sm:grid-cols-3">
                      <TextField id={`masuk-${i}`} label="Tahun masuk" inputMode="numeric" maxLength={4} value={x.tahunMasuk} onChange={(e) => ubahPend(i, "tahunMasuk", angka(e.target.value))} placeholder="2021" error={err[`daftar.${i}.tahunMasuk`]} />
                      <TextField id={`lulus-${i}`} label="Tahun lulus" inputMode="numeric" maxLength={4} disabled={x.masihStudi} value={x.masihStudi ? "" : x.tahunLulus} onChange={(e) => ubahPend(i, "tahunLulus", angka(e.target.value))} placeholder={x.masihStudi ? "Masih studi" : "2025"} error={err[`daftar.${i}.tahunLulus`]} />
                      <TextField id={`nilai-${i}`} label="IPK / nilai rata-rata" opsional value={x.nilai} onChange={(e) => ubahPend(i, "nilai", e.target.value)} placeholder="3,65" />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-tinta-700">
                      <input type="checkbox" checked={x.masihStudi} onChange={(e) => ubahPend(i, "masihStudi", e.target.checked)} className="h-[18px] w-[18px] accent-kobalt-600" />
                      Saya masih menempuh pendidikan ini
                    </label>
                  </div>
                </div>
              ))}
              {pend.length < 8 && (
                <button type="button" onClick={() => setPend((l) => [...l, { ...PENDIDIKAN_KOSONG }])} className="btn-outline w-full border-dashed">
                  <Plus size={17} /> Tambah riwayat pendidikan
                </button>
              )}
            </div>
          </KartuTahap>
        )}

        {tahap === "pengalaman" && (
          <KartuTahap judul="Pengalaman & keahlian" ket="Magang, kerja paruh waktu, dan freelance juga dihitung sebagai pengalaman." aksi={nav}>
            <div className="space-y-6">
              <CekBox checked={pg.tanpaPengalaman} onChange={(v) => { setPg((x) => ({ ...x, tanpaPengalaman: v })); setErrUmum(null); }}>
                <b className="text-tinta">Saya belum punya pengalaman kerja</b> (fresh graduate atau baru mulai mencari kerja).
              </CekBox>

              {!pg.tanpaPengalaman && (
                <div className="space-y-4">
                  {pg.daftar.map((k, i) => (
                    <div key={i} className="rounded-xl border border-garis p-4 sm:p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <p className="flex items-center gap-2 font-bold text-tinta"><Briefcase size={18} className="text-kobalt-600" /> Pengalaman {i + 1}</p>
                        <button type="button" onClick={() => setPg((x) => ({ ...x, daftar: x.daftar.filter((_, j) => j !== i) }))} className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 hover:underline">
                          <Trash2 size={15} /> Hapus
                        </button>
                      </div>
                      <div className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <TextField id={`posisi-${i}`} label="Posisi" value={k.posisi} onChange={(e) => ubahKerja(i, "posisi", e.target.value)} placeholder="Staf Admin" error={err[`daftar.${i}.posisi`]} />
                          <TextField id={`pt-${i}`} label="Perusahaan" value={k.perusahaan} onChange={(e) => ubahKerja(i, "perusahaan", e.target.value)} placeholder="PT Sinergi Mediatama" error={err[`daftar.${i}.perusahaan`]} />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                          <SelectField id={`tipe-${i}`} label="Jenis" value={k.tipe} onChange={(e) => ubahKerja(i, "tipe", e.target.value)} pilihan={Object.entries(TIPE_PEKERJAAN_LABEL).map(([value, label]) => ({ value, label }))} />
                          <TextField id={`mulai-${i}`} label="Mulai" type="month" value={k.mulai} onChange={(e) => ubahKerja(i, "mulai", e.target.value)} error={err[`daftar.${i}.mulai`]} />
                          <TextField id={`selesai-${i}`} label="Selesai" type="month" disabled={k.masihBekerja} value={k.masihBekerja ? "" : k.selesai} onChange={(e) => ubahKerja(i, "selesai", e.target.value)} error={err[`daftar.${i}.selesai`]} />
                        </div>
                        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-tinta-700">
                          <input type="checkbox" checked={k.masihBekerja} onChange={(e) => ubahKerja(i, "masihBekerja", e.target.checked)} className="h-[18px] w-[18px] accent-kobalt-600" />
                          Masih bekerja di sini
                        </label>
                        <TextAreaField id={`desk-${i}`} label="Tugas & pencapaian" opsional rows={3} maxLength={1000} value={k.deskripsi} onChange={(e) => ubahKerja(i, "deskripsi", e.target.value)} placeholder="Contoh: Mengelola data 500+ pelanggan per bulan, menyusun laporan mingguan." />
                      </div>
                    </div>
                  ))}
                  {pg.daftar.length < 10 && (
                    <button type="button" onClick={() => setPg((x) => ({ ...x, daftar: [...x.daftar, { ...KERJA_KOSONG }] }))} className="btn-outline w-full border-dashed">
                      <Plus size={17} /> Tambah pengalaman kerja
                    </button>
                  )}
                </div>
              )}

              <SubJudul judul="Keahlian" ket="Minimal 3. Tekan Enter atau klik Tambah setelah menulis." />
              <div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta-400" />
                    <input
                      value={keahlianBaru}
                      onChange={(e) => setKeahlianBaru(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); tambahKeahlian(keahlianBaru); } }}
                      maxLength={40}
                      placeholder="Contoh: Microsoft Excel"
                      aria-label="Tambah keahlian"
                      className={`h-12 w-full rounded-lg border bg-white pl-11 pr-3.5 text-[15px] focus:outline-none focus:ring-4 ${err.keahlian ? "border-red-400 focus:ring-red-100" : "border-garis focus:border-kobalt-600 focus:ring-kobalt-100"}`}
                    />
                  </div>
                  <button type="button" onClick={() => tambahKeahlian(keahlianBaru)} className="btn-outline h-12 px-4"><Plus size={17} /> Tambah</button>
                </div>
                {err.keahlian && <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-red-600"><AlertCircle size={15} /> {err.keahlian}</p>}
                {pg.keahlian.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {pg.keahlian.map((k) => (
                      <li key={k} className="inline-flex items-center gap-1.5 rounded-full bg-kobalt-50 py-1.5 pl-3 pr-1.5 text-sm font-semibold text-kobalt-700">
                        {k}
                        <button type="button" onClick={() => setPg((x) => ({ ...x, keahlian: x.keahlian.filter((y) => y !== k) }))} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-kobalt-100" aria-label={`Hapus ${k}`}>
                          <X size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SARAN_KEAHLIAN.filter((s) => !pg.keahlian.includes(s)).slice(0, 6).map((s) => (
                    <button key={s} type="button" onClick={() => tambahKeahlian(s)} className="rounded-full border border-dashed border-garis px-2.5 py-1 text-xs font-semibold text-tinta-500 hover:border-kobalt-300 hover:text-kobalt-600">
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              <SubJudul judul="Tentang kamu & preferensi" />
              <TextAreaField id="ringkasan" label="Ringkasan profil" opsional rows={4} maxLength={1200} hitung={1200} value={pg.ringkasan} onChange={(e) => setPg((x) => ({ ...x, ringkasan: e.target.value }))} placeholder="2–3 kalimat tentang dirimu, bidang yang kamu kuasai, dan pekerjaan yang kamu cari." />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField id="bahasa" label="Bahasa yang dikuasai" opsional icon={Languages} value={pg.bahasa} onChange={(e) => setPg((x) => ({ ...x, bahasa: e.target.value }))} placeholder="Indonesia, Inggris (aktif)" />
                <SelectField id="siapBekerja" label="Bisa mulai bekerja" opsional value={pg.siapBekerja} onChange={(e) => setPg((x) => ({ ...x, siapBekerja: e.target.value }))} pilihan={SIAP_BEKERJA} />
                <TextField id="ekspektasiGaji" label="Ekspektasi gaji per bulan" opsional icon={Wallet} value={pg.ekspektasiGaji} onChange={(e) => setPg((x) => ({ ...x, ekspektasiGaji: e.target.value }))} placeholder="4.500.000" />
                <TextField id="linkedin" label="LinkedIn" opsional icon={Linkedin} value={pg.linkedin} onChange={(e) => setPg((x) => ({ ...x, linkedin: e.target.value }))} placeholder="linkedin.com/in/namamu" />
              </div>
              <TextField id="portofolioUrl" label="Link portofolio" opsional icon={Globe} value={pg.portofolioUrl} onChange={(e) => setPg((x) => ({ ...x, portofolioUrl: e.target.value }))} placeholder="behance.net/namamu atau github.com/namamu" />
            </div>
          </KartuTahap>
        )}

        {tahap === "dokumen" && (
          <KartuTahap judul="Dokumen pelamar" ket="Disimpan privat. Hanya perusahaan yang kamu lamar yang bisa membukanya." aksi={nav}>
            {!tersimpan.pendidikan && (
              <p className="mb-4 rounded-lg bg-oranye-50 px-4 py-3 text-sm text-tinta">Isi riwayat pendidikan dulu supaya daftar dokumen menyesuaikan (ijazah atau surat keterangan aktif).</p>
            )}
            <div className="space-y-3">
              {slot.map((s) => (
                <BerkasSlot key={s.jenis} jenis={s.jenis} wajib={s.wajib} berkas={berkas} onUbah={setBerkas} />
              ))}
            </div>
          </KartuTahap>
        )}

        {tahap === "selesai" && (
          <KartuTahap judul={cek.siapMelamar ? "Profilmu siap dipakai melamar" : "Hampir selesai"} ket={cek.siapMelamar ? "Data dan dokumen terkirim otomatis setiap kamu melamar. Ubah kapan saja di halaman ini." : "Lengkapi yang bertanda merah supaya bisa mengirim lamaran."} aksi={nav}>
            <div className="space-y-5">
              <div>
                <div className="flex items-baseline justify-between">
                  <p className="text-sm font-bold text-tinta">Kelengkapan profil</p>
                  <p className="text-2xl font-extrabold text-kobalt-600">{cek.persen}%</p>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-garis">
                  <div className={`h-full rounded-full ${cek.siapMelamar ? "bg-emerald-500" : "bg-kobalt-600"}`} style={{ width: `${cek.persen}%` }} />
                </div>
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {cek.item.map((i) => {
                  const label = i.bagian === "dokumen" ? META_BERKAS[i.label as keyof typeof META_BERKAS].label : i.label;
                  return (
                    <li key={i.label} className="flex items-start gap-2 text-sm">
                      {i.selesai ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> : <Circle size={17} className={`mt-0.5 shrink-0 ${i.wajib ? "text-red-500" : "text-tinta-300"}`} />}
                      <span className={i.selesai ? "text-tinta-700" : i.wajib ? "font-semibold text-red-700" : "text-tinta-500"}>
                        {label}
                        {!i.wajib && !i.selesai && " (opsional)"}
                        {!i.selesai && i.wajib && (
                          <button type="button" onClick={() => pindah(i.bagian)} className="ml-1.5 font-bold text-kobalt-600 underline">Lengkapi</button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {cek.siapMelamar && (
                <div className="flex flex-wrap gap-3">
                  {redirect ? (
                    <Link href={redirect} className="btn-primary h-11 px-5">Lanjut ke lamaran <ArrowRight size={17} /></Link>
                  ) : (
                    <Link href="/loker" className="btn-primary h-11 px-5"><Search size={17} /> Cari lowongan</Link>
                  )}
                  <Link href="/lamaran" className="btn-outline h-11 px-5">Lamaran saya</Link>
                </div>
              )}
            </div>
          </KartuTahap>
        )}
      </div>
    </div>
  );
}
