import type { Prisma } from "@prisma/client";
import { deadlineThreshold } from "@/lib/utils";

/** Lowongan yang tampil ke publik: status publish, belum lewat deadline, dan perusahaannya terverifikasi. */
export function activeWhere(): Prisma.LowonganWhereInput {
  return {
    status: "PUBLISH",
    deadline: { gte: deadlineThreshold() },
    marketer: { statusVerifikasi: "DISETUJUI" },
  };
}
