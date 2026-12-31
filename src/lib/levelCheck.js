// "Find your level": a short check that finds a good week to start from.
//
// The rules the site teaches are laid end to end, Reception to Year 6, and cut
// into small steps (three for each year). The check asks four words from a
// step: two rules, two words each. Three or four right moves up, anything less
// moves down, until it has found where a child stops being secure. Nothing here
// touches the page or the network, so it can all be tested.

import { normaliseWord } from "./wordKey";

export const STEPS_PER_YEAR = 3;
export const PASS_MARK = 3; // out of 4
export const MAX_STEPS = 5; // so at most 20 words, plus one to finish on
export const LEVEL_KEY = "spellstars.level";
const KEEP = 6;

// ── Rule names a parent can read ───────────────────────────────────────

const SOUNDS = {
  "ʃəs": "shus", "ʃəl": "shul", "ʒən": "zhun", "ʒə": "zhuh", "tʃə": "chuh",
  "dʒ": "j", "ʒ": "zh", "ʃ": "sh", "ɪ": "short i", "ʌ": "short u", "ɒ": "short o",
  "æ": "short a", "iː": "long e", "i:": "long e", "eɪ": "long a", "aɪ": "long i",
  "ɔ:": "or", "ɔː": "or", "ɜ:": "er", "ɜː": "er",
};

export function ruleName(focus) {
  const list = /statutory word list \(Years (\d)\/(\d)\)/.exec(focus);
  if (list) return `Tricky words from the Years ${list[1]} and ${list[2]} list`;
  if (focus === "common exception words") return "Tricky words that don't follow the rules";
  const text = focus
    .replace(/(^|\s)\/([^/\s]+)\/(?=$|\s|:)/g, (whole, space, sound) => `${space}"${SOUNDS[sound] || sound}"`)
    .replace(/^(\S+), (\S+) digraphs$/, "$1 and $2 words")
    .replace(/ (split )?digraph/, " words");
  // Names that open with letters being taught ("wr at the start") stay as they are.
  return /^(the|no|[a-z]{5,})\b/.test(text) ? text[0].toUpperCase() + text.slice(1) : text;
}

// Reception's words all share one focus, so they are sorted by week instead.
const VOWEL_TEAMS = { 15: "ai", 16: "ee", 17: "oa", 18: "igh", 19: "oo", 20: "oo", 21: "ar", 22: "or", 23: "ur", 24: "ow", 25: "oi" };
function receptionRule(week) {
  if (week < 8) return null;
  if (week <= 14) return week <= 10 ? "Short words, like sat" : "Short words, like dog";
  if (VOWEL_TEAMS[week]) return `${VOWEL_TEAMS[week]} words`;
  if (week >= 27 && week <= 32) return week <= 28 ? "Two letters together at the end, like hand" : "Two letters together, like stop";
  return null; // tricky words: they can't be sounded out
}

// Rules a child can't hear: a hyphen, or girl's from girls'.
const SILENT_RULE = /^(hyphens|possessive apostrophe (\(singular|with plural))/;

// ── The ladder of steps ────────────────────────────────────────────────

const cut = (list, n) => Array.from({ length: n }, (_, i) => list.slice(Math.floor((i * list.length) / n), Math.floor(((i + 1) * list.length) / n)));

/**
 * `years` is [{ slug, label, entries }] in teaching order. Returns the steps:
 * [{ slug, label, rules: [{ focus, name, week, words }] }]. A word taught in an
 * earlier year is left out of a later one, and so is a rule with only one word.
 */
export function buildSteps(years) {
  const seen = new Set();
  return years.flatMap(({ slug, label, entries }) => {
    const rules = new Map();
    const here = new Set();
    entries.forEach((e) => {
      if (!e.word || e.contentType === "letter" || e.revision || e.category === "review" || !e.exampleSentence) return;
      const word = normaliseWord(e.word);
      if (seen.has(word) || here.has(word)) return;
      const focus = slug === "reception" ? receptionRule(e.weekOfYear) : e.focus;
      if (!focus || SILENT_RULE.test(focus)) return;
      here.add(word);
      if (!rules.has(focus)) rules.set(focus, { focus, name: slug === "reception" ? focus : ruleName(focus), slug, week: e.weekOfYear, words: [] });
      rules.get(focus).words.push(e);
    });
    here.forEach((word) => seen.add(word));
    const usable = [...rules.values()].filter((r) => r.words.length >= 2).sort((a, b) => a.week - b.week);
    return cut(usable, STEPS_PER_YEAR).filter((r) => r.length).map((list) => ({ slug, label, rules: list }));
  });
}

// ── Running a check ────────────────────────────────────────────────────

const shuffle = (list, random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

/** Two rules from a step and two words from each, taken in turn. */
function askStep(state, step) {
  const { steps, used, avoid, random } = state;
  const fresh = (rule) => {
    const left = rule.words.filter((w) => !used.has(normaliseWord(w.word)));
    const notLastTime = left.filter((w) => !avoid.has(normaliseWord(w.word)));
    return notLastTime.length >= 2 ? notLastTime : left;
  };
  const rules = shuffle(steps[step].rules, random).slice(0, 2);
  const pairs = rules.map((rule) => shuffle(fresh(rule), random).slice(0, 2).map((entry) => ({ entry, rule, step })));
  const queue = [0, 1].flatMap((n) => pairs.map((pair) => pair[n]).filter(Boolean));
  queue.forEach((q) => used.add(normaliseWord(q.entry.word)));
  return queue;
}

/** Starts a check for a child in `yearSlug`, one step below their year. */
export function startCheck(steps, yearSlug, { random = Math.random, avoid = [] } = {}) {
  const first = Math.max(0, steps.findIndex((s) => s.slug === yearSlug));
  const at = Math.max(0, first - 1);
  const state = { steps, yearSlug, random, avoid: new Set(avoid.map(normaliseWord)), used: new Set(), step: at, asked: 1, passed: null, failed: null, answers: [], wrongHere: 0, queue: [], done: false, last: false };
  state.queue = askStep(state, at);
  return state;
}

export const currentQuestion = (state) => (state.done ? null : state.queue[0]);

const isRight = (question, typed) => normaliseWord(typed) === normaliseWord(question.entry.word);

/** Where the child stops being secure: the first step to work on. */
function startStep({ passed, failed, steps }) {
  if (passed !== null) return Math.min(passed + 1, steps.length - 1);
  return failed === 0 ? 0 : failed - 1;
}

function nextStep({ passed, failed, steps, asked }) {
  if (asked >= MAX_STEPS) return null;
  if (passed !== null && failed !== null) return failed - passed > 1 ? Math.floor((passed + failed) / 2) : null;
  if (failed === null) return passed === steps.length - 1 ? null : Math.min(steps.length - 1, passed + 2);
  return failed === 0 ? null : Math.max(0, failed - 2);
}

/** The last word is always one from well inside what they can do. */
function easyWord(state) {
  const { steps, used, answers, random } = state;
  const shaky = new Set(answers.filter((a) => !a.right).map((a) => a.rule));
  for (let i = Math.max(0, startStep(state) - 2); i >= 0; i--) {
    const options = steps[i].rules.filter((r) => !shaky.has(r)).flatMap((rule) => rule.words.filter((w) => !used.has(normaliseWord(w.word))).map((entry) => ({ entry, rule, step: i })));
    if (options.length) return shuffle(options, random)[0];
  }
  return null;
}

/** Records an answer ("" for "I don't know") and returns the next state. */
export function answer(state, typed) {
  const question = currentQuestion(state);
  if (!question) return state;
  if (state.last) return { ...state, queue: [], done: true };
  const right = isRight(question, typed);
  const next = { ...state, answers: [...state.answers, { ...question, typed: typed.trim(), right }], queue: state.queue.slice(1), wrongHere: state.wrongHere + (right ? 0 : 1) };
  if (next.queue.length && next.wrongHere < 3) return next;

  const here = next.answers.filter((a) => a.step === next.step);
  if (here.filter((a) => a.right).length >= PASS_MARK) next.passed = next.step;
  else next.failed = next.step;
  next.wrongHere = 0;

  const to = nextStep(next);
  if (to !== null) {
    next.step = to;
    next.asked += 1;
    next.queue = askStep(next, to);
    return next;
  }
  const easy = easyWord(next);
  next.queue = easy ? [easy] : [];
  next.last = true;
  next.done = !easy;
  return next;
}

/** What to show at the end. */
export function resultOf(state) {
  const { steps, answers, passed, failed } = state;
  const rules = new Map();
  answers.forEach((a) => {
    if (!rules.has(a.rule)) rules.set(a.rule, { rule: a.rule, step: a.step, answers: [] });
    rules.get(a.rule).answers.push(a);
  });
  const all = [...rules.values()];
  const secure = (r) => r.answers.length === 2 && r.answers.every((a) => a.right);
  const strong = all.filter(secure).sort((a, b) => b.step - a.step).slice(0, 3);
  const work = all.filter((r) => !secure(r)).sort((a, b) => a.step - b.step || a.rule.week - b.rule.week).slice(0, 3);

  const at = startStep(state);
  const shakyHere = all.filter((r) => r.step === at && !secure(r)).map((r) => r.rule.week);
  const top = passed === steps.length - 1;
  // Nearly nothing right on the very first step: begin with the sounds.
  const sounds = at === 0 && failed === 0 && steps[0].slug === "reception" && answers.filter((a) => a.step === 0 && a.right).length <= 1;
  const week = sounds ? 1 : shakyHere.length ? Math.min(...shakyHere) : steps[at].rules[0].week;
  return { start: { slug: steps[at].slug, label: steps[at].label, week }, top, sounds, strong, work, answers };
}

// ── Reception: choose the missing letters ──────────────────────────────

const sample = (list, n, random) => shuffle(list, random).slice(0, n);

/** "rain" -> { before: "r", missing: "ai", after: "n", choices: [...] }, or null to type it. */
export function gapFor(question, random = Math.random) {
  const { entry, rule } = question;
  if (rule.slug !== "reception") return null;
  const word = entry.word;
  let missing;
  let others;
  const team = VOWEL_TEAMS[entry.weekOfYear];
  if (team) {
    missing = team;
    others = ["ai", "ee", "oa", "igh", "oo", "ar", "or", "oi"].filter((t) => t !== team && !(team === "ur" && t === "or"));
  } else if (entry.weekOfYear <= 14) {
    missing = (/[aeiou]/.exec(word) || [])[0];
    others = ["a", "e", "i", "o", "u"].filter((v) => v !== missing);
  } else {
    const end = /[^aeiou]{2}$/.exec(word);
    const begin = /^[^aeiou]{2}/.exec(word);
    missing = (entry.weekOfYear <= 28 ? end || begin : begin || end || [])[0];
    others = (entry.weekOfYear <= 28 && end ? ["mp", "nt", "nd", "lk", "st", "sk"] : ["st", "sp", "sw", "tw", "pl", "cr", "dr", "fl", "fr", "gl", "gr", "tr", "bl"]).filter((c) => c !== missing);
  }
  if (!missing || !word.includes(missing)) return null;
  const i = team || entry.weekOfYear <= 14 || !new RegExp(`${missing}$`).test(word) ? word.indexOf(missing) : word.lastIndexOf(missing);
  return { before: word.slice(0, i), missing, after: word.slice(i + missing.length), choices: shuffle([missing, ...sample(others, 3, random)], random) };
}

// ── The sentence, with the word hidden ─────────────────────────────────

export function hideWord(text, word) {
  const safe = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['’]");
  return String(text || "").split(new RegExp(`(?<![A-Za-z])${safe}(?![A-Za-z])`, "gi"));
}

// ── Remembering results, for each learner ──────────────────────────────

const readAll = (storage) => {
  try {
    const all = JSON.parse(storage.getItem(LEVEL_KEY));
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch (err) {
    return {};
  }
};

/** Past results for a learner, newest first. */
export function loadLevels(storage, learnerId) {
  const list = readAll(storage)[learnerId];
  return Array.isArray(list) ? list.filter((r) => r && r.start && /^[a-z0-9]+$/.test(r.start.slug) && Number.isInteger(r.start.week)) : [];
}

export function saveLevel(storage, learnerId, result, now = new Date()) {
  const { slug, label, week } = result.start;
  const record = { date: now.toISOString(), start: { slug, label, week }, words: result.answers.map((a) => a.entry.word) };
  try {
    const all = readAll(storage);
    all[learnerId] = [record, ...loadLevels(storage, learnerId)].slice(0, KEEP);
    storage.setItem(LEVEL_KEY, JSON.stringify(all));
  } catch (err) {
    // Storage full or blocked: the result still shows, it just isn't kept.
  }
  return record;
}

export function clearLevels(storage, learnerId) {
  const all = readAll(storage);
  if (!all[learnerId]) return;
  delete all[learnerId];
  if (Object.keys(all).length) storage.setItem(LEVEL_KEY, JSON.stringify(all));
  else storage.removeItem(LEVEL_KEY);
}
