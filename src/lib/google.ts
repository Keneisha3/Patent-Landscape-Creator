import { Patent } from "./types";

// ---------------------------------------------------------------------------
// Google Patents provider. Uses the same JSON endpoint the Google Patents
// front-end calls (no API key required). Returns REAL patent records.
// Note: this is an undocumented endpoint; it may rate-limit. Citation counts
// are not provided by this endpoint (patent.citations is set to 0).
// ---------------------------------------------------------------------------

function decodeEntities(s: string): string {
  return (s || "")
    .replace(/&hellip;/g, "…")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchGooglePatents(
  query: string,
  limit = 60
): Promise<Patent[]> {
  // num must be one of Google's allowed page sizes (10,25,50,100)
  const num = limit <= 10 ? 10 : limit <= 25 ? 25 : limit <= 50 ? 50 : 100;
  const inner = `q=${encodeURIComponent(query)}&num=${num}`;
  const url = `https://patents.google.com/xhr/query?url=${encodeURIComponent(
    inner
  )}&exp=`;

  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      Accept: "application/json",
    },
    // endpoint is sensitive to cookies/referrer; keep it simple
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Patents ${res.status}`);
  const data = await res.json();

  const clusters: any[] = data?.results?.cluster || [];
  const rows: any[] = clusters.flatMap((c) => c.result || []);
  const patents: Patent[] = [];
  for (const row of rows) {
    const p = row.patent;
    if (!p?.publication_number) continue;
    const date =
      p.grant_date || p.publication_date || p.filing_date || p.priority_date || "";
    patents.push({
      id: p.publication_number,
      title: decodeEntities(p.title) || "Untitled",
      abstract: decodeEntities(p.snippet),
      assignee: decodeEntities(p.assignee) || "Unassigned / Individual",
      inventors: p.inventor
        ? decodeEntities(p.inventor).split(/,\s*/).filter(Boolean)
        : [],
      date,
      citations: 0, // not available from this endpoint
    });
    if (patents.length >= limit) break;
  }
  return patents;
}
