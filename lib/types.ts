/**
 * Core domain types for NewsPulse.
 * The LLM-facing shapes are defined as Zod schemas in ./schema.ts and
 * inferred here so runtime validation and static types never drift.
 */
import type { z } from "zod";
import type {
  BiasLeaningSchema,
  NewsSynthesisSchema,
  SportsSynthesisSchema,
} from "./schema";

export type Section = "world" | "us" | "sports";
export type NewsSection = Exclude<Section, "sports">;

/** AllSides-style five-point media bias scale. */
export type BiasLeaning = z.infer<typeof BiasLeaningSchema>;

export type LeagueId =
  | "NFL"
  | "MLB"
  | "NBA"
  | "NHL"
  | "CFB"
  | "CBB"
  | "EPL"
  | "MLS"
  | "WNBA";

export interface Team {
  id: string; // `${league}-${espnId}`
  name: string;
  short: string;
  abbr: string;
}

/** A single raw article pulled from a feed, before clustering. */
export interface RawArticle {
  title: string;
  url: string;
  description: string;
  publishedAt: string; // ISO
  sourceId: string;
  sourceName: string;
  bias?: BiasLeaning;
  league?: LeagueId;
  teamIds?: string[];
}

export interface SourceRef {
  name: string;
  url: string;
  title: string;
  lead?: string; // the outlet's own summary line, shown when there is no AI synthesis
  bias: BiasLeaning;
  publishedAt: string;
}

export interface SportsSourceRef {
  name: string;
  url: string;
  title: string;
  lead?: string;
  publishedAt: string;
}

export interface BiasDistribution {
  left: number; // percent 0-100 (left + lean-left)
  center: number;
  right: number; // percent 0-100 (right + lean-right)
}

export type NewsSynthesis = z.infer<typeof NewsSynthesisSchema>;
export type SportsSynthesis = z.infer<typeof SportsSynthesisSchema>;

export interface NewsStory extends NewsSynthesis {
  id: string;
  kind: "news";
  section: NewsSection;
  clusterKey: string;
  /** false = built from the outlets' own text (no API key): analysis fields are empty */
  ai?: boolean;
  publishedAt: string;
  updatedAt: string;
  sources: SourceRef[];
  biasDistribution: BiasDistribution;
}

export interface SportsStory extends SportsSynthesis {
  id: string;
  kind: "sports";
  section: "sports";
  clusterKey: string;
  league: LeagueId;
  teamIds: string[];
  ai?: boolean;
  publishedAt: string;
  updatedAt: string;
  sources: SportsSourceRef[];
}

export type Story = NewsStory | SportsStory;

export interface Feed {
  generatedAt: string;
  mode: "seed" | "live" | "live-heuristic";
  world: NewsStory[];
  us: NewsStory[];
  sports: SportsStory[];
}

export interface BriefingSource {
  name: string;
  country: string;
  url: string;
  title: string;
  bias: BiasLeaning;
}

/** One neutral article, written by the daily Claude run. */
export interface BriefingStory {
  id: string;
  headline: string;
  dek: string;
  article: string; // paragraphs separated by blank lines
  disputed: string[];
  coverage: string;
  region: string;
  topic: string;
  sources: BriefingSource[];
}

/** public/briefing.json, assembled by scripts/briefing.mjs. */
export interface Briefing {
  date: string; // YYYY-MM-DD
  generatedAt: string;
  stories: BriefingStory[];
}

export interface RefreshResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  generatedAt: string;
  counts?: { world: number; us: number; sports: number };
  durationMs?: number;
}
