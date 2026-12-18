/**
 * Keyless synthesis: used when ANTHROPIC_API_KEY is not set (or a model
 * call fails). It only rearranges what the outlets themselves published.
 * Analysis fields stay empty and the UI hides those sections.
 */
import type { NewsSynthesis, RawArticle, SportsSynthesis } from "./types";

const WIRE = new Set(["AP News", "Reuters", "BBC News"]);

/**
 * Choose the most informative headline in the cluster: a full sentence of
 * reasonable length, preferably from a wire service or center outlet.
 */
export function pickHeadline(articles: RawArticle[]): string {
  const score = (a: RawArticle) => {
    const t = a.title;
    const words = t.split(/\s+/).length;
    let s = 0;
    if (words >= 6) s += 4;
    if (words >= 8 && words <= 18) s += 2;
    if (words > 22) s -= 2;
    if (/[a-z]/.test(t) && /\b(says?|is|are|was|were|has|have|will|to|after|over|as|in)\b/i.test(t)) s += 2; // reads as a sentence
    if (WIRE.has(a.sourceName)) s += 2;
    if (a.bias === "center") s += 1;
    if (/^(watch|live|video|opinion|analysis|podcast)\b|\?$|^".*"$/i.test(t)) s -= 4;
    if (/\b(on what|what to know|here's|explained)\b/i.test(t)) s -= 2;
    return s;
  };
  const best = [...articles].sort((a, b) => score(b) - score(a))[0] ?? articles[0];
  return best.title.replace(/\s*[|:-]\s*(LIVE|Live|Watch|Video)\b.*$/, "").trim();
}

function bestLead(articles: RawArticle[]): string {
  const leads = articles.map((a) => a.description).filter((d) => d.length > 40);
  // Prefer a mid-length lead: long ones are often truncated article bodies.
  return leads.sort((a, b) => Math.abs(a.length - 220) - Math.abs(b.length - 220))[0] ?? "";
}

function firstSentences(text: string, n: number): string {
  const parts = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text];
  return parts.slice(0, n).join("").trim();
}

export function heuristicNews(articles: RawArticle[]): NewsSynthesis {
  const n = articles.length;
  // Coverage breadth stands in for importance when ranking; not displayed.
  const breadth = Math.min(10, 2 + n);
  return {
    headline: pickHeadline(articles),
    tldr: firstSentences(bestLead(articles), 3) || pickHeadline(articles),
    executiveSummary: "",
    significance: { global: breadth, globalRationale: "", us: breadth, usRationale: "" },
    facts: [],
    perspectives: { left: [], right: [] },
    misleadingClaims: [],
    framing: { left: [], right: [] },
  };
}

export function heuristicSports(articles: RawArticle[]): SportsSynthesis {
  return {
    headline: pickHeadline(articles),
    tldr: firstSentences(bestLead(articles), 2) || articles[0].title,
    summary: "",
    keyDetails: [],
  };
}
