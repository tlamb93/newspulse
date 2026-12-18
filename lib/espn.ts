import { fetchWithTimeout } from "./rss";
import type { League } from "./sources";
import type { RawArticle } from "./types";
import { cleanText, toIso } from "./util";

interface EspnCategory {
  type?: string;
  teamId?: number;
}
interface EspnArticle {
  headline?: string;
  description?: string;
  published?: string;
  type?: string;
  links?: { web?: { href?: string } };
  categories?: EspnCategory[];
}

/** Pull league news from ESPN's public JSON news endpoint (includes team tags). */
export async function fetchEspnLeague(league: League, limit = 25): Promise<RawArticle[]> {
  const url = `https://site.api.espn.com/apis/site/v2/sports/${league.espnPath}/news?limit=${limit}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`ESPN ${league.id}: ${res.status}`);
  const data = (await res.json()) as { articles?: EspnArticle[] };
  return (data.articles ?? [])
    .filter((a) => a.headline && a.links?.web?.href && a.type !== "Media")
    .map((a) => ({
      title: cleanText(a.headline),
      url: a.links!.web!.href!,
      description: cleanText(a.description).slice(0, 600),
      publishedAt: toIso(a.published),
      sourceId: "espn",
      sourceName: "ESPN",
      league: league.id,
      teamIds: [
        ...new Set(
          (a.categories ?? [])
            .filter((c) => c.type === "team" && c.teamId != null)
            .map((c) => `${league.id}-${c.teamId}`),
        ),
      ],
    }));
}
