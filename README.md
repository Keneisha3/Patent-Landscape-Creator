# Patent Landscape Intelligence Platform

AI-powered patent landscape & competitive intelligence. Enter a technology area
and the platform collects patents, uses **Claude** to cluster them into
technology areas, maps the competitive field, surfaces **white-space
opportunities**, and writes a full landscape report.

Built with Next.js 14 (App Router), TypeScript, Tailwind, Recharts, and the
Anthropic SDK.

**Author:** Keneisha Baid · [github.com/Keneisha3](https://github.com/Keneisha3)

## Architecture

```
                 User query
                     │
                     ▼
        ┌──────────────────────────┐
        │  /api/landscape (Node)    │
        └──────────────────────────┘
                     │
                     ▼
            24h TTL cache (/tmp)
                     │  miss
                     ▼
   ┌───────────────────────────────────────┐
   │  Data provider (src/lib/provider.ts)   │
   │   PatentsView API  ── if key (citations)│
   │        │ fallback                       │
   │   Google Patents   ── default (no key)  │
   └───────────────────────────────────────┘
                     │
                     ▼
        Normalization → unified Patent[]
                     │
        ┌────────────┴─────────────┐
        ▼                          ▼
  Deterministic analytics    AI analysis (Claude)
  (assignees, volume,        clustering · white-space ·
   relevance order)          landscape report
        └────────────┬─────────────┘
                     ▼
            Frontend dashboard
   (tech map · charts · provenance · report)
```

## What it does

For a query like `hydrogen aircraft propulsion`:

- **Technology Map** — every patent plotted in 2D, colored by AI-discovered cluster, sized by citations.
- **Patent Volume Over Time** — filing-trend chart.
- **Top Patent Holders** — leading assignees by patent count and citations.
- **Technology Clusters** — Claude-named technology areas with summaries.
- **White-Space Opportunities** — Claude-identified under-patented areas, scored 1–10.
- **Most Influential Patents** — ranked by forward citations.
- **Landscape Report** — Claude-written executive summary, major players, emerging tech, competitive positioning, trends, white-space narrative, and future outlook.

## The AI (Claude)

`src/lib/ai.ts` does three Claude calls per analysis:

1. `clusterPatents` — semantic clustering + 2D map coordinates.
2. `analyzeWhiteSpace` — gap analysis across clusters.
3. `generateReport` — the narrative landscape report.

The shared system prompt is sent with **prompt caching** to cut cost on
repeated calls.

If `ANTHROPIC_API_KEY` is not set, the app runs in a clearly-labeled
**fallback mode** (keyword clustering, no AI report) so the UI still works.

## Data sources

All patent data is **real**. No synthetic or fabricated data is ever returned.
`src/lib/provider.ts` chooses the source:

1. **Google Patents** (`src/lib/google.ts`) — default. Uses the same JSON
   endpoint the Google Patents site calls; **no API key required**. Returns real
   publication numbers, titles, abstracts, assignees, inventors, and dates.
   Forward-citation counts are not exposed by this endpoint, so the "Key Patents"
   panel ranks by relevance instead of citations.
2. **PatentsView Search API** (`src/lib/provider.ts`) — used when
   `PATENTSVIEW_API_KEY` is set. Adds real forward-citation counts, enabling the
   citation-ranked "Most Influential Patents" view.

If a query returns no patents, the API responds with an honest 404 — it never
falls back to fake data.

**Caching:** results are cached for 24h in the OS temp dir
(`src/lib/cache.ts`) to avoid hammering the source and to make repeat searches
instant. The UI shows whether a result was served from cache and when it was
originally retrieved.

**Ranking:** patents are returned in the data source's relevance order (keyword
+ title + abstract matching). When citation data is available (PatentsView), the
Key Patents view is ranked by real forward-citation counts; otherwise it
preserves relevance order rather than claiming citation-based "influence."

> **Transparency note on Google Patents:** this integration uses publicly
> accessible patent data via the same JSON endpoint the Google Patents website
> calls. Google does **not** provide an official public API, so availability and
> response formats may change without notice. This is appropriate for a
> portfolio/personal project; for production use, switch to a supported source
> (PatentsView, EPO OPS, or the Google Patents Public Datasets on BigQuery).
> The legacy no-key PatentsView endpoint was retired in 2025; its Search API now
> needs a free key (request at https://patentsview.org/apis).

## Getting started

> ⚠️ This project must live at a path **without** `!`, `*`, or other characters
> webpack reserves (the original `Kenny's Desktop!` path breaks the build). It
> currently lives at `~/Projects/patent-landscape`.

```bash
cd ~/Projects/patent-landscape
cp .env.example .env.local   # add your keys
export PATH="$HOME/.node20/bin:$PATH"
npm install
npm run dev                  # http://localhost:3000
```

### Environment variables (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | for real AI | Claude clustering, white-space, report |
| `ANTHROPIC_MODEL` | no | Override model (default `claude-haiku-4-5`) |
| `PATENTSVIEW_API_KEY` | no | Adds real citation counts (else Google Patents is used) |
| `PATENTSVIEW_BASE_URL` | no | Override PatentsView base URL |

Patent data works with **no keys at all** (via Google Patents). Keys only
upgrade the analysis: `ANTHROPIC_API_KEY` turns on real Claude AI, and
`PATENTSVIEW_API_KEY` adds citation counts.

## Deploy (free)

The code lives on GitHub; a free host runs the server (API routes need a Node
runtime — GitHub Pages alone can't run them). Recommended: **Vercel Hobby**
(free, never sleeps, auto-deploys on every push).

```bash
# one-time
git init && git add -A && git commit -m "Patent Landscape Intelligence"
gh repo create patent-landscape --public --source=. --push   # or push manually
```

Then on [vercel.com](https://vercel.com): **Add New → Project → import the repo**,
and add environment variables in the dashboard:

- `ANTHROPIC_API_KEY` — enables live Claude analysis (use `claude-haiku-4-5` to keep cost near zero).
- `PATENTSVIEW_API_KEY` *(optional)* — real citation counts, and a safer production data source than the public Google Patents endpoint (which may rate-limit datacenter IPs).

`/api/landscape` runs on the Node runtime at `maxDuration = 60` (Vercel free-tier
limit). Without any keys the app still deploys and runs on real patent data in
keyword-fallback mode.

## Project structure

```
src/
  app/
    page.tsx              # search UI + dashboard
    api/landscape/route.ts# orchestration pipeline
  components/
    TechMap.tsx           # 2D technology map
    VolumeChart.tsx       # filing trend chart
  lib/
    ai.ts                 # Claude engine
    provider.ts           # data + analytics
    demoData.ts           # curated corpus
    generate.ts           # synthetic corpus
    fallback.ts           # no-AI fallback
    types.ts              # domain types
```
