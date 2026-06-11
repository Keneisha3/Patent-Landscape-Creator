import { Patent, TechCluster, WhiteSpace, LandscapeReport } from "./types";

// Non-AI fallback used only when ANTHROPIC_API_KEY is missing, so the UI still
// renders. Clusters by simple keyword buckets. The UI flags that AI is offline.

const BUCKETS: { label: string; words: string[] }[] = [
  { label: "Storage & Materials", words: ["storage", "tank", "material", "coating", "membrane", "cryogenic"] },
  { label: "Power & Propulsion", words: ["propulsion", "fuel cell", "motor", "turbine", "combust", "power", "battery"] },
  { label: "Thermal Management", words: ["thermal", "cooling", "heat", "exchanger"] },
  { label: "Controls & Sensing", words: ["control", "sensor", "detect", "monitor", "predictive", "maintenance"] },
  { label: "Systems Integration", words: ["system", "integrat", "assembly", "architecture", "module"] },
];

export function fallbackClusters(patents: Patent[]): TechCluster[] {
  const groups: Record<number, string[]> = {};
  patents.forEach((p) => {
    const hay = `${p.title} ${p.abstract}`.toLowerCase();
    let bi = BUCKETS.findIndex((b) => b.words.some((w) => hay.includes(w)));
    if (bi < 0) bi = BUCKETS.length - 1;
    (groups[bi] = groups[bi] || []).push(p.id);
  });
  return Object.entries(groups).map(([bi, ids], i) => {
    const b = BUCKETS[Number(bi)];
    const angle = (i / Math.max(1, Object.keys(groups).length)) * Math.PI * 2;
    return {
      id: i,
      label: b.label,
      summary: `Patents related to ${b.label.toLowerCase()}.`,
      patentIds: ids,
      x: 0.5 + 0.35 * Math.cos(angle),
      y: 0.5 + 0.35 * Math.sin(angle),
    };
  });
}

export function fallbackWhiteSpace(clusters: TechCluster[]): WhiteSpace[] {
  const sorted = [...clusters].sort(
    (a, b) => a.patentIds.length - b.patentIds.length
  );
  return sorted.slice(0, 3).map((c, i) => ({
    title: `Underexplored: ${c.label}`,
    rationale: `Relatively few patents address ${c.label.toLowerCase()} compared to other clusters, suggesting room for differentiated filings.`,
    opportunityScore: 7 - i,
  }));
}

export function fallbackReport(query: string): LandscapeReport {
  const note =
    "(AI narrative offline — set ANTHROPIC_API_KEY to generate the full Claude-written report.)";
  return {
    executiveSummary: `Landscape overview for "${query}". ${note}`,
    majorPlayers: note,
    emergingTechnologies: note,
    competitivePositioning: note,
    patentTrends: note,
    whiteSpaceNarrative: note,
    futureOutlook: note,
  };
}
