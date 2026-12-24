"use client";

import { Share2, Link2 } from "lucide-react";
import toast from "react-hot-toast";

export default function ShareLowonganButton({
  id,
  judul,
  variant = "compact",
}: {
  id: string;
  judul?: string;
  variant?: "compact" | "full";
}) {
  async function handleShare() {
    const url = `${window.location.origin}/loker/${id}`;
    try {
      if (variant === "full" && typeof navigator.share === "function") {
        await navigator.share({ title: judul ?? "Lowongan di Jobora", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link lowongan disalin");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      window.prompt("Salin link lowongan ini:", url);
    }
  }

  if (variant === "full") {
    return (
      <button type="button" onClick={handleShare} className="btn-ghost w-full">
        <Share2 size={16} /> Bagikan lowongan
      </button>
    );
  }

  return (
    <button type="button" onClick={handleShare} className="btn-ghost btn-sm" title="Salin link publik">
      <Link2 size={14} /> Salin link
    </button>
  );
}
