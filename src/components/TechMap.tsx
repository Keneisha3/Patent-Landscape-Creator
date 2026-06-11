"use client";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { MapPoint, TechCluster } from "@/lib/types";

const COLORS = [
  "#5b8cff",
  "#27e0b3",
  "#ff7ac6",
  "#ffd166",
  "#a78bfa",
  "#f97316",
  "#34d399",
];

export default function TechMap({
  points,
  clusters,
}: {
  points: MapPoint[];
  clusters: TechCluster[];
}) {
  const byCluster = clusters.map((c) => ({
    cluster: c,
    data: points
      .filter((p) => p.clusterId === c.id)
      .map((p) => ({ ...p, z: Math.max(20, p.citations * 8) })),
  }));

  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-lg">Technology Map</h3>
        <span className="text-xs text-slate-400">
          dot = patent · size = citations · color = AI cluster
        </span>
      </div>
      <div style={{ width: "100%", height: 380 }}>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
            <XAxis
              type="number"
              dataKey="x"
              domain={[0, 1]}
              hide
            />
            <YAxis type="number" dataKey="y" domain={[0, 1]} hide />
            <ZAxis type="number" dataKey="z" range={[30, 380]} />
            <Tooltip
              cursor={{ strokeDasharray: "3 3" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p: any = payload[0].payload;
                return (
                  <div className="panel p-3 text-xs max-w-xs">
                    <div className="font-semibold text-slate-100">{p.title}</div>
                    <div className="text-slate-400 mt-1">{p.assignee}</div>
                    <div className="text-slate-400">
                      {p.patentId} · {p.citations} citations
                    </div>
                  </div>
                );
              }}
            />
            {byCluster.map(({ cluster, data }, i) => (
              <Scatter
                key={cluster.id}
                name={cluster.label}
                data={data}
                fill={COLORS[i % COLORS.length]}
                fillOpacity={0.78}
              />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-3 mt-3">
        {clusters.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2 text-xs">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ background: COLORS[i % COLORS.length] }}
            />
            <span className="text-slate-300">
              {c.label}{" "}
              <span className="text-slate-500">({c.patentIds.length})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
