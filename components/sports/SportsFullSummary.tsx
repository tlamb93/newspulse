import { Activity, ArrowLeftRight, BarChart3, ExternalLink, HeartPulse, Info, Link2, ListChecks, Newspaper, Trophy } from "lucide-react";
import { relativeTime } from "@/lib/util";
import type { SportsStory } from "@/lib/types";
import { Paragraphs, SectionBlock } from "../Section";
import { TeamBadges } from "./SportsCard";

const CATEGORY = {
  score: { label: "Score", icon: Trophy },
  injury: { label: "Injury", icon: HeartPulse },
  roster: { label: "Roster", icon: ArrowLeftRight },
  stat: { label: "Stat", icon: BarChart3 },
  context: { label: "Context", icon: Info },
} as const;

export function SportsFullSummary({ story }: { story: SportsStory }) {
  return (
    <article>
      <div className="flex items-center gap-2 pr-8">
        <TeamBadges story={story} favorites={[]} />
        <span className="text-xs text-zinc-500">{relativeTime(story.publishedAt)}</span>
      </div>
      <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{story.headline}</h1>

      {story.ai ? (
        <SectionBlock title="Summary" icon={<Newspaper className="h-3.5 w-3.5" />}>
          <Paragraphs text={story.summary} />
        </SectionBlock>
      ) : (
        <SectionBlock title="Coverage" icon={<Newspaper className="h-3.5 w-3.5" />}>
          <ul className="space-y-3">
            {story.sources.map((s) => (
              <li key={s.url} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {s.name}
                  <span className="ml-auto text-xs font-normal text-zinc-500">{relativeTime(s.publishedAt)}</span>
                </div>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="group mt-1.5 flex items-start gap-1.5">
                  <span className="text-[15px] font-semibold leading-snug group-hover:underline">{s.title}</span>
                  <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                </a>
                {s.lead && <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{s.lead}</p>}
              </li>
            ))}
          </ul>
        </SectionBlock>
      )}

      {story.ai && (
      <SectionBlock title="Key details" icon={<ListChecks className="h-3.5 w-3.5" />}>
        {story.keyDetails.length === 0 ? (
          <p className="text-sm text-zinc-500">No additional details.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {story.keyDetails.map((d, i) => {
              const c = CATEGORY[d.category] ?? { label: "Note", icon: Activity };
              const Icon = c.icon;
              return (
                <li key={i} className="flex gap-2.5 rounded-lg border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{c.label}</div>
                    <div>{d.text}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionBlock>
      )}

      {story.ai && (
      <SectionBlock title={`Sources (${story.sources.length})`} icon={<Link2 className="h-3.5 w-3.5" />}>
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {story.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{s.name}</span>
                  <span className="block truncate text-xs text-zinc-500">{s.title}</span>
                </span>
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              </a>
            </li>
          ))}
        </ul>
      </SectionBlock>
      )}
    </article>
  );
}
