import { aggregate } from "./aggregator";
import { acquireLock, getFeed, releaseLock, saveFeed } from "./store";
import type { RefreshResult } from "./types";

const COOLDOWN_MIN = Number(process.env.REFRESH_COOLDOWN_MINUTES || 15);

/**
 * Run the pipeline and persist the result.
 * `force` (cron) bypasses the cooldown that protects the public button
 * from running up LLM costs.
 */
export async function runRefresh({ force = false } = {}): Promise<RefreshResult> {
  const started = Date.now();
  const current = await getFeed();
  const ageMin = (Date.now() - new Date(current.generatedAt).getTime()) / 60000;

  if (!force && current.mode !== "seed" && ageMin < COOLDOWN_MIN) {
    return {
      ok: true,
      skipped: true,
      reason: `Feed was updated ${Math.floor(ageMin)} min ago (cooldown ${COOLDOWN_MIN} min).`,
      generatedAt: current.generatedAt,
    };
  }

  if (!(await acquireLock())) {
    return { ok: true, skipped: true, reason: "A refresh is already running.", generatedAt: current.generatedAt };
  }
  try {
    const feed = await aggregate(current);
    await saveFeed(feed);
    return {
      ok: true,
      generatedAt: feed.generatedAt,
      counts: { world: feed.world.length, us: feed.us.length, sports: feed.sports.length },
      durationMs: Date.now() - started,
    };
  } finally {
    await releaseLock();
  }
}
