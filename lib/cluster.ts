import type { RawArticle } from "./types";
import { hash } from "./util";

const STOP = new Set(
  ("a an and are as at be been but by for from has have he her his in into is it its of on or " +
    "over says said she that the their them they this to up was were will with after amid about " +
    "new more than not who what why how when where would could should can may just now live " +
    "update updates news video watch report reports latest first last year years day week " +
    "us u.s vs").split(" "),
);

// Normalize common newsroom shorthand so outlets' headlines line up.
const ALIAS: Record<string, string> = {
  fed: "federal", gop: "republican", republicans: "republican", dems: "democrat",
  democrats: "democrat", potus: "president", scotus: "supreme", uk: "britain",
  british: "britain", russian: "russia", ukrainian: "ukraine", chinese: "china",
  israeli: "israel", iranian: "iran", lawmakers: "congress", unchanged: "steady",
};

export function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/['\u2019]s\b/g, "")
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/[\s-]+/)
      .map((w) => ALIAS[w] ?? w)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w)),
  );
}

function similarity(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  // Overlap coefficient is kinder to short headlines than plain Jaccard.
  return inter / Math.min(a.size, b.size);
}

export interface Cluster {
  key: string;
  articles: RawArticle[];
  sourceCount: number;
  latest: string;
}

/**
 * Greedy single-pass clustering on headline (+ lead) token overlap.
 * Good enough to group the same event across outlets; the LLM then
 * synthesizes each cluster. Returns clusters ranked by coverage breadth
 * and recency.
 */
export function clusterArticles(
  articles: RawArticle[],
  { threshold = 0.5, maxClusters = 10, minSources = 1 } = {},
): Cluster[] {
  const groups: { toks: Set<string>; items: RawArticle[] }[] = [];
  const seen = new Set<string>();

  const sorted = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  for (const art of sorted) {
    if (seen.has(art.url)) continue;
    seen.add(art.url);
    const headTok = tokens(art.title);
    const fullTok = tokens(`${art.title} ${art.description.slice(0, 160)}`);
    let best: (typeof groups)[number] | undefined;
    let bestScore = 0;
    for (const g of groups) {
      if (art.league && g.items[0].league && art.league !== g.items[0].league) continue;
      const s = Math.max(similarity(headTok, g.toks) * 1.1, similarity(fullTok, g.toks));
      if (s > bestScore) {
        bestScore = s;
        best = g;
      }
    }
    if (best && bestScore >= threshold && headTok.size >= 2) {
      best.items.push(art);
      for (const t of headTok) best.toks.add(t);
    } else {
      groups.push({ toks: fullTok, items: [art] });
    }
  }

  const now = Date.now();
  return groups
    .map((g) => {
      // keep one article per source per cluster
      const bySource = new Map<string, RawArticle>();
      for (const a of g.items) if (!bySource.has(a.sourceName)) bySource.set(a.sourceName, a);
      const items = [...bySource.values()];
      return {
        key: hash(items.map((a) => a.url).sort().join("|")),
        articles: items,
        sourceCount: items.length,
        latest: items[0].publishedAt,
      };
    })
    .filter((c) => c.sourceCount >= minSources)
    .sort((a, b) => {
      const ageH = (c: Cluster) => (now - new Date(c.latest).getTime()) / 3.6e6;
      const score = (c: Cluster) => c.sourceCount * 3 - Math.min(ageH(c), 48) / 6;
      return score(b) - score(a);
    })
    .slice(0, maxClusters);
}
