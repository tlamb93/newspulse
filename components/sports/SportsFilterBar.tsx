"use client";

import { Search, Star, X } from "lucide-react";
import { useMemo, useState } from "react";
import { LEAGUES } from "@/lib/sources";
import { TEAMS } from "@/lib/teams";
import type { LeagueId, Team } from "@/lib/types";
import type { SportsMode, SportsPrefs } from "./usePrefs";

const ALL_TEAMS: (Team & { league: LeagueId })[] = LEAGUES.flatMap((l) => TEAMS[l.id].map((t) => ({ ...t, league: l.id })));
export const TEAM_BY_ID = new Map(ALL_TEAMS.map((t) => [t.id, t]));

interface Props {
  prefs: SportsPrefs;
  onToggleLeague: (id: LeagueId) => void;
  onToggleTeam: (id: string) => void;
  onMode: (m: SportsMode) => void;
}

export function SportsFilterBar({ prefs, onToggleLeague, onToggleTeam, onMode }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const pool = prefs.leagues.length ? ALL_TEAMS.filter((t) => prefs.leagues.includes(t.league)) : ALL_TEAMS;
    return pool.filter((t) => t.name.toLowerCase().includes(q) || t.abbr.toLowerCase() === q).slice(0, 12);
  }, [query, prefs.leagues]);

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800" role="tablist" aria-label="Sports feed mode">
          {(["my-teams", "top"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={prefs.mode === m}
              onClick={() => onMode(m)}
              className={`rounded-md px-3 py-1 text-sm font-medium ${prefs.mode === m ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"}`}
            >
              {m === "my-teams" ? "My Teams" : "Top League News"}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-zinc-500">Saved on this device</span>
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Favorite leagues</div>
        <div className="flex flex-wrap gap-1.5">
          {LEAGUES.map((l) => {
            const on = prefs.leagues.includes(l.id);
            return (
              <button
                key={l.id}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleLeague(l.id)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${on ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900" : "border-zinc-300 text-zinc-600 hover:border-zinc-500 dark:border-zinc-700 dark:text-zinc-400"}`}
              >
                {l.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-zinc-500">Favorite teams</div>
        {prefs.teams.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {prefs.teams.map((id) => {
              const t = TEAM_BY_ID.get(id);
              return (
                <span key={id} className="inline-flex items-center gap-1 rounded-full bg-amber-100 py-0.5 pl-2 pr-1 text-xs font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
                  <Star className="h-3 w-3 fill-current" /> {t?.name ?? id}
                  <button type="button" aria-label={`Remove ${t?.name ?? id}`} onClick={() => onToggleTeam(id)} className="rounded-full p-0.5 hover:bg-amber-200 dark:hover:bg-amber-500/25">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>
        )}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={prefs.leagues.length ? "Search teams in your leagues…" : "Search any team…"}
            className="w-full rounded-md border border-zinc-300 bg-transparent py-1.5 pl-8 pr-3 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
          />
          {results.length > 0 && (
            <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-md border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
              {results.map((t) => {
                const on = prefs.teams.includes(t.id);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => { onToggleTeam(t.id); setQuery(""); }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                      <span>{t.name} <span className="text-xs text-zinc-500">{t.league}</span></span>
                      <Star className={`h-4 w-4 ${on ? "fill-amber-400 text-amber-400" : "text-zinc-400"}`} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
