// Working through a series: which lesson a learner is on, and the pooled
// "Everything so far" review.
//
// Word progress stays with each lesson (`spellstars.<list id>.progress`), so
// the series page and the lesson page always agree. The current lesson is kept
// as `currentWeek` (its position, from 1) under `spellstars.<series id>.progress`,
// per learner, so it travels in a backup like a year's current week.

import { listToEntries } from "./customLists";
import { PROGRESS_VERSION, loadProgress, recordAttempt, revertAttempt, saveProgress, todayISO } from "./srs";
import { normaliseWord } from "./wordKey";

/** A lesson position kept inside 1..count. */
export const clampPosition = (position, count) => Math.min(Math.max(1, position || 1), Math.max(1, count));

export const loadPosition = (seriesId, learnerId) => loadProgress(seriesId, learnerId).currentWeek || 1;

export function savePosition(seriesId, position, learnerId) {
  const progress = loadProgress(seriesId, learnerId);
  saveProgress(seriesId, { ...progress, v: PROGRESS_VERSION, currentWeek: position }, learnerId);
}

/** The lesson a word's progress key belongs to ("custom-abc123:badge"). */
export const listIdForKey = (wordKey) => String(wordKey).split(":")[0];

export function recordLessonAttempt(listId, wordKey, correct, learnerId) {
  const next = recordAttempt(loadProgress(listId, learnerId), wordKey, correct, todayISO());
  saveProgress(listId, { ...next, v: PROGRESS_VERSION }, learnerId);
}

/** Takes back a ticked offline step: `prev` maps word keys to their old state. */
export function revertLessonAttempts(listId, prev, learnerId) {
  let next = loadProgress(listId, learnerId);
  for (const [wordKey, state] of Object.entries(prev || {})) next = revertAttempt(next, wordKey, state);
  saveProgress(listId, { ...next, v: PROGRESS_VERSION }, learnerId);
}

/** Every word in lessons 1..position, once each. A word that is in several
 * lessons counts for the latest of them. */
export function reviewPool(lessons, position) {
  const byWord = new Map();
  for (const list of lessons.slice(0, position)) {
    for (const entry of listToEntries(list)) byWord.set(normaliseWord(entry.word), entry);
  }
  return [...byWord.values()];
}

/** The pooled words' progress, gathered from the lessons they belong to. */
export function reviewProgress(pool, learnerId) {
  const words = {};
  const loaded = new Map();
  for (const entry of pool) {
    const listId = listIdForKey(entry.wordKey);
    if (!loaded.has(listId)) loaded.set(listId, loadProgress(listId, learnerId).words);
    const state = loaded.get(listId)[entry.wordKey];
    if (state) words[entry.wordKey] = state;
  }
  return { v: PROGRESS_VERSION, currentWeek: 1, words };
}
