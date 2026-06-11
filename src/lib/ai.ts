import Anthropic from "@anthropic-ai/sdk";
import { Patent, TechCluster, WhiteSpace, LandscapeReport } from "./types";

// ---------------------------------------------------------------------------
// Claude AI engine. Three responsibilities:
//   1. clusterPatents  -> semantic technology clusters + 2D map coordinates
//   2. analyzeWhiteSpace -> under-patented opportunity areas
//   3. generateReport  -> full narrative landscape report
// All calls are server-side. Uses prompt caching on the shared system prompt.
// ---------------------------------------------------------------------------

// Haiku keeps per-analysis cost to a fraction of a cent (good for a free-hosted
// portfolio app). Override with ANTHROPIC_MODEL for higher-quality reports.
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-4-5";

function client(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  return new Anthropic({ apiKey });
}

const SYSTEM = `You are a senior patent landscape analyst at a top-tier IP intelligence consultancy.
You analyze corpora of patents and produce rigorous, decision-grade competitive intelligence.
You always ground conclusions in the supplied patent data. You never invent patent IDs.
When asked for JSON, you return ONLY valid JSON with no markdown fences or commentary.`;

function patentDigest(patents: Patent[]): string {
  return patents
    .map(
      (p, i) =>
        `[${i}] id=${p.id} | ${p.date} | ${p.assignee} | ${p.title} :: ${p.abstract.slice(0, 200)}`
    )
    .join("\n");
}

function extractJson(text: string): any {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.search(/[\[{]/);
  const end = Math.max(raw.lastIndexOf("]"), raw.lastIndexOf("}"));
  return JSON.parse(raw.slice(start, end + 1));
}

async function callJson(userPrompt: string, maxTokens = 2000): Promise<any> {
  const msg = await client().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system: [
      { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
    ] as any,
    messages: [{ role: "user", content: userPrompt }],
  });
  const text = msg.content
    .filter((b) => b.type === "text")
    .map((b: any) => b.text)
    .join("");
  return extractJson(text);
}

export async function clusterPatents(
  query: string,
  patents: Patent[]
): Promise<TechCluster[]> {
  const prompt = `Technology area: "${query}"

Here are ${patents.length} patents (indexed):
${patentDigest(patents)}

Group these patents into 4-6 coherent technology clusters based on the underlying
technical approach (not just the assignee). For each cluster provide:
- "label": a concise technology-area name (3-6 words)
- "summary": one sentence describing what unifies the cluster
- "patentIndexes": array of the [n] indexes belonging to it
- "x" and "y": coordinates in [0,1] positioning this cluster on a 2D technology map
  so that technically similar clusters are near each other and dissimilar ones far apart.

Every patent index 0..${patents.length - 1} must appear in exactly one cluster.
Return ONLY a JSON array of cluster objects.`;

  const arr = await callJson(prompt, 2500);
  const clusters: TechCluster[] = arr.map((c: any, i: number) => {
    const idxs: number[] = (c.patentIndexes || c.patent_indexes || []).filter(
      (n: number) => n >= 0 && n < patents.length
    );
    return {
      id: i,
      label: c.label || `Cluster ${i + 1}`,
      summary: c.summary || "",
      patentIds: idxs.map((n) => patents[n].id),
      x: typeof c.x === "number" ? c.x : Math.random(),
      y: typeof c.y === "number" ? c.y : Math.random(),
    };
  });

  // Ensure every patent is assigned (anything missed lands in the first cluster)
  const assigned = new Set(clusters.flatMap((c) => c.patentIds));
  const orphans = patents.filter((p) => !assigned.has(p.id)).map((p) => p.id);
  if (orphans.length && clusters[0]) clusters[0].patentIds.push(...orphans);
  return clusters;
}

export async function analyzeWhiteSpace(
  query: string,
  clusters: TechCluster[]
): Promise<WhiteSpace[]> {
  const clusterText = clusters
    .map((c) => `- ${c.label} (${c.patentIds.length} patents): ${c.summary}`)
    .join("\n");
  const prompt = `Technology area: "${query}"

Current technology clusters and their patent counts:
${clusterText}

Identify 3 white-space opportunities: technically adjacent or integrative areas
that are clearly under-patented relative to surrounding activity, and that would be
valuable to pursue. For each provide:
- "title": short opportunity name
- "rationale": 1-2 sentences explaining why it is white space and why it matters
- "opportunityScore": integer 1-10 (higher = more attractive)

Return ONLY a JSON array.`;
  const arr = await callJson(prompt, 1200);
  return arr.map((w: any) => ({
    title: w.title || "Opportunity",
    rationale: w.rationale || "",
    opportunityScore: Math.max(1, Math.min(10, Number(w.opportunityScore) || 5)),
  }));
}

export async function generateReport(
  query: string,
  patents: Patent[],
  clusters: TechCluster[],
  topAssignees: { assignee: string; patents: number }[],
  whiteSpaces: WhiteSpace[]
): Promise<LandscapeReport> {
  const clusterText = clusters
    .map((c) => `- ${c.label} (${c.patentIds.length}): ${c.summary}`)
    .join("\n");
  const playersText = topAssignees
    .slice(0, 8)
    .map((a) => `${a.assignee} (${a.patents})`)
    .join(", ");
  const wsText = whiteSpaces.map((w) => `${w.title}: ${w.rationale}`).join("\n");

  const prompt = `Write a professional patent landscape report for the technology area "${query}".

Corpus size: ${patents.length} patents (filing years ${patents
    .map((p) => p.date.slice(0, 4))
    .sort()[0]}–${patents.map((p) => p.date.slice(0, 4)).sort().slice(-1)[0]}).

Technology clusters:
${clusterText}

Top patent holders: ${playersText}

White-space opportunities:
${wsText}

Return ONLY a JSON object with these string fields, each 2-4 sentences, written for
an R&D / corporate strategy audience:
"executiveSummary", "majorPlayers", "emergingTechnologies",
"competitivePositioning", "patentTrends", "whiteSpaceNarrative", "futureOutlook".`;

  const obj = await callJson(prompt, 2500);
  return {
    executiveSummary: obj.executiveSummary || "",
    majorPlayers: obj.majorPlayers || "",
    emergingTechnologies: obj.emergingTechnologies || "",
    competitivePositioning: obj.competitivePositioning || "",
    patentTrends: obj.patentTrends || "",
    whiteSpaceNarrative: obj.whiteSpaceNarrative || "",
    futureOutlook: obj.futureOutlook || "",
  };
}
