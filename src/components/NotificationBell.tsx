"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { formatRelatif } from "@/lib/utils";

type Notif = { id: string; judul: string; pesan: string; link: string | null; dibaca: boolean; createdAt: string };

export default function NotificationBell({ onDark = false }: { onDark?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [belum, setBelum] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/notifikasi", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { items: Notif[]; belumDibaca: number };
      setItems(data.items);
      setBelum(data.belumDibaca);
    } catch {
      /* abaikan: lonceng bukan fitur kritis */
    }
  }, []);

  useEffect(() => {
    muat();
    const t = setInterval(muat, 60_000);
    const onFocus = () => muat();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [muat, pathname]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function bacaSatu(n: Notif) {
    setOpen(false);
    if (!n.dibaca) {
      setItems((xs) => xs.map((x) => (x.id === n.id ? { ...x, dibaca: true } : x)));
      setBelum((b) => Math.max(0, b - 1));
      fetch("/api/notifikasi/baca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: n.id }) });
    }
    if (n.link) router.push(n.link);
  }

  async function bacaSemua() {
    setItems((xs) => xs.map((x) => ({ ...x, dibaca: true })));
    setBelum(0);
    await fetch("/api/notifikasi/baca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ semua: true }) });
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={belum > 0 ? `Notifikasi, ${belum} belum dibaca` : "Notifikasi"}
        aria-expanded={open}
        className={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
          onDark ? "text-white hover:bg-white/10" : "text-tinta-700 hover:bg-kertas"
        }`}
      >
        <Bell size={20} />
        {belum > 0 && (
          <span className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {belum > 99 ? "99+" : belum}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl2 border border-garis bg-white text-left shadow-card-hover">
          <div className="flex items-center justify-between border-b border-garis px-4 py-3">
            <p className="font-semibold text-tinta">Notifikasi</p>
            {belum > 0 && (
              <button type="button" onClick={bacaSemua} className="flex items-center gap-1 text-xs font-semibold text-kobalt-600 hover:underline">
                <CheckCheck size={14} /> Tandai semua dibaca
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-tinta-500">Belum ada notifikasi.</p>
          ) : (
            <ul className="max-h-[26rem] divide-y divide-garis overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => bacaSatu(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-kertas ${n.dibaca ? "" : "bg-kobalt-50/60"}`}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.dibaca ? "bg-transparent" : "bg-oranye-500"}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-tinta">{n.judul}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-tinta-700">{n.pesan}</span>
                      <span className="mt-1 block text-[11px] text-tinta-400">{formatRelatif(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Link href="/notifikasi" onClick={() => setOpen(false)} className="block border-t border-garis px-4 py-2.5 text-center text-sm font-semibold text-kobalt-600 hover:bg-kertas">
            Lihat semua notifikasi
          </Link>
        </div>
      )}
    </div>
  );
}
