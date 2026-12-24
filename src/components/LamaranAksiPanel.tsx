"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, Mail, MessageCircle, X } from "lucide-react";
import { AKSI_LABEL, STATUS_LAMARAN, TRANSISI, type StatusLamaran } from "@/lib/lamaran";
import { readJson, waLink } from "@/lib/utils";

type Props = {
  id: string;
  status: StatusLamaran;
  nama: string;
  email: string;
  whatsapp: string;
  judul: string;
  perusahaan: string;
  catatanInternal: string;
  jadwalWawancara: string | null;
  lokasiWawancara: string;
};

function templatePesan(target: StatusLamaran, nama: string, judul: string, perusahaan: string) {
  switch (target) {
    case "WAWANCARA":
      return `Halo ${nama}, kami mengundang Anda wawancara untuk posisi ${judul} di ${perusahaan}. Mohon hadir 10 menit sebelum jadwal dan membawa CV cetak.`;
    case "DITERIMA":
      return `Selamat ${nama}, Anda diterima untuk posisi ${judul} di ${perusahaan}. Tim kami akan menghubungi Anda untuk informasi berikutnya.`;
    case "DITOLAK":
      return `Terima kasih ${nama} sudah melamar posisi ${judul}. Saat ini kami belum dapat melanjutkan lamaran Anda. Semoga sukses di kesempatan berikutnya.`;
    default:
      return "";
  }
}

/** Ubah ISO ke format input datetime-local (waktu lokal browser). */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function LamaranAksiPanel(p: Props) {
  const router = useRouter();
  const [target, setTarget] = useState<StatusLamaran | null>(null);
  const [pesan, setPesan] = useState("");
  const [jadwal, setJadwal] = useState(toLocalInput(p.jadwalWawancara));
  const [lokasi, setLokasi] = useState(p.lokasiWawancara);
  const [catatan, setCatatan] = useState(p.catatanInternal);
  const [saving, setSaving] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  const pilihan = TRANSISI[p.status];
  const meta = STATUS_LAMARAN[p.status];

  function pilih(t: StatusLamaran) {
    setTarget(t);
    setPesan(templatePesan(t, p.nama, p.judul, p.perusahaan));
  }

  async function kirim(body: Record<string, unknown>) {
    const res = await fetch(`/api/lamaran/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan");
  }

  async function simpanStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    if (target === "WAWANCARA" && (!jadwal || !lokasi.trim())) {
      toast.error("Isi jadwal dan lokasi/link wawancara");
      return;
    }
    setSaving(true);
    try {
      await kirim({
        status: target,
        pesanUntukPelamar: pesan,
        ...(target === "WAWANCARA" ? { jadwalWawancara: new Date(jadwal).toISOString(), lokasiWawancara: lokasi } : {}),
      });
      toast.success(`Status diubah menjadi ${STATUS_LAMARAN[target].labelPerusahaan}`);
      setTarget(null);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function simpanCatatan() {
    setSavingNote(true);
    try {
      await kirim({ catatanInternal: catatan });
      toast.success("Catatan disimpan");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h2 className="text-base font-bold">Proses lamaran</h2>
        {meta.final ? (
          <p className="mt-2 text-sm text-tinta-500">
            Proses selesai dengan status <b className="text-tinta">{meta.labelPerusahaan}</b>. Tidak ada langkah lanjutan.
          </p>
        ) : !target ? (
          <>
            <p className="mt-1 text-sm text-tinta-500">Pilih langkah berikutnya. Pelamar akan melihat perubahan status ini.</p>
            <div className="mt-4 grid gap-2">
              {pilihan.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => pilih(t)}
                  className={
                    t === "DITOLAK"
                      ? "btn border border-red-200 bg-white text-red-700 hover:bg-red-50"
                      : t === "DITERIMA"
                        ? "btn bg-emerald-600 text-white hover:bg-emerald-700"
                        : "btn-primary"
                  }
                >
                  {t === "WAWANCARA" && p.status === "WAWANCARA" ? "Ubah jadwal wawancara" : AKSI_LABEL[t]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <form onSubmit={simpanStatus} className="mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-tinta">
                {target === "WAWANCARA" && p.status === "WAWANCARA" ? "Ubah jadwal wawancara" : AKSI_LABEL[target]}
              </p>
              <button type="button" onClick={() => setTarget(null)} className="btn-ghost btn-sm" aria-label="Batal">
                <X size={14} />
              </button>
            </div>
            {target === "WAWANCARA" && (
              <>
                <div>
                  <label htmlFor="jadwal" className="label-field">Jadwal wawancara</label>
                  <input id="jadwal" type="datetime-local" required value={jadwal} onChange={(e) => setJadwal(e.target.value)} className="input-field" />
                </div>
                <div>
                  <label htmlFor="lokasi" className="label-field">Lokasi atau link meeting</label>
                  <input id="lokasi" required value={lokasi} onChange={(e) => setLokasi(e.target.value)} className="input-field" placeholder="Alamat kantor atau https://meet..." />
                </div>
              </>
            )}
            <div>
              <label htmlFor="pesan" className="label-field">Pesan untuk pelamar <span className="font-normal text-tinta-400">(opsional)</span></label>
              <textarea id="pesan" rows={4} value={pesan} onChange={(e) => setPesan(e.target.value)} className="input-field" />
              <p className="help-text">Pesan ini muncul di halaman status lamaran milik pelamar.</p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className={`w-full ${target === "DITOLAK" ? "btn-danger" : target === "DITERIMA" ? "btn bg-emerald-600 text-white hover:bg-emerald-700" : "btn-primary"}`}
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              Simpan dan beri tahu pelamar
            </button>
          </form>
        )}
      </div>

      <div className="card p-5">
        <h2 className="text-base font-bold">Hubungi pelamar</h2>
        <div className="mt-3 grid gap-2">
          <a
            href={waLink(p.whatsapp, `Halo ${p.nama}, saya dari ${p.perusahaan} terkait lamaran Anda untuk posisi ${p.judul}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            <MessageCircle size={16} className="text-[#1FA855]" /> WhatsApp {p.whatsapp}
          </a>
          <a href={`mailto:${p.email}?subject=${encodeURIComponent(`Lamaran ${p.judul}`)}`} className="btn-outline">
            <Mail size={16} /> {p.email}
          </a>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-base font-bold">Catatan internal</h2>
        <p className="mt-0.5 text-xs text-tinta-500">Hanya terlihat oleh tim perusahaanmu.</p>
        <textarea
          rows={4}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          className="input-field mt-3"
          placeholder="Contoh: komunikatif, pengalaman gudang 2 tahun, siap shift malam."
        />
        <button type="button" onClick={simpanCatatan} disabled={savingNote || catatan === p.catatanInternal} className="btn-outline mt-2 w-full">
          {savingNote && <Loader2 size={14} className="animate-spin" />} Simpan catatan
        </button>
      </div>
    </div>
  );
}
