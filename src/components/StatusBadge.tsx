import { statusLowongan } from "@/lib/utils";

export default function StatusBadge({ status, deadline }: { status: string; deadline: Date | string }) {
  const s = statusLowongan({ status, deadline });
  if (s === "DITUTUP") return <span className="badge-muted">Ditutup</span>;
  if (s === "BERAKHIR") return <span className="badge-warning">Berakhir</span>;
  return (
    <span className="badge-success">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Aktif
    </span>
  );
}
