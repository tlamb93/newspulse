"use client";

import { useCallback, useEffect, useState } from "react";
import type { LeagueId } from "@/lib/types";

export type SportsMode = "my-teams" | "top";
export interface SportsPrefs {
  leagues: LeagueId[];
  teams: string[];
  mode: SportsMode;
}

const KEY = "np-sports-prefs-v1";
const DEFAULT: SportsPrefs = { leagues: [], teams: [], mode: "top" };

/** Favorite leagues/teams persisted in localStorage: no account needed. */
export function useSportsPrefs() {
  const [prefs, setPrefs] = useState<SportsPrefs>(DEFAULT);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setPrefs({ ...DEFAULT, ...(JSON.parse(raw) as Partial<SportsPrefs>) });
    } catch { /* ignore corrupt prefs */ }
    setLoaded(true);
  }, []);

  const update = useCallback((patch: Partial<SportsPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  }, []);

  const toggleLeague = (id: LeagueId) =>
    update({ leagues: prefs.leagues.includes(id) ? prefs.leagues.filter((l) => l !== id) : [...prefs.leagues, id] });
  const toggleTeam = (id: string) =>
    update({ teams: prefs.teams.includes(id) ? prefs.teams.filter((t) => t !== id) : [...prefs.teams, id] });

  return { prefs, loaded, update, toggleLeague, toggleTeam };
}
