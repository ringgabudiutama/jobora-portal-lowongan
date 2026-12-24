import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatAngka } from "@/lib/utils";
import { Trophy } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Peringkat" };

const MEDAL = ["bg-amber-100 text-amber-700", "bg-slate-200 text-slate-700", "bg-orange-100 text-orange-800"];

export default async function LeaderboardPage() {
  const session = await getSession();

  const grouped = await prisma.lowongan.groupBy({
    by: ["marketerId"],
    _count: { _all: true },
    _sum: { views: true },
    orderBy: { _count: { marketerId: "desc" } },
    take: 20,
  });

  const users = await prisma.user.findMany({
    where: { id: { in: grouped.map((g) => g.marketerId) } },
    select: { id: true, name: true, companyName: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  const rows = grouped
    .map((g) => ({
      marketerId: g.marketerId,
      totalLowongan: g._count._all,
      totalViews: g._sum.views ?? 0,
      user: userMap.get(g.marketerId),
    }))
    .sort((a, b) => b.totalLowongan - a.totalLowongan || b.totalViews - a.totalViews);

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title sm:text-[2.25rem]">Peringkat perusahaan</h1>
        <p className="page-subtitle">Diurutkan berdasarkan jumlah lowongan yang dipasang, lalu jumlah dilihat.</p>
      </div>

      {rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-12 text-center">
          <Trophy size={28} className="text-ink-300" />
          <p className="text-sm text-ink-500">Belum ada data peringkat.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-garis bg-kertas text-left text-sm font-semibold text-tinta-500">
              <tr>
                <th className="w-20 px-5 py-3">#</th>
                <th className="px-5 py-3">Perusahaan</th>
                <th className="px-5 py-3 text-right">Lowongan</th>
                <th className="px-5 py-3 text-right">Dilihat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {rows.map((row, i) => {
                const isMe = row.marketerId === session?.userId;
                return (
                  <tr key={row.marketerId} className={isMe ? "bg-brand-50/60" : ""}>
                    <td className="px-5 py-3.5">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${MEDAL[i] ?? "bg-ink-100 text-ink-600"}`}>
                        {i + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-ink-900">
                        {row.user?.companyName || row.user?.name || "Perusahaan"}
                        {isMe && <span className="badge-brand ml-2">Kamu</span>}
                      </p>
                      {row.user?.companyName && <p className="text-xs text-ink-500">{row.user.name}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-navy-900">{formatAngka(row.totalLowongan)}</td>
                    <td className="px-5 py-3.5 text-right text-ink-600">{formatAngka(row.totalViews)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
