"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCheck, Loader2 } from "lucide-react";

export default function TandaiSemuaButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await fetch("/api/notifikasi/baca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ semua: true }) });
        setLoading(false);
        router.refresh();
      }}
      className="btn-outline"
    >
      {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />} Tandai semua dibaca
    </button>
  );
}
