/**
 * Persistence layer. Picks the first available backend:
 *   1. Upstash Redis (Vercel Marketplace "Upstash for Redis" / legacy Vercel KV env vars)
 *   2. Local JSON file at .data/feed.json (local dev / any Node host with a disk)
 *   3. Seed data (read-only fallback)
 * The whole feed is stored as one JSON document, so reads are a single GET.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { Redis } from "@upstash/redis";
import { SEED_FEED } from "./seed";
import type { Feed } from "./types";

const KEY = "newspulse:feed:v1";
const LOCK_KEY = "newspulse:refresh-lock";
const FILE = path.join(process.cwd(), ".data", "feed.json");

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

// On Vercel the filesystem is read-only (except /tmp, which is not shared).
const fileWritable = !process.env.VERCEL;

export const storageBackend = (): "redis" | "file" | "memory" =>
  redis ? "redis" : fileWritable ? "file" : "memory";

let memory: Feed | null = null;

export async function getFeed(): Promise<Feed> {
  try {
    if (redis) {
      const feed = await redis.get<Feed>(KEY);
      if (feed) return feed;
    } else if (fileWritable) {
      return JSON.parse(await fs.readFile(FILE, "utf8")) as Feed;
    }
  } catch {
    /* fall through to memory/seed */
  }
  return memory ?? SEED_FEED;
}

export async function saveFeed(feed: Feed): Promise<void> {
  memory = feed;
  if (redis) {
    await redis.set(KEY, feed);
  } else if (fileWritable) {
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(feed));
  }
}

let localLock = false;

/** Best-effort lock so concurrent refreshes don't double-bill the LLM. */
export async function acquireLock(ttlSeconds = 300): Promise<boolean> {
  if (redis) {
    const ok = await redis.set(LOCK_KEY, Date.now(), { nx: true, ex: ttlSeconds });
    return ok === "OK";
  }
  if (localLock) return false;
  localLock = true;
  return true;
}

export async function releaseLock(): Promise<void> {
  if (redis) await redis.del(LOCK_KEY);
  localLock = false;
}
