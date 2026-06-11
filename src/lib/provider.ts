import { Patent, AssigneeStat, YearlyVolume } from "./types";
import { fetchGooglePatents } from "./google";
import { cacheGet, cacheSet } from "./cache";

// ---------------------------------------------------------------------------
// Data provider: returns a corpus of REAL patents for a query.
//   - If PATENTSVIEW_API_KEY is set, uses the live PatentsView Search API
//     (adds real forward-citation counts).
//   - Otherwise uses Google Patents (real data, no API key required).
//   - No synthetic / fabricated data is ever returned.
// ---------------------------------------------------------------------------

export interface ProviderResult {
  patents: Patent[];
  source: "live" | "google";
  citationsAvailable: boolean;
  retrievedAt: string; // ISO timestamp of original (uncached) retrieval
  cached: boolean; // true if served from the 24h cache
}

const PV_BASE =
  process.env.PATENTSVIEW_BASE_URL || "https://search.patentsview.org/api/v1";

async function fetchLive(query: string, limit: number): Promise<Patent[]> {
  const apiKey = process.env.PATENTSVIEW_API_KEY!;
  const q = {
    _and: [
      { _gte: { patent_date: "2015-01-01" } },
      {
        _or: [
          { _text_phrase: { patent_title: query } },
          { _text_phrase: { patent_abstract: query } },
        ],
      },
    ],
  };
  const f = [
    "patent_id",
    "patent_title",
    "patent_abstract",
    "patent_date",
    "assignees.assignee_organization",
    "inventors.inventor_name_last",
    "patent_num_times_cited_by_us_patents",
  ];
  const o = { size: limit };
  const url = `${PV_BASE}/patent/?q=${encodeURIComponent(
    JSON.stringify(q)
  )}&f=${encodeURIComponent(JSON.stringify(f))}&o=${encodeURIComponent(
    JSON.stringify(o)
  )}`;

  const res = await fetch(url, { headers: { "X-Api-Key": apiKey } });
  if (!res.ok) throw new Error(`PatentsView ${res.status}`);
  const data = await res.json();
  const rows: any[] = data.patents || [];
  return rows.map((r) => ({
    id: r.patent_id,
    title: r.patent_title || "Untitled",
    abstract: r.patent_abstract || "",
    assignee:
      r.assignees?.[0]?.assignee_organization || "Unassigned / Individual",
    inventors: (r.inventors || []).map(
      (i: any) => i.inventor_name_last || "Unknown"
    ),
    date: r.patent_date || "",
    citations: r.patent_num_times_cited_by_us_patents || 0,
  }));
}

export async function getPatents(
  query: string,
  limit = 60
): Promise<ProviderResult> {
  const usePV = !!process.env.PATENTSVIEW_API_KEY;
  const source: "live" | "google" = usePV ? "live" : "google";
  const cacheKey = `patents:${source}:${query.toLowerCase()}:${limit}`;

  // Serve from 24h cache when available.
  const hit = await cacheGet<{ patents: Patent[]; source: "live" | "google" }>(
    cacheKey
  );
  if (hit && hit.data.patents.length > 0) {
    return {
      patents: hit.data.patents,
      source: hit.data.source,
      citationsAvailable: hit.data.source === "live",
      retrievedAt: hit.storedAt,
      cached: true,
    };
  }

  // 1) PatentsView (real data + citation counts) when a key is configured.
  if (usePV) {
    try {
      const live = await fetchLive(query, limit);
      if (live.length > 0) {
        const storedAt = await cacheSet(cacheKey, { patents: live, source: "live" });
        return {
          patents: live,
          source: "live",
          citationsAvailable: true,
          retrievedAt: storedAt,
          cached: false,
        };
      }
    } catch (e) {
      console.warn("PatentsView fetch failed, falling back to Google Patents:", e);
    }
  }

  // 2) Google Patents (real data, no key). Default source.
  const google = await fetchGooglePatents(query, limit);
  const gKey = `patents:google:${query.toLowerCase()}:${limit}`;
  const storedAt = await cacheSet(gKey, { patents: google, source: "google" });
  return {
    patents: google,
    source: "google",
    citationsAvailable: false,
    retrievedAt: storedAt,
    cached: false,
  };
}

// ---------------------------------------------------------------------------
// Deterministic analytics (no AI needed)
// ---------------------------------------------------------------------------

export function computeAssigneeStats(patents: Patent[]): AssigneeStat[] {
  const map = new Map<string, AssigneeStat>();
  for (const p of patents) {
    const cur = map.get(p.assignee) || {
      assignee: p.assignee,
      patents: 0,
      totalCitations: 0,
    };
    cur.patents += 1;
    cur.totalCitations += p.citations;
    map.set(p.assignee, cur);
  }
  return [...map.values()].sort((a, b) => b.patents - a.patents);
}

export function computeVolumeByYear(patents: Patent[]): YearlyVolume[] {
  const map = new Map<number, number>();
  for (const p of patents) {
    const y = parseInt((p.date || "").slice(0, 4), 10);
    if (!isNaN(y)) map.set(y, (map.get(y) || 0) + 1);
  }
  return [...map.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year - b.year);
}

export function topCited(patents: Patent[], n = 6): Patent[] {
  return [...patents].sort((a, b) => b.citations - a.citations).slice(0, n);
}
