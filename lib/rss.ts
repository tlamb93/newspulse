import { XMLParser } from "fast-xml-parser";
import { cleanText, toIso } from "./util";

export interface FeedItem {
  title: string;
  url: string;
  description: string;
  publishedAt: string;
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  processEntities: false, // decoded ourselves in cleanText
});

// Some publishers (incl. ESPN) reject non-browser-style agents with 403.
const USER_AGENT = "Mozilla/5.0 (compatible; NewsPulse/1.0)";

export async function fetchWithTimeout(url: string, ms = 10_000, init?: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      ...init,
      signal: ctrl.signal,
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/xml, text/xml, application/json, */*", ...init?.headers },
      cache: "no-store",
    });
  } finally {
    clearTimeout(t);
  }
}

const asArray = <T,>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);

function text(node: unknown): string {
  if (node && typeof node === "object" && "#text" in node) {
    return cleanText((node as Record<string, unknown>)["#text"]);
  }
  return cleanText(node);
}

function atomLink(link: unknown): string {
  const links = asArray(link as Record<string, string> | Record<string, string>[]);
  const alt = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
  return alt?.["@_href"] ?? "";
}

/** Parse RSS 2.0 or Atom XML into a flat list of items. */
export function parseFeed(xml: string): FeedItem[] {
  const doc = parser.parse(xml) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const rssItems = asArray(doc?.rss?.channel?.item);
  if (rssItems.length) {
    return rssItems
      .map((it) => ({
        title: text(it.title),
        url: text(it.link) || text(it.guid),
        description: text(it.description ?? it["content:encoded"]).slice(0, 600),
        publishedAt: toIso(it.pubDate ?? it["dc:date"]),
      }))
      .filter((i) => i.title && i.url.startsWith("http"));
  }
  const entries = asArray(doc?.feed?.entry);
  return entries
    .map((e) => ({
      title: text(e.title),
      url: atomLink(e.link),
      description: text(e.summary ?? e.content).slice(0, 600),
      publishedAt: toIso(e.updated ?? e.published),
    }))
    .filter((i) => i.title && i.url.startsWith("http"));
}

export async function fetchFeed(url: string): Promise<FeedItem[]> {
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return parseFeed(await res.text());
}

/** Google News titles end with " - Publisher"; strip it. */
export function stripPublisherSuffix(title: string, publisher: string): string {
  const suffix = ` - ${publisher}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title.replace(/ - [^-]{2,40}$/, "");
}
