// Sharing a series: its lessons are packed into a link, and whoever opens it
// gets their own copy (see pages/SharedSeries.jsx).
//
// As with single lessons (shareList.js), everything travels in the URL's
// #hash, so nothing is stored on a server. Only the series name, and each
// lesson's name, year hint, words and example sentences are shared. Never
// progress or learner names. A link is untrusted input.
//
//   /shared#s1.<base64url(deflate-raw(JSON))>   compressed
//   /shared#s0.<base64url(JSON)>                when the browser can't compress
//
// Each shared series carries a `shareId`, and each lesson a `key`. Both are
// saved with the copy, so opening a newer link adds only the missing lessons.

import { z } from "zod";
import {
  MAX_LISTS,
  MAX_NAME_LENGTH,
  MAX_WORDS,
  SHARE_ID_RE,
  SHARE_KEY_RE,
  createList,
  loadLists,
  saveLists,
} from "./customLists";
import {
  MAX_SERIES,
  MAX_SERIES_LESSONS,
  MAX_SERIES_NAME,
  createSeries,
  loadSeries,
  upsertSeries,
} from "./series";
import { SHARE_PATH, cleanSharedWords } from "./shareList";
import { canCompress, canDecompress, fromBase64Url, streamBytes, toBase64Url } from "./syncSnapshot";

export const SERIES_LINK_MAX_CHARS = 6000; // longer links break in some chat and email apps
export const SERIES_QR_MAX_CHARS = 1100; // denser codes are hard to scan
const MAX_HASH_CHARS = 200_000;
const MAX_JSON_BYTES = 512 * 1024;

const SERIES_HASH_RE = /^#?(s[01])\.([A-Za-z0-9_-]+)$/;

export const isSeriesHash = (hash) => /^#?s[01]\./.test(String(hash || ""));

const packedSchema = z.object({
  v: z.literal(1),
  s: z.string().regex(SHARE_ID_RE),
  n: z.string().max(200),
  l: z
    .array(
      z.object({
        k: z.string().regex(SHARE_KEY_RE),
        n: z.string().max(200),
        y: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable().optional(),
        w: z.array(z.union([z.string(), z.tuple([z.string(), z.string()])])).max(500),
      }),
    )
    .min(1)
    .max(MAX_SERIES_LESSONS),
});

export function makeShareId(random = Math.random) {
  let id = "";
  for (let i = 0; i < 10; i++) id += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(random() * 36)];
  return id;
}

/** The lesson's key within a shared series. A received lesson keeps the key
 * it arrived with, so sharing a copy on doesn't duplicate anything. */
export const lessonKey = (list) => (list.source && list.source.key) || list.id;

async function pack(payload) {
  const json = new TextEncoder().encode(JSON.stringify(payload));
  if (canCompress()) {
    try {
      return "s1." + toBase64Url(await streamBytes(json, new CompressionStream("deflate-raw")));
    } catch (err) {
      // fall through to the uncompressed form
    }
  }
  return "s0." + toBase64Url(json);
}

/**
 * The link for a series. `name` is what the other person will see.
 *
 * Example sentences are left out if the link would be too long for chat apps.
 *
 * @returns {Promise<{ url: string, sentencesDropped: boolean, tooLong: boolean,
 *                     qrUrl: string|null, qrSentencesDropped: boolean }>}
 */
export async function buildSeriesShare({ shareId, name, lessons, origin }) {
  const base = origin + SHARE_PATH + "#";
  const urlFor = async (withSentences) =>
    base +
    (await pack({
      v: 1,
      s: shareId,
      n: name,
      l: lessons.slice(0, MAX_SERIES_LESSONS).map((list) => ({
        k: lessonKey(list),
        n: list.name,
        y: list.yearHint,
        w: list.words.map((w) => (withSentences && w.exampleSentence ? [w.word, w.exampleSentence] : w.word)),
      })),
    }));

  const hasSentences = lessons.some((l) => l.words.some((w) => w.exampleSentence));
  const full = await urlFor(true);
  const bare = hasSentences ? await urlFor(false) : full;
  const url = full.length <= SERIES_LINK_MAX_CHARS ? full : bare;
  const qrUrl = [full, bare].find((u) => u.length <= SERIES_QR_MAX_CHARS) || null;
  return {
    url,
    sentencesDropped: url !== full,
    tooLong: url.length > SERIES_LINK_MAX_CHARS,
    qrUrl,
    qrSentencesDropped: qrUrl !== null && qrUrl !== full,
  };
}

/**
 * Reads a shared series link's hash. Resolves to
 * { shareId, name, lessons: [{ key, name, yearHint, words }] }, or null if the
 * link is damaged or empty. Never rejects.
 */
export async function decodeSeriesShare(hash) {
  try {
    const raw = String(hash || "");
    if (raw.length > MAX_HASH_CHARS) return null;
    const match = SERIES_HASH_RE.exec(raw);
    if (!match) return null;
    let bytes = fromBase64Url(match[2]);
    if (match[1] === "s1") {
      if (!canDecompress()) return null;
      bytes = await streamBytes(bytes, new DecompressionStream("deflate-raw"), MAX_JSON_BYTES);
    } else if (bytes.length > MAX_JSON_BYTES) {
      return null;
    }
    const parsed = packedSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    if (!parsed.success) return null;

    const tidy = (text, max, fallback) => text.replace(/\s+/g, " ").trim().slice(0, max) || fallback;
    const seen = new Set();
    const lessons = [];
    for (const item of parsed.data.l) {
      if (seen.has(item.k)) continue;
      const words = cleanSharedWords(item.w).slice(0, MAX_WORDS);
      if (words.length === 0) continue;
      seen.add(item.k);
      lessons.push({ key: item.k, name: tidy(item.n, MAX_NAME_LENGTH, "Shared lesson"), yearHint: item.y || null, words });
    }
    if (lessons.length === 0) return null;
    return { shareId: parsed.data.s, name: tidy(parsed.data.n, MAX_SERIES_NAME, "Shared series"), lessons };
  } catch (err) {
    return null;
  }
}

/**
 * What adding a shared series would do on this device, without changing
 * anything.
 *
 * @returns {{ series: object|null, ids: (string|null)[], missing: object[] }}
 *   `series` is the copy already here (if any), `ids` the lesson id already
 *   held for each shared lesson (null = not here), `missing` the lessons
 *   that would be created.
 */
export function planSeriesImport(shared, lists, allSeries) {
  const series = allSeries.find((s) => s.source && s.source.shareId === shared.shareId) || null;
  const ids = shared.lessons.map((lesson) => {
    const copy = lists.find((l) => l.source && l.source.shareId === shared.shareId && l.source.key === lesson.key);
    if (copy) return copy.id;
    // The person who shared it, opening their own link.
    if (series && series.listIds.includes(lesson.key) && lists.some((l) => l.id === lesson.key)) return lesson.key;
    return null;
  });
  return { series, ids, missing: shared.lessons.filter((lesson, i) => !ids[i]) };
}

/**
 * Saves a shared series: all of it or none of it. Lessons already here are
 * reused and never overwritten; new ones go at the end of the series.
 *
 * `prepareWords` may fill in meanings before a new lesson is saved.
 *
 * @returns {Promise<{ ok: true, seriesId: string, added: number } | { ok: false, error: string }>}
 */
export async function importSeries(storage, shared, { name, prepareWords, now = new Date() } = {}) {
  const prepared = new Map();
  if (prepareWords) {
    for (const lesson of shared.lessons) prepared.set(lesson.key, await prepareWords(lesson.words));
  }

  // Read only after the awaits above, so nothing saved meanwhile is lost.
  const lists = loadLists(storage);
  const allSeries = loadSeries(storage);
  const plan = planSeriesImport(shared, lists, allSeries);

  if (lists.length + plan.missing.length > MAX_LISTS) {
    const spare = MAX_LISTS - lists.length;
    return {
      ok: false,
      error:
        "This series needs " + plan.missing.length + " more lessons, and there is room for " + spare +
        ". Delete some lessons you no longer need, then open the link again.",
    };
  }
  if (!plan.series && allSeries.length >= MAX_SERIES) {
    return { ok: false, error: "You have " + MAX_SERIES + " series, the most this browser keeps. Delete one, then open the link again." };
  }

  const taken = lists.map((l) => l.id);
  const created = [];
  const ids = shared.lessons.map((lesson, i) => {
    if (plan.ids[i]) return plan.ids[i];
    const list = createList({
      name: lesson.name,
      yearHint: lesson.yearHint,
      words: prepared.get(lesson.key) || lesson.words,
      existingIds: taken,
      now,
    });
    list.source = { shareId: shared.shareId, key: lesson.key };
    taken.push(list.id);
    created.push(list);
    return list.id;
  });

  const current = plan.series ? plan.series.listIds.filter((id) => lists.some((l) => l.id === id)) : [];
  const listIds = [...current, ...ids.filter((id) => !current.includes(id))];
  if (listIds.length > MAX_SERIES_LESSONS) {
    return { ok: false, error: "A series holds up to " + MAX_SERIES_LESSONS + " lessons. Take some out of your copy, then open the link again." };
  }

  const saved = saveLists(storage, [...lists, ...created]);
  if (!saved.ok) return saved;

  const stamp = now.toISOString();
  const series = plan.series
    ? { ...plan.series, listIds, updatedAt: stamp }
    : {
        ...createSeries({
          name: String(name || "").trim() || shared.name,
          listIds,
          existingIds: allSeries.map((s) => s.id),
          now,
        }),
        source: { shareId: shared.shareId, importedAt: stamp },
      };
  const filed = upsertSeries(storage, series);
  if (!filed.ok) {
    saveLists(storage, lists);
    return filed;
  }
  return { ok: true, seriesId: series.id, added: created.length };
}
