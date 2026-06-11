import { NextRequest, NextResponse } from "next/server";
import {
  getPatents,
  computeAssigneeStats,
  computeVolumeByYear,
  topCited,
} from "@/lib/provider";
import { clusterPatents, analyzeWhiteSpace, generateReport } from "@/lib/ai";
import {
  fallbackClusters,
  fallbackWhiteSpace,
  fallbackReport,
} from "@/lib/fallback";
import { LandscapeResult, MapPoint, TechCluster } from "@/lib/types";

export const runtime = "nodejs";
// 60s is the max for Vercel's free (Hobby) tier.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { query, limit } = await req.json();
    if (!query || typeof query !== "string" || query.trim().length < 2) {
      return NextResponse.json({ error: "Query is required." }, { status: 400 });
    }
    const q = query.trim();

    const { patents, source, citationsAvailable, retrievedAt, cached } =
      await getPatents(q, limit || 60);
    if (patents.length === 0) {
      return NextResponse.json(
        { error: "No patents found for that query." },
        { status: 404 }
      );
    }

    const topAssignees = computeAssigneeStats(patents);
    const volumeByYear = computeVolumeByYear(patents);
    const cited = topCited(patents);

    const hasAI = !!process.env.ANTHROPIC_API_KEY;
    let clusters: TechCluster[];
    let whiteSpaces;
    let report;
    let aiUsed = hasAI;

    if (hasAI) {
      try {
        clusters = await clusterPatents(q, patents);
        whiteSpaces = await analyzeWhiteSpace(q, clusters);
        report = await generateReport(q, patents, clusters, topAssignees, whiteSpaces);
      } catch (e) {
        console.error("AI pipeline failed, using fallback:", e);
        aiUsed = false;
        clusters = fallbackClusters(patents);
        whiteSpaces = fallbackWhiteSpace(clusters);
        report = fallbackReport(q);
      }
    } else {
      clusters = fallbackClusters(patents);
      whiteSpaces = fallbackWhiteSpace(clusters);
      report = fallbackReport(q);
    }

    // Build 2D map points: cluster center + jitter so similar patents sit together
    const clusterOf = new Map<string, TechCluster>();
    clusters.forEach((c) => c.patentIds.forEach((id) => clusterOf.set(id, c)));
    const mapPoints: MapPoint[] = patents.map((p, i) => {
      const c = clusterOf.get(p.id) || clusters[0];
      const jitter = () => (Math.sin(i * 12.9898 + (c?.id || 0) * 4.1) % 1) * 0.12;
      return {
        patentId: p.id,
        title: p.title,
        assignee: p.assignee,
        clusterId: c?.id ?? 0,
        x: Math.max(0.02, Math.min(0.98, (c?.x ?? 0.5) + jitter())),
        y: Math.max(0.02, Math.min(0.98, (c?.y ?? 0.5) + jitter() * 1.3)),
        citations: p.citations,
      };
    });

    const result: LandscapeResult = {
      query: q,
      source,
      citationsAvailable,
      retrievedAt,
      cached,
      totalPatents: patents.length,
      patents,
      clusters,
      mapPoints,
      topAssignees: topAssignees.slice(0, 10),
      volumeByYear,
      topCited: cited,
      whiteSpaces,
      report,
      generatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ ...result, aiUsed });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json(
      { error: e?.message || "Internal error" },
      { status: 500 }
    );
  }
}
