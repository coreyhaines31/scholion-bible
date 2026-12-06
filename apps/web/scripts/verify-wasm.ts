import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

type Core = {
  default: (options: { module_or_path: Uint8Array }) => Promise<unknown>;
  pack_version: () => number;
  parse_reference: (input: string) => string;
  chapter_index: (book: number, chapter: number) => number;
  plan_days: (input: string) => string;
  plan_share: (input: string) => string;
  plan_import: (input: string) => string;
  plan_catch_up: (input: string, completed: string, today: string) => string;
  SearchEngine: new (input: string) => {
    search: (query: string, options: string) => string;
    free: () => void;
  };
};
const moduleUrl = new URL("../public/wasm/bible_wasm.js", import.meta.url);
const core = (await import(moduleUrl.href)) as Core;
await core.default({
  module_or_path: await readFile(
    new URL("../public/wasm/bible_wasm_bg.wasm", import.meta.url),
  ),
});
assert.equal(core.pack_version(), 1);
assert.equal(JSON.parse(core.parse_reference("jn3:16")).book, 43);
assert.equal(JSON.parse(core.parse_reference("revalation21")).book, 66);
const engine = new core.SearchEngine(
  await readFile(
    new URL("../../../data/packs/search/bsb.json", import.meta.url),
    "utf8",
  ),
);
assert.equal(JSON.parse(engine.search("G3056", "{}")).total, 318);
assert.equal(JSON.parse(engine.search("lemma:λόγος", "{}")).total, 317);
assert.equal(JSON.parse(engine.search('"in the beginning"', "{}")).total, 5);
engine.free();
const start = core.chapter_index(43, 1);
const spec = {
  version: 1,
  name: "John · λόγος",
  ranges: [{ start, end: start + 6 }],
  chaptersPerDay: 1,
  daysPerWeek: 5,
  startDate: "2026-12-05",
};
const days = JSON.parse(core.plan_days(JSON.stringify(spec)));
assert.equal(days.length, 7);
assert.equal(days[0].date, "2026-12-07");
const encoded = core.plan_share(JSON.stringify(spec));
assert.equal(JSON.parse(core.plan_import(encoded)).name, spec.name);
assert.equal(
  JSON.parse(core.plan_catch_up(JSON.stringify(spec), "[0,1]", "2026-12-21"))[2]
    .date,
  "2026-12-21",
);
assert.throws(() => core.parse_reference("John1:999"));
console.log(
  `WASM integration passed in Node V8: references, full-corpus search, source lemmas, plan schedules, sharing and catch-up. Module: ${fileURLToPath(moduleUrl)}`,
);
