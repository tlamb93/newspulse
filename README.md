# NewsPulse

NewsPulse opens on a **daily briefing**: 10 to 12 short, neutral articles drawn from outlets around the world, each with what's disputed, how coverage differs, and links to every original. World, US and Sports tabs hold the latest headlines, refreshed every 3 hours.

The briefing is written by one scheduled Claude run a day, on an ordinary Claude plan with no API key. See [The daily briefing](#the-daily-briefing). The World and US tabs can optionally use a paid API key for deeper analysis:

- **Significance meters**: Global Impact and US Impact, each scored 1–10
- **Source bias meter**: the Left / Center / Right mix of the outlets covering the story
- **Full Summary**: an executive summary, score rationales, the sources with bias tags, undisputed facts, the strongest argument from each side, misleading claims, and how each side frames the story
- **Sports**: a separate, purely analytical feed. Favorite leagues and teams are saved in your browser. Switch between **My Teams** and **Top League News**.

It's hosted free on **GitHub Pages** and updated every 3 hours by **GitHub Actions**. Visitors don't need an account.

**It runs free by default.** Without an API key, NewsPulse shows each story's coverage across outlets: the bias meter, every outlet's own headline and summary ordered left to right, and the full Sports feed. Adding an Anthropic API key, which is billed separately from Claude subscriptions, unlocks the AI analysis: neutral headlines, significance scores, facts, perspectives, misleading claims and framing. See [Enabling AI analysis](#enabling-ai-analysis-optional).

```
Next.js 16 (static export) · Tailwind CSS v4 · Lucide · TypeScript (strict)
Anthropic SDK (structured outputs + Zod) · RSS + ESPN JSON · GitHub Actions + Pages
```

---

## Publish it (one-time setup)

Your site will live at **`https://<your-username>.github.io/newspulse/`**, and that link never changes.

1. **Make the repo public.** On a free GitHub account, Pages only works with public repos; with GitHub Pro you can keep it private. Go to **Settings → General → Danger Zone → Change repository visibility → Public**. Nothing secret is in the code.
2. **Turn on Pages.** Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. **Run it once.** Go to the **Actions** tab → **Update & deploy** → **Run workflow**. The first run takes about 3–6 minutes. When it finishes, the run page links to your site.

After that, the workflow runs on its own **every 3 hours**. GitHub sometimes starts scheduled runs 10–30 minutes late when it's busy.

### Updating

| You want to… | Do this |
|---|---|
| Get fresh stories right now | **Actions → Update & deploy → Run workflow** (also works in the GitHub mobile app) |
| Change the code | Push to `main`. The site rebuilds with the current stories at no API cost. |
| Change the model or effort | **Settings → Secrets and variables → Actions → Variables**: `ANTHROPIC_MODEL`, `ANTHROPIC_EFFORT` |
| Change the schedule | Edit the `cron` line in `.github/workflows/deploy.yml` and the matching `SCHEDULE_*` constants in `components/NewsPulseApp.tsx` |

**The Refresh Feed button:** a static site can't safely start a new fetch on a visitor's behalf. Instead, the button checks whether a newer update has been published. If one has, it reloads the page; if not, it shows when the next update is due.

---

## Run locally

```bash
npm install
npm run dev                 # http://localhost:3000 (sample data until you refresh)

cp .env.example .env.local  # optional: add ANTHROPIC_API_KEY
npm run refresh             # fetch + summarize → public/feed.json
npm run dev                 # now shows live stories
```

`npm run build` writes the static site to `out/`.

| Configuration | What you get |
|---|---|
| No key (free) | Stories grouped across outlets, with the bias meter, each outlet's headline and summary from left to right, and all of Sports. The score bars and analysis sections are hidden. |
| `ANTHROPIC_API_KEY` set | Adds AI synthesis: neutral headlines, TL;DRs, significance scores, facts, perspectives, misleading claims and framing. |

---

## The daily briefing

1. Every 3 hours, `npm run refresh` also writes `data/candidates.md`, a short digest of the most widely covered stories. Coverage from several countries ranks higher than repeats within one.
2. Once a day, a Claude session follows [`briefing/INSTRUCTIONS.md`](briefing/INSTRUCTIONS.md): it reads the digest, writes `data/draft.json`, and runs `node scripts/briefing.mjs build`.
3. That script adds the links from the feeds and rejects drafts with figures that aren't in the sources, sentences copied from them, loaded words, or fewer than two sources.
4. Claude pushes a `claude/briefing-*` branch. The **Publish briefing** workflow takes only `public/briefing.json` from it, checks it again, commits it to `main` and rebuilds the site.

If a day is missed, the last briefing stays up with a note and the other tabs keep updating. The checks catch some mistakes, not all: articles are based on headlines and summaries, so follow the links for anything important.

Test the checks with `node --test scripts/briefing.test.mjs`. To change regions, topics or word limits, edit `scripts/briefing.mjs` and the matching lines in the instructions.

---

## How it works

```
 GitHub Actions (every 3 h)
   │
   │  npm run refresh  →  scripts/refresh.ts
   │     RSS (AP*, Reuters*, BBC, NPR, NYT, Guardian, Al Jazeera, WSJ, CBS, The Hill, Fox, NY Post, Wash. Times,
   │          DW, France 24, Sky, CBC, SCMP, The Hindu, Straits Times, ABC Australia, Buenos Aires Times)
   │     ESPN news API + CBS Sports / Yahoo / BBC Sport RSS       (* via Google News RSS)
   │       → lib/cluster.ts     group the same event across outlets
   │       → lib/llm.ts         Claude + Zod structured outputs → typed JSON
   │       → lib/aggregator.ts  reuse earlier summaries for unchanged stories
   │       → public/feed.json   (committed, so each run is in git history)
   │
   │  npm run build    →  static pages for the home page and every story
   ▼
 GitHub Pages  https://<user>.github.io/newspulse/
```

### Enabling AI analysis (optional)

The Anthropic API is pay-as-you-go and separate from Claude.ai and Claude Code subscriptions.

1. Buy credits at <https://console.anthropic.com> (Billing) and set a monthly spend limit there.
2. Create an API key, then in GitHub go to **Settings → Secrets and variables → Actions → New repository secret**, named `ANTHROPIC_API_KEY`.
3. **Choose a cheap model first.** Under **Variables**, add `ANTHROPIC_MODEL` = `claude-haiku-5-5`. At this refresh rate, Opus costs roughly 30–40× more (on the order of $150+/month versus a few dollars).
4. Optionally, refresh less often by editing the `cron` line in `.github/workflows/deploy.yml`.

### Cost control

- A story whose set of articles hasn't changed keeps its earlier summary, so each run only pays for new stories.
- The default model is `claude-opus-5-5` at `medium` effort for news and `low` effort for sports.
- Server-side refusal fallback is turned on for models that support it. If a request still fails, that story falls back to a keyless summary instead of breaking the run, and if the whole refresh fails, the site redeploys the last good feed.
- Story volume is set by `NEWS_STORIES_PER_SECTION` (8) and `SPORTS_STORIES_PER_LEAGUE` (4).
- GitHub Actions and Pages are free for public repos.

### Customizing sources and bias ratings

Edit `lib/sources.ts`. Each news feed has an outlet-level `bias` (`left`, `lean-left`, `center`, `lean-right`, `right`) taken from AllSides Media Bias Ratings, with Ad Fontes as a cross-check. Outlets the US left/right scale doesn't cover are `unrated`. These ratings describe each outlet's usual slant, not any one article. To refresh the team list (`lib/teams.ts`), re-query ESPN's `/apis/site/v2/sports/{sport}/{league}/teams` endpoints.

---

## Project structure

```
app/
  page.tsx                  home (tabs: Briefing / World / US / Sports)
  story/[id]/page.tsx       one static page per story
components/
  NewsPulseApp.tsx          shell: header, tabs, refresh check, modal
  briefing/                 BriefingView
  news/                     NewsCard, Meters (significance, bias, tags), NewsFullSummary
  sports/                   SportsFeed, SportsFilterBar, SportsCard, SportsFullSummary, usePrefs
lib/
  aggregator.ts             pipeline orchestration
  llm.ts                    Anthropic structured-output synthesis
  schema.ts                 Zod schemas (LLM contract) → types.ts
  store.ts                  read/write public/feed.json (sample data before the first run)
  cluster.ts  rss.ts  espn.ts  heuristic.ts  sources.ts  teams.ts  seed.ts  util.ts  hash.ts
scripts/refresh.ts          the refresh job
scripts/briefing.mjs        assembles and checks the daily briefing
briefing/INSTRUCTIONS.md    what the daily Claude run does
.github/workflows/deploy.yml  schedule → refresh → build → deploy to Pages
```

## Caveats

- Publishers change RSS URLs from time to time. A failed feed shows up in the workflow log as `[aggregator] feed failed: <id>`, and the run carries on with the rest. Fix or replace that entry in `lib/sources.ts`.
- RSS gives headlines and short leads, not full articles. The model is told to rely only on that text and not to invent details, but always check the linked originals.
- In a public repo, GitHub pauses scheduled workflows after 60 days with no activity. The workflow commits each new feed, which keeps the repo active.
