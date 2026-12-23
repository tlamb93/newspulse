import type { BiasDistribution, BiasLeaning } from "./types";

export const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, Math.round(n)));

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  rsquo: "\u2019", lsquo: "\u2018", rdquo: "\u201d", ldquo: "\u201c",
  mdash: "\u2014", ndash: "\u2013", hellip: "\u2026",
};

/** Strip tags and decode common HTML entities from feed text. */
export function cleanText(input: unknown): string {
  if (input == null) return "";
  const s = typeof input === "object" ? JSON.stringify(input) : String(input);
  // Decode entities before stripping tags: many feeds ship escaped HTML
  // (&lt;a href=...&gt;), sometimes escaped twice (&amp;nbsp;).
  const decode = (t: string) =>
    t
      .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
      .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m);
  const decoded = decode(decode(s.replace(/<!\[CDATA\[|\]\]>/g, "")));
  return decoded
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/?[a-z][^>]*>/gi, " ") // only real tags, so "5 < 6" survives
    .replace(/\s+/g, " ")
    .trim();
}

export function toIso(d: unknown): string {
  const t = d ? new Date(String(d)).getTime() : NaN;
  return Number.isFinite(t) ? new Date(t).toISOString() : new Date().toISOString();
}

export function biasDistribution(all: BiasLeaning[]): BiasDistribution {
  const biases = all.filter((b) => b !== "unrated");
  if (biases.length === 0) return { left: 0, center: 0, right: 0 };
  let left = 0, center = 0, right = 0;
  for (const b of biases) {
    if (b === "left" || b === "lean-left") left++;
    else if (b === "center") center++;
    else right++;
  }
  const n = biases.length;
  const l = Math.round((left / n) * 100);
  const r = Math.round((right / n) * 100);
  return { left: l, right: r, center: 100 - l - r };
}

/** Run async tasks with a concurrency cap, preserving input order. */
export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return out;
}

export function relativeTime(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
