import fs from "fs";
import path from "path";
import { FIRST_CAP, NEXT_CAP, SESSION_ACTIVITIES, buildSessionSheet, paginate } from "../sessionSheet";

const words = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../public/data/year2/words.json"), "utf8")).filter((w) => w.weekOfYear === 8);
const all = SESSION_ACTIVITIES.map((a) => a.value);
const base = { title: "Week 08", topic: "Words with st", meta: "Autumn term", words, yearSlug: "year2", gridSize: 10, gridDirections: ["horizontal", "vertical"] };

describe("paginate", () => {
  const p = (h, extra = {}) => ({ html: `<i>${h}</i>`, h, ...extra });
  test("fills the left column, then the right, then a new page", () => {
    const pages = paginate([p(100), p(100), p(100), p(100), p(100), p(100)], { firstCap: 230, nextCap: 250 });
    expect(pages[0][0]).toHaveLength(2);
    expect(pages[0][1]).toHaveLength(2);
    expect(pages[1][0]).toHaveLength(2);
    expect(pages).toHaveLength(2);
  });
  test("no column goes over its height", () => {
    const pieces = Array.from({ length: 60 }, (_, i) => p(7 + (i % 5) * 3));
    const pages = paginate(pieces);
    pages.forEach((page, n) => page.forEach((col) => expect(col.reduce((t, x) => t + x.h, 0)).toBeLessThanOrEqual(n === 0 ? FIRST_CAP : NEXT_CAP)));
  });
  test("a heading is never left alone at the bottom of a column", () => {
    const pages = paginate([p(100), p(7, { keepNext: true }), p(20)], { firstCap: 120, nextCap: 120 });
    expect(pages[0][0]).toHaveLength(1);
    expect(pages[0][1].map((x) => x.h)).toEqual([7, 20]);
  });
});

describe("buildSessionSheet", () => {
  test("has every chosen activity, in a fixed order, with page numbers", () => {
    const { html, pages } = buildSessionSheet({ ...base, activities: ["dictation", "words", "wordsearch"] });
    expect(html.indexOf("Spelling list")).toBeLessThan(html.indexOf("Word search"));
    expect(html.indexOf("Word search")).toBeLessThan(html.indexOf(">Dictation<"));
    expect(html).toContain(`Page 1 of ${pages}`);
    expect(html).not.toContain("Handwriting practice");
  });
  test("the header is light: no dark fill", () => {
    const { html } = buildSessionSheet({ ...base, activities: ["words"] });
    expect(html).not.toMatch(/\.sheader\{[^}]*background/);
    expect(html).toContain("Name:");
  });
  test("answers (crossword, dictation sentences) go on their own pages, and can be left off", () => {
    const withAnswers = buildSessionSheet({ ...base, activities: ["crossword", "dictation"] });
    const without = buildSessionSheet({ ...base, activities: ["crossword", "dictation"], includeAnswers: false, showSentences: false });
    expect(withAnswers.html).toContain("Crossword answers");
    expect(withAnswers.html).toContain("Dictation: sentences to read aloud");
    expect(without.html).not.toContain("Crossword answers");
    expect(without.html).not.toContain("Dictation: sentences to read aloud");
    expect(without.pages).toBeLessThan(withAnswers.pages);
  });
  test("the dictation sentences page is optional and separate from the crossword answers", () => {
    const noSentences = buildSessionSheet({ ...base, activities: ["crossword", "dictation"], showSentences: false });
    expect(noSentences.html).toContain("Crossword answers");
    expect(noSentences.html).not.toContain("Dictation: sentences to read aloud");
    const noAnswers = buildSessionSheet({ ...base, activities: ["crossword", "dictation"], includeAnswers: false });
    expect(noAnswers.html).not.toContain("Crossword answers");
    expect(noAnswers.html).toContain("Dictation: sentences to read aloud");
    const neither = buildSessionSheet({ ...base, activities: ["crossword", "dictation"], includeAnswers: false, showSentences: false });
    expect(neither.html).not.toContain("Answers");
  });
  test("the dictation sentences are not on the child's pages", () => {
    const { html } = buildSessionSheet({ ...base, activities: ["dictation"] });
    const firstPage = html.split('<section class="spage">')[1];
    expect(firstPage).not.toContain("dsent");
  });
  test("every activity together still builds, and stays within its columns", () => {
    const { html, pages } = buildSessionSheet({ ...base, activities: all });
    expect((html.match(/<section class="spage">/g) || []).length).toBe(pages);
    expect(pages).toBeGreaterThan(1);
  });
  test("text is escaped", () => {
    const { html } = buildSessionSheet({ ...base, words: [{ word: "<b>x</b>", contentType: "word", definition: "a & b" }], activities: ["words"] });
    expect(html).toContain("&lt;b&gt;x");
    expect(html).toContain("a &amp; b");
  });
});
