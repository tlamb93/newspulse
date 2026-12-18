/**
 * Illustrative sample data so the UI can be reviewed before any API keys
 * are configured. These are fictional composite stories, shown with a
 * "Sample data" banner, and are replaced by the first successful refresh.
 */
import type { BiasLeaning, Feed, NewsStory, SourceRef, SportsStory } from "./types";
import { biasDistribution } from "./util";

// Anchor sample timestamps to server start so the demo always looks current.
const T0 = new Date().toISOString();
const hoursAgo = (h: number) => new Date(Date.now() - h * 3.6e6).toISOString();

const OUTLETS: Record<string, { url: string; bias: BiasLeaning }> = {
  "AP News": { url: "https://apnews.com/", bias: "lean-left" },
  Reuters: { url: "https://www.reuters.com/", bias: "center" },
  "BBC News": { url: "https://www.bbc.com/news", bias: "center" },
  NPR: { url: "https://www.npr.org/", bias: "lean-left" },
  "New York Times": { url: "https://www.nytimes.com/", bias: "lean-left" },
  "The Guardian": { url: "https://www.theguardian.com/", bias: "left" },
  "Fox News": { url: "https://www.foxnews.com/", bias: "right" },
  "New York Post": { url: "https://nypost.com/", bias: "lean-right" },
  "Wall Street Journal": { url: "https://www.wsj.com/", bias: "center" },
  "The Hill": { url: "https://thehill.com/", bias: "center" },
  "Washington Times": { url: "https://www.washingtontimes.com/", bias: "right" },
};

function src(names: string[], title: string, h: number): SourceRef[] {
  return names.map((n, i) => ({ name: n, url: OUTLETS[n].url, title, bias: OUTLETS[n].bias, publishedAt: hoursAgo(h + i * 0.5) }));
}

type NewsSeed = Omit<NewsStory, "kind" | "clusterKey" | "updatedAt" | "biasDistribution">;
const news = (s: NewsSeed): NewsStory => ({
  ...s,
  kind: "news",
  ai: true,
  clusterKey: s.id,
  updatedAt: T0,
  biasDistribution: biasDistribution(s.sources.map((x) => x.bias)),
});

const WORLD: NewsStory[] = [
  news({
    id: "seed-world-1", section: "world", publishedAt: hoursAgo(2),
    headline: "Negotiators reach draft agreement on global shipping emissions levy",
    tldr: "Delegates at a UN maritime summit agreed on draft text for the first worldwide carbon levy on cargo shipping, set to start in 2028. The measure still needs formal ratification, but it would put a price on roughly 3% of global emissions and raise freight costs modestly.",
    executiveSummary: "After two weeks of talks, member states of the UN's maritime agency approved draft language for a per-tonne levy on greenhouse gas emissions from large cargo vessels, beginning in 2028 and rising through 2035.\n\nRevenue would go to a fund for cleaner fuels and to climate adaptation in developing nations. Several major exporters abstained, and the text must be formally adopted at a session next spring before it takes effect.",
    significance: { global: 7, globalRationale: "First binding carbon price on an entire global industry, covering about 3% of emissions.", us: 5, usRationale: "Would modestly raise import shipping costs and affect US-flagged and US-bound vessels." },
    facts: ["Draft text sets a levy on emissions from ships above 5,000 gross tonnes.", "The levy would begin in 2028, subject to formal adoption next spring.", "Revenue is earmarked for a clean-fuel and adaptation fund.", "Several large exporting nations abstained from the vote."],
    perspectives: {
      left: ["A global price is the only way to decarbonize an industry no single country can regulate.", "Funding for vulnerable nations addresses historic inequities in who bears climate costs."],
      right: ["The levy acts as a global tax set by an unelected body, with weak accountability for how funds are spent.", "Higher freight costs will be passed to consumers and may hurt export-dependent economies."],
    },
    misleadingClaims: [
      { claim: "The levy will double the price of imported goods.", side: "right", why: "Agency modelling puts the impact on retail prices well under 1% for most goods." },
      { claim: "The deal makes shipping carbon-neutral by 2030.", side: "left", why: "The text targets reductions over time; net-zero is an aspirational 2050 goal." },
    ],
    framing: {
      left: ["Frames it as an overdue climate breakthrough.", "Emphasizes funding for developing countries."],
      right: ["Emphasizes costs to consumers and sovereignty concerns.", "Highlights abstentions as a sign of weak consensus."],
    },
    sources: [...src(["Reuters", "BBC News", "The Guardian"], "Draft deal on shipping carbon levy", 2), ...src(["Fox News", "Wall Street Journal"], "UN agency backs new shipping tax", 3)],
  }),
  news({
    id: "seed-world-2", section: "world", publishedAt: hoursAgo(4),
    headline: "Central bank of Japan raises rates to highest level in three decades",
    tldr: "Japan's central bank lifted its benchmark rate by a quarter point, citing sustained wage growth and inflation above target. The yen strengthened sharply, a move that ripples through global bond markets and carry trades.",
    executiveSummary: "The Bank of Japan raised its policy rate by 25 basis points, the highest since the mid-1990s, and signaled further gradual increases if wage gains persist.\n\nThe yen rose more than 1% against the dollar. Analysts said the move could pull Japanese capital home from overseas bond markets, nudging global yields higher.",
    significance: { global: 6, globalRationale: "Japan is a top foreign holder of global bonds; tighter policy can lift yields worldwide.", us: 5, usRationale: "Could raise US Treasury yields and borrowing costs at the margin." },
    facts: ["The policy rate rose by 0.25 percentage points.", "The yen strengthened more than 1% versus the dollar after the decision.", "The bank cited wage growth and above-target inflation."],
    perspectives: {
      left: ["Normalizing rates protects household purchasing power after years of rising prices.", "Higher rates curb asset bubbles that favor wealthy investors."],
      right: ["Ending ultra-loose policy restores market discipline and a healthier currency.", "Tightening too fast risks choking a fragile recovery and burdening a heavily indebted government."],
    },
    misleadingClaims: [{ claim: "The hike will crash US stock markets.", side: "other", why: "Markets moved modestly; no reputable forecaster predicted a crash from a quarter-point move." }],
    framing: {
      left: ["Focuses on wages and household costs."],
      right: ["Focuses on fiscal debt risks and market discipline."],
    },
    sources: [...src(["Reuters", "Wall Street Journal", "New York Times"], "Japan raises rates", 4), ...src(["New York Post"], "Yen surges after rate hike", 5)],
  }),
  news({
    id: "seed-world-3", section: "world", publishedAt: hoursAgo(6),
    headline: "Ceasefire talks resume as aid convoys reach besieged northern city",
    tldr: "Mediators restarted indirect talks between the warring parties as the first aid convoys in six weeks reached a besieged northern city. Both sides accuse the other of violations, and the UN says needs remain far above what has arrived.",
    executiveSummary: "Regional mediators confirmed a new round of indirect negotiations focused on a phased ceasefire and prisoner exchange. Separately, 40 UN trucks carrying food and medicine entered the city after a temporary pause in fighting.\n\nThe UN described the aid as a fraction of what is needed. Each side blamed the other for shelling near the corridor overnight.",
    significance: { global: 6, globalRationale: "A durable ceasefire would ease a regional crisis with spillover risk and large refugee flows.", us: 4, usRationale: "The US is a key mediator and aid donor, but direct domestic impact is limited." },
    facts: ["40 UN aid trucks entered the city.", "Indirect talks resumed under regional mediation.", "The UN says delivered aid falls well short of needs."],
    perspectives: {
      left: ["Humanitarian access must be unconditional and expanded immediately.", "Diplomatic pressure on all parties should prioritize civilian protection."],
      right: ["Any ceasefire must include verifiable security guarantees to prevent rearmament.", "Pressure should focus on the party that broke previous truces."],
    },
    misleadingClaims: [{ claim: "No aid has entered the city at all.", side: "other", why: "UN logistics confirmed 40 trucks crossed on Wednesday." }],
    framing: {
      left: ["Leads with civilian suffering and aid shortfalls."],
      right: ["Leads with security conditions and accountability for violations."],
    },
    sources: [...src(["AP News", "BBC News", "NPR", "Fox News"], "Ceasefire talks resume", 6)],
  }),
];

const US: NewsStory[] = [
  news({
    id: "seed-us-1", section: "us", publishedAt: hoursAgo(1),
    headline: "Senate passes stopgap bill funding government through February",
    tldr: "The Senate approved a short-term spending bill that keeps federal agencies open until mid-February, averting a shutdown set for Friday night. The House is expected to vote Thursday; the bill omits disputed border and disaster-aid provisions.",
    executiveSummary: "The Senate voted 71–27 for a continuing resolution that funds the government at current levels through February 14. The bill excludes a contested border-security package and a separate disaster-relief request, which leaders said will be negotiated alongside full-year appropriations.\n\nThe House is expected to take it up before the Friday midnight deadline.",
    significance: { global: 2, globalRationale: "Limited international effect beyond avoiding US market jitters.", us: 6, usRationale: "Avoids furloughs for hundreds of thousands of federal workers and service disruptions." },
    facts: ["The Senate vote was 71–27.", "Funding runs through February 14.", "Border and disaster-aid provisions were left out."],
    perspectives: {
      left: ["Stopgaps avoid harm to federal workers but leave disaster victims waiting.", "Excluding aid shows misplaced priorities."],
      right: ["Short-term bills prevent rushed omnibus spending and preserve leverage on border policy.", "Delaying extra spending is fiscally responsible."],
    },
    misleadingClaims: [{ claim: "The bill cuts Social Security payments.", side: "other", why: "Social Security is mandatory spending and is not affected by appropriations bills." }],
    framing: {
      left: ["Highlights disaster-aid delay."],
      right: ["Highlights border policy leverage and spending restraint."],
    },
    sources: [...src(["AP News", "The Hill", "Fox News", "Washington Times", "NPR"], "Senate passes stopgap", 1)],
  }),
  news({
    id: "seed-us-2", section: "us", publishedAt: hoursAgo(3),
    headline: "Federal Reserve holds rates steady, signals two cuts next year",
    tldr: "The Fed left its benchmark rate unchanged and projected two quarter-point cuts in 2027 as inflation cools toward its 2% goal. Officials flagged a softer labor market as a growing risk.",
    executiveSummary: "Policymakers voted to hold the federal funds rate range steady. The updated projections show a median of two cuts next year, one fewer than in September.\n\nThe chair said inflation has eased but remains above target, while hiring has slowed.",
    significance: { global: 5, globalRationale: "US rates set the tone for global borrowing costs and currencies.", us: 6, usRationale: "Shapes mortgage, auto loan and credit card rates nationwide." },
    facts: ["Rates were held unchanged.", "Median projection shows two cuts in 2027.", "Officials cited a slowing labor market."],
    perspectives: {
      left: ["The Fed should cut sooner to protect jobs as hiring slows."],
      right: ["Holding firm guards against a resurgence of inflation driven by deficit spending."],
    },
    misleadingClaims: [],
    framing: { left: ["Emphasizes labor-market risks."], right: ["Emphasizes inflation and fiscal discipline."] },
    sources: [...src(["Reuters", "Wall Street Journal", "New York Times", "New York Post"], "Fed holds rates", 3)],
  }),
];

type SportsSeed = Omit<SportsStory, "kind" | "section" | "clusterKey" | "updatedAt">;
const sport = (s: SportsSeed): SportsStory => ({ ...s, kind: "sports", section: "sports", ai: true, clusterKey: s.id, updatedAt: T0 });
const ESPN = (h: number, t: string) => ({ name: "ESPN", url: "https://www.espn.com/", title: t, publishedAt: hoursAgo(h) });
const CBS = (h: number, t: string) => ({ name: "CBS Sports", url: "https://www.cbssports.com/", title: t, publishedAt: hoursAgo(h) });

const SPORTS: SportsStory[] = [
  sport({
    id: "seed-sports-1", league: "NFL", teamIds: ["NFL-25", "NFL-24"], publishedAt: hoursAgo(2),
    headline: "49ers beat Chargers 31-21 to improve to 13-1",
    tldr: "Brock Purdy threw three touchdown passes as San Francisco won on Thursday night to keep the NFC's top seed. The Chargers fell to 8-6 and out of the current playoff picture.",
    summary: "Purdy finished 24 of 31 for 288 yards and three scores, reaching a career-high 32 touchdowns for the season. San Francisco's defense forced two second-half turnovers.\n\nLos Angeles lost wide receiver depth to a hamstring injury in the third quarter.",
    keyDetails: [
      { category: "score", text: "49ers 31, Chargers 21" },
      { category: "stat", text: "Purdy: 24/31, 288 yds, 3 TD (season-high 32 TD)" },
      { category: "injury", text: "Chargers WR left in Q3 with a hamstring injury (questionable to return)" },
      { category: "context", text: "SF holds the NFC's No. 1 seed with three games left" },
    ],
    sources: [ESPN(2, "Purdy throws 3 TDs as 49ers top Chargers"), CBS(2.5, "49ers vs. Chargers takeaways")],
  }),
  sport({
    id: "seed-sports-2", league: "NBA", teamIds: ["NBA-2"], publishedAt: hoursAgo(5),
    headline: "Celtics guard out 2-3 weeks with ankle sprain",
    tldr: "Boston will be without a starting guard for two to three weeks after an MRI confirmed a moderate ankle sprain. The team is 20-7 and second in the East.",
    summary: "The injury occurred in the fourth quarter of Wednesday's win. Boston expects to lean on its bench rotation and has an open roster spot it could fill on a short-term deal.",
    keyDetails: [
      { category: "injury", text: "Moderate ankle sprain; re-evaluation in two weeks" },
      { category: "roster", text: "Open roster spot available for a short-term signing" },
      { category: "context", text: "Boston is 20-7, second in the Eastern Conference" },
    ],
    sources: [ESPN(5, "Celtics guard sidelined by ankle sprain")],
  }),
  sport({
    id: "seed-sports-3", league: "MLB", teamIds: ["MLB-10"], publishedAt: hoursAgo(8),
    headline: "Yankees agree to five-year deal with free-agent starting pitcher",
    tldr: "New York added a front-line starter on a five-year contract worth a reported $160 million, pending a physical. The signing fills the team's biggest offseason need.",
    summary: "The right-hander posted a 3.12 ERA across 31 starts last season with 205 strikeouts. The deal includes an opt-out after year three, according to multiple reports.",
    keyDetails: [
      { category: "roster", text: "5 years, reported $160M, opt-out after year 3" },
      { category: "stat", text: "Last season: 3.12 ERA, 205 K in 31 starts" },
    ],
    sources: [ESPN(8, "Yankees land ace in free agency"), CBS(9, "Grading the Yankees' big pitching signing")],
  }),
  sport({
    id: "seed-sports-4", league: "EPL", teamIds: ["EPL-364"], publishedAt: hoursAgo(10),
    headline: "Liverpool move top of the Premier League with 2-0 win",
    tldr: "Liverpool went top of the table on goal difference after a 2-0 home win. Both goals came in the second half.",
    summary: "Liverpool controlled possession (64%) and outshot their opponents 17-6. The win moves them level on points with second place with a superior goal difference.",
    keyDetails: [
      { category: "score", text: "Liverpool 2, opponent 0" },
      { category: "stat", text: "Shots 17-6; possession 64%" },
    ],
    sources: [ESPN(10, "Liverpool go top")],
  }),
  sport({
    id: "seed-sports-5", league: "NHL", teamIds: ["NHL-6"], publishedAt: hoursAgo(12),
    headline: "Oilers extend win streak to eight games",
    tldr: "Edmonton won its eighth straight game, 4-2, with two goals from its captain. The Oilers have climbed into first place in the Pacific Division.",
    summary: "Edmonton scored twice on the power play and killed all four penalties. Its goaltender stopped 31 of 33 shots.",
    keyDetails: [
      { category: "score", text: "Oilers 4, opponent 2" },
      { category: "stat", text: "2-for-4 on the power play; 31 saves" },
    ],
    sources: [ESPN(12, "Oilers win eighth straight")],
  }),
  sport({
    id: "seed-sports-6", league: "CBB", teamIds: [], publishedAt: hoursAgo(14),
    headline: "Top-ranked team survives overtime scare in non-conference play",
    tldr: "The nation's No. 1 team needed overtime to beat an unranked opponent 81-78. The win keeps them unbeaten at 11-0.",
    summary: "A late three-pointer forced overtime before the favorites pulled away at the free-throw line.",
    keyDetails: [{ category: "score", text: "81-78 (OT)" }, { category: "context", text: "Remains unbeaten at 11-0" }],
    sources: [CBS(14, "No. 1 escapes in OT")],
  }),
];

export const SEED_FEED: Feed = { generatedAt: T0, mode: "seed", world: WORLD, us: US, sports: SPORTS };
