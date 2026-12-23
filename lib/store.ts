/**
 * Feed storage for the static (GitHub Pages) build.
 *
 * `npm run refresh` writes public/feed.json. The build reads it to render
 * every page, and it is also published at <site>/feed.json so the browser
 * can check for newer data. Before the first refresh, seed data is used.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { SEED_FEED } from "./seed";
import { candidatesDigest, type Candidates } from "./candidates";
import type { Briefing, Feed } from "./types";

export const FEED_FILE = path.join(process.cwd(), "public", "feed.json");

export async function getFeed(): Promise<Feed> {
  try {
    return JSON.parse(await fs.readFile(FEED_FILE, "utf8")) as Feed;
  } catch {
    return SEED_FEED;
  }
}

/** The latest written briefing, or null before the first daily run. */
export async function getBriefing(): Promise<Briefing | null> {
  try {
    return JSON.parse(await fs.readFile(path.join(process.cwd(), "public", "briefing.json"), "utf8")) as Briefing;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err; // a malformed briefing should fail the build, not vanish
  }
}

/** Input for the daily Claude run: a digest to read, and the full data with links. */
export async function saveCandidates(c: Candidates): Promise<void> {
  const dir = path.join(process.cwd(), "data");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "candidates.json"), JSON.stringify(c, null, 1));
  await fs.writeFile(path.join(dir, "candidates.md"), candidatesDigest(c));
}

export async function saveFeed(feed: Feed): Promise<void> {
  await fs.mkdir(path.dirname(FEED_FILE), { recursive: true });
  await fs.writeFile(FEED_FILE, JSON.stringify(feed));
}
