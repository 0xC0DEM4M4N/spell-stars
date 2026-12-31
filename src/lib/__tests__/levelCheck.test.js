import fs from "fs";
import path from "path";
import { MAX_STEPS, answer, buildSteps, clearLevels, currentQuestion, gapFor, hideWord, loadLevels, resultOf, ruleName, saveLevel, startCheck } from "../levelCheck";

const read = (file) => JSON.parse(fs.readFileSync(path.join(__dirname, "../../../public/data", file), "utf8"));
const config = read("years.config.json");
const steps = buildSteps(config.years.map((y) => ({ slug: y.slug, label: y.label, entries: read(`${y.slug}/words.json`) })));

const seeded = (n) => () => {
  n = (n * 16807) % 2147483647;
  return n / 2147483647;
};
/** A child who can spell everything below step `level`, and nothing from it up. */
const run = (year, level, seed = 1, options = {}) => {
  let state = startCheck(steps, year, { random: seeded(seed), ...options });
  let words = 0;
  while (!state.done) {
    const q = currentQuestion(state);
    state = answer(state, q.step < level ? q.entry.word : "zzz");
    words += 1;
    if (words > 40) throw new Error("never ends");
  }
  return { state, words, result: resultOf(state) };
};

describe("find your level", () => {
  test("there are three steps for every year, each with rules to ask about", () => {
    expect(steps).toHaveLength(21);
    steps.forEach((s) => expect(s.rules.length).toBeGreaterThanOrEqual(2));
  });

  test("finds the right step for a child near their year, whatever words come up", () => {
    config.years.forEach((y) => {
      const first = steps.findIndex((s) => s.slug === y.slug);
      for (let level = Math.max(0, first - 4); level <= Math.min(20, first + 5); level++) {
        for (let seed = 1; seed <= 8; seed++) {
          const { result, words } = run(y.slug, level, seed * 97);
          expect([y.slug, level, result.start.slug]).toEqual([y.slug, level, steps[level].slug]);
          expect(steps[level].rules.map((r) => r.week).concat(1)).toContain(result.start.week);
          expect(words).toBeLessThanOrEqual(MAX_STEPS * 4 + 1);
        }
      }
    });
  });

  test("ends on an easier word, and doesn't count it", () => {
    const { state, words, result } = run("year4", 11);
    expect(result.answers).toHaveLength(words - 1);
    expect(state.done).toBe(true);
  });

  test("handles a child who knows everything, and one who knows nothing", () => {
    expect(run("year6", 99).result.top).toBe(true);
    expect(run("year6", 99).result.work).toEqual([]);
    const beginner = run("reception", 0).result;
    expect(beginner.sounds).toBe(true);
    expect(beginner.start).toMatchObject({ slug: "reception", week: 1 });
    expect(beginner.strong).toEqual([]);
  });

  test("a rule is only called strong when both its words were right", () => {
    const { result } = run("year3", 9);
    result.strong.forEach((r) => expect(r.answers.every((a) => a.right)).toBe(true));
    result.work.forEach((r) => expect(r.answers.some((a) => !a.right)).toBe(true));
  });

  test("never asks a word twice, and uses different ones next time", () => {
    const first = run("year3", 9, 5).result.answers.map((a) => a.entry.word);
    expect(new Set(first).size).toBe(first.length);
    const again = run("year3", 9, 5, { avoid: first }).result.answers.map((a) => a.entry.word);
    expect(again.filter((w) => first.includes(w)).length).toBeLessThanOrEqual(2);
  });

  test("Reception words have a gap to fill, with the right answer among the choices", () => {
    steps.filter((s) => s.slug === "reception").forEach((s, step) =>
      s.rules.forEach((rule) =>
        rule.words.forEach((entry) => {
          const gap = gapFor({ entry, rule, step }, seeded(3));
          expect([entry.word, gap && gap.before + gap.missing + gap.after]).toEqual([entry.word, entry.word]);
          expect(new Set(gap.choices).size).toBe(4);
          expect(gap.choices).toContain(gap.missing);
        }),
      ),
    );
  });

  test("the sentence always hides the word", () => {
    steps.forEach((s) =>
      s.rules.forEach((rule) => rule.words.forEach((w) => expect([w.word, hideWord(w.exampleSentence, w.word).length > 1]).toEqual([w.word, true]))),
    );
  });

  test("rule names have no phonetic symbols left in them", () => {
    steps.forEach((s) => s.rules.forEach((rule) => expect(rule.name).not.toMatch(/[ɪʌɒæːɔɜʒʃəʊ]/)));
    expect(ruleName("the /ʌ/ sound spelt ou")).toBe('The "short u" sound spelt ou');
  });

  test("results are kept for each learner, and can be cleared", () => {
    const data = {};
    const storage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; }, removeItem: (k) => { delete data[k]; } };
    const { result } = run("year3", 9);
    for (let i = 0; i < 9; i++) saveLevel(storage, "main", result);
    saveLevel(storage, "l-abcdef", result);
    expect(loadLevels(storage, "main")).toHaveLength(6);
    clearLevels(storage, "main");
    expect(loadLevels(storage, "main")).toEqual([]);
    expect(loadLevels(storage, "l-abcdef")).toHaveLength(1);
    data["spellstars.level"] = "{broken";
    expect(loadLevels(storage, "main")).toEqual([]);
  });
});
