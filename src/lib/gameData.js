// The extra data the word games load when they are first opened: the list of
// every programme word (so a made-up misspelling is never a real word), the
// word-parts file for Word builder, and a year's whole word list for Odd one
// out. Each is fetched once and kept for the visit. A failed fetch gives an
// empty answer, so the games still work with what they have.
import { findYearBySlug, getYearWords, getYearsConfig } from "./yearData";

const once = (() => {
  const cache = new Map();
  return (key, load) => {
    if (!cache.has(key)) cache.set(key, load().catch(() => null));
    return cache.get(key);
  };
})();

const getJson = (url) => () =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error(url + " " + res.status);
    return res.json();
  });

export const getKnownWords = () =>
  once("vocab", getJson("/data/vocab.json")).then((v) => new Set(Object.keys((v && v.words) || {})));

export const getMorphology = () => once("morphology", getJson("/data/morphology.json")).then((m) => m || {});

/** A year's words (not letters), or [] if there is no such year. */
export async function getYearPool(yearSlug) {
  if (!yearSlug) return [];
  const pool = await once("pool:" + yearSlug, async () => {
    const config = await getYearsConfig();
    const year = findYearBySlug(config, yearSlug);
    return year ? getYearWords(yearSlug, year.wordListPath) : [];
  });
  return (pool || []).filter((e) => e.contentType !== "letter" && e.word);
}

/**
 * What the games (and their print sheets) build questions from: the words being
 * played, plus the year's words covered so far, and the lookup data.
 * `extra` is { known, morphology, pool } as loaded above.
 */
export function makeGameContext(words, extra, coveredWeek = null) {
  const pool = coveredWeek ? extra.pool.filter((e) => e.weekOfYear <= coveredWeek) : extra.pool;
  const seen = new Set();
  const entries = (words || []).filter((e) => {
    const key = String(e.word || "").toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const known = new Set(extra.known);
  [...entries, ...pool].forEach((e) => known.add(String(e.word).toLowerCase()));
  return { words: entries, pool, known, morphology: extra.morphology };
}

export const EMPTY_GAME_DATA = { known: new Set(), morphology: {}, pool: [] };

/** Loads all three, whatever fails. */
export const loadGameData = (yearSlug) =>
  Promise.all([getKnownWords(), getMorphology(), getYearPool(yearSlug)]).then(([known, morphology, pool]) => ({ known, morphology, pool }));
