/**
 * Fetch, cluster and synthesize the latest coverage, then write
 * public/feed.json. Run by GitHub Actions every 3 hours, or locally:
 *   npm run refresh
 */
import { aggregate } from "../lib/aggregator";
import { getFeed, saveFeed, FEED_FILE } from "../lib/store";

async function main() {
  const started = Date.now();
  const previous = await getFeed();
  const feed = await aggregate(previous);
  await saveFeed(feed);
  console.log(
    `Wrote ${FEED_FILE}: ${feed.world.length} world, ${feed.us.length} US, ` +
      `${feed.sports.length} sports (${feed.mode}) in ${((Date.now() - started) / 1000).toFixed(1)}s`,
  );
}

main().catch((err: unknown) => {
  console.error("Refresh failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
