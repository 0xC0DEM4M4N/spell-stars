import fs from "fs";
import path from "path";
import { meaningOf } from "../crossword";
import { buildMatchSet } from "../wordGames";

const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const YEARS = ["reception", "year1", "year2", "year3", "year4", "year5", "year6"];
const entry = (word, definition) => ({ word, definition });

describe("buildMatchSet", () => {
  test.each(YEARS)("%s: every week makes a fair set", (year) => {
    const all = JSON.parse(fs.readFileSync(path.join(DATA, year, "words.json"), "utf8")).filter((e) => e.contentType === "word");
    for (const week of new Set(all.map((e) => e.weekOfYear))) {
      const { words, meanings } = buildMatchSet(all.filter((e) => e.weekOfYear === week));
      expect(words.length).toBeGreaterThanOrEqual(3);
      expect(meanings).toHaveLength(words.length);
      expect(new Set(meanings.map((m) => m.toLowerCase())).size).toBe(words.length);
      expect(new Set(words.map((w) => w.answer)).size).toBe(words.length);
      words.forEach((w, i) => {
        expect(meanings[w.answer]).toBe(meaningOf(w.entry.definition));
        expect(w.answer).not.toBe(i);
      });
    }
  });

  test("leaves out repeated meanings, missing meanings and ones that name the word", () => {
    const { words } = buildMatchSet([
      entry("big", "large"), entry("huge", "Large"), entry("buzzing", "making a buzzing sound"), entry("blank", ""),
      entry("cat", "a small furry pet"), entry("sun", "the star that lights the day"),
    ]);
    expect(words).toHaveLength(3);
    expect(words.map((w) => w.text)).not.toContain("buzzing");
    expect(words.map((w) => w.text)).not.toContain("blank");
  });

  test("gives nothing when there are too few words", () => {
    expect(buildMatchSet([entry("cat", "a pet"), entry("sun", "a star")]).words).toEqual([]);
  });
});
