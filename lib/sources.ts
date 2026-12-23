import type { BiasLeaning, LeagueId, NewsSection } from "./types";

/**
 * News feed registry. Bias ratings follow AllSides Media Bias Ratings
 * (with Ad Fontes as a cross-check) at the outlet level. They describe the
 * outlet's typical slant, not any single article. Adjust to taste.
 *
 * AP and Reuters no longer publish public RSS, so they are pulled through
 * Google News RSS search restricted to their domains.
 */
export interface NewsFeed {
  id: string;
  name: string;
  url: string;
  bias: BiasLeaning;
  sections: NewsSection[];
}

/** Country each news outlet is based in, shown as "where coverage comes from". */
export const OUTLET_COUNTRY: Record<string, string> = {
  "AP News": "US", Reuters: "UK", "BBC News": "UK", NPR: "US", "New York Times": "US",
  "The Guardian": "UK", "Al Jazeera": "Qatar", "Fox News": "US", "New York Post": "US",
  "Wall Street Journal": "US", "CBS News": "US", "The Hill": "US", "Washington Times": "US",
  "Deutsche Welle": "Germany", "France 24": "France", "Sky News": "UK", "CBC News": "Canada",
  "South China Morning Post": "Hong Kong", "The Hindu": "India", "Straits Times": "Singapore",
  "ABC News (Australia)": "Australia", "Buenos Aires Times": "Argentina",
};

const gnews = (domain: string, topic?: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(
    `when:1d site:${domain}${topic ? ` ${topic}` : ""}`,
  )}&hl=en-US&gl=US&ceid=US:en`;

export const NEWS_FEEDS: NewsFeed[] = [
  // ---- World ----
  { id: "ap-world", name: "AP News", url: gnews("apnews.com", "world"), bias: "lean-left", sections: ["world"] },
  { id: "reuters-world", name: "Reuters", url: gnews("reuters.com", "world"), bias: "center", sections: ["world"] },
  { id: "bbc-world", name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", bias: "center", sections: ["world"] },
  { id: "npr-world", name: "NPR", url: "https://feeds.npr.org/1004/rss.xml", bias: "lean-left", sections: ["world"] },
  { id: "nyt-world", name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml", bias: "lean-left", sections: ["world"] },
  { id: "guardian-world", name: "The Guardian", url: "https://www.theguardian.com/world/rss", bias: "left", sections: ["world"] },
  { id: "aljazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", bias: "lean-left", sections: ["world"] },
  { id: "fox-world", name: "Fox News", url: "https://moxie.foxnews.com/google-publisher/world.xml", bias: "right", sections: ["world"] },
  { id: "nypost-world", name: "New York Post", url: "https://nypost.com/world-news/feed/", bias: "lean-right", sections: ["world"] },
  { id: "wsj-world", name: "Wall Street Journal", url: "https://feeds.content.dowjones.io/public/rss/RSSWorldNews", bias: "center", sections: ["world"] },
  // Outside the US. The left/right ratings above describe US politics, so these are "unrated".
  { id: "dw", name: "Deutsche Welle", url: "https://rss.dw.com/xml/rss-en-world", bias: "unrated", sections: ["world"] },
  { id: "france24", name: "France 24", url: "https://www.france24.com/en/rss", bias: "unrated", sections: ["world"] },
  { id: "sky", name: "Sky News", url: "https://feeds.skynews.com/feeds/rss/world.xml", bias: "unrated", sections: ["world"] },
  { id: "cbc", name: "CBC News", url: "https://www.cbc.ca/webfeed/rss/rss-world", bias: "unrated", sections: ["world"] },
  { id: "scmp", name: "South China Morning Post", url: "https://www.scmp.com/rss/91/feed", bias: "unrated", sections: ["world"] },
  { id: "thehindu", name: "The Hindu", url: "https://www.thehindu.com/news/international/feeder/default.rss", bias: "unrated", sections: ["world"] },
  { id: "straitstimes", name: "Straits Times", url: "https://www.straitstimes.com/news/world/rss.xml", bias: "unrated", sections: ["world"] },
  { id: "abc-au", name: "ABC News (Australia)", url: "https://www.abc.net.au/news/feed/51120/rss.xml", bias: "unrated", sections: ["world"] },
  { id: "batimes", name: "Buenos Aires Times", url: "https://www.batimes.com.ar/feed", bias: "unrated", sections: ["world"] },

  // ---- US ----
  { id: "ap-us", name: "AP News", url: gnews("apnews.com", "us"), bias: "lean-left", sections: ["us"] },
  { id: "reuters-us", name: "Reuters", url: gnews("reuters.com", "united states"), bias: "center", sections: ["us"] },
  { id: "npr-us", name: "NPR", url: "https://feeds.npr.org/1003/rss.xml", bias: "lean-left", sections: ["us"] },
  { id: "npr-politics", name: "NPR", url: "https://feeds.npr.org/1014/rss.xml", bias: "lean-left", sections: ["us"] },
  { id: "nyt-us", name: "New York Times", url: "https://rss.nytimes.com/services/xml/rss/nyt/US.xml", bias: "lean-left", sections: ["us"] },
  { id: "cbs-us", name: "CBS News", url: "https://www.cbsnews.com/latest/rss/us", bias: "lean-left", sections: ["us"] },
  { id: "bbc-us", name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml", bias: "center", sections: ["us"] },
  { id: "thehill", name: "The Hill", url: "https://thehill.com/homenews/feed/", bias: "center", sections: ["us"] },
  { id: "fox-us", name: "Fox News", url: "https://moxie.foxnews.com/google-publisher/us.xml", bias: "right", sections: ["us"] },
  { id: "fox-politics", name: "Fox News", url: "https://moxie.foxnews.com/google-publisher/politics.xml", bias: "right", sections: ["us"] },
  { id: "nypost-us", name: "New York Post", url: "https://nypost.com/us-news/feed/", bias: "lean-right", sections: ["us"] },
  { id: "washtimes", name: "Washington Times", url: "https://www.washingtontimes.com/rss/headlines/news/politics/", bias: "right", sections: ["us"] },
];

export interface League {
  id: LeagueId;
  name: string;
  espnPath: string; // site.api.espn.com/apis/site/v2/sports/{espnPath}/news
  rss: { name: string; url: string }[]; // extra sources for multi-source coverage
}

export const LEAGUES: League[] = [
  { id: "NFL", name: "NFL", espnPath: "football/nfl", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/nfl/" },
    { name: "Yahoo Sports", url: "https://sports.yahoo.com/nfl/rss/" },
  ] },
  { id: "MLB", name: "MLB", espnPath: "baseball/mlb", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/mlb/" },
    { name: "Yahoo Sports", url: "https://sports.yahoo.com/mlb/rss/" },
  ] },
  { id: "NBA", name: "NBA", espnPath: "basketball/nba", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/nba/" },
    { name: "Yahoo Sports", url: "https://sports.yahoo.com/nba/rss/" },
  ] },
  { id: "NHL", name: "NHL", espnPath: "hockey/nhl", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/nhl/" },
    { name: "Yahoo Sports", url: "https://sports.yahoo.com/nhl/rss/" },
  ] },
  { id: "CFB", name: "College Football", espnPath: "football/college-football", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/college-football/" },
  ] },
  { id: "CBB", name: "College Basketball", espnPath: "basketball/mens-college-basketball", rss: [
    { name: "CBS Sports", url: "https://www.cbssports.com/rss/headlines/college-basketball/" },
  ] },
  { id: "EPL", name: "Premier League", espnPath: "soccer/eng.1", rss: [
    { name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/football/premier-league/rss.xml" },
  ] },
  { id: "MLS", name: "MLS", espnPath: "soccer/usa.1", rss: [] },
  { id: "WNBA", name: "WNBA", espnPath: "basketball/wnba", rss: [] },
];

export const LEAGUE_BY_ID: Record<LeagueId, League> = Object.fromEntries(
  LEAGUES.map((l) => [l.id, l]),
) as Record<LeagueId, League>;

export const BIAS_LABEL: Record<BiasLeaning, string> = {
  left: "Left",
  "lean-left": "Lean Left",
  center: "Center",
  "lean-right": "Lean Right",
  right: "Right",
  unrated: "Unrated",
};
