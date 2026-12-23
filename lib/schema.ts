import { z } from "zod";

export const BiasLeaningSchema = z.enum([
  "left",
  "lean-left",
  "center",
  "lean-right",
  "right",
  "unrated", // outlets the US left/right scale doesn't cover
]);

// Range is stated in the description and clamped after parsing: numeric
// min/max keywords are not guaranteed to be enforced by structured outputs.
const Score = z
  .number()
  .int()
  .describe("Integer from 1 (negligible) to 10 (historic)");

/** What the LLM returns for a World / US news cluster. */
export const NewsSynthesisSchema = z.object({
  headline: z
    .string()
    .describe("Neutral, factual headline, under 110 characters, no sensational wording"),
  tldr: z
    .string()
    .describe("2-4 sentences: the core development and why it matters"),
  executiveSummary: z
    .string()
    .describe("All essential details from every source, combined without repetition. 1-3 short paragraphs."),
  significance: z.object({
    global: Score,
    globalRationale: z.string().describe("One sentence"),
    us: Score,
    usRationale: z.string().describe("One sentence"),
  }),
  facts: z
    .array(z.string())
    .describe("Indisputable facts that sources across the spectrum agree on"),
  perspectives: z.object({
    left: z
      .array(z.string())
      .describe("Strongest good-faith arguments from the left / critics"),
    right: z
      .array(z.string())
      .describe("Strongest good-faith arguments from the right / proponents"),
  }),
  misleadingClaims: z
    .array(
      z.object({
        claim: z.string(),
        side: z.enum(["left", "right", "other"]),
        why: z.string().describe("Briefly why it is inaccurate or unsupported"),
      }),
    )
    .describe("Circulating claims from either side that are false or unsupported. Empty if none are evident."),
  framing: z.object({
    left: z.array(z.string()).describe("2-3 bullets on left-leaning framing/emphasis"),
    right: z.array(z.string()).describe("2-3 bullets on right-leaning framing/emphasis"),
  }),
});

/** What the LLM returns for a Sports cluster. No politics, no bias. */
export const SportsSynthesisSchema = z.object({
  headline: z.string().describe("Clean, factual headline under 110 characters"),
  tldr: z.string().describe("2-3 sentence summary"),
  summary: z
    .string()
    .describe("Aggregate summary of all referenced articles: 1-3 short paragraphs"),
  keyDetails: z
    .array(
      z.object({
        category: z.enum(["score", "injury", "roster", "stat", "context"]),
        text: z.string(),
      }),
    )
    .describe("Scores, injuries, roster moves, key stats and context"),
});
