import fs from "fs";
import path from "path";
import { GAME_SHEETS, buildGameSheet } from "../gameSheets";
import { buildCombinedSheet, escapeHtml } from "../printSheets";

const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), "utf8"));
const year3 = read("year3/words.json").filter((e) => e.contentType === "word");
const week = year3.filter((e) => e.weekOfYear === 12);
const opts = {
  title: "Week 12",
  topic: "A rule",
  meta: "Autumn term",
  words: week,
  pool: year3.filter((e) => e.weekOfYear <= 12),
  morphology: read("morphology.json"),
  known: new Set(Object.keys(read("vocab.json").words)),
};
const textOf = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");

describe("game sheets", () => {
  test.each(GAME_SHEETS.map((g) => [g.id]))("%s makes a sheet, with answers where there is a key", (id) => {
    const html = buildGameSheet(id, opts);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("Week 12");
    expect(html).not.toContain("not enough suitable words");
    const pages = html.split('class="sheet-page"').length - 1;
    expect(pages).toBe(id === "memory" ? 1 : 2);
  });

  test("the answers page gives the words the sheet is about", () => {
    const html = buildGameSheet("scramble", opts);
    const [sheet, answers] = html.split('class="sheet-page"').slice(1);
    const letters = [...sheet.matchAll(/<div class="g-letters">(.*?)<\/div>/g)].map((m) => [...m[1].matchAll(/<b>(.)<\/b>/g)].map((x) => x[1]).sort().join(""));
    expect(letters).toHaveLength(8);
    const answerWords = [...answers.matchAll(/<li><b>(\w+)<\/b>/g)].map((m) => m[1]);
    expect(answerWords.map((w) => [...w].sort().join(""))).toEqual(letters);
  });

  test("missing-letters boxes hide the letters the answers page gives", () => {
    const html = buildGameSheet("missing", opts);
    expect(html).toContain('class="gap"');
    expect(textOf(html.split('class="sheet-page"')[2])).toMatch(/[a-z]{4,}/);
  });

  test("a game with too little to work from says so instead of printing an empty sheet", () => {
    const html = buildGameSheet("builder", { ...opts, words: [{ word: "zzz", definition: "x" }], pool: [] });
    expect(html).toContain("not enough suitable words");
  });

  test("the sheets join the print menu's combined documents", () => {
    const html = buildCombinedSheet("Week 12", ["words", "game-spot", "game-hangman"], opts);
    expect(html.split('class="sheet-page"').length - 1).toBeGreaterThanOrEqual(5);
    expect(html).toContain("Spot the mistake");
    expect(html).toContain("Star hangman");
  });

  test("everything printed is lower case apart from capitals in the words themselves", () => {
    const html = buildGameSheet("hangman", opts);
    expect(html).toContain("a b c d e f g h i j k l m n o p q r s t u v w x y z");
  });

  test("the matching sheet pairs every word with its own meaning on the answers page", () => {
    const html = buildGameSheet("match", opts);
    const [sheet, answers] = html.split('class="sheet-page"').slice(1);
    expect(sheet.match(/<p class="w">/g)).toHaveLength(8);
    expect(sheet.match(/<p class="m">/g)).toHaveLength(8);
    const pairs = [...answers.matchAll(/<li><b>(.*?)<\/b>: (.*?)<\/li>/g)];
    expect(pairs).toHaveLength(8);
    for (const [, word, meaning] of pairs) {
      expect(sheet).toContain(`<span>${meaning}</span>`);
      expect(escapeHtml(week.find((w) => escapeHtml(w.word) === word).definition)).toContain(meaning);
    }
  });
});
