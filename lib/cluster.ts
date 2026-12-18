import type { RawArticle } from "./types";
import { hash } from "./hash";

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

/** Overlap coefficient, but only if at least `minShared` tokens match. */
export function similarity(a: Set<string>, b: Set<string>, minShared: number): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  if (inter < minShared) return 0;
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
  interface Member { head: Set<string>; full: Set<string> }
  const groups: { members: Member[]; items: RawArticle[] }[] = [];
  const seen = new Set<string>();

  const sorted = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  for (const art of sorted) {
    if (seen.has(art.url)) continue;
    seen.add(art.url);
    const me: Member = {
      head: tokens(art.title),
      full: tokens(`${art.title} ${art.description.slice(0, 160)}`),
    };
    let best: (typeof groups)[number] | undefined;
    let bestScore = 0;
    for (const g of groups) {
      if (art.league && g.items[0].league && art.league !== g.items[0].league) continue;
      // Compare with each member, not a growing union of words: a union
      // turns big clusters into magnets for loosely related stories.
      for (const m of g.members) {
        const s = Math.max(similarity(me.head, m.head, 2) * 1.1, similarity(me.full, m.full, 3));
        if (s > bestScore) {
          bestScore = s;
          best = g;
        }
      }
    }
    if (best && bestScore >= threshold) {
      best.members.push(me);
      best.items.push(art);
    } else {
      groups.push({ members: [me], items: [art] });
    }
  }

  // Second pass: merge clusters that formed separately before a linking
  // article arrived. Uses a stricter bar (3+ shared words) than joining.
  const strict = Math.max(threshold, 0.6);
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const a = groups[i], b = groups[j];
      if (a.items[0].league && b.items[0].league && a.items[0].league !== b.items[0].league) continue;
      const linked = a.members.some((x) =>
        b.members.some((y) => Math.max(similarity(x.head, y.head, 3), similarity(x.full, y.full, 4)) >= strict),
      );
      if (linked) {
        a.members.push(...b.members);
        a.items.push(...b.items);
        groups.splice(j, 1);
        j = i; // re-scan: the merged cluster may now link others
      }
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

/** True if any headline in `a` closely matches any headline in `b`. */
export function sameStory(a: Cluster, b: Cluster, threshold = 0.6): boolean {
  return a.articles.some((x) =>
    b.articles.some((y) => similarity(tokens(x.title), tokens(y.title), 3) >= threshold),
  );
}
