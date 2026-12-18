"use client";

import { ChevronDown, FileText } from "lucide-react";
import { useState } from "react";
import { relativeTime } from "@/lib/util";
import type { NewsStory } from "@/lib/types";
import { BiasMeter, SignificanceMeter } from "./Meters";

export function NewsCard({ story, onOpen }: { story: NewsStory; onOpen: (s: NewsStory) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700">
      <div className="mb-2 text-[11px] text-zinc-500">
        {relativeTime(story.publishedAt)} · {story.sources.length} outlet{story.sources.length === 1 ? "" : "s"}
      </div>
      <h2 className="text-[17px] font-semibold leading-snug tracking-tight">{story.headline}</h2>

      {story.ai ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SignificanceMeter global={story.significance.global} us={story.significance.us} />
          <BiasMeter dist={story.biasDistribution} count={story.sources.length} />
        </div>
      ) : (
        <div className="mt-4">
          <BiasMeter dist={story.biasDistribution} count={story.sources.length} />
        </div>
      )}

      {open && (
        <div className="np-fade mt-4 rounded-lg bg-zinc-50 p-3 text-sm break-words leading-relaxed text-zinc-700 dark:bg-zinc-800/50 dark:text-zinc-300">
          <p>{story.tldr}</p>
          <button type="button" onClick={() => onOpen(story)} className="mt-2 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Read the full summary →
          </button>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          TL;DR <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
        <button
          type="button"
          onClick={() => onOpen(story)}
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        >
          <FileText className="h-4 w-4" /> Full Summary
        </button>
      </div>
    </article>
  );
}
