/**
 * Keyless fallback synthesis. Used when ANTHROPIC_API_KEY is not set or a
 * model call fails, so live RSS data still renders. It does no analysis it
 * cannot back up: perspective/misleading sections say so plainly.
 */
import type { NewsSynthesis, RawArticle, SportsSynthesis } from "./types";

const NOTE = "AI synthesis unavailable for this story: add ANTHROPIC_API_KEY to enable analysis.";

function bestLead(articles: RawArticle[]): string {
  return [...articles].sort((a, b) => b.description.length - a.description.length)[0]?.description ?? "";
}

function firstSentences(text: string, n: number): string {
  const parts = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  return parts.slice(0, n).join(" ").trim();
}

export function heuristicNews(articles: RawArticle[]): NewsSynthesis {
  const lead = bestLead(articles);
  const n = articles.length;
  return {
    headline: articles[0].title.replace(/\s*[|:-]\s*(LIVE|Live|Watch|Video).*$/, ""),
    tldr: firstSentences(lead, 3) || articles[0].title,
    executiveSummary: articles
      .map((a) => a.description)
      .filter(Boolean)
      .slice(0, 3)
      .join("\n\n"),
    significance: {
      global: Math.min(8, 2 + n),
      globalRationale: `Estimated from breadth of coverage (${n} outlet${n > 1 ? "s" : ""}); not an AI assessment.`,
      us: Math.min(8, 2 + n),
      usRationale: "Estimated from breadth of coverage; not an AI assessment.",
    },
    facts: articles.slice(0, 4).map((a) => `${a.sourceName}: ${a.title}`),
    perspectives: { left: [NOTE], right: [NOTE] },
    misleadingClaims: [],
    framing: {
      left: articles.filter((a) => a.bias === "left" || a.bias === "lean-left").map((a) => `${a.sourceName}: "${a.title}"`).slice(0, 3),
      right: articles.filter((a) => a.bias === "right" || a.bias === "lean-right").map((a) => `${a.sourceName}: "${a.title}"`).slice(0, 3),
    },
  };
}

export function heuristicSports(articles: RawArticle[]): SportsSynthesis {
  const lead = bestLead(articles);
  return {
    headline: articles[0].title,
    tldr: firstSentences(lead, 2) || articles[0].title,
    summary: articles.map((a) => a.description).filter(Boolean).slice(0, 3).join("\n\n"),
    keyDetails: articles.slice(0, 4).map((a) => ({ category: "context" as const, text: `${a.sourceName}: ${a.title}` })),
  };
}
