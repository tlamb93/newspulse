import { Scale } from "lucide-react";
import { BIAS_LABEL } from "@/lib/sources";
import type { BiasDistribution, BiasLeaning } from "@/lib/types";

/** One 1–10 significance bar drawn as ten segments. */
export function ScoreBar({ label, score, tone }: { label: string; score: number; tone: "global" | "us" }) {
  const fill = tone === "global" ? "bg-emerald-500" : "bg-indigo-500";
  return (
    <div className="flex items-center gap-2" title={`${label}: ${score}/10`}>
      <span className="w-14 shrink-0 text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</span>
      <div className="flex flex-1 gap-0.5" role="meter" aria-valuemin={1} aria-valuemax={10} aria-valuenow={score} aria-label={`${label} impact`}>
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-sm ${i < score ? fill : "bg-zinc-200 dark:bg-zinc-800"}`} />
        ))}
      </div>
      <span className="w-5 text-right text-xs font-semibold tabular-nums">{score}</span>
    </div>
  );
}

export function SignificanceMeter({ global, us }: { global: number; us: number }) {
  return (
    <div className="space-y-1">
      <ScoreBar label="Global" score={global} tone="global" />
      <ScoreBar label="US" score={us} tone="us" />
    </div>
  );
}

/** Left / Center / Right share of the sources covering a story. */
export function BiasMeter({ dist, count, size = "sm" }: { dist: BiasDistribution; count: number; size?: "sm" | "lg" }) {
  const h = size === "lg" ? "h-3" : "h-1.5";
  const rated = dist.left + dist.center + dist.right > 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-zinc-500">
        <span className="inline-flex items-center gap-1"><Scale className="h-3 w-3" /> Source bias</span>
        <span className="normal-case tracking-normal">{count} source{count === 1 ? "" : "s"}</span>
      </div>
      <div className={`flex ${h} w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800`} role="img"
        aria-label={!rated ? "No outlets with a left/right rating" : `Sources: ${dist.left}% left, ${dist.center}% center, ${dist.right}% right`}>
        {dist.left > 0 && <span className="bg-bias-left" style={{ width: `${dist.left}%` }} />}
        {dist.center > 0 && <span className="bg-bias-center" style={{ width: `${dist.center}%` }} />}
        {dist.right > 0 && <span className="bg-bias-right" style={{ width: `${dist.right}%` }} />}
      </div>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums text-zinc-500">
        {rated ? (
          <>
            <span className="text-bias-left">L {dist.left}%</span>
            <span>C {dist.center}%</span>
            <span className="text-bias-right">R {dist.right}%</span>
          </>
        ) : <span>Outlets here have no left/right rating</span>}
      </div>
    </div>
  );
}

const TAG_STYLE: Record<BiasLeaning, string> = {
  left: "bg-blue-600 text-white",
  "lean-left": "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300",
  center: "bg-zinc-200 text-zinc-800 dark:bg-zinc-700/60 dark:text-zinc-200",
  "lean-right": "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  right: "bg-red-600 text-white",
  unrated: "border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400",
};

export function BiasTag({ bias }: { bias: BiasLeaning }) {
  return (
    <span className={`inline-flex w-[76px] shrink-0 items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${TAG_STYLE[bias]}`}>
      {BIAS_LABEL[bias]}
    </span>
  );
}
