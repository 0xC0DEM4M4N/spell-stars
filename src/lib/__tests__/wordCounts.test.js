import fs from "fs";
import path from "path";

// The site shows how many different words it has. These are written by
// scripts/count_words.py, and must match the lists.
const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, "../../../public/data", file), "utf8"));

describe("word counts", () => {
  const config = read("years.config.json");
  const lists = config.years.map((y) => [y, read(`${y.slug}/words.json`)]);
  const different = (entries) => new Set(entries.filter((e) => e.word).map((e) => e.word.toLowerCase()));

  test("each year and the whole site say the right number of different words", () => {
    lists.forEach(([y, entries]) => expect([y.slug, y.differentWords]).toEqual([y.slug, different(entries).size]));
    expect(config.differentWords).toBe(different(lists.flatMap(([, entries]) => entries)).size);
  });

  test("no week repeats a word, and every sentence uses its word", () => {
    lists.forEach(([y, entries]) => {
      const weeks = new Map();
      entries.filter((e) => e.word).forEach((e) => {
        const seen = weeks.get(e.weekOfYear) || new Set();
        expect([y.slug, e.weekOfYear, e.word, seen.has(e.word)]).toEqual([y.slug, e.weekOfYear, e.word, false]);
        weeks.set(e.weekOfYear, seen.add(e.word));
        expect(e.exampleSentence.toLowerCase()).toContain(e.word.toLowerCase());
      });
    });
  });
});
