"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export type TrendPoint = { bulan: string; total: number };

export default function LowonganTrendChart({ data, satuan = "lowongan" }: { data: TrendPoint[]; satuan?: string }) {
  const allZero = data.every((d) => d.total === 0);

  return (
    <div className="h-56 w-full">
      {allZero ? (
        <div className="flex h-full items-center justify-center rounded-lg bg-ink-50 text-sm text-ink-500">
          Belum ada data dalam 6 bulan terakhir.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#EEF1F6" />
            <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: "#5B6B85" }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#5B6B85" }} axisLine={false} tickLine={false} width={32} />
            <Tooltip
              cursor={{ fill: "rgba(31,95,208,0.06)" }}
              contentStyle={{
                fontSize: 12,
                borderRadius: 10,
                border: "1px solid #DDE3EC",
                boxShadow: "0 8px 24px -8px rgba(11,18,32,0.15)",
              }}
              labelStyle={{ fontWeight: 600, color: "#0B1220" }}
              formatter={(value: number) => [`${value} ${satuan}`, "Jumlah"]}
            />
            <Bar dataKey="total" fill="#034EAD" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
