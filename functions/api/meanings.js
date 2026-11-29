// Cloudflare Pages Function behind "Add meanings with AI" on a lesson of your own.
//
// POST /api/meanings  { words: ["because", ...] }   (up to 20 a time)
// returns { meanings: { "<word as sent>": { definition, sentence? } } }
//
// Words the AI isn't sure about, or whose meaning doesn't pass the checks, are
// simply left out of the reply. Nothing is stored on the server: the page saves
// what comes back in the lesson, on the device (and in the account if signed in,
// like the rest of the lesson). Asking needs a signed-in person, capped per
// person per day, and the Neurons used are added to the day's totals shown on
// /admin/dictation. Uses the same setup as dictation (bindings AI and
// DICTATION_KV, SUPABASE_URL and SUPABASE_ANON_KEY); see functions/api/dictation.js.

import { sentenceHasWord } from "../../src/lib/dictation.js";
import { blockedWords } from "../../src/lib/dictationVocab.js";
import { neuronsFor, recordStat, signedInUser } from "./dictation.js";

const MODEL = "@cf/meta/llama-3.1-8b-instruct-fp8-fast";
export const MAX_WORDS_PER_CALL = 20;
export const DAILY_MEANING_CALLS = 10;
const MAX_DEFINITION = 140;
const MAX_SENTENCE = 160;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

const wholeWord = (text, word) =>
  new RegExp(`(^|[^\\p{L}'])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}'])`, "iu").test(text);

function parse(reply) {
  let data = reply;
  if (typeof reply === "string") {
    const start = reply.indexOf("{");
    const end = reply.lastIndexOf("}");
    if (start < 0 || end < start) return [];
    try {
      data = JSON.parse(reply.slice(start, end + 1));
    } catch {
      return [];
    }
  }
  return data && Array.isArray(data.words) ? data.words : [];
}

/** Keeps only meanings that are usable and suitable; returns { meanings, kept }. */
export function checkMeanings(items, asked) {
  const byLower = new Map(asked.map((w) => [w.toLowerCase(), w]));
  const meanings = {};
  for (const item of items) {
    if (!item || typeof item.word !== "string") continue;
    const word = byLower.get(item.word.trim().toLowerCase());
    if (!word || meanings[word]) continue;
    const definition = typeof item.definition === "string" ? item.definition.replace(/\s+/g, " ").trim() : "";
    if (definition.length < 3 || definition.length > MAX_DEFINITION) continue;
    // A meaning that contains the word gives the answer away in "Guess from the meaning".
    if (wholeWord(definition, word)) continue;
    if (blockedWords(definition).length) continue;
    const out = { definition };
    const sentence = typeof item.sentence === "string" ? item.sentence.replace(/\s+/g, " ").trim() : "";
    if (sentence && sentence.length <= MAX_SENTENCE && sentenceHasWord(sentence, word) && blockedWords(sentence).length === 0) {
      out.sentence = sentence;
    }
    meanings[word] = out;
  }
  return meanings;
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }
  if (!env.AI || !env.DICTATION_KV) return json({ error: "Not set up." }, 503);

  const words = Array.isArray(body?.words)
    ? [...new Set(body.words.filter((w) => typeof w === "string").map((w) => w.trim()).filter((w) => w.length > 0 && w.length <= 40))].slice(0, MAX_WORDS_PER_CALL)
    : [];
  if (words.length === 0) return json({ error: "No words." }, 400);

  const who = await signedInUser(request, env);
  if (!who.id) return json({ error: "signin", reason: who.reason }, 401);
  const day = new Date().toISOString().slice(0, 10);
  const usageKey = `muse:${who.id}:${day}`;
  const used = Number(await env.DICTATION_KV.get(usageKey)) || 0;
  if (used >= DAILY_MEANING_CALLS) return json({ error: "limit" }, 429);

  const prompt = `You write short meanings for a children's spelling lesson, for children aged 5 to 11 in the UK.

Words: ${words.join(", ")}

For each word give:
- "definition": a clear, simple meaning in 4 to 12 words, in British English, that a primary-school child can understand. Do not use the word itself (or a form of it) in the meaning.
- "sentence": one short, friendly example sentence of 5 to 12 words that uses the word exactly as written.

If you are not sure a word is a real English word, or it is a person's or place's name, give empty strings for it. Everything must be suitable for young children: no swearing, rude words, violence or grown-up topics.

Reply with only JSON, no other text: {"words":[{"word":"...","definition":"...","sentence":"..."}]}`;

  let result;
  try {
    result = await env.AI.run(MODEL, { messages: [{ role: "user", content: prompt }], max_tokens: 900 });
  } catch {
    await recordStat(env, day, { failed: 1 });
    return json({ error: "failed" }, 502);
  }
  const reply = result && (result.response ?? result);
  const reported = result && result.usage;
  const usage =
    reported && Number.isFinite(reported.prompt_tokens) && Number.isFinite(reported.completion_tokens)
      ? { input: reported.prompt_tokens, output: reported.completion_tokens, estimated: false }
      : {
          input: Math.ceil(prompt.length / 4),
          output: Math.ceil((typeof reply === "string" ? reply : JSON.stringify(reply || "")).length / 4),
          estimated: true,
        };
  const meanings = checkMeanings(parse(reply), words);
  const count = Object.keys(meanings).length;
  await recordStat(env, day, {
    meaningCalls: 1,
    meaningWords: count,
    inputTokens: usage.input,
    outputTokens: usage.output,
    neurons: neuronsFor(usage),
    estimated: usage.estimated,
  });
  // A reply with nothing usable doesn't use up the person's allowance.
  if (count === 0) return json({ error: "failed" }, 502);
  await env.DICTATION_KV.put(usageKey, String(used + 1), { expirationTtl: 60 * 60 * 48 });
  return json({ meanings });
}
