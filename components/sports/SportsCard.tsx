"use client";

import { ChevronDown, ExternalLink, FileText, Star } from "lucide-react";
import { useState } from "react";
import { LEAGUE_BY_ID } from "@/lib/sources";
import { relativeTime } from "@/lib/util";
import type { SportsStory } from "@/lib/types";
import { TEAM_BY_ID } from "./SportsFilterBar";

export function TeamBadges({ story, favorites }: { story: SportsStory; favorites: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:bg-zinc-100 dark:text-zinc-900">
        {LEAGUE_BY_ID[story.league].name}
      </span>
      {story.teamIds.slice(0, 4).map((id) => {
        const t = TEAM_BY_ID.get(id);
        if (!t) return null;
        const fav = favorites.includes(id);
        return (
          <span key={id} className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${fav ? "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300" : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"}`}>
            {fav && <Star className="h-2.5 w-2.5 fill-current" />}{t.short}
          </span>
        );
      })}
    </div>
  );
}

export function SportsCard({ story, favorites, onOpen }: { story: SportsStory; favorites: string[]; onOpen: (s: SportsStory) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700">
      <div className="mb-2 flex items-start justify-between gap-2">
        <TeamBadges story={story} favorites={favorites} />
        <span className="shrink-0 text-[11px] text-zinc-500">{relativeTime(story.publishedAt)}</span>
      </div>
      <h2 className="text-[17px] font-semibold leading-snug tracking-tight">{story.headline}</h2>

      {open && (
        <p className="np-fade mt-3 rounded-lg bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300">{story.tldr}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">
        {story.sources.map((s) => (
          <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-zinc-900 hover:underline dark:hover:text-zinc-100">
            {s.name} <ExternalLink className="h-3 w-3" />
          </a>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
          TL;DR <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button type="button" onClick={() => onOpen(story)}
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white">
          <FileText className="h-4 w-4" /> Full Summary
        </button>
      </div>
    </article>
  );
}
