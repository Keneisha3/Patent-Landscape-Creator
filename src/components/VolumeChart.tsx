"use client";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { YearlyVolume } from "@/lib/types";

export default function VolumeChart({ data }: { data: YearlyVolume[] }) {
  return (
    <div className="panel p-4">
      <h3 className="font-semibold text-lg mb-2">Patent Volume Over Time</h3>
      <div style={{ width: "100%", height: 240 }}>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5b8cff" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#5b8cff" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2740" />
            <XAxis dataKey="year" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                background: "#111726",
                border: "1px solid #1e2740",
                borderRadius: 12,
                color: "#e8ecf6",
              }}
            />
            <Area
              type="monotone"
              dataKey="count"
              stroke="#5b8cff"
              strokeWidth={2}
              fill="url(#vol)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
