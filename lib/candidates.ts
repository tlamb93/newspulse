/**
 * Picks the stories offered to the once-a-day Claude run that writes the
 * briefing (see briefing/INSTRUCTIONS.md). Everything here is free and
 * runs in GitHub Actions; keeping the digest short keeps that run cheap.
 */
import { clusterArticles, sameStory, type Cluster } from "./cluster";
import { OUTLET_COUNTRY } from "./sources";
import type { BriefingSource, RawArticle } from "./types";

const MAX_STORIES = 18;
const MAX_SOURCES = 6;
const LEAD_CHARS = 400;
const MIN_TEXT = 160; // total lead text needed to write anything accurate

export interface CandidateSource extends BriefingSource {
  lead: string;
}

export interface Candidates {
  generatedAt: string;
  stories: { id: string; sources: CandidateSource[] }[];
}

const country = (a: RawArticle) => OUTLET_COUNTRY[a.sourceName] ?? "Unknown";
const countries = (c: Cluster) => new Set(c.articles.map(country)).size;

/** Coverage from several countries counts for more than repeats within one. */
const rank = (c: Cluster) => c.sourceCount + countries(c) * 1.5;

/** Up to MAX_SOURCES outlets, taking a new country first and fuller leads next. */
function pickSources(articles: RawArticle[]): RawArticle[] {
  const byText = [...articles].sort((a, b) => b.description.length - a.description.length);
  const seen = new Set<string>();
  const first = byText.filter((a) => !seen.has(country(a)) && seen.add(country(a)));
  return [...first, ...byText.filter((a) => !first.includes(a))].slice(0, MAX_SOURCES);
}

export function buildCandidates(articles: RawArticle[]): Candidates {
  const clusters = clusterArticles(articles, { maxClusters: 60, minSources: 2 })
    .filter((c) => c.articles.reduce((n, a) => n + a.description.length, 0) >= MIN_TEXT)
    .sort((a, b) => rank(b) - rank(a));
  const picked: Cluster[] = [];
  for (const c of clusters) {
    if (picked.length >= MAX_STORIES) break;
    if (!picked.some((p) => sameStory(p, c))) picked.push(c);
  }
  return {
    generatedAt: new Date().toISOString(),
    stories: picked.map((c) => ({
      id: c.key,
      sources: pickSources(c.articles).map((a) => ({
        name: a.sourceName,
        country: country(a),
        url: a.url,
        title: a.title,
        bias: a.bias ?? "unrated",
        lead: a.description.length > LEAD_CHARS ? `${a.description.slice(0, LEAD_CHARS)}…` : a.description,
      })),
    })),
  };
}

/** What Claude reads. Links are left out: they are long, and it never needs them. */
export function candidatesDigest(c: Candidates): string {
  const stories = c.stories.map(
    (s) =>
      `## ${s.id}\n` +
      s.sources.map((x, i) => `${i}. ${x.name} (${x.country}): ${x.title}${x.lead ? `\n   ${x.lead}` : ""}`).join("\n"),
  );
  return `# Briefing candidates, collected ${c.generatedAt}\n\n${stories.join("\n\n")}\n`;
}
