/**
 * Assembles and checks the daily briefing. Plain Node, no dependencies, so
 * the daily Claude run doesn't have to install anything.
 *
 *   node scripts/briefing.mjs build          data/draft.json + data/candidates.json → public/briefing.json
 *   node scripts/briefing.mjs check <file>   check a finished briefing (used by GitHub Actions)
 */
import { readFileSync, writeFileSync } from "node:fs";

export const REGIONS = ["Africa", "Americas", "Asia-Pacific", "Europe", "Middle East", "US", "Global"];
export const TOPICS = ["Politics", "Conflict", "Economy", "Science & Tech", "Health", "Climate", "Society", "Culture"];
const LIMITS = { min: 5, max: 15, words: [50, 200], headline: 110, dek: 220 };
const TIME_ZONE = process.env.BRIEFING_TZ || "America/New_York";
const COPY_RUN = 12; // this many consecutive words matching a source counts as copied
const LOADED =
  /\b(slam(s|med)?|blast(s|ed)|shocking|outrag(e|eous)|disastrous|radical|regime|thugs?|bombshell|firestorm|eviscerat\w+|so-called|draconian|heroic|cowardly)\b/i;

const unquoted = (t) => t.replace(/["“][^"”]*["”]/g, " ");
const words = (t) => t.toLowerCase().replace(/[’']/g, "").match(/[a-z0-9]+/g) ?? [];
const numbers = (t) => (t.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
const isText = (v) => typeof v === "string" && v.trim().length > 0;

/** Problems visible in a finished briefing on its own. */
export function checkBriefing(b) {
  const errors = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b?.date ?? "")) errors.push("date must be YYYY-MM-DD");
  if (Number.isNaN(Date.parse(b?.generatedAt))) errors.push("generatedAt must be a timestamp");
  const stories = Array.isArray(b?.stories) ? b.stories : [];
  if (stories.length < LIMITS.min || stories.length > LIMITS.max)
    errors.push(`needs ${LIMITS.min}-${LIMITS.max} stories, has ${stories.length}`);
  const ids = new Set();
  for (const s of stories) {
    const fail = (m) => errors.push(`${s?.id ?? "?"}: ${m}`);
    if (!/^[a-z0-9]+$/.test(s?.id ?? "")) { fail("bad id"); continue; }
    if (ids.has(s.id)) fail("used twice");
    ids.add(s.id);
    const missing = ["headline", "dek", "article", "coverage"].filter((k) => !isText(s[k]));
    if (missing.length) { fail(`missing ${missing.join(", ")}`); continue; }
    if (s.headline.length > LIMITS.headline) fail(`headline over ${LIMITS.headline} characters`);
    if (s.dek.length > LIMITS.dek) fail(`dek over ${LIMITS.dek} characters`);
    const n = s.article.trim().split(/\s+/).length;
    if (n < LIMITS.words[0] || n > LIMITS.words[1]) fail(`article is ${n} words, needs ${LIMITS.words.join("-")}`);
    if (!Array.isArray(s.disputed) || !s.disputed.every(isText)) fail("disputed must be a list of text");
    if (!REGIONS.includes(s.region)) fail(`region must be one of ${REGIONS.join(", ")}`);
    if (!TOPICS.includes(s.topic)) fail(`topic must be one of ${TOPICS.join(", ")}`);
    const loaded = unquoted(`${s.headline} ${s.dek} ${s.article}`).match(LOADED);
    if (loaded) fail(`loaded word "${loaded[0]}": use a neutral one, or quote and attribute it`);
    if (!Array.isArray(s.sources) || s.sources.length < 2) fail("needs at least 2 sources");
    else if (!s.sources.every((x) => isText(x.name) && isText(x.title) && /^https?:\/\//.test(x.url))) fail("bad source");
  }
  return errors;
}

/** Problems that need the source text: invented figures and copied sentences. */
export function checkAgainstSources(story, sources) {
  const errors = [];
  const sourceText = sources.map((x) => `${x.title} ${x.lead}`);
  const known = new Set(numbers([...sourceText, ...sources.map((x) => x.name)].join(" ")));  // names too: "France 24"
  const written = [story.headline, story.dek, story.article, ...(story.disputed ?? [])].join(" \n ");
  const invented = [...new Set(numbers(written))].filter((n) => !known.has(n));
  if (invented.length) errors.push(`figures not in the sources: ${invented.join(", ")}`);
  const haystacks = sourceText.map((t) => ` ${words(t).join(" ")} `);
  const mine = words(unquoted(`${story.dek} ${story.article}`));
  for (let i = 0; i + COPY_RUN <= mine.length; i++) {
    const run = mine.slice(i, i + COPY_RUN).join(" ");
    if (haystacks.some((h) => h.includes(` ${run} `))) {
      errors.push(`copied from a source, reword: "${run}…"`);
      break;
    }
  }
  return errors;
}

/** Join the draft with the candidates, so links always come from the feeds. */
export function assemble(draft, candidates, now = new Date()) {
  const errors = [];
  const byId = new Map(candidates.stories.map((s) => [s.id, s]));
  const stories = (draft.stories ?? []).flatMap((d) => {
    const candidate = byId.get(d.id);
    if (!candidate) { errors.push(`${d.id}: not in data/candidates.json`); return []; }
    const drop = new Set(d.dropSources ?? []);
    const sources = candidate.sources.filter((_, i) => !drop.has(i));
    errors.push(...checkAgainstSources(d, sources).map((e) => `${d.id}: ${e}`));
    return [{
      id: d.id, headline: d.headline, dek: d.dek, article: d.article, disputed: d.disputed ?? [],
      coverage: d.coverage, region: d.region, topic: d.topic,
      sources: sources.map(({ name, country, url, title, bias }) => ({ name, country, url, title, bias })),
    }];
  });
  const briefing = {
    date: now.toLocaleDateString("en-CA", { timeZone: TIME_ZONE }),
    generatedAt: now.toISOString(),
    stories,
  };
  return { briefing, errors: [...errors, ...checkBriefing(briefing)] };
}

const readJson = (f) => JSON.parse(readFileSync(f, "utf8"));

function main([command, file]) {
  let errors;
  if (command === "build") {
    const result = assemble(readJson("data/draft.json"), readJson("data/candidates.json"));
    errors = result.errors;
    if (!errors.length) {
      writeFileSync("public/briefing.json", JSON.stringify(result.briefing, null, 1));
      console.log(`Wrote public/briefing.json: ${result.briefing.stories.length} stories for ${result.briefing.date}`);
    }
  } else if (command === "check" && file) {
    errors = checkBriefing(readJson(file));
    if (!errors.length) console.log("Briefing OK");
  } else {
    errors = ["usage: briefing.mjs build | check <file>"];
  }
  if (errors.length) {
    console.error(errors.map((e) => `- ${e}`).join("\n"));
    process.exitCode = 1;
  }
}

if (import.meta.main) main(process.argv.slice(2));
