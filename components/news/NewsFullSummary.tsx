import {
  AlertTriangle, BadgeCheck, ExternalLink, Gauge, Link2, MessagesSquare, Newspaper, Scale,
} from "lucide-react";
import { relativeTime } from "@/lib/util";
import type { NewsStory } from "@/lib/types";
import { Bullets, Paragraphs, SectionBlock } from "../Section";
import { BiasMeter, BiasTag, ScoreBar } from "./Meters";

const SIDE_LABEL = { left: "From the left", right: "From the right", other: "Unattributed" } as const;
const BIAS_ORDER = { left: 0, "lean-left": 1, center: 2, "lean-right": 3, right: 4, unrated: 5 } as const;

/** Keyless view: each outlet's own headline and lead, ordered left → right. */
function CoverageByOutlet({ story }: { story: NewsStory }) {
  const sources = [...story.sources].sort((a, b) => BIAS_ORDER[a.bias] - BIAS_ORDER[b.bias]);
  return (
    <article>
      <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {story.section === "world" ? "World News" : "US News"} · {relativeTime(story.publishedAt)}
      </div>
      <h1 className="mt-1 pr-8 text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{story.headline}</h1>

      <SectionBlock title="Who's covering it" icon={<Scale className="h-3.5 w-3.5" />}>
        <BiasMeter dist={story.biasDistribution} count={story.sources.length} size="lg" />
      </SectionBlock>

      <SectionBlock title="Coverage by outlet, left to right" icon={<Newspaper className="h-3.5 w-3.5" />}>
        <ul className="space-y-3">
          {sources.map((s) => (
            <li key={s.url} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <BiasTag bias={s.bias} />
                <span className="text-sm font-medium">{s.name}</span>
                <span className="ml-auto text-xs text-zinc-500">{relativeTime(s.publishedAt)}</span>
              </div>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="group mt-2 flex items-start gap-1.5">
                <span className="text-[15px] font-semibold leading-snug group-hover:underline">{s.title}</span>
                <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </a>
              {s.lead && <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{s.lead}</p>}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-zinc-500">
          Headlines and summaries as published by each outlet. Bias tags are AllSides-style ratings of the outlet, not this article.
        </p>
      </SectionBlock>
    </article>
  );
}

export function NewsFullSummary({ story }: { story: NewsStory }) {
  if (!story.ai) return <CoverageByOutlet story={story} />;
  const { significance: sig } = story;
  return (
    <article>
      <div className="text-xs font-medium uppercase tracking-wider text-zinc-500">
        {story.section === "world" ? "World News" : "US News"} · {relativeTime(story.publishedAt)}
      </div>
      <h1 className="mt-1 pr-8 text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{story.headline}</h1>

      <SectionBlock title="Executive summary" icon={<Newspaper className="h-3.5 w-3.5" />}>
        <Paragraphs text={story.executiveSummary} />
      </SectionBlock>

      <SectionBlock title="Significance" icon={<Gauge className="h-3.5 w-3.5" />}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <ScoreBar label="Global" score={sig.global} tone="global" />
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{sig.globalRationale}</p>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <ScoreBar label="US" score={sig.us} tone="us" />
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{sig.usRationale}</p>
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="Undeniable facts" icon={<BadgeCheck className="h-3.5 w-3.5" />}>
        <Bullets items={story.facts} />
      </SectionBlock>

      <SectionBlock title="Valid perspectives" icon={<MessagesSquare className="h-3.5 w-3.5" />}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border-l-4 border-bias-left bg-blue-50/60 p-3 dark:bg-blue-500/5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">Left / Critics</div>
            <Bullets items={story.perspectives.left} />
          </div>
          <div className="rounded-lg border-l-4 border-bias-right bg-red-50/60 p-3 dark:bg-red-500/5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">Right / Proponents</div>
            <Bullets items={story.perspectives.right} />
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="Misleading claims" icon={<AlertTriangle className="h-3.5 w-3.5" />}>
        {story.misleadingClaims.length === 0 ? (
          <p className="text-sm text-zinc-500">No clearly false or unsupported claims identified in this coverage.</p>
        ) : (
          <ul className="space-y-2">
            {story.misleadingClaims.map((m, i) => (
              <li key={i} className="rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-sm dark:border-amber-500/30 dark:bg-amber-500/5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">{SIDE_LABEL[m.side]}</span>
                  <span className="font-medium">&ldquo;{m.claim}&rdquo;</span>
                </div>
                <p className="mt-1 text-zinc-600 dark:text-zinc-400">{m.why}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionBlock>

      <SectionBlock title="What both sides are saying" icon={<Scale className="h-3.5 w-3.5" />}>
        <BiasMeter dist={story.biasDistribution} count={story.sources.length} size="lg" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-bias-left">Left framing</div>
            <Bullets items={story.framing.left} empty="No left-leaning coverage in this cluster." />
          </div>
          <div>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-bias-right">Right framing</div>
            <Bullets items={story.framing.right} empty="No right-leaning coverage in this cluster." />
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title={`Sources & leanings (${story.sources.length})`} icon={<Link2 className="h-3.5 w-3.5" />}>
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {story.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                <BiasTag bias={s.bias} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{s.name}</span>
                  <span className="block truncate text-xs text-zinc-500">{s.title}</span>
                </span>
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-zinc-500">Outlet ratings follow AllSides-style media bias classifications and describe the outlet, not this article.</p>
      </SectionBlock>
    </article>
  );
}
