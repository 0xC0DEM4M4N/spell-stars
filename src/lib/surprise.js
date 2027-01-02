// "Surprise me": a random game made from any of the words in the years chosen.
import { normaliseWord } from "./wordKey";
import { shuffle } from "./wordGames";

const KEY = "spellstars.play"; // what was chosen last time
export const ANY_GAME = "any";

/**
 * Up to `count` different words, taken from each year in turn so a long year
 * doesn't crowd out a short one. `pools` is one list of entries per year.
 */
export function mixWords(pools, count = Infinity, { rng = Math.random, fits = () => true } = {}) {
  const queues = pools.map((pool) => shuffle(pool.filter(fits), rng));
  const seen = new Set();
  const out = [];
  while (out.length < count && queues.some((q) => q.length)) {
    for (const queue of queues) {
      let entry = queue.pop();
      while (entry && seen.has(normaliseWord(entry.word))) entry = queue.pop();
      if (!entry) continue;
      seen.add(normaliseWord(entry.word));
      out.push(entry);
      if (out.length === count) break;
    }
  }
  return out;
}

/**
 * The word search for a mix of years: big enough for the oldest year's words,
 * with the words running only in directions the youngest is used to.
 */
export function searchSetup(years) {
  const grids = years.map((y) => y.capabilities?.wordSearchGrid || {});
  const size = Math.max(...grids.map((g) => g.size || 12));
  const { directions, letterCase } = grids[0]; // years are in order, youngest first
  const letters = (e) => String(e.word).replace(/[^\p{L}]/gu, "").length;
  return { size, directions, letterCase, count: size <= 6 ? 5 : size <= 8 ? 7 : 10, fits: (e) => letters(e) >= 2 && letters(e) <= size };
}

/** One of `ids` at random, and not the one just played if there's a choice. */
export function pickGame(ids, last, rng = Math.random) {
  const others = ids.filter((id) => id !== last);
  const from = others.length ? others : ids;
  return from[Math.floor(rng() * from.length)] || null;
}

/** "Year 3", "Reception and Year 1", "Years 1, 2 and 5", "Every year". */
export function yearsLabel(years, all) {
  if (years.length > 1 && years.length === all.length) return "Every year";
  const names = years.map((y) => y.label);
  const join = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
  if (names.length > 2 && names.every((n) => n.startsWith("Year "))) return `Years ${join(names.map((n) => n.slice(5)))}`;
  return join(names);
}

/** What to start with: the address (/play?years=year2,year3&game=crossword), then last time's choice. */
export function firstChoice({ params, storage, slugs, games }) {
  let saved = {};
  try {
    saved = JSON.parse(storage.getItem(KEY)) || {};
  } catch (err) {
    saved = {};
  }
  const real = (list) => slugs.filter((s) => (Array.isArray(list) ? list : []).includes(s));
  const asked = real((params.get("years") || "").split(","));
  const kept = real(saved.years);
  const game = [params.get("game"), saved.game].find((g) => g === ANY_GAME || games.includes(g)) || ANY_GAME;
  return { years: asked.length ? asked : kept.length ? kept : real(["year2"]), game };
}

export function saveChoice(storage, choice) {
  try {
    storage.setItem(KEY, JSON.stringify(choice));
  } catch (err) {
    /* only a convenience */
  }
}
