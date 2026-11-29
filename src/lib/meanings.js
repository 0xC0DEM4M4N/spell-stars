// Asks the server (functions/api/meanings.js) for meanings and example
// sentences for lesson words that don't have one, and merges them in without
// replacing anything the person wrote.

import { MAX_WORDS, MAX_WORD_LENGTH } from "@/lib/customLists";
import { normaliseWord } from "@/lib/wordKey";

const BATCH = 20;
const MAX_DEFINITION_LENGTH = 200;
const MAX_SENTENCE_LENGTH = 200;

/** The lesson's words that have no meaning yet. */
export const wordsMissingMeanings = (words) => (words || []).filter((w) => w && w.word && !w.definition);

/**
 * Adds returned meanings to a lesson's words. A meaning or sentence that is
 * already there is never replaced, and a sentence is only added where there
 * is none. Returns the new words and how many gained a meaning.
 */
export function mergeMeanings(words, meanings) {
  let filled = 0;
  const out = words.map((w) => {
    const hit = meanings && meanings[w.word];
    if (!hit || w.definition || !hit.definition) return w;
    filled++;
    // aiGenerated marks text for a person to check; see markChecked below.
    const next = { ...w, definition: String(hit.definition).slice(0, MAX_DEFINITION_LENGTH), aiGenerated: true };
    if (!w.exampleSentence && hit.sentence) next.exampleSentence = String(hit.sentence).slice(0, MAX_SENTENCE_LENGTH);
    return next;
  });
  return { words: out, filled };
}

/**
 * Asks for the missing meanings, 20 words at a time, and stops at the first
 * problem. Returns `{ words, filled }` plus `error` ("signin" | "limit" |
 * "failed") if it stopped early; whatever was gathered before that is kept.
 */
export async function fillMissingMeanings(words, { token, fetcher } = {}) {
  const doFetch = fetcher || (typeof fetch === "function" ? fetch : null);
  let current = words;
  let filled = 0;
  if (!doFetch) return { words, filled, error: "failed" };
  const todo = wordsMissingMeanings(words).map((w) => w.word);
  for (let i = 0; i < todo.length; i += BATCH) {
    let res;
    try {
      res = await doFetch("/api/meanings", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
        body: JSON.stringify({ words: todo.slice(i, i + BATCH) }),
      });
    } catch (err) {
      return { words: current, filled, error: "failed" };
    }
    if (res.status === 401) return { words: current, filled, error: "signin" };
    if (res.status === 429) return { words: current, filled, error: "limit" };
    if (!res.ok) return { words: current, filled, error: "failed" };
    let data;
    try {
      data = await res.json();
    } catch (err) {
      return { words: current, filled, error: "failed" };
    }
    const merged = mergeMeanings(current, data && data.meanings);
    current = merged.words;
    filled += merged.filled;
  }
  return { words: current, filled };
}

// ── Checking AI-written meanings ───────────────────────────────────────

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/** How many words have no meaning, and how many have AI text nobody has checked. */
export function meaningCounts(words) {
  const list = words || [];
  return {
    total: list.length,
    missing: list.filter((w) => !w.definition).length,
    unchecked: list.filter((w) => w.aiGenerated && w.definition).length,
  };
}

/** Words to show for a filter: "all", "missing" (no meaning) or "unchecked" (AI-written). */
export function filterWords(words, filter) {
  if (filter === "missing") return words.filter((w) => !w.definition);
  if (filter === "unchecked") return words.filter((w) => w.aiGenerated && w.definition);
  return words;
}

/**
 * The person types or changes a meaning. Writing or changing the meaning counts
 * as checking it, so the AI flag goes; emptying it clears the flag as well.
 */
export function setDefinition(words, word, text) {
  const definition = String(text || "").replace(/\s+/g, " ").trim().slice(0, MAX_DEFINITION_LENGTH);
  return words.map((w) => {
    if (!same(w.word, word) || (w.definition || "") === definition) return w;
    const { definition: _old, aiGenerated: _flag, ...rest } = w;
    return definition ? { ...rest, definition } : rest;
  });
}

/** The person edits the example sentence. The AI flag stays: only the meaning's check clears it. */
export function setSentence(words, word, text) {
  const sentence = String(text || "").replace(/\s+/g, " ").trim().slice(0, MAX_SENTENCE_LENGTH);
  return words.map((w) => {
    if (!same(w.word, word)) return w;
    const { exampleSentence: _old, ...rest } = w;
    return sentence ? { ...rest, exampleSentence: sentence } : rest;
  });
}

/** Marks one word (or, with no word, every word) as checked by a person. */
export function markChecked(words, word) {
  return words.map((w) => {
    if (!w.aiGenerated || (word !== undefined && !same(w.word, word))) return w;
    const { aiGenerated: _flag, ...rest } = w;
    return rest;
  });
}

/**
 * Adds a new word to the end of a lesson. Returns `{ words }`, or `{ error }`
 * with something to show the person (empty, not a word, a repeat, or full).
 */
export function addWord(words, text) {
  const word = String(text || "")
    .replace(/[‘’`´]/g, "'")
    .replace(/[^\p{L}'\- ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!word || !/\p{L}/u.test(word)) return { error: "Type a word to add." };
  if (word.length > MAX_WORD_LENGTH) return { error: "That's too long for a spelling word." };
  if (words.some((w) => normaliseWord(w.word) === normaliseWord(word))) return { error: `"${word}" is already in this lesson.` };
  if (words.length >= MAX_WORDS) return { error: `A lesson can have up to ${MAX_WORDS} words.` };
  return { words: [...words, { word }] };
}
