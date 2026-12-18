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
import type { Feed } from "./types";

export const FEED_FILE = path.join(process.cwd(), "public", "feed.json");

export async function getFeed(): Promise<Feed> {
  try {
    return JSON.parse(await fs.readFile(FEED_FILE, "utf8")) as Feed;
  } catch {
    return SEED_FEED;
  }
}

export async function saveFeed(feed: Feed): Promise<void> {
  await fs.mkdir(path.dirname(FEED_FILE), { recursive: true });
  await fs.writeFile(FEED_FILE, JSON.stringify(feed));
}
