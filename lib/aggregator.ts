/**
 * NewsPulse aggregation pipeline:
 *   fetch RSS + ESPN  ->  cluster same-story coverage  ->  LLM synthesis  ->  Feed
 *
 * Clusters whose article set is unchanged since the last run reuse their
 * previous synthesis, so scheduled refreshes only pay for new stories.
 */
import { buildCandidates, type Candidates } from "./candidates";
import { clusterArticles, sameStory, type Cluster } from "./cluster";
import { fetchEspnLeague } from "./espn";
import { heuristicNews, heuristicSports } from "./heuristic";
import { llmEnabled, synthesizeNews, synthesizeSports } from "./llm";
import { fetchFeed, stripPublisherSuffix } from "./rss";
import { LEAGUES, NEWS_FEEDS, type League } from "./sources";
import { TEAMS } from "./teams";
import type {
  Feed, LeagueId, NewsSection, NewsStory, RawArticle, SportsStory,
} from "./types";
import { biasDistribution, clamp, mapLimit } from "./util";

const NEWS_PER_SECTION = Number(process.env.NEWS_STORIES_PER_SECTION || 8);
const SPORTS_PER_LEAGUE = Number(process.env.SPORTS_STORIES_PER_LEAGUE || 4);
const LLM_CONCURRENCY = Number(process.env.LLM_CONCURRENCY || 6);
const MAX_AGE_MS = 48 * 3.6e6;

const log = (...args: unknown[]) => console.log("[aggregator]", ...args);

// ---------- Ingestion ----------

async function ingestNews(section: NewsSection): Promise<RawArticle[]> {
  const feeds = NEWS_FEEDS.filter((f) => f.sections.includes(section));
  const results = await Promise.allSettled(
    feeds.map(async (f) => {
      const items = await fetchFeed(f.url);
      const viaGoogle = f.url.includes("news.google.com");
      return items.slice(0, 25).map<RawArticle>((it) => ({
        ...it,
        title: viaGoogle ? stripPublisherSuffix(it.title, f.name) : it.title,
        // Google News "descriptions" are just a link list, not a summary.
        description: viaGoogle ? "" : it.description,
        sourceId: f.id,
        sourceName: f.name,
        bias: f.bias,
      }));
    }),
  );
  results.forEach((r, i) => {
    if (r.status === "rejected") log(`feed failed: ${feeds[i].id}`, String(r.reason).slice(0, 120));
  });
  const cutoff = Date.now() - MAX_AGE_MS;
  return results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((a) => new Date(a.publishedAt).getTime() >= cutoff);
}

/** Tag teams mentioned in free text (for non-ESPN sources). */
function tagTeams(league: LeagueId, text: string): string[] {
  const college = league === "CFB" || league === "CBB";
  const lower = ` ${text.toLowerCase()} `;
  return TEAMS[league]
    .filter((t) => lower.includes(` ${t.name.toLowerCase()}`) || (!college && t.short.length > 3 && new RegExp(`\\b${t.short.toLowerCase()}\\b`).test(lower)))
    .map((t) => t.id);
}

async function ingestLeague(league: League): Promise<RawArticle[]> {
  const tasks: Promise<RawArticle[]>[] = [
    fetchEspnLeague(league),
    ...league.rss.map(async (src) =>
      (await fetchFeed(src.url)).slice(0, 20).map<RawArticle>((it) => ({
        ...it,
        sourceId: `${src.name}-${league.id}`,
        sourceName: src.name,
        league: league.id,
        teamIds: tagTeams(league.id, `${it.title} ${it.description}`),
      })),
    ),
  ];
  const results = await Promise.allSettled(tasks);
  results.forEach((r) => r.status === "rejected" && log(`sports source failed (${league.id})`, String(r.reason).slice(0, 120)));
  const cutoff = Date.now() - MAX_AGE_MS * 1.5;
  return results
    .flatMap((r) => (r.status === "fulfilled" ? r.value : []))
    .filter((a) => new Date(a.publishedAt).getTime() >= cutoff);
}

// ---------- Synthesis ----------

interface Synth<T> { value: T; ai: boolean }

async function withFallback<T>(primary: () => Promise<T>, fallback: () => T, label: string): Promise<Synth<T>> {
  if (!llmEnabled()) return { value: fallback(), ai: false };
  try {
    return { value: await primary(), ai: true };
  } catch (err) {
    log(`LLM failed for ${label}:`, err instanceof Error ? err.message : err);
    return { value: fallback(), ai: false };
  }
}

async function buildNewsStories(
  section: NewsSection,
  clusters: Cluster[],
  previous: Map<string, NewsStory>,
): Promise<{ stories: NewsStory[]; aiCount: number }> {
  let aiCount = 0;
  const now = new Date().toISOString();
  const stories = await mapLimit(clusters, LLM_CONCURRENCY, async (c) => {
    const prev = previous.get(c.key);
    // Reuse an earlier AI synthesis for an unchanged cluster (saves API cost).
    // Keyless stories are free to rebuild, so they always pick up fresh text.
    if (prev?.ai) {
      aiCount++;
      return prev;
    }
    const { value, ai } = await withFallback(
      () => synthesizeNews(section, c.articles),
      () => heuristicNews(c.articles),
      `${section}:${c.articles[0].title}`,
    );
    if (ai) aiCount++;
    const story: NewsStory = {
      ...value,
      significance: {
        ...value.significance,
        global: clamp(value.significance.global, 1, 10),
        us: clamp(value.significance.us, 1, 10),
      },
      id: `${section}-${c.key}`,
      kind: "news",
      ai,
      section,
      clusterKey: c.key,
      publishedAt: c.latest,
      updatedAt: now,
      sources: c.articles.map((a) => ({
        name: a.sourceName, url: a.url, title: a.title, lead: a.description || undefined, bias: a.bias ?? "center", publishedAt: a.publishedAt,
      })),
      biasDistribution: biasDistribution(c.articles.map((a) => a.bias ?? "center")),
    };
    return story;
  });
  return { stories, aiCount };
}

async function buildSportsStories(
  clusters: Cluster[],
  previous: Map<string, SportsStory>,
): Promise<{ stories: SportsStory[]; aiCount: number }> {
  let aiCount = 0;
  const now = new Date().toISOString();
  const stories = await mapLimit(clusters, LLM_CONCURRENCY, async (c) => {
    const prev = previous.get(c.key);
    if (prev?.ai) {
      aiCount++;
      return prev;
    }
    const { value, ai } = await withFallback(
      () => synthesizeSports(c.articles),
      () => heuristicSports(c.articles),
      `sports:${c.articles[0].title}`,
    );
    if (ai) aiCount++;
    const league = c.articles[0].league!;
    const story: SportsStory = {
      ...value,
      id: `sports-${c.key}`,
      kind: "sports",
      ai,
      section: "sports",
      clusterKey: c.key,
      league,
      teamIds: [...new Set(c.articles.flatMap((a) => a.teamIds ?? []))],
      publishedAt: c.latest,
      updatedAt: now,
      sources: c.articles.map((a) => ({ name: a.sourceName, url: a.url, title: a.title, lead: a.description || undefined, publishedAt: a.publishedAt })),
    };
    return story;
  });
  return { stories, aiCount };
}

// ---------- Orchestration ----------

export async function aggregate(previousFeed?: Feed): Promise<{ feed: Feed; candidates: Candidates }> {
  const started = Date.now();
  const prevNews = new Map<string, NewsStory>();
  const prevSports = new Map<string, SportsStory>();
  if (previousFeed?.mode !== "seed") {
    previousFeed?.world.forEach((s) => prevNews.set(s.clusterKey, s));
    previousFeed?.us.forEach((s) => prevNews.set(s.clusterKey, s));
    previousFeed?.sports.forEach((s) => prevSports.set(s.clusterKey, s));
  }

  const [worldRaw, usRaw, ...leagueRaw] = await Promise.all([
    ingestNews("world"),
    ingestNews("us"),
    ...LEAGUES.map(ingestLeague),
  ]);
  log(`ingested world=${worldRaw.length} us=${usRaw.length} sports=${leagueRaw.flat().length}`);

  // Cluster generously, then keep each story only in the section where more
  // outlets cover it, so World and US don't repeat each other.
  const worldAll = clusterArticles(worldRaw, { maxClusters: NEWS_PER_SECTION * 2 });
  const worldUrls = new Set(worldAll.flatMap((c) => c.articles.map((a) => a.url)));
  const usAll = clusterArticles(usRaw.filter((a) => !worldUrls.has(a.url)), { maxClusters: NEWS_PER_SECTION * 2 });
  const worldClusters = worldAll
    .filter((w) => !usAll.some((u) => u.sourceCount > w.sourceCount && sameStory(w, u)))
    .slice(0, NEWS_PER_SECTION);
  const usClusters = usAll
    .filter((u) => !worldClusters.some((w) => w.sourceCount >= u.sourceCount && sameStory(w, u)))
    .slice(0, NEWS_PER_SECTION);
  const sportsClusters = leagueRaw.flatMap((arts) =>
    clusterArticles(arts, { maxClusters: SPORTS_PER_LEAGUE, threshold: 0.45 }),
  );

  if (!worldClusters.length && !usClusters.length && !sportsClusters.length) {
    throw new Error("No articles could be fetched from any source");
  }

  const [world, us, sports] = await Promise.all([
    buildNewsStories("world", worldClusters, prevNews),
    buildNewsStories("us", usClusters, prevNews),
    buildSportsStories(sportsClusters, prevSports),
  ]);

  const total = world.stories.length + us.stories.length + sports.stories.length;
  const ai = world.aiCount + us.aiCount + sports.aiCount;
  log(`built ${total} stories (${ai} AI-synthesized) in ${Date.now() - started}ms`);

  const bySig = (a: NewsStory, b: NewsStory) =>
    b.significance.global + b.significance.us - (a.significance.global + a.significance.us);

  const feed: Feed = {
    generatedAt: new Date().toISOString(),
    mode: ai > 0 ? "live" : "live-heuristic",
    world: world.stories.sort(bySig),
    us: us.stories.sort((a, b) => b.significance.us - a.significance.us || bySig(a, b)),
    sports: sports.stories.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  };
  return { feed, candidates: buildCandidates([...worldRaw, ...usRaw]) };
}

