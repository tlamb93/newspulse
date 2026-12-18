"use client";

import { Star } from "lucide-react";
import type { SportsStory } from "@/lib/types";
import { SportsCard } from "./SportsCard";
import { SportsFilterBar } from "./SportsFilterBar";
import { useSportsPrefs } from "./usePrefs";

export function SportsFeed({ stories, onOpen }: { stories: SportsStory[]; onOpen: (s: SportsStory) => void }) {
  const { prefs, loaded, update, toggleLeague, toggleTeam } = useSportsPrefs();

  const inLeagues = prefs.leagues.length ? stories.filter((s) => prefs.leagues.includes(s.league)) : stories;
  const visible =
    prefs.mode === "my-teams"
      ? stories.filter((s) => s.teamIds.some((t) => prefs.teams.includes(t)))
      : inLeagues;

  return (
    <div className="space-y-4">
      <SportsFilterBar prefs={prefs} onToggleLeague={toggleLeague} onToggleTeam={toggleTeam} onMode={(mode) => update({ mode })} />
      {!loaded ? null : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {prefs.mode === "my-teams" && prefs.teams.length === 0 ? (
            <><Star className="mx-auto mb-2 h-5 w-5" />Add favorite teams above to build your personal feed.</>
          ) : prefs.mode === "my-teams" ? (
            "No current stories about your teams. Check Top League News or refresh later."
          ) : (
            "No stories for the selected leagues right now."
          )}
        </div>
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {visible.map((s) => <SportsCard key={s.id} story={s} favorites={prefs.teams} onOpen={onOpen} />)}
        </div>
      )}
    </div>
  );
}
