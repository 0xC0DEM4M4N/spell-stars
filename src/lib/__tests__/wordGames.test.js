import fs from "fs";
import path from "path";
import {
  buildBuilderQuestions, buildGapQuestions, buildHangmanRounds, buildMemoryDeck, buildMissingRounds, buildOddQuestions, buildScrambleRounds,
  buildSpotQuestions, maskWord, misspellings, shuffle, splitSentence,
} from "../wordGames";

const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), "utf8"));
const year3 = read("year3/words.json").filter((e) => e.contentType === "word");
const morphology = read("morphology.json");
const known = new Set(Object.keys(read("vocab.json").words));

// A repeatable stand-in for Math.random.
const seeded = (seed = 7) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

const entry = (word, extra = {}) => ({ word, exampleSentence: `We saw the ${word} today.`, definition: `meaning of ${word}`, ...extra });

describe("misspellings", () => {
  test("never returns the word itself or a real word", () => {
    const slips = misspellings("because", new Set(["becaus"]));
    expect(slips.length).toBeGreaterThan(3);
    expect(slips).not.toContain("because");
    expect(slips).not.toContain("becaus");
  });

  test("includes the slips a child really makes", () => {
    expect(misspellings("friend", known)).toContain("freind");
    expect(misspellings("necessary", known)).toContain("neccessary");
    expect(misspellings("tomorrow", known)).toContain("tomorow");
  });
});

describe("spot the mistake", () => {
  test("misspells exactly the word, leaving the rest of the sentence alone", () => {
    const qs = buildSpotQuestions([entry("garden", { exampleSentence: "The garden is full of flowers." })], { known, rng: seeded() });
    expect(qs).toHaveLength(1);
    const q = qs[0];
    expect(q.tokens.map((t) => t.text).filter((_, i) => i !== q.wrongIndex).join(" ")).toBe("The is full of flowers.");
    expect(q.tokens[q.wrongIndex].text).not.toBe("garden");
    expect(q.answer).toBe("garden");
  });

  test("keeps capitals and punctuation, and skips a word that appears twice", () => {
    const q = buildSpotQuestions([entry("Friends", { exampleSentence: "Friends help, don't they?" })], { known, rng: seeded() })[0];
    expect(q.tokens[0].text[0]).toBe("F");
    expect(q.tokens[0].text).not.toBe("Friends,");
    expect(buildSpotQuestions([entry("help", { exampleSentence: "Help me help you." })], { known })).toHaveLength(0);
  });

  test("works on real year 3 words", () => {
    const qs = buildSpotQuestions(year3, { count: 8, known, rng: seeded(3) });
    expect(qs).toHaveLength(8);
    qs.forEach((q) => expect(known.has(q.tokens[q.wrongIndex].core.toLowerCase())).toBe(true));
    qs.forEach((q) => expect(q.tokens[q.wrongIndex].text.replace(/[^\p{L}]/gu, "").toLowerCase()).not.toBe(q.answer.toLowerCase()));
  });
});

describe("fill the gap", () => {
  test("offers the word and two misspellings, with the sentence around the blank", () => {
    const q = buildGapQuestions([entry("garden", { exampleSentence: "Look at the garden, it is big." })], { known, rng: seeded() })[0];
    expect(q.options).toHaveLength(3);
    expect(new Set(q.options).size).toBe(3);
    expect(q.options).toContain("garden");
    expect(q.before).toBe("Look at the ");
    expect(q.after).toBe(", it is big.");
  });

  test("a word at the start is capitalised in every choice", () => {
    const q = buildGapQuestions([entry("Garden", { exampleSentence: "Garden gnomes are small." })], { known, rng: seeded() })[0];
    q.options.forEach((o) => expect(o[0]).toBe(o[0].toUpperCase()));
    expect(q.before).toBe("");
  });
});

describe("scramble, hangman and memory", () => {
  test("scramble uses the same letters in a different order", () => {
    buildScrambleRounds(year3, { count: 8, rng: seeded() }).forEach((r) => {
      expect(r.letters.map((l) => l.ch).sort().join("")).toBe([...r.answer].sort().join(""));
      expect(r.letters.map((l) => l.ch).join("")).not.toBe(r.answer);
    });
  });

  test("hangman and scramble skip words with spaces, hyphens, apostrophes or too few letters", () => {
    const odd = [entry("can't"), entry("ice cream"), entry("a"), entry("well-known"), entry("garden")];
    expect(buildHangmanRounds(odd).map((r) => r.answer)).toEqual(["garden"]);
    expect(buildScrambleRounds(odd).map((r) => r.answer)).toEqual(["garden"]);
  });

  test("missing letters leaves gaps, never the first letter, more for longer words", () => {
    const rounds = buildMissingRounds([entry("frog"), entry("garden"), entry("elephant"), entry("can't")], { rng: seeded() });
    expect(rounds).toHaveLength(3);
    for (const r of rounds) {
      expect(r.blanks).not.toContain(0);
      expect(r.blanks).toEqual([...r.blanks].sort((a, b) => a - b));
      expect(r.blanks.length).toBe(r.answer.length <= 5 ? 1 : r.answer.length <= 8 ? 2 : 3);
    }
  });

  test("hangman hides letters until guessed", () => {
    expect(maskWord("garden", new Set(["g", "n"]))).toEqual(["g", null, null, null, null, "n"]);
  });

  test("memory deck pairs every word with its meaning", () => {
    const deck = buildMemoryDeck(year3, { pairs: 6, rng: seeded() });
    expect(deck).toHaveLength(12);
    for (let p = 0; p < 6; p++) {
      const pair = deck.filter((c) => c.pair === p);
      expect(pair.map((c) => c.kind).sort()).toEqual(["meaning", "word"]);
    }
    expect(buildMemoryDeck([entry("garden", { definition: "" })])).toHaveLength(0);
  });
});

describe("odd one out", () => {
  const year1 = read("year1/words.json").filter((e) => e.contentType === "word");
  const week = year1.filter((e) => e.weekOfYear === 10);

  test("three words share a rule and one follows another", () => {
    const qs = buildOddQuestions(week, year1.filter((e) => e.weekOfYear <= 10), { count: 8, rng: seeded() });
    expect(qs.length).toBeGreaterThan(0);
    qs.forEach((q) => {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((w) => w.toLowerCase())).size).toBe(4);
      expect(q.entries.every((e) => e.focus === q.rule)).toBe(true);
      expect(q.odd.focus).toBe(q.oddRule);
      expect(q.oddRule).not.toBe(q.rule);
      expect(q.options.filter((w) => w === q.answer)).toHaveLength(1);
    });
  });

  test("practises this week's rule first, and ignores words with no pattern", () => {
    const qs = buildOddQuestions(week, year1.filter((e) => e.weekOfYear <= 10), { count: 1, rng: seeded() });
    expect(week.map((e) => e.focus)).toContain(qs[0].rule);
    const statutory = year3.filter((e) => e.category === "statutory-word-list");
    expect(buildOddQuestions(statutory, [], { rng: seeded() })).toEqual([]);
  });
});

describe("word builder", () => {
  test("splits from the word-parts data, this week's words first", () => {
    const mine = [entry("happiness"), entry("garden")];
    const pool = [entry("unhappy"), entry("sadly"), entry("happiness")];
    const qs = buildBuilderQuestions(mine, pool, morphology, { count: 3, rng: seeded() });
    expect(qs.map((q) => q.answer)).toEqual(["happiness", expect.any(String), expect.any(String)]);
    expect(qs[0]).toMatchObject({ parts: ["happy", "ness"], rule: "change the y to i" });
    expect(new Set(qs.map((q) => q.answer)).size).toBe(3);
  });

  test("every piece joins back into its word, apart from the spelling change", () => {
    Object.entries(morphology).forEach(([word, { p, r }]) => {
      expect(p.length).toBeGreaterThanOrEqual(2);
      if (!r) expect(p.join("")).toBe(word);
      else expect(p.join("").length).toBeGreaterThan(word.length - 3);
    });
  });
});

test("shuffle keeps every item, and the sentence splitter keeps punctuation", () => {
  expect(shuffle([1, 2, 3, 4, 5], seeded()).sort()).toEqual([1, 2, 3, 4, 5]);
  expect(splitSentence('"Stop," she said.')).toEqual([
    { lead: '"', core: "Stop", trail: ',"' },
    { lead: "", core: "she", trail: "" },
    { lead: "", core: "said", trail: "." },
  ]);
});
