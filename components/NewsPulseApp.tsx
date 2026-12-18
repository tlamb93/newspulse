"use client";

import { Activity, ExternalLink, Flag, Globe, Info, RefreshCw, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { Feed, RefreshResult, Section, Story } from "@/lib/types";
import { relativeTime } from "@/lib/util";
import { Modal } from "./Modal";
import { NewsCard } from "./news/NewsCard";
import { NewsFullSummary } from "./news/NewsFullSummary";
import { SportsFeed } from "./sports/SportsFeed";
import { SportsFullSummary } from "./sports/SportsFullSummary";
import { ThemeToggle } from "./ThemeToggle";

const TABS: { id: Section; label: string; icon: typeof Globe }[] = [
  { id: "world", label: "World", icon: Globe },
  { id: "us", label: "US", icon: Flag },
  { id: "sports", label: "Sports", icon: Trophy },
];

export function NewsPulseApp({ feed, initialTab }: { feed: Feed; initialTab: Section }) {
  const router = useRouter();
  const [tab, setTab] = useState<Section>(initialTab);
  const [active, setActive] = useState<Story | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [, startTransition] = useTransition();
  const [now, setNow] = useState<number | null>(null);

  // Relative timestamps are computed client-side to avoid hydration mismatches.
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const selectTab = (id: Section) => {
    setTab(id);
    const url = id === "world" ? "/" : `/?tab=${id}`;
    window.history.replaceState(null, "", url);
  };

  const close = useCallback(() => setActive(null), []);

  async function refresh() {
    setRefreshing(true);
    setStatus("Fetching sources and synthesizing coverage… this can take a minute or two.");
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const data = (await res.json()) as RefreshResult;
      if (!res.ok || !data.ok) setStatus(`Refresh failed: ${data.reason ?? res.statusText}`);
      else if (data.skipped) setStatus(data.reason ?? "Feed is already up to date.");
      else setStatus(`Updated: ${data.counts?.world ?? 0} world, ${data.counts?.us ?? 0} US, ${data.counts?.sports ?? 0} sports stories.`);
      startTransition(() => router.refresh());
    } catch {
      setStatus("Refresh failed: network error.");
    } finally {
      setRefreshing(false);
    }
  }

  const news = tab === "world" ? feed.world : tab === "us" ? feed.us : [];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="sticky top-0 z-30 -mx-4 border-b border-zinc-200 bg-white/85 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
        <div className="flex h-14 items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-tight" onClick={() => selectTab("world")}>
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
              className={`inline-flex items-center gap-1.5 border-b-2 px-3 pb-2.5 pt-1 text-sm font-medium ${tab === id ? "border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>
      </header>

      {feed.mode === "seed" && (
        <div className="mt-4 flex gap-2 rounded-lg border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Showing illustrative <strong>sample data</strong>. Press <strong>Refresh Feed</strong> to pull live coverage.</span>
        </div>
      )}
      {feed.mode === "live-heuristic" && (
        <div className="mt-4 flex gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Live headlines without AI synthesis{tab === "sports" ? "." : ": significance scores are estimates and perspective sections are unavailable."}</span>
        </div>
      )}
      {status && (
        <div role="status" className="mt-4 rounded-lg bg-zinc-100 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">{status}</div>
      )}

      <main className="mt-5">
        {tab === "sports" ? (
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
        Summaries are AI-generated from linked reporting and may contain errors; always check the original sources.
        {tab !== "sports" && <><br />Outlet bias ratings are AllSides-style classifications of each outlet.</>}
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
