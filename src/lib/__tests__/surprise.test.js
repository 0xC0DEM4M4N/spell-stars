import { ANY_GAME, firstChoice, mixWords, pickGame, saveChoice, searchSetup, yearsLabel } from "../surprise";

const fs = require("fs");
const path = require("path");
const data = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, "../../../public", f), "utf8"));
const { years } = data("data/years.config.json");
const pool = (slug) => data(years.find((y) => y.slug === slug).wordListPath).filter((e) => e.contentType !== "letter").map((e) => ({ ...e, from: slug }));
const only = (...slugs) => years.filter((y) => slugs.includes(y.slug));

test("words come evenly from each year, never the same one twice", () => {
  const words = mixWords([pool("reception"), pool("year6")], 20);
  expect(words.filter((w) => w.from === "reception")).toHaveLength(10);
  expect(new Set(words.map((w) => w.word.toLowerCase())).size).toBe(20);
  // A word in both years is used once, and a year that runs out doesn't stop the rest.
  const a = [{ word: "Cat" }, { word: "dog" }];
  expect(mixWords([a, [{ word: "cat" }, { word: "sun" }, { word: "moon" }]]).map((w) => w.word.toLowerCase()).sort()).toEqual(["cat", "dog", "moon", "sun"]);
  expect(mixWords([[], []], 5)).toEqual([]);
});

test("a fresh go is a different mix", () => {
  const go = () => mixWords([pool("year3")], 10).map((w) => w.word).join();
  expect(new Set([go(), go(), go()]).size).toBeGreaterThan(1);
});

test("a mixed word search fits the oldest year's words, in the youngest's directions", () => {
  const both = searchSetup(only("year1", "year6"));
  expect(both).toMatchObject({ size: 12, directions: ["horizontal", "vertical"], letterCase: "lowercase", count: 10 });
  expect(mixWords([pool("year6")], Infinity, { fits: both.fits }).every((w) => w.word.replace(/[^a-z]/gi, "").length <= 12)).toBe(true);
  expect(searchSetup(only("reception"))).toMatchObject({ size: 6, count: 5 });
});

test("the same game isn't picked twice running unless it's the only one", () => {
  for (let i = 0; i < 30; i++) expect(pickGame(["a", "b"], "a")).toBe("b");
  expect(pickGame(["a"], "a")).toBe("a");
  expect(pickGame([], "a")).toBeNull();
});

test("the years read naturally", () => {
  const label = (...slugs) => yearsLabel(only(...slugs), years);
  expect(label("year3")).toBe("Year 3");
  expect(label("reception", "year1")).toBe("Reception and Year 1");
  expect(label("year1", "year2", "year5")).toBe("Years 1, 2 and 5");
  expect(label("reception", "year2", "year5")).toBe("Reception, Year 2 and Year 5");
  expect(yearsLabel(years, years)).toBe("Every year");
});

test("starts from the link, then last time, and ignores nonsense", () => {
  const store = {};
  const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) };
  const first = (q) => firstChoice({ params: new URLSearchParams(q), storage, slugs: years.map((y) => y.slug), games: ["spot", "crossword"] });
  expect(first("")).toEqual({ years: ["year2"], game: ANY_GAME });
  saveChoice(storage, { years: ["year5", "year4", "year99"], game: "spot" });
  expect(first("")).toEqual({ years: ["year4", "year5"], game: "spot" });
  expect(first("years=year1,banana&game=crossword")).toEqual({ years: ["year1"], game: "crossword" });
  expect(first("game=any").game).toBe(ANY_GAME); // not last time's
  store["spellstars.play"] = "{broken";
  expect(first("game=chess")).toEqual({ years: ["year2"], game: ANY_GAME });
});
