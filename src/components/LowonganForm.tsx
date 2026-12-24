/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ImagePlus, Loader2, X, AlertCircle, Building2, FileText, MapPin, Image as ImageIcon } from "lucide-react";
import {
  KATEGORI_LOWONGAN, PROVINSI_LIST, TIPE_PEKERJAAN_LABEL, PENGALAMAN_LABEL, PENDIDIKAN_LABEL,
} from "@/lib/categories";
import { readJson } from "@/lib/utils";

export type LowonganFormData = {
  namaPerusahaan: string;
  websitePerusahaan: string;
  instagramPerusahaan: string;
  emailPerusahaan: string;
  namaPIC: string;
  whatsappPIC: string;
  judul: string;
  tipePekerjaan: string;
  pengalaman: string;
  pendidikanMinimal: string;
  deadline: string;
  gaji: string;
  kategori: string;
  subkategori: string;
  provinsi: string;
  kabupatenKota: string;
  deskripsi: string;
  persyaratan: string;
  linkSumber: string;
  fotoUrl: string;
  status: "PUBLISH" | "DITUTUP";
};

const empty: LowonganFormData = {
  namaPerusahaan: "", websitePerusahaan: "", instagramPerusahaan: "", emailPerusahaan: "",
  namaPIC: "", whatsappPIC: "", judul: "", tipePekerjaan: "FULL_TIME", pengalaman: "FRESH_GRADUATE",
  pendidikanMinimal: "TIDAK_DITENTUKAN", deadline: "", gaji: "", kategori: "", subkategori: "",
  provinsi: "", kabupatenKota: "", deskripsi: "", persyaratan: "", linkSumber: "", fotoUrl: "",
  status: "PUBLISH",
};

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function LowonganForm({
  mode,
  lowonganId,
  initialData,
}: {
  mode: "create" | "edit";
  lowonganId?: string;
  initialData?: Partial<LowonganFormData>;
}) {
  const router = useRouter();
  const [data, setData] = useState<LowonganFormData>({ ...empty, ...initialData });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof LowonganFormData>(key: K, value: LowonganFormData[K]) {
    setData((d) => ({ ...d, [key]: value }));
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("File pamflet harus berupa gambar (JPG/PNG/WebP)");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 8MB");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("folder", "pamflet");
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const result = await readJson<{ url: string }>(res);
      if (!res.ok) {
        toast.error(result.error ?? "Gagal mengunggah foto");
        return;
      }
      set("fotoUrl", result.url);
      toast.success("Pamflet berhasil diunggah");
    } catch {
      toast.error("Koneksi bermasalah saat mengunggah");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(mode === "create" ? "/api/lowongan" : `/api/lowongan/${lowonganId}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await readJson<{ id: string }>(res);
      if (!res.ok) {
        setError(result.error ?? "Gagal menyimpan lowongan");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      toast.success(mode === "create" ? "Lowongan berhasil dipublikasikan" : "Perubahan berhasil disimpan");
      router.push(`/dashboard/lowongan-saya/${mode === "create" ? result.id : lowonganId}`);
      router.refresh();
    } catch {
      setError("Koneksi bermasalah, periksa internetmu lalu coba lagi");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Lowongan belum bisa disimpan</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      <Section icon={FileText} title="Informasi lowongan" desc="Hal utama yang dibaca pencari kerja.">
        <Field label="Judul / posisi" required htmlFor="judul">
          <input id="judul" required minLength={3} value={data.judul} onChange={(e) => set("judul", e.target.value)} className="input-field" placeholder="Contoh: Admin Gudang, Frontend Developer" />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Kategori" required htmlFor="kategori">
            <select id="kategori" required value={data.kategori} onChange={(e) => set("kategori", e.target.value)} className="input-field">
              <option value="">Pilih kategori</option>
              {KATEGORI_LOWONGAN.map((k) => <option key={k.nama} value={k.nama}>{k.nama}</option>)}
              {data.kategori && !KATEGORI_LOWONGAN.some((k) => k.nama === data.kategori) && (
                <option value={data.kategori}>{data.kategori}</option>
              )}
            </select>
          </Field>
          <Field label="Subkategori" htmlFor="subkategori" hint="Opsional, misal: Web Developer">
            <input id="subkategori" value={data.subkategori} onChange={(e) => set("subkategori", e.target.value)} className="input-field" />
          </Field>
          <Field label="Tipe pekerjaan" required htmlFor="tipe">
            <select id="tipe" required value={data.tipePekerjaan} onChange={(e) => set("tipePekerjaan", e.target.value)} className="input-field">
              {Object.entries(TIPE_PEKERJAAN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Pengalaman" required htmlFor="pengalaman">
            <select id="pengalaman" required value={data.pengalaman} onChange={(e) => set("pengalaman", e.target.value)} className="input-field">
              {Object.entries(PENGALAMAN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Pendidikan minimal" htmlFor="pendidikan">
            <select id="pendidikan" value={data.pendidikanMinimal} onChange={(e) => set("pendidikanMinimal", e.target.value)} className="input-field">
              {Object.entries(PENDIDIKAN_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field label="Batas pendaftaran" required htmlFor="deadline">
            <input
              id="deadline"
              required
              type="date"
              min={mode === "create" ? todayISO() : undefined}
              value={data.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              className="input-field"
            />
          </Field>
        </div>

        <Field label="Gaji" htmlFor="gaji" hint="Contoh: 3500000 atau 3.500.000 - 4.500.000. Kosongkan jika tidak ingin ditampilkan.">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-ink-400">Rp</span>
            <input id="gaji" value={data.gaji.replace(/^rp\s*/i, "")} onChange={(e) => set("gaji", e.target.value)} className="input-field pl-10" placeholder="3.500.000" />
          </div>
        </Field>

        <Field label="Deskripsi pekerjaan" required htmlFor="deskripsi" hint={`Jelaskan tugas & tanggung jawab. ${data.deskripsi.trim().length}/20 karakter minimal.`}>
          <textarea id="deskripsi" required minLength={20} rows={6} value={data.deskripsi} onChange={(e) => set("deskripsi", e.target.value)} className="input-field" placeholder={"- Mengelola stok barang masuk & keluar\n- Membuat laporan harian"} />
        </Field>

        <Field label="Persyaratan" required htmlFor="persyaratan" hint="Tulis satu syarat per baris supaya mudah dibaca.">
          <textarea id="persyaratan" required minLength={10} rows={6} value={data.persyaratan} onChange={(e) => set("persyaratan", e.target.value)} className="input-field" placeholder={"- Minimal SMA/SMK sederajat\n- Bisa mengoperasikan Ms. Excel"} />
        </Field>
      </Section>

      <Section icon={MapPin} title="Lokasi kerja">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Provinsi" required htmlFor="provinsi">
            <select id="provinsi" required value={data.provinsi} onChange={(e) => set("provinsi", e.target.value)} className="input-field">
              <option value="">Pilih provinsi</option>
              {PROVINSI_LIST.map((p) => <option key={p} value={p}>{p}</option>)}
              {data.provinsi && !PROVINSI_LIST.includes(data.provinsi) && <option value={data.provinsi}>{data.provinsi}</option>}
            </select>
          </Field>
          <Field label="Kabupaten / kota" htmlFor="kota">
            <input id="kota" value={data.kabupatenKota} onChange={(e) => set("kabupatenKota", e.target.value)} className="input-field" placeholder="Contoh: Kota Malang" />
          </Field>
        </div>
      </Section>

      <Section icon={Building2} title="Perusahaan & kontak" desc="Pelamar akan menghubungi PIC lewat WhatsApp.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nama perusahaan" required htmlFor="perusahaan">
            <input id="perusahaan" required minLength={2} value={data.namaPerusahaan} onChange={(e) => set("namaPerusahaan", e.target.value)} className="input-field" placeholder="PT/CV Nama Perusahaan" />
          </Field>
          <Field label="Email perusahaan" htmlFor="email">
            <input id="email" type="email" value={data.emailPerusahaan} onChange={(e) => set("emailPerusahaan", e.target.value)} className="input-field" placeholder="hrd@perusahaan.com" />
          </Field>
          <Field label="Nama PIC / HRD" required htmlFor="pic">
            <input id="pic" required minLength={2} value={data.namaPIC} onChange={(e) => set("namaPIC", e.target.value)} className="input-field" />
          </Field>
          <Field label="WhatsApp PIC" required htmlFor="wa">
            <input id="wa" required type="tel" inputMode="tel" value={data.whatsappPIC} onChange={(e) => set("whatsappPIC", e.target.value)} className="input-field" placeholder="0812xxxxxxxx" />
          </Field>
          <Field label="Website" htmlFor="web">
            <input id="web" value={data.websitePerusahaan} onChange={(e) => set("websitePerusahaan", e.target.value)} className="input-field" placeholder="perusahaan.com" />
          </Field>
          <Field label="Instagram" htmlFor="ig">
            <input id="ig" value={data.instagramPerusahaan} onChange={(e) => set("instagramPerusahaan", e.target.value)} className="input-field" placeholder="@namaperusahaan" />
          </Field>
        </div>
        <Field label="Link sumber lowongan" htmlFor="sumber" hint="Opsional. Link postingan asli (Instagram, website karier, dll).">
          <input id="sumber" value={data.linkSumber} onChange={(e) => set("linkSumber", e.target.value)} className="input-field" placeholder="instagram.com/p/..." />
        </Field>
      </Section>

      <Section icon={ImageIcon} title="Pamflet" desc="Opsional. Gambar JPG/PNG/WebP, maksimal 8MB.">
        {data.fotoUrl ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <img src={data.fotoUrl} alt="Pratinjau pamflet" className="max-h-60 rounded-lg border border-ink-200 object-contain" />
            <div className="flex gap-2">
              <label className="btn-outline btn-sm cursor-pointer">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} Ganti
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
              </label>
              <button type="button" onClick={() => set("fotoUrl", "")} className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700">
                <X size={14} /> Hapus
              </button>
            </div>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-ink-200 px-4 py-10 text-center transition hover:border-brand-300 hover:bg-brand-50/40">
            {uploading ? <Loader2 size={24} className="animate-spin text-brand-500" /> : <ImagePlus size={24} className="text-ink-400" />}
            <span className="text-sm font-medium text-ink-700">{uploading ? "Mengunggah..." : "Klik untuk memilih gambar"}</span>
            <span className="text-xs text-ink-500">JPG, PNG, atau WebP, maksimal 8MB</span>
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} disabled={uploading} />
          </label>
        )}
      </Section>

      {mode === "edit" && (
        <Section title="Status lowongan" desc="Lowongan yang ditutup tidak tampil di pencarian publik.">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {([
              { v: "PUBLISH", t: "Aktif / publish", d: "Tampil di pencarian dan bisa dilamar" },
              { v: "DITUTUP", t: "Ditutup", d: "Disembunyikan dari pencarian publik" },
            ] as const).map((o) => (
              <label
                key={o.v}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 ${data.status === o.v ? "border-brand-500 bg-brand-50" : "border-ink-200 hover:border-ink-300"}`}
              >
                <input type="radio" name="status" value={o.v} checked={data.status === o.v} onChange={() => set("status", o.v)} className="mt-1 accent-brand-600" />
                <span>
                  <span className="block text-sm font-semibold text-ink-900">{o.t}</span>
                  <span className="block text-xs text-ink-500">{o.d}</span>
                </span>
              </label>
            ))}
          </div>
        </Section>
      )}

      <div className="sticky bottom-16 z-20 flex items-center justify-end gap-3 rounded-xl2 border border-garis bg-white px-4 py-3 shadow-card-hover lg:bottom-4">
        <p className="mr-auto hidden text-xs text-ink-500 sm:block">
          <span className="text-red-500">*</span> wajib diisi
        </p>
        <button type="button" onClick={() => router.back()} className="btn-outline">Batal</button>
        <button type="submit" disabled={submitting || uploading} className="btn-primary min-w-40">
          {submitting && <Loader2 size={16} className="animate-spin" />}
          {submitting ? "Menyimpan..." : mode === "create" ? "Publikasikan lowongan" : "Simpan perubahan"}
        </button>
      </div>
    </form>
  );
}

function Section({
  icon: Icon,
  title,
  desc,
  children,
}: {
  icon?: React.ComponentType<{ size?: number }>;
  title: string;
  desc?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-5 sm:p-7">
      <div className="mb-5 border-b border-garis pb-4">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          {Icon && <span className="text-oranye-500"><Icon size={18} /></span>}
          {title}
        </h2>
        {desc && <p className="mt-0.5 text-sm text-tinta-500">{desc}</p>}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label-field">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="help-text">{hint}</p>}
    </div>
  );
}
