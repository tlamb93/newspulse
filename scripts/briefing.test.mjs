import assert from "node:assert/strict";
import { test } from "node:test";
import { assemble, checkBriefing } from "./briefing.mjs";

const source = (name, n) => ({ name, country: "UK", url: `https://example.com/${name}/${n}`, title: `Council approves plan ${n}`, bias: "center", lead: "The council voted 12 to 3 on Monday to approve a new plan for the harbour after many months of public debate in the town." });
const candidates = { generatedAt: "", stories: Array.from({ length: 5 }, (_, i) => ({ id: `s${i}`, sources: [source("France 24", i), source("BBC", i), source("Odd", i)] })) };
const story = (i, extra = {}) => ({ id: `s${i}`, dropSources: [2], headline: "Council backs harbour plan", dek: "Members voted in favour.", article: `France 24 reported a 12 to 3 vote. ${"Plain words here. ".repeat(18)}`, disputed: [], coverage: "Little difference.", region: "Europe", topic: "Politics", ...extra });
const run = (extra) => assemble({ stories: [0, 1, 2, 3, 4].map((i) => story(i, i === 0 ? extra : {})) }, candidates);

test("a good draft passes, with links taken from the candidates", () => {
  const { briefing, errors } = run({});
  assert.deepEqual(errors, []);
  assert.equal(briefing.stories[0].sources.length, 2);
  assert.equal(briefing.stories[0].sources[0].url, "https://example.com/France 24/0");
});

for (const [name, extra, expected] of [
  ["invented figures", { dek: "It will cost 900 pounds." }, /figures not in the sources: 900/],
  ["copied text", { dek: "The council voted 12 to 3 on Monday to approve a new plan for the harbour." }, /copied/],
  ["loaded words", { headline: "Council slams critics" }, /loaded word/],
  ["single-source stories", { dropSources: [1, 2] }, /at least 2 sources/],
  ["unknown ids", { id: "nope" }, /not in data/],
  ["unknown regions", { region: "Mars" }, /region must be/],
  ["very short articles", { article: "Too short." }, /article is 2 words/],
]) test(`rejects ${name}`, () => assert.match(run(extra).errors.join("\n"), expected));

test("allows loaded words inside quotes", () => assert.deepEqual(run({ dek: 'One member called it "outrageous".' }).errors, []));
test("reports junk instead of crashing", () => assert.ok(checkBriefing({ stories: [null, {}] }).length));
