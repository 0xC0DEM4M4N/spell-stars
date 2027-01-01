// The questions behind the word games (components/WordGames.jsx and
// components/games/). Pure functions: every one takes the entries to use and an
// optional `rng`, so the tests can pin the shuffle.
//
// Entries are the same word records the quiz and crossword use:
// { word, definition, exampleSentence, focus, category, weekOfYear, ... }.
import { meaningOf } from "./crossword";
import { sentenceHasWord } from "./dictation";
import { normaliseWord } from "./wordKey";

export const ROUND_SIZE = 8;
export const MEMORY_PAIRS = 6;
export const HANGMAN_LIVES = 6;

export const shuffle = (items, rng = Math.random) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const pick = (items, rng) => items[Math.floor(rng() * items.length)];
const isPlain = (word, min = 4, max = 14) => /^[a-z]+$/i.test(word || "") && word.length >= min && word.length <= max;

/** One entry per word, in the order given. */
export function uniqueByWord(entries) {
  const seen = new Set();
  return entries.filter((e) => {
    const key = normaliseWord(e.word);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ── Plausible misspellings ─────────────────────────────────────────────

// Swaps a speller really makes: sounds written another way.
const SOUND_SWAPS = [
  ["ph", "f"], ["f", "ph"], ["ck", "k"], ["k", "ck"], ["ce", "se"], ["se", "ce"], ["ci", "si"],
  ["tion", "sion"], ["sion", "tion"], ["tion", "shun"], ["ough", "uff"], ["ight", "ite"],
  ["ay", "ai"], ["ai", "ay"], ["ee", "ea"], ["ea", "ee"], ["oa", "ow"], ["ou", "ow"], ["ow", "ou"],
  ["ie", "ei"], ["ei", "ie"], ["le", "el"], ["al", "le"], ["er", "or"], ["ar", "er"], ["ss", "s"], ["s", "ss"],
  ["c", "k"], ["dge", "ge"], ["ge", "dge"], ["wh", "w"], ["kn", "n"], ["wr", "r"], ["gn", "n"], ["mb", "m"],
  ["ght", "t"], ["our", "or"], ["ous", "us"], ["ful", "full"], ["ture", "cher"], ["ea", "e"],
];
const VOWELS = "aeiou";

/**
 * Ways someone might misspell `word`, none of them a word in `known`. The
 * likely slips (a sound spelt another way, a doubled or missing letter, two
 * letters swapped) come first; swapping one vowel for another, which can look
 * odd, comes last. Lower case in, lower case out.
 */
function slipTiers(word, known) {
  const w = String(word).toLowerCase();
  const out = new Set();
  const odd = new Set();
  const add = (s, into = out) => {
    if (s && s !== w && s.length >= 3 && /^[a-z]+$/.test(s) && !known.has(s)) into.add(s);
  };
  for (const [from, to] of SOUND_SWAPS) {
    for (let at = w.indexOf(from); at >= 0; at = w.indexOf(from, at + 1)) add(w.slice(0, at) + to + w.slice(at + from.length));
  }
  for (let i = 1; i < w.length; i++) {
    if (w[i] === w[i - 1]) add(w.slice(0, i) + w.slice(i + 1)); // one letter too few
    else if (i < w.length - 1 && !VOWELS.includes(w[i])) add(w.slice(0, i) + w[i] + w.slice(i)); // one too many
  }
  for (let i = 1; i < w.length - 2; i++) if (w[i] !== w[i + 1]) add(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
  for (let i = 1; i < w.length; i++) {
    if (VOWELS.includes(w[i])) {
      add(w.slice(0, i) + w.slice(i + 1));
      for (const v of VOWELS) if (v !== w[i]) add(w.slice(0, i) + v + w.slice(i + 1), odd);
    }
  }
  if (w.endsWith("e")) add(w.slice(0, -1));
  else add(w + "e");
  return { likely: [...out], odd: [...odd].filter((s) => !out.has(s)) };
}

export function misspellings(word, known = new Set()) {
  const { likely, odd } = slipTiers(word, known);
  return [...likely, ...odd];
}

// `need` misspellings of a word, in random order, from the likely ones if there
// are enough of them.
const chooseSlips = (word, known, need, rng) => {
  const { likely, odd } = slipTiers(word, known);
  return shuffle(likely.length >= need ? likely : [...likely, ...odd], rng);
};

/** `text` with the capital (or not) that `sample` starts with. */
export const matchCase = (sample, text) =>
  sample && sample[0] !== sample[0].toLowerCase() ? text.charAt(0).toUpperCase() + text.slice(1) : text;

// ── Sentences ──────────────────────────────────────────────────────────

/** Splits a sentence into words, each with its punctuation kept apart. */
export function splitSentence(sentence) {
  return String(sentence)
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^([^\p{L}']*)(.*?)([^\p{L}']*)$/u);
      return { lead: m[1], core: m[2], trail: m[3] };
    });
}

const show = (t, core = t.core) => t.lead + core + t.trail;

// The place the word sits in its example sentence, if it appears exactly once.
function wordPlace(entry) {
  if (!isPlain(entry.word) || !entry.exampleSentence || !sentenceHasWord(entry.exampleSentence, entry.word)) return null;
  const tokens = splitSentence(entry.exampleSentence);
  const hits = tokens.map((t, i) => (normaliseWord(t.core) === normaliseWord(entry.word) ? i : -1)).filter((i) => i >= 0);
  return hits.length === 1 ? { tokens, at: hits[0] } : null;
}

/**
 * Spot the mistake: a sentence with one word misspelt.
 * { entry, answer, wrong, tokens: [{ text, core }], wrongIndex }
 */
export function buildSpotQuestions(entries, { count = ROUND_SIZE, known = new Set(), rng = Math.random } = {}) {
  const out = [];
  for (const entry of shuffle(uniqueByWord(entries), rng)) {
    const place = wordPlace(entry);
    const options = place ? chooseSlips(entry.word, known, 1, rng) : [];
    if (!options.length) continue;
    const wrong = matchCase(place.tokens[place.at].core, options[0]);
    out.push({
      entry,
      answer: place.tokens[place.at].core,
      wrong,
      tokens: place.tokens.map((t, i) => ({ text: show(t, i === place.at ? wrong : t.core), core: t.core })),
      wrongIndex: place.at,
    });
    if (out.length === count) break;
  }
  return out;
}

/**
 * Fill the gap: a sentence with the word blanked and three spellings to choose from.
 * { entry, answer, options, before, after }
 */
export function buildGapQuestions(entries, { count = ROUND_SIZE, known = new Set(), rng = Math.random } = {}) {
  const out = [];
  for (const entry of shuffle(uniqueByWord(entries), rng)) {
    const place = wordPlace(entry);
    const slips = place ? chooseSlips(entry.word, known, 2, rng) : [];
    if (slips.length < 2) continue;
    const here = place.tokens[place.at];
    const answer = here.core;
    const options = shuffle([answer, matchCase(answer, slips[0]), matchCase(answer, slips[1])], rng);
    out.push({
      entry,
      answer,
      options,
      before: place.tokens.slice(0, place.at).map((t) => show(t)).join(" ") + (place.at ? " " : "") + here.lead,
      after: here.trail + (place.at < place.tokens.length - 1 ? " " : "") + place.tokens.slice(place.at + 1).map((t) => show(t)).join(" "),
    });
    if (out.length === count) break;
  }
  return out;
}

// ── Scramble, hangman, memory ──────────────────────────────────────────

/** Scramble and snap: the letters of a word in a different order. { entry, answer, letters: [{ id, ch }] } */
export function buildScrambleRounds(entries, { count = ROUND_SIZE, rng = Math.random } = {}) {
  return shuffle(uniqueByWord(entries).filter((e) => isPlain(e.word, 4, 12)), rng)
    .slice(0, count)
    .map((entry) => {
      const answer = entry.word.toLowerCase();
      let letters = [...answer];
      for (let tries = 0; tries < 12 && letters.join("") === answer; tries++) letters = shuffle([...answer], rng);
      return { entry, answer, letters: letters.map((ch, id) => ({ id, ch })) };
    });
}

/**
 * Missing letters: a word with some letters left out (more for longer words),
 * mostly vowels, never the first letter. { entry, answer, blanks: [positions] }
 */
export function buildMissingRounds(entries, { count = ROUND_SIZE, rng = Math.random } = {}) {
  return shuffle(uniqueByWord(entries).filter((e) => isPlain(e.word, 4, 12)), rng)
    .slice(0, count)
    .map((entry) => {
      const answer = entry.word.toLowerCase();
      const wanted = answer.length <= 5 ? 1 : answer.length <= 8 ? 2 : 3;
      const inner = [...answer].map((ch, i) => i).filter((i) => i > 0);
      // Vowels are the usual trouble, so they are twice as likely to be chosen.
      const weighted = inner.flatMap((i) => (VOWELS.includes(answer[i]) ? [i, i] : [i]));
      const blanks = new Set();
      for (let tries = 0; blanks.size < wanted && tries < 60; tries++) blanks.add(pick(weighted, rng));
      return { entry, answer, blanks: [...blanks].sort((a, b) => a - b) };
    });
}

/** Hangman: words to guess. { entry, answer } */
export function buildHangmanRounds(entries, { count = 5, rng = Math.random } = {}) {
  return shuffle(uniqueByWord(entries).filter((e) => isPlain(e.word, 4, 12)), rng)
    .slice(0, count)
    .map((entry) => ({ entry, answer: entry.word.toLowerCase() }));
}

/** Letters in `answer` that have been guessed. */
export const maskWord = (answer, guessed) => [...answer].map((ch) => (guessed.has(ch) ? ch : null));

/** Memory match: a shuffled deck of word cards and meaning cards. */
export function buildMemoryDeck(entries, { pairs = MEMORY_PAIRS, rng = Math.random } = {}) {
  const chosen = shuffle(uniqueByWord(entries).filter((e) => e.definition && e.definition.length <= 90), rng).slice(0, pairs);
  const cards = chosen.flatMap((entry, pair) => [
    { id: `w${pair}`, pair, kind: "word", text: entry.word, entry },
    { id: `m${pair}`, pair, kind: "meaning", text: entry.definition, entry },
  ]);
  return shuffle(cards, rng);
}

// Does a meaning give its own word away ("buzzing: making a buzzing sound")?
const givesAway = (word, meaning) => ` ${meaning.toLowerCase().replace(/[^a-z']+/g, " ")} `.includes(` ${word.toLowerCase()} `);

/**
 * Draw-a-line matching: words down one side and their meanings, in another
 * order, down the other. { words: [{ entry, text, answer }], meanings: [text] },
 * where `answer` is the index in `meanings`. No meaning sits straight across
 * from its word, two words never share a meaning, and a meaning that has its
 * own word in it is left out. Empty if fewer than three words will do.
 */
export function buildMatchSet(entries, { count = ROUND_SIZE, rng = Math.random } = {}) {
  const seen = new Set();
  const usable = shuffle(uniqueByWord(entries), rng)
    .map((entry) => ({ entry, text: entry.word, meaning: meaningOf(entry.definition) }))
    .filter(({ text, meaning }) => {
      const key = meaning.toLowerCase();
      if (!key || seen.has(key) || givesAway(text, meaning)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, count);
  if (usable.length < 3) return { words: [], meanings: [] };

  // Put the words in a ring and move each meaning on by one place in it: a
  // mixed-up order that can never leave a pair side by side.
  const ring = shuffle(usable.map((_, i) => i), rng);
  const answers = [];
  ring.forEach((from, i) => {
    answers[from] = ring[(i + 1) % ring.length];
  });
  const meanings = [];
  usable.forEach((u, i) => {
    meanings[answers[i]] = u.meaning;
  });
  return { words: usable.map(({ entry, text }, i) => ({ entry, text, answer: answers[i] })), meanings };
}

// ── Odd one out ────────────────────────────────────────────────────────

// Words with no single spelling pattern behind them.
const NO_PATTERN = new Set(["statutory-word-list", "common-exception", "review"]);

const groupByPattern = (entries) => {
  const groups = new Map();
  for (const e of uniqueByWord(entries)) {
    if (!e.focus || NO_PATTERN.has(e.category) || !isPlain(e.word, 3, 14)) continue;
    if (!groups.has(e.focus)) groups.set(e.focus, []);
    groups.get(e.focus).push(e);
  }
  return groups;
};

/**
 * Odd one out: three words that follow one spelling rule and one that follows
 * another. `entries` are the words being practised, `pool` everything covered
 * so far. { options, answer, rule, oddRule }
 */
export function buildOddQuestions(entries, pool = [], { count = ROUND_SIZE, rng = Math.random } = {}) {
  const groups = groupByPattern([...entries, ...pool]);
  const wanted = new Set(entries.map((e) => e.focus));
  const rules = [...groups.keys()].filter((f) => groups.get(f).length >= 3);
  if (rules.length === 0 || groups.size < 2) return [];
  // The rules being practised come first, then any others, as often as needed.
  const order = [...shuffle(rules.filter((r) => wanted.has(r)), rng), ...shuffle(rules.filter((r) => !wanted.has(r)), rng)];
  const out = [];
  for (let i = 0; out.length < count && i < count * 3; i++) {
    const rule = order[i % order.length];
    const others = [...groups.keys()].filter((f) => f !== rule);
    if (others.length === 0) break;
    const oddRule = pick(others, rng);
    const trio = shuffle(groups.get(rule), rng).slice(0, 3);
    const odd = pick(groups.get(oddRule), rng);
    if (trio.some((e) => normaliseWord(e.word) === normaliseWord(odd.word))) continue;
    out.push({ options: shuffle([...trio, odd], rng).map((e) => e.word), answer: odd.word, rule, oddRule, entries: trio, odd });
  }
  return out;
}

// ── Word builder ───────────────────────────────────────────────────────

/**
 * Word builder: put the pieces together and spell the result, from
 * public/data/morphology.json ({ word: { p: [pieces], r: rule } }).
 * Words from `entries` come first, then from `pool` to make up the number.
 * { entry, parts, answer, rule }
 */
export function buildBuilderQuestions(entries, pool, morphology, { count = ROUND_SIZE, rng = Math.random } = {}) {
  const make = (entry) => {
    const info = morphology && morphology[normaliseWord(entry.word)];
    return info ? { entry, parts: info.p, answer: entry.word.toLowerCase(), rule: info.r || "" } : null;
  };
  const mine = shuffle(uniqueByWord(entries), rng).map(make).filter(Boolean);
  const have = new Set(mine.map((q) => q.answer));
  const more = shuffle(uniqueByWord(pool), rng).map(make).filter((q) => q && !have.has(q.answer));
  return [...mine, ...more].slice(0, count);
}
