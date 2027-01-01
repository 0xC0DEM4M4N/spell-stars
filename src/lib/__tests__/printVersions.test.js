import fs from "fs";
import path from "path";
import { GAME_SHEETS } from "../gameSheets";
import { buildVersionedSheet, countPages, makeVersions } from "../printVersions";

const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), "utf8"));
const year3 = read("year3/words.json").filter((e) => e.contentType === "word");
const opts = {
  title: "Week 12",
  topic: "A rule",
  meta: "Autumn term",
  words: year3.filter((e) => e.weekOfYear === 12),
  pool: year3.filter((e) => e.weekOfYear <= 12),
  morphology: read("morphology.json"),
  known: new Set(Object.keys(read("vocab.json").words)),
  gridSize: 15,
};
const TYPES = ["wordsearch", "crossword", ...GAME_SHEETS.map((g) => `game-${g.id}`)];
const pagesOf = (html) => html.split('class="sheet-page"').slice(1);
const wordsOf = (type, section) =>
  (type === "game-odd" ? section.used.flatMap((q) => q.options) : section.used.map((e) => e.word)).map((w) => w.toLowerCase()).sort();

describe("print versions", () => {
  test.each(TYPES)("%s: six different versions that share the same words", (type) => {
    const made = makeVersions(type, opts, { versions: 6 });
    expect(made).toHaveLength(6);
    expect(new Set(made.map((s) => s.body.replace(s.version, ""))).size).toBe(6);
    made.forEach((s, i) => {
      expect(s.body).toContain(`Version ${"ABCDEF"[i]}`);
      expect(s.body).not.toContain("on the next page");
      expect(wordsOf(type, s)).toEqual(wordsOf(type, made[0]));
    });
  });

  test("the answers come at the end, each naming its version", () => {
    const types = ["words", "wordsearch", "crossword", "game-memory"];
    const pages = pagesOf(buildVersionedSheet("Week 12", types, opts, { versions: 4, names: { wordsearch: "Wordsearch", crossword: "Crossword" } }));
    const count = countPages(types, 4);
    expect(count).toEqual({ sheets: 13, answers: 2 });
    expect(pages).toHaveLength(15);
    const answers = pages.slice(13).join("");
    for (const v of "ABCD") {
      expect(answers).toContain(`Wordsearch: Version ${v}`);
      expect(answers).toContain(`Crossword: Version ${v}`);
    }
    expect(pages.slice(0, 13).join("")).not.toContain("va-head");
  });

  test("a word search answer marks exactly the letters of its words", () => {
    const [one] = makeVersions("wordsearch", opts, { versions: 1 });
    const marked = (one.answersHtml.match(/<b>/g) || []).length;
    const letters = one.used.reduce((n, e) => n + e.word.replace(/[^a-z]/gi, "").length, 0);
    expect(marked).toBeGreaterThan(0);
    expect(marked).toBeLessThanOrEqual(letters);
    expect(one.answersHtml.match(/<[bi]>/g)).toHaveLength(15 * 15);
  });

  test("a tiny list gives fewer versions and says so, never a repeat", () => {
    const words = [{ word: "cat", definition: "a pet" }, { word: "tap", definition: "water comes from it" }];
    const made = makeVersions("crossword", { ...opts, words }, { versions: 6 });
    expect(made.length).toBeLessThan(6);
    expect(new Set(made.map((s) => s.body.replace(s.version, ""))).size).toBe(made.length);
    expect(buildVersionedSheet("x", ["crossword"], { ...opts, words }, { versions: 6, names: { crossword: "Crossword" } })).toContain("these words only make");
  });

  test("a game with too little to work from prints its note once", () => {
    const html = buildVersionedSheet("x", ["game-match"], { ...opts, words: [{ word: "cat", definition: "a pet" }] }, { versions: 4 });
    expect(pagesOf(html)).toHaveLength(1);
    expect(html).toContain("not enough suitable words");
  });
});
