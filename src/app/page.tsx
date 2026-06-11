"use client";
import { useState } from "react";
import TechMap from "@/components/TechMap";
import VolumeChart from "@/components/VolumeChart";
import { LandscapeResult } from "@/lib/types";

type Result = LandscapeResult & { aiUsed: boolean };

const EXAMPLES = [
  "hydrogen aircraft propulsion",
  "solid-state batteries",
  "carbon capture",
  "autonomous drone navigation",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  async function run(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    const stages = [
      "Collecting patents…",
      "Generating embeddings & clustering with Claude…",
      "Mapping the technology landscape…",
      "Analyzing white-space opportunities…",
      "Writing landscape report…",
    ];
    let si = 0;
    setStage(stages[0]);
    const timer = setInterval(() => {
      si = Math.min(si + 1, stages.length - 1);
      setStage(stages[si]);
    }, 2500);
    try {
      const res = await fetch("/api/landscape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResult(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      clearInterval(timer);
      setLoading(false);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-5 py-10">
      <Header />

      {!result && !loading && (
        <Hero
          query={query}
          setQuery={setQuery}
          onRun={() => run(query)}
          onExample={(e) => {
            setQuery(e);
            run(e);
          }}
        />
      )}

      {loading && <Loading stage={stage} />}

      {error && (
        <div className="panel p-4 mt-6 border-red-500/40 text-red-300">
          {error}
        </div>
      )}

      {result && !loading && (
        <Dashboard result={result} onReset={() => setResult(null)} onRun={run} />
      )}

      <footer className="text-center text-xs text-slate-600 mt-16">
        Patent Landscape Intelligence · AI analysis by Claude · data via
        PatentsView / demo corpus
      </footer>
    </main>
  );
}

function Header() {
  return (
    <header className="flex items-center gap-3 mb-8">
      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-accent2 flex items-center justify-center font-bold text-ink">
        P
      </div>
      <div>
        <h1 className="text-xl font-bold tracking-tight">
          Patent Landscape Intelligence
        </h1>
        <p className="text-xs text-slate-400">
          AI competitive intelligence for any technology area
        </p>
      </div>
    </header>
  );
}

function Hero({
  query,
  setQuery,
  onRun,
  onExample,
}: {
  query: string;
  setQuery: (s: string) => void;
  onRun: () => void;
  onExample: (s: string) => void;
}) {
  return (
    <section className="text-center py-12">
      <h2 className="text-4xl sm:text-5xl font-bold leading-tight">
        Map the innovation landscape
        <br />
        of any{" "}
        <span className="bg-gradient-to-r from-accent to-accent2 bg-clip-text text-transparent">
          technology
        </span>
      </h2>
      <p className="text-slate-400 max-w-xl mx-auto mt-4">
        Enter a technology area. Claude clusters the patents, maps the
        competitive field, and surfaces white-space opportunities — then writes
        the full landscape report.
      </p>
      <div className="flex gap-2 max-w-xl mx-auto mt-8">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onRun()}
          placeholder="e.g. hydrogen aircraft propulsion"
          className="flex-1 bg-panel border border-edge rounded-xl px-4 py-3 outline-none focus:border-accent text-slate-100"
        />
        <button
          onClick={onRun}
          className="glow-btn bg-accent text-ink font-semibold px-6 rounded-xl hover:brightness-110 transition"
        >
          Analyze
        </button>
      </div>
      <div className="flex flex-wrap justify-center gap-2 mt-5">
        {EXAMPLES.map((e) => (
          <button
            key={e}
            onClick={() => onExample(e)}
            className="text-xs text-slate-300 border border-edge rounded-full px-3 py-1 hover:border-accent hover:text-white transition"
          >
            {e}
          </button>
        ))}
      </div>
    </section>
  );
}

function Loading({ stage }: { stage: string }) {
  return (
    <div className="panel p-10 mt-8 text-center">
      <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-slate-300 mt-4">{stage}</p>
      <p className="text-xs text-slate-500 mt-1">
        Claude is reading the patents — this can take 20-40 seconds.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="panel p-4">
      <div className="text-2xl font-bold text-white">{value}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}

function Dashboard({
  result,
  onReset,
  onRun,
}: {
  result: Result;
  onReset: () => void;
  onRun: (q: string) => void;
}) {
  const r = result;
  const peakYear =
    r.volumeByYear.length > 0
      ? r.volumeByYear.reduce((a, b) => (b.count > a.count ? b : a)).year
      : "—";
  return (
    <section className="mt-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold capitalize">{r.query}</h2>
          <div className="flex items-center gap-2 mt-1 text-xs">
            <Badge ok={r.aiUsed}>
              {r.aiUsed ? "AI analysis: Claude" : "AI offline (fallback)"}
            </Badge>
            <Badge ok={true}>
              {r.source === "live"
                ? "Real data · PatentsView"
                : "Real data · Google Patents"}
            </Badge>
          </div>
        </div>
        <button
          onClick={onReset}
          className="text-sm border border-edge rounded-lg px-4 py-2 hover:border-accent transition"
        >
          New search
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Patents analyzed" value={r.totalPatents} />
        <Stat label="Technology clusters" value={r.clusters.length} />
        <Stat label="Key players" value={r.topAssignees.length} />
        <Stat label="Peak filing year" value={peakYear} />
      </div>

      <DataQuality result={r} />

      <div className="grid lg:grid-cols-2 gap-6">
        <TechMap points={r.mapPoints} clusters={r.clusters} />
        <VolumeChart data={r.volumeByYear} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <TopPlayers result={r} />
        <WhiteSpace result={r} />
      </div>

      <Clusters result={r} />
      <TopCited result={r} />
      <Report result={r} />
    </section>
  );
}

function DataQuality({ result }: { result: Result }) {
  const sourceName =
    result.source === "live" ? "PatentsView API" : "Google Patents";
  const retrieved = new Date(result.retrievedAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const rows: [string, string][] = [
    ["Data source", sourceName],
    ["Citation data", result.citationsAvailable ? "Available" : "Not available"],
    ["Patents retrieved", String(result.totalPatents)],
    ["AI analysis", result.aiUsed ? "Claude (live)" : "Offline (fallback)"],
    ["Retrieved", `${retrieved}${result.cached ? " · cached (24h)" : ""}`],
  ];
  return (
    <div className="panel p-5">
      <h3 className="font-semibold text-lg mb-1">Data Quality & Provenance</h3>
      <p className="text-xs text-slate-400 mb-3">
        Where this analysis came from, so you can verify it independently.
      </p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {rows.map(([k, v]) => (
          <div key={k} className="border border-edge rounded-xl p-3">
            <div className="text-xs text-slate-500">{k}</div>
            <div className="text-sm text-slate-100 mt-1">{v}</div>
          </div>
        ))}
      </div>
      <div className="text-xs text-slate-500 mt-3 leading-relaxed">
        <span className="text-slate-400 font-medium">How results are ranked: </span>
        Patents are returned in the data source&apos;s relevance order (keyword,
        title, and abstract matching against your query).{" "}
        {result.citationsAvailable
          ? "Key patents are then ranked by real forward-citation counts from PatentsView."
          : "Forward-citation counts are not exposed by Google Patents, so the Key Patents panel preserves relevance order rather than claiming citation-based influence."}{" "}
        Technology clusters and white-space gaps are produced by{" "}
        {result.aiUsed ? "Claude" : "a keyword heuristic (AI offline)"}.
      </div>
    </div>
  );
}

function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`px-2 py-0.5 rounded-full border ${
        ok
          ? "border-accent2/50 text-accent2"
          : "border-amber-500/50 text-amber-400"
      }`}
    >
      {children}
    </span>
  );
}

function TopPlayers({ result }: { result: Result }) {
  const max = Math.max(...result.topAssignees.map((a) => a.patents), 1);
  return (
    <div className="panel p-5">
      <h3 className="font-semibold text-lg mb-3">Top Patent Holders</h3>
      <div className="space-y-2">
        {result.topAssignees.map((a) => (
          <div key={a.assignee} className="text-sm">
            <div className="flex justify-between mb-1">
              <span className="text-slate-200 truncate pr-2">{a.assignee}</span>
              <span className="text-slate-400">
                {a.patents} · {a.totalCitations} cites
              </span>
            </div>
            <div className="h-2 bg-edge rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-accent to-accent2"
                style={{ width: `${(a.patents / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WhiteSpace({ result }: { result: Result }) {
  return (
    <div className="panel p-5">
      <h3 className="font-semibold text-lg mb-1">White-Space Opportunities</h3>
      <p className="text-xs text-slate-400 mb-3">
        AI-identified under-patented areas
      </p>
      <div className="space-y-3">
        {result.whiteSpaces.map((w, i) => (
          <div key={i} className="border border-edge rounded-xl p-3">
            <div className="flex justify-between items-center">
              <span className="font-medium text-slate-100">{w.title}</span>
              <span className="text-xs text-accent2 font-semibold">
                {w.opportunityScore}/10
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">{w.rationale}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Clusters({ result }: { result: Result }) {
  return (
    <div className="panel p-5">
      <h3 className="font-semibold text-lg mb-3">
        Technology Clusters{" "}
        <span className="text-xs text-slate-500">(AI-generated)</span>
      </h3>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {result.clusters.map((c) => (
          <div key={c.id} className="border border-edge rounded-xl p-3">
            <div className="font-medium text-slate-100">{c.label}</div>
            <div className="text-xs text-accent mt-0.5">
              {c.patentIds.length} patents
            </div>
            <p className="text-sm text-slate-400 mt-1">{c.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TopCited({ result }: { result: Result }) {
  const hasCitations = result.topCited.some((p) => p.citations > 0);
  return (
    <div className="panel p-5">
      <h3 className="font-semibold text-lg mb-3">
        {hasCitations ? "Most Influential Patents" : "Key Patents"}{" "}
        <span className="text-xs text-slate-500">
          {hasCitations ? "(by citations)" : "(by relevance)"}
        </span>
      </h3>
      <div className="space-y-2">
        {result.topCited.map((p, i) => (
          <a
            key={p.id}
            href={`https://patents.google.com/patent/${p.id}/en`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 border border-edge rounded-lg p-3 hover:border-accent transition"
          >
            <div className="text-accent2 font-bold w-12 text-center">
              {hasCitations ? p.citations : `#${i + 1}`}
            </div>
            <div className="min-w-0">
              <div className="text-sm text-slate-100 truncate">{p.title}</div>
              <div className="text-xs text-slate-500">
                {p.assignee} · {p.id} · {p.date}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function Report({ result }: { result: Result }) {
  const r = result.report;
  const sections: [string, string][] = [
    ["Executive Summary", r.executiveSummary],
    ["Major Players", r.majorPlayers],
    ["Emerging Technologies", r.emergingTechnologies],
    ["Competitive Positioning", r.competitivePositioning],
    ["Patent Trends", r.patentTrends],
    ["White-Space Narrative", r.whiteSpaceNarrative],
    ["Future Outlook", r.futureOutlook],
  ];
  return (
    <div className="panel p-6">
      <h3 className="font-semibold text-xl mb-1">Landscape Report</h3>
      <p className="text-xs text-slate-400 mb-4">
        Generated by Claude from the patent corpus above
      </p>
      <div className="space-y-4">
        {sections.map(([title, body]) => (
          <div key={title}>
            <h4 className="text-accent font-semibold text-sm uppercase tracking-wide">
              {title}
            </h4>
            <p className="text-slate-300 mt-1 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
