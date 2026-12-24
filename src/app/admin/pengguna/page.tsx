import Link from "next/link";
import type { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LABEL_VERIFIKASI } from "@/lib/laporan";
import { formatWaktu } from "@/lib/utils";
import { Lock, Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengguna" };

const ROLES: { key: Role | "SEMUA"; label: string }[] = [
  { key: "SEMUA", label: "Semua" },
  { key: "PENCARI_KERJA", label: "Pencari kerja" },
  { key: "MARKETER", label: "Perusahaan" },
  { key: "ADMIN", label: "Admin" },
];

export default async function AdminPenggunaPage({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const role = ROLES.find((r) => r.key === sp.role)?.key ?? "SEMUA";
  const q = sp.q?.trim() ?? "";
  const where: Prisma.UserWhereInput = {
    ...(role !== "SEMUA" ? { role: role as Role } : {}),
    ...(q
      ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { companyName: { contains: q, mode: "insensitive" } }] }
      : {}),
  };
  const [users, counts] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true, name: true, email: true, role: true, companyName: true, statusVerifikasi: true, createdAt: true, terkunciHingga: true,
        _count: { select: { lamaran: true, lowongan: true } },
      },
    }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
  ]);
  const hitung = (k: string) => (k === "SEMUA" ? counts.reduce((a, c) => a + c._count._all, 0) : counts.find((c) => c.role === k)?._count._all ?? 0);
  const now = new Date();

  return (
    <div>
      <h1 className="page-title sm:text-[2.25rem]">Pengguna</h1>
      <p className="page-subtitle">Semua akun yang terdaftar di Jobora.</p>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-lg border border-garis bg-white p-1">
          {ROLES.map((r) => (
            <Link key={r.key} href={`/admin/pengguna?role=${r.key}`} className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold ${role === r.key ? "bg-kobalt-600 text-white" : "text-tinta-700 hover:bg-kertas"}`}>
              {r.label}
              <span className={`rounded px-1.5 text-xs ${role === r.key ? "bg-white/20" : "bg-kertas text-tinta-500"}`}>{hitung(r.key)}</span>
            </Link>
          ))}
        </div>
        <form className="flex gap-2">
          <input type="hidden" name="role" value={role} />
          <label className="relative flex-1 lg:w-72">
            <span className="sr-only">Cari pengguna</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-400" />
            <input name="q" defaultValue={q} placeholder="Nama, email, atau perusahaan" className="input-field pl-9" />
          </label>
          <button className="btn-outline">Cari</button>
        </form>
      </div>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-garis bg-kertas text-left text-tinta-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Pengguna</th>
              <th className="px-5 py-3 font-semibold">Jenis</th>
              <th className="px-5 py-3 font-semibold">Aktivitas</th>
              <th className="px-5 py-3 font-semibold">Terdaftar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-garis">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3">
                  <p className="flex items-center gap-1.5 font-semibold text-tinta">
                    {u.name}
                    {u.terkunciHingga && u.terkunciHingga > now && <Lock size={13} className="text-red-600" aria-label="Terkunci sementara" />}
                  </p>
                  <p className="text-xs text-tinta-500">{u.email}</p>
                </td>
                <td className="px-5 py-3">
                  {u.role === "MARKETER" ? (
                    <Link href={`/admin/perusahaan/${u.id}`} className="block hover:underline">
                      <span className="block font-medium text-tinta">{u.companyName}</span>
                      <span className={`${LABEL_VERIFIKASI[u.statusVerifikasi].badge} mt-1`}>{LABEL_VERIFIKASI[u.statusVerifikasi].label}</span>
                    </Link>
                  ) : (
                    <span className="text-tinta-700">{u.role === "ADMIN" ? "Admin" : "Pencari kerja"}</span>
                  )}
                </td>
                <td className="px-5 py-3 text-tinta-700">
                  {u.role === "MARKETER" ? `${u._count.lowongan} lowongan` : u.role === "PENCARI_KERJA" ? `${u._count.lamaran} lamaran` : "-"}
                </td>
                <td className="px-5 py-3 text-tinta-500">{formatWaktu(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
