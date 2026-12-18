import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { NewsSynthesisSchema, SportsSynthesisSchema } from "./schema";
import { BIAS_LABEL, LEAGUE_BY_ID } from "./sources";
import type { NewsSection, NewsSynthesis, RawArticle, SportsSynthesis } from "./types";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORT = (process.env.ANTHROPIC_EFFORT as Effort | undefined) || "medium";

// Server-side refusal fallback is supported on these model families.
const SUPPORTS_FALLBACKS = /^claude-(opus-5|fable-5|sonnet-5-5|mythos-5)/.test(MODEL);

let client: Anthropic | null = null;
export const llmEnabled = (): boolean => Boolean(process.env.ANTHROPIC_API_KEY);
function getClient(): Anthropic {
  client ??= new Anthropic(); // reads ANTHROPIC_API_KEY from the server environment
  return client;
}

const NEWS_SYSTEM = `You are the editor of NewsPulse, a strictly non-partisan news digest.
You receive several articles (headline + lead) from outlets across the political spectrum that cover the same story.
Synthesize them into one objective brief.

Rules:
- Base every factual statement on the supplied articles. Do not invent numbers, quotes, names or events.
- Headline: neutral and specific. Remove loaded adjectives, speculation and clickbait.
- "facts": only points that are verifiable and not contested between sources.
- "perspectives": the strongest good-faith version of each side's argument (steelman, never strawman). If the story is not politically contested, describe the main stakeholder viewpoints (e.g. critics vs. supporters).
- "misleadingClaims": only claims that are clearly false or unsupported given the reporting or well-established public record, from either side. Be even-handed. Return an empty list rather than manufacture one.
- "framing": how left-leaning vs right-leaning outlets emphasize the story. If one side is absent from the sources, say what it typically emphasizes on this topic and note the coverage gap.
- Significance scores: 1 = trivial, 5 = notable, 8 = major, 10 = historic. Score the long-term effect on the world and on the United States separately. Be calibrated; most stories are 3-6.
- Be concise. No filler, no repetition, plain language.`;

const SPORTS_SYSTEM = `You are a sports desk editor for NewsPulse. Summarize the supplied articles about one sports story.
Be analytical and objective: scores, injuries, roster moves, stats and context only. No hype, no opinions, no politics.
Base everything on the supplied articles; do not invent stats. Headline must be factual and specific.`;

function formatArticles(articles: RawArticle[], withBias: boolean): string {
  return articles
    .map(
      (a, i) =>
        `[${i + 1}] ${a.sourceName}${withBias && a.bias ? ` (media bias: ${BIAS_LABEL[a.bias]})` : ""}\n` +
        `Published: ${a.publishedAt}\nHeadline: ${a.title}\nLead: ${a.description || "(none)"}`,
    )
    .join("\n\n");
}

async function synthesize<S extends z.ZodType>(
  system: string,
  user: string,
  schema: S,
  effort: Effort,
): Promise<z.infer<S>> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system,
    messages: [{ role: "user", content: user }],
    thinking: { type: "adaptive" },
    output_config: { effort, format: betaZodOutputFormat(schema) },
    ...(SUPPORTS_FALLBACKS
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
  });
  if (response.stop_reason === "refusal") {
    throw new Error(`Model declined (${response.stop_details?.category ?? "unspecified"})`);
  }
  if (response.stop_reason === "max_tokens") throw new Error("Model output truncated");
  if (!response.parsed_output) throw new Error("Model returned no parseable output");
  return response.parsed_output as z.infer<S>;
}

export function synthesizeNews(section: NewsSection, articles: RawArticle[]): Promise<NewsSynthesis> {
  const user =
    `Section: ${section === "world" ? "World News" : "US News"}\n` +
    `Today: ${new Date().toISOString().slice(0, 10)}\n\n${formatArticles(articles, true)}`;
  return synthesize(NEWS_SYSTEM, user, NewsSynthesisSchema, EFFORT);
}

export function synthesizeSports(articles: RawArticle[]): Promise<SportsSynthesis> {
  const league = articles[0]?.league ? LEAGUE_BY_ID[articles[0].league].name : "Sports";
  const user = `League: ${league}\nToday: ${new Date().toISOString().slice(0, 10)}\n\n${formatArticles(articles, false)}`;
  return synthesize(SPORTS_SYSTEM, user, SportsSynthesisSchema, "low");
}
