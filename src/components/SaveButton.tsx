"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { readJson } from "@/lib/utils";

export default function SaveButton({
  lowonganId,
  initialSaved,
  loggedIn,
}: {
  lowonganId: string;
  initialSaved: boolean;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [saved, setSaved] = useState(initialSaved);
  const [loading, setLoading] = useState(false);

  if (!loggedIn) {
    return (
      <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`} className="btn-outline w-full">
        <Bookmark size={16} /> Masuk untuk menyimpan
      </Link>
    );
  }

  async function toggle() {
    setLoading(true);
    try {
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lowonganId }),
      });
      const data = await readJson<{ saved: boolean }>(res);
      if (!res.ok) {
        toast.error(data.error ?? "Gagal menyimpan, coba lagi");
        return;
      }
      setSaved(data.saved);
      toast.success(data.saved ? "Loker disimpan" : "Loker dihapus dari simpanan");
      router.refresh();
    } catch {
      toast.error("Koneksi bermasalah, coba lagi");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-pressed={saved}
      className={`w-full ${saved ? "btn border border-kobalt-200 bg-kobalt-50 text-kobalt-700 hover:bg-kobalt-100" : "btn-outline"}`}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : saved ? (
        <BookmarkCheck size={16} />
      ) : (
        <Bookmark size={16} />
      )}
      {saved ? "Tersimpan" : "Simpan loker"}
    </button>
  );
}
