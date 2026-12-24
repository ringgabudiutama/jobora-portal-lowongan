import { Plus } from "lucide-react";

const FAQ = [
  {
    q: "Apakah melamar lewat Jobora dipungut biaya?",
    a: "Tidak. Mendaftar, mencari, menyimpan, dan mengirim lamaran di Jobora sepenuhnya gratis. Rekrutmen resmi juga tidak pernah meminta transfer uang. Kalau ada yang meminta, segera laporkan ke halo@jobora.id.",
  },
  {
    q: "Bagaimana cara melamar sebuah lowongan?",
    a: "Buat akun pencari kerja, buka detail lowongan, lalu tekan Lamar sekarang. Isi data diri, unggah CV dalam format PDF, dan kirim. Lamaranmu langsung masuk ke dashboard perusahaan.",
  },
  {
    q: "Di mana saya bisa melihat perkembangan lamaran?",
    a: "Buka menu Lamaran saya. Setiap lamaran menampilkan tahapannya: Terkirim, Ditinjau, Wawancara, sampai keputusan akhir. Jadwal wawancara dan pesan dari perusahaan juga muncul di sana.",
  },
  {
    q: "Saya perusahaan. Berapa lama lowongan tayang setelah dipasang?",
    a: "Lowongan langsung tayang begitu disimpan dan tetap aktif sampai tanggal batas pendaftaran. Kamu bisa menutup, membuka kembali, atau mengubah lowongan kapan saja dari dashboard.",
  },
  {
    q: "Bagaimana perusahaan memproses pelamar?",
    a: "Semua pelamar masuk ke menu Pelamar. Dari sana kamu bisa meninjau CV, mengundang wawancara lengkap dengan jadwal dan lokasi, lalu menerima atau menolak. Pelamar otomatis melihat setiap perubahan status.",
  },
];

export default function Faq() {
  return (
    <div className="divide-y divide-garis overflow-hidden rounded-xl2 border border-garis bg-white">
      {FAQ.map((f, i) => (
        <details key={f.q} className="group" open={i === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-semibold text-tinta transition-colors hover:bg-kertas group-open:bg-kobalt-700 group-open:text-white [&::-webkit-details-marker]:hidden">
            {f.q}
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-oranye-50 text-oranye-600 transition-transform group-open:rotate-45 group-open:bg-white/15 group-open:text-white">
              <Plus size={16} />
            </span>
          </summary>
          <p className="px-5 pb-5 pt-4 text-sm leading-relaxed text-tinta-700">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
