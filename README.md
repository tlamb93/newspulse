# NewsPulse

A minimalist, scannable news and sports aggregator. NewsPulse pulls coverage of the same story from outlets across the political spectrum and uses Claude to turn it into one objective brief with:

- **Significance meters**: Global Impact and US Impact, each scored 1–10
- **Source bias meter**: the Left / Center / Right mix of the outlets covering the story
- **Full Summary**: an executive summary, score rationales, the sources with bias tags, undisputed facts, the strongest argument from each side, misleading claims, and how each side frames the story
- **Sports**: a separate, purely analytical feed. Favorite leagues and teams are saved in your browser. Switch between **My Teams** and **Top League News**.

Visitors don't need an account, a login or an API key. Every key stays on the server.

```
Next.js 16 (App Router) · Tailwind CSS v4 · Lucide · TypeScript (strict)
Anthropic SDK (structured outputs + Zod) · Upstash Redis · RSS + ESPN JSON
```

---

## Quick start (local)

```bash
cd newspulse
npm install
cp .env.example .env.local     # optional: add ANTHROPIC_API_KEY for AI synthesis
npm run dev                    # http://localhost:3000
```

The app opens with **sample data** (marked with a banner) so you can look around the UI right away. Click **Refresh Feed** to pull live coverage:

| Configuration | What you get |
|---|---|
| No keys | Live headlines from every feed, grouped into stories. Scores are estimates, and the analysis sections say AI is off. |
| `ANTHROPIC_API_KEY` set | Full AI synthesis: neutral headlines, TL;DRs, scores, facts, perspectives, misleading claims and framing. |

Locally, the feed is saved to `.data/feed.json`.

---

## Deploy to Vercel (one permanent URL)

Every refresh, scheduled or from the button, rewrites the stored feed. The page reads that feed on every request, so **the same URL always shows the latest stories**. You never redeploy and never share a new link.

### 1. Push to GitHub

```bash
cd newspulse
git init && git add -A && git commit -m "NewsPulse"
gh repo create newspulse --private --source=. --push      # or create a repo on github.com and push to it
```

### 2. Create the Vercel project

```bash
npm i -g vercel
vercel login
vercel link            # create a new project named "newspulse"
```

(Or import the GitHub repo at <https://vercel.com/new>. That also turns on auto-deploy for every push.)

### 3. Add persistent storage (required)

Vercel functions can't write to disk, so refreshed data has to live in Redis:

1. Vercel dashboard → your project → **Storage** → **Create / Connect** → **Upstash for Redis** (free tier is fine) → connect it to the project.
2. This sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`) automatically. NewsPulse accepts either pair.

### 4. Set environment variables

```bash
vercel env add ANTHROPIC_API_KEY production     # paste your key
openssl rand -hex 32 | vercel env add CRON_SECRET production
```

Optional settings (defaults are in `.env.example`): `ANTHROPIC_MODEL`, `ANTHROPIC_EFFORT`, `REFRESH_COOLDOWN_MINUTES`, `PUBLIC_REFRESH`, `NEWS_STORIES_PER_SECTION`, `SPORTS_STORIES_PER_LEAGUE`, `LLM_CONCURRENCY`.

### 5. Deploy

```bash
vercel --prod
```

Your permanent URL is `https://<project-name>.vercel.app`. You can rename the project or add a custom domain under **Settings → Domains**. Load the first live data with:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" https://<project-name>.vercel.app/api/refresh
```

### 6. Automatic refresh every few hours

`vercel.json` includes a Vercel Cron job that calls `/api/refresh` once a day. **Vercel's Hobby (free) plan only allows crons that run at most once a day, and a more frequent schedule makes the deploy fail.**

- **Any plan, every 3 hours (recommended):** `.github/workflows/refresh.yml` calls the endpoint every 3 hours for free. In the GitHub repo, go to **Settings → Secrets and variables → Actions** and add:
  - `NEWSPULSE_URL` = `https://<project-name>.vercel.app`
  - `CRON_SECRET` = the same value you set on Vercel

  You can also run it by hand from the **Actions** tab ("Refresh feed" → Run workflow).
- **Vercel Pro:** change `vercel.json` to `"schedule": "0 */3 * * *"` and redeploy. You can then delete the GitHub workflow.

---

## How it works

```
 RSS feeds (AP*, Reuters*, BBC, NPR, NYT, Guardian, Al Jazeera, WSJ, CBS, The Hill, Fox, NY Post, Wash. Times)
 ESPN news API + CBS Sports / Yahoo / BBC Sport RSS (per league)
            │  lib/rss.ts, lib/espn.ts          (* via Google News RSS: AP/Reuters have no public RSS)
            ▼
   clusterArticles()   lib/cluster.ts           groups the same event across outlets (token overlap)
            ▼
   synthesizeNews() / synthesizeSports()        Claude + Zod structured outputs → typed JSON
            │  lib/llm.ts                        (falls back to lib/heuristic.ts without a key / on error)
            ▼
   aggregate()         lib/aggregator.ts        reuses earlier syntheses for unchanged clusters
            ▼
   saveFeed()          lib/store.ts             Upstash Redis → .data/feed.json → in-memory → seed
            ▼
   app/page.tsx, app/story/[id]/page.tsx        server-rendered on every request
```

| Path | Purpose |
|---|---|
| `GET /api/refresh` | Used by cron and scripts. If `CRON_SECRET` is set, it requires `Authorization: Bearer $CRON_SECRET` and skips the cooldown. |
| `POST /api/refresh` | The **Refresh Feed** button. It's public and rate limited by `REFRESH_COOLDOWN_MINUTES` (default 15) plus a lock, so visitors can't run up LLM costs. Set `PUBLIC_REFRESH=false` to turn it off. |
| `GET /api/feed` | The current feed as JSON (CDN-cached for 60 s). |
| `/story/[id]` | A shareable full-summary page (the modal links to it). |

### Cost control

- A cluster whose set of articles hasn't changed keeps its earlier synthesis, so scheduled runs only pay for new stories.
- The default model is `claude-opus-5-5` at `medium` effort for news and `low` effort for sports. Change it with `ANTHROPIC_MODEL` / `ANTHROPIC_EFFORT`.
- Server-side refusal fallback (`fallbacks: "default"`) is turned on for models that support it. If a request still fails, that story falls back to the keyless heuristic summary instead of breaking the refresh.
- Story volume is set by `NEWS_STORIES_PER_SECTION` (8) and `SPORTS_STORIES_PER_LEAGUE` (4).

### Customizing sources and bias ratings

Edit `lib/sources.ts`. Each news feed has an outlet-level `bias` (`left`, `lean-left`, `center`, `lean-right`, `right`) taken from AllSides Media Bias Ratings, with Ad Fontes as a cross-check. These ratings describe each outlet's usual slant, not any one article. You can add NewsAPI or SerpAPI as more ingesters in `lib/aggregator.ts`. They just need to return `RawArticle[]`.

To refresh the team list (`lib/teams.ts`), re-query ESPN's `/apis/site/v2/sports/{sport}/{league}/teams` endpoints.

---

## Project structure

```
app/
  page.tsx                  home (tabs: World / US / Sports)
  story/[id]/page.tsx       full-summary page
  api/refresh/route.ts      refresh endpoint (cron + button)
  api/feed/route.ts         feed JSON
components/
  NewsPulseApp.tsx          shell: header, tabs, refresh, modal
  news/                     NewsCard, Meters (significance, bias, tags), NewsFullSummary
  sports/                   SportsFeed, SportsFilterBar, SportsCard, SportsFullSummary, usePrefs
lib/
  aggregator.ts             pipeline orchestration
  llm.ts                    Anthropic structured-output synthesis
  schema.ts                 Zod schemas (LLM contract) → types.ts
  cluster.ts  rss.ts  espn.ts  heuristic.ts  store.ts  refresh.ts  sources.ts  teams.ts  seed.ts  util.ts
vercel.json                 daily cron (Hobby-safe)
.github/workflows/refresh.yml   3-hourly refresh for any plan
```

## Scripts

```bash
npm run dev        # local dev server
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # tsc --noEmit
```

## Caveats

- Publishers change RSS URLs from time to time. If one fails, the refresh logs `[aggregator] feed failed: <id>` and keeps going with the rest. Fix or replace that entry in `lib/sources.ts`.
- RSS gives headlines and short leads, not full articles. The model is told to rely only on that text and not to invent details, but always check the linked originals.
