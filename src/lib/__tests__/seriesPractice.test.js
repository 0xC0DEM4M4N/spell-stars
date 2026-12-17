import { createList } from "../customLists";
import { loadProgress } from "../srs";
import { clampPosition, loadPosition, recordLessonAttempt, revertLessonAttempts, reviewPool, reviewProgress, savePosition } from "../seriesPractice";

const lesson = (id, words) => createList({ id, name: id, words: words.map((word) => ({ word })) });
const a = lesson("custom-aaaaaa", ["badge", "edge"]);
const b = lesson("custom-bbbbbb", ["Badge", "fudge"]);
const c = lesson("custom-cccccc", ["cage"]);

beforeEach(() => window.localStorage.clear());

test("positions stay inside the series", () => {
  expect(clampPosition(0, 3)).toBe(1);
  expect(clampPosition(9, 3)).toBe(3);
  expect(clampPosition(2, 0)).toBe(1);
});

test("the current lesson is remembered per learner", () => {
  savePosition("series-abc123", 3, "l-abcd12");
  expect(loadPosition("series-abc123", "l-abcd12")).toBe(3);
  expect(loadPosition("series-abc123", "main")).toBe(1);
});

test("the review pool stops at the current lesson and lists each word once", () => {
  const pool = reviewPool([a, b, c], 2);
  expect(pool.map((w) => w.wordKey).sort()).toEqual(["custom-aaaaaa:edge", "custom-bbbbbb:badge", "custom-bbbbbb:fudge"]);
});

test("review results are saved with the lesson the word came from, and can be undone", () => {
  recordLessonAttempt(a.id, "custom-aaaaaa:edge", true);
  expect(loadProgress(a.id).words["custom-aaaaaa:edge"].attempts).toBe(1);
  expect(Object.keys(reviewProgress(reviewPool([a, b], 2)).words)).toEqual(["custom-aaaaaa:edge"]);
  revertLessonAttempts(a.id, { "custom-aaaaaa:edge": null });
  expect(loadProgress(a.id).words).toEqual({});
});
