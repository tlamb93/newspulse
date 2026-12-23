"use client";

import { Activity, Coffee, ExternalLink, Flag, Globe, Info, RefreshCw, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Briefing, Feed, Section, Story } from "@/lib/types";
import { relativeTime } from "@/lib/util";
import { BriefingView } from "./briefing/BriefingView";
import { Modal } from "./Modal";
import { NewsCard } from "./news/NewsCard";
import { NewsFullSummary } from "./news/NewsFullSummary";
import { SportsFeed } from "./sports/SportsFeed";
import { SportsFullSummary } from "./sports/SportsFullSummary";
import { ThemeToggle } from "./ThemeToggle";

type Tab = "briefing" | Section;

const TABS: { id: Tab; label: string; icon: typeof Globe }[] = [
  { id: "briefing", label: "Briefing", icon: Coffee },
  { id: "world", label: "World", icon: Globe },
  { id: "us", label: "US", icon: Flag },
  { id: "sports", label: "Sports", icon: Trophy },
];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
// Must match the cron in .github/workflows/deploy.yml (minute 23, every 3 hours, UTC).
const SCHEDULE_MINUTE = 23;
const SCHEDULE_EVERY_H = 3;

function nextScheduledUpdate(now: Date): Date {
  const next = new Date(now);
  next.setUTCMinutes(SCHEDULE_MINUTE, 0, 0);
  while (next <= now || next.getUTCHours() % SCHEDULE_EVERY_H !== 0) {
    next.setUTCHours(next.getUTCHours() + 1);
  }
  return next;
}

const clock = (d: Date) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function NewsPulseApp({ feed, briefing }: { feed: Feed; briefing: Briefing | null }) {
  const [tab, setTab] = useState<Tab>("briefing");
  const [active, setActive] = useState<Story | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  // The page is static, so read the tab from the URL after load.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "world" || t === "us" || t === "sports") setTab(t);
  }, []);

  // Relative timestamps are computed client-side to avoid hydration mismatches.
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const selectTab = (id: Tab) => {
    setTab(id);
    window.scrollTo(0, 0);
    const url = id === "briefing" ? window.location.pathname : `${window.location.pathname}?tab=${id}`;
    window.history.replaceState(null, "", url);
  };

  const close = useCallback(() => setActive(null), []);

  /**
   * The site is rebuilt by GitHub Actions on a schedule. This checks the
   * published feed.json and reloads the page if newer stories are live.
   */
  async function refresh() {
    setRefreshing(true);
    setStatus(null);
    try {
      const written = await fetch(`${BASE_PATH}/briefing.json?t=${Date.now()}`, { cache: "no-store" });
      if (written.ok && ((await written.json()) as Briefing).generatedAt > (briefing?.generatedAt ?? "")) {
        setStatus("New briefing found. Loading…");
        window.location.reload();
        return;
      }
      const res = await fetch(`${BASE_PATH}/feed.json?t=${Date.now()}`, { cache: "no-store" });
      const latest = res.ok ? ((await res.json()) as Pick<Feed, "generatedAt">) : null;
      if (latest && new Date(latest.generatedAt) > new Date(feed.generatedAt)) {
        setStatus("Newer stories found. Loading…");
        window.location.reload();
        return;
      }
      setStatus(`You're up to date. Next scheduled update around ${clock(nextScheduledUpdate(new Date()))}.`);
    } catch {
      setStatus("Couldn't check for updates: network error.");
    } finally {
      setRefreshing(false);
    }
  }

  const news = tab === "world" ? feed.world : tab === "us" ? feed.us : [];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="sticky top-0 z-30 -mx-4 border-b border-zinc-200 bg-white/85 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="flex h-14 items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight" onClick={() => selectTab("briefing")}>
            <span className="grid h-7 w-7 place-items-center rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <Activity className="h-4 w-4" />
            </span>
            NewsPulse
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="hidden text-xs text-zinc-500 sm:inline" suppressHydrationWarning>
              Updated {now ? relativeTime(feed.generatedAt, now) : "…"}
            </span>
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh Feed</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
        <nav className="flex gap-1" role="tablist" aria-label="Sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => selectTab(id)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-2 sm:px-3 pb-2.5 pt-1 text-sm font-medium ${tab === id ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}
            >
              <Icon className="hidden h-4 w-4 sm:block" /> {label}
            </button>
          ))}
        </nav>
      </header>

      {feed.mode === "seed" && (
        <div className="mt-4 flex gap-2 rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Showing illustrative <strong>sample data</strong>. Live stories appear after the first scheduled update runs.</span>
        </div>
      )}
      {status && (
        <div role="status" className="mt-4 rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">{status}</div>
      )}

      <main className="mt-5">
        {tab === "briefing" ? (
          <BriefingView briefing={briefing} feed={feed} now={now} onLatest={() => selectTab("world")} />
        ) : tab === "sports" ? (
          <SportsFeed stories={feed.sports} onOpen={setActive} />
        ) : news.length === 0 ? (
          <p className="py-16 text-center text-sm text-zinc-500">No stories yet. Try refreshing.</p>
        ) : (
          <div className="grid items-start gap-3 md:grid-cols-2">
            {news.map((s) => <NewsCard key={s.id} story={s} onOpen={setActive} />)}
          </div>
        )}
      </main>

      <footer className="mt-12 text-center text-[11px] leading-relaxed text-zinc-500">
        {tab === "briefing"
          ? "Articles are written by AI from outlets' headlines and summaries, and can contain mistakes. Check the linked originals."
          : feed.mode === "live-heuristic"
          ? "Headlines and summaries come directly from each outlet's feed; open the originals for full reporting."
          : "Summaries are AI-generated from linked reporting and may contain errors; always check the original sources."}
        {(tab === "world" || tab === "us") && <><br />Outlet bias ratings are AllSides-style classifications of each outlet.</>}
      </footer>

      {active && (
        <Modal onClose={close} label={active.headline}>
          {active.kind === "news" ? <NewsFullSummary story={active} /> : <SportsFullSummary story={active} />}
          <div className="mt-8 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <Link href={`/story/${active.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Open as shareable page <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </Modal>
      )}
    </div>
  );
}
