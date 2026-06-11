// Core domain types for the Patent Landscape Intelligence Platform

export interface Patent {
  id: string;
  title: string;
  abstract: string;
  assignee: string;
  inventors: string[];
  date: string; // ISO YYYY-MM-DD
  citations: number; // forward citations (times cited)
}

export interface TechCluster {
  id: number;
  label: string; // AI-generated technology area name
  summary: string; // AI one-line description of the cluster
  patentIds: string[];
  // 2D coordinates for the technology map (0..1 normalized), AI-assigned
  x: number;
  y: number;
}

export interface AssigneeStat {
  assignee: string;
  patents: number;
  totalCitations: number;
}

export interface YearlyVolume {
  year: number;
  count: number;
}

export interface WhiteSpace {
  title: string;
  rationale: string;
  opportunityScore: number; // 1-10, AI-assessed
}

export interface LandscapeReport {
  executiveSummary: string;
  majorPlayers: string;
  emergingTechnologies: string;
  competitivePositioning: string;
  patentTrends: string;
  whiteSpaceNarrative: string;
  futureOutlook: string;
}

export interface MapPoint {
  patentId: string;
  title: string;
  assignee: string;
  clusterId: number;
  x: number;
  y: number;
  citations: number;
}

export interface LandscapeResult {
  query: string;
  source: "demo" | "live" | "google";
  citationsAvailable: boolean;
  retrievedAt: string;
  cached: boolean;
  totalPatents: number;
  patents: Patent[];
  clusters: TechCluster[];
  mapPoints: MapPoint[];
  topAssignees: AssigneeStat[];
  volumeByYear: YearlyVolume[];
  topCited: Patent[];
  whiteSpaces: WhiteSpace[];
  report: LandscapeReport;
  generatedAt: string;
}
