"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import type { Briefing, BriefingStory, Feed } from "@/lib/types";

const longDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

const STALE_MS = 30 * 3.6e6;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function coverageLine(s: BriefingStory): string {
  const places = new Set(s.sources.map((x) => x.country)).size;
  return `${plural(s.sources.length, "outlet")}, ${plural(places, "country", "countries")}`;
}

function Chips({ label, options, value, onChange }: { label: string; options: string[]; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      {[null, ...options].map((o) => (
        <button
          key={o ?? "all"}
          type="button"
          aria-pressed={value === o}
          onClick={() => onChange(o)}
          className={`min-h-9 shrink-0 rounded-full px-3.5 text-sm ${value === o ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"}`}
        >
          {o ?? label}
        </button>
      ))}
    </div>
  );
}

function StoryItem({ story, lead }: { story: BriefingStory; lead: boolean }) {
  const [open, setOpen] = useState(false);
  const bodyId = `article-${story.id}`;
  return (
    <article className="border-t border-zinc-200 py-6 first:border-t-0 dark:border-zinc-800">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        <span className="font-medium text-zinc-900 dark:text-zinc-100">{story.region}</span> · {story.topic}
      </p>
      <h2 className={`mt-1.5 text-balance font-serif font-semibold tracking-tight ${lead ? "text-[28px] leading-[1.15] sm:text-4xl" : "text-[21px] leading-snug sm:text-2xl"}`}>
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={bodyId} className="text-left hover:underline hover:decoration-1 hover:underline-offset-4">
          {story.headline}
        </button>
      </h2>
      <p className={`mt-2 leading-relaxed text-zinc-700 dark:text-zinc-300 ${lead ? "text-lg" : "text-base"}`}>{story.dek}</p>

      <div id={bodyId} hidden={!open} className="np-fade">
        <div className="mt-5 space-y-4 font-serif text-lg leading-[1.65]">
          {story.article.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
        </div>

        {story.disputed.length > 0 && (
          <>
            <h3 className="mt-7 text-sm font-semibold">Disputed or unclear</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
              {story.disputed.map((d, i) => <li key={i}>{d}</li>)}
            </ul>
          </>
        )}

        <h3 className="mt-7 text-sm font-semibold">How it&rsquo;s being covered</h3>
        <p className="mt-2 text-base leading-relaxed text-zinc-700 dark:text-zinc-300">{story.coverage}</p>

        <h3 className="mt-7 text-sm font-semibold">Read the originals</h3>
        <ul className="mt-1 divide-y divide-zinc-200 dark:divide-zinc-800">
          {story.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-zinc-600 dark:text-zinc-400">{s.name}, {s.country}</span>
                  <span className="block text-base leading-snug group-hover:underline">{s.title}</span>
                </span>
                <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300"
      >
        {open ? "Close" : "Read article"}
        <ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} aria-hidden />
        {!open && <span className="font-normal text-zinc-600 dark:text-zinc-400">{coverageLine(story)}</span>}
      </button>
    </article>
  );
}

/** Before the first briefing exists: the biggest stories, in the outlets' own words. */
function NoBriefingYet({ feed, onLatest }: { feed: Feed; onLatest: () => void }) {
  const top = [...feed.world, ...feed.us].sort((a, b) => b.sources.length - a.sources.length).slice(0, 8);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="pt-4 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Most covered right now</h1>
      <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">The first written briefing hasn&rsquo;t been published yet.</p>
      <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
        {top.map((s) => (
          <li key={s.id} className="py-4">
            <a href={s.sources[0]?.url} target="_blank" rel="noopener noreferrer" className="font-serif text-xl font-semibold leading-snug hover:underline">{s.headline}</a>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{plural(s.sources.length, "outlet")}</p>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onLatest} className="mt-2 min-h-11 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">See the latest headlines</button>
    </div>
  );
}

export function BriefingView({ briefing, feed, now, onLatest }: { briefing: Briefing | null; feed: Feed; now: number | null; onLatest: () => void }) {
  const [region, setRegion] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);
  const all = useMemo(() => briefing?.stories ?? [], [briefing]);
  const options = (key: "region" | "topic") => [...new Set(all.map((s) => s[key]))].sort();

  if (!briefing) return <NoBriefingYet feed={feed} onLatest={onLatest} />;

  const shown = all.filter((s) => (!region || s.region === region) && (!topic || s.topic === topic));
  const filtered = region !== null || topic !== null;
  const minutes = Math.max(1, Math.round(all.reduce((n, s) => n + s.article.split(/\s+/).length, 0) / 220));
  const stale = now !== null && now - new Date(briefing.generatedAt).getTime() > STALE_MS;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="pt-4 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">{longDate(briefing.date)}</h1>
      <p className="mt-2 text-base text-zinc-600 dark:text-zinc-400">
        {plural(all.length, "story", "stories")}, about {plural(minutes, "minute")} to read in full
      </p>
      {stale && (
        <p role="status" className="mt-4 rounded-lg bg-zinc-100 px-3.5 py-2.5 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          This is the most recent briefing. A newer one hasn&rsquo;t been written yet, but World and US have fresh headlines.
        </p>
      )}

      <div className="mt-5 space-y-2">
        <Chips label="All regions" options={options("region")} value={region} onChange={setRegion} />
        <Chips label="All topics" options={options("topic")} value={topic} onChange={setTopic} />
      </div>

      <div className="mt-2">
        {shown.map((s) => <StoryItem key={s.id} story={s} lead={!filtered && s.id === all[0].id} />)}
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-base text-zinc-600 dark:text-zinc-400">
          No stories match both filters today.{" "}
          <button type="button" onClick={() => { setRegion(null); setTopic(null); }} className="font-medium text-indigo-700 underline dark:text-indigo-300">Show all stories</button>
        </p>
      ) : !filtered && (
        <div className="border-t border-zinc-200 py-10 text-center dark:border-zinc-800">
          <p className="font-serif text-2xl font-semibold">You&rsquo;re caught up.</p>
          <button type="button" onClick={onLatest} className="mt-1 min-h-11 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">See the latest headlines</button>
        </div>
      )}
    </div>
  );
}
