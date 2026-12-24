"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search, MapPin } from "lucide-react";
import { PROVINSI_LIST } from "@/lib/categories";

export default function HeroSearchBar() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [provinsi, setProvinsi] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (provinsi) params.set("provinsi", provinsi);
    const qs = params.toString();
    router.push(qs ? `/loker?${qs}` : "/loker");
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="grid gap-1 rounded-xl bg-white p-1.5 shadow-kertas sm:grid-cols-[1.4fr_1fr_auto]"
    >
      <label className="flex items-center gap-2.5 rounded-lg px-3 py-3">
        <Search size={18} className="shrink-0 text-kobalt-600" />
        <span className="sr-only">Posisi, perusahaan, atau kota</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Posisi, perusahaan, atau kota"
          className="w-full bg-transparent text-[15px] text-tinta placeholder:text-tinta-400 focus:outline-none"
        />
      </label>
      <label className="flex items-center gap-2.5 rounded-lg border-garis px-3 py-3 sm:border-l sm:rounded-none">
        <MapPin size={18} className="shrink-0 text-kobalt-600" />
        <span className="sr-only">Provinsi</span>
        <select
          value={provinsi}
          onChange={(e) => setProvinsi(e.target.value)}
          className="w-full cursor-pointer bg-transparent text-[15px] text-tinta focus:outline-none"
        >
          <option value="">Semua provinsi</option>
          {PROVINSI_LIST.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn-accent !rounded-lg !px-6 !py-3 text-[15px]">
        Cari loker
      </button>
    </form>
  );
}
