// Cloudflare Pages Function backing the "Give feedback" form. Runs
// server-side on the same domain as the site — no separate backend
// service to stand up.
//
// One-time setup, in the Cloudflare Pages dashboard for this project
// (Settings -> Functions):
//   1. Create a KV namespace (Workers & Pages -> KV) and bind it to this
//      project as FEEDBACK_KV.
//   2. Add an environment variable ADMIN_PASSWORD (mark it "Encrypt") —
//      this is what unlocks the /admin/feedback page. Pick a long,
//      random value; anyone who has it can read every submission.
// Redeploy after either change, since Functions env bindings are read
// at deploy/build time.
//
// POST { category, message } -> stores one anonymous entry. To stop spam, a
// scrambled (hashed) copy of the sender's address is kept with a count for two
// days, apart from the message, and there are daily limits per address and for
// the whole site.
// GET with header "Authorization: Bearer <ADMIN_PASSWORD>" -> lists all
// entries, newest first. DELETE ?id=<id> with the same header removes one.

import { addOne, addressKey, countOf, refuseNonAdmin } from "../../src/lib/serverLimits.js";

export const DAILY_PER_ADDRESS = 5;
export const DAILY_SITE_FEEDBACK = 50;

const CATEGORIES = new Set(["feature", "bug", "feedback"]);
const MAX_MESSAGE_LENGTH = 4000;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const message = String(body?.message || "").trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!message) return json({ error: "Message is required." }, 400);
  const category = CATEGORIES.has(body?.category) ? body.category : "feedback";

  const day = new Date().toISOString().slice(0, 10);
  const mineKey = `rl:${day}:${await addressKey(request, `${day}|${env.ADMIN_PASSWORD || ""}`)}`;
  const siteKey = `rl:${day}:all`;
  if ((await countOf(env.FEEDBACK_KV, mineKey)) >= DAILY_PER_ADDRESS || (await countOf(env.FEEDBACK_KV, siteKey)) >= DAILY_SITE_FEEDBACK) {
    return json({ error: "limit" }, 429);
  }
  await addOne(env.FEEDBACK_KV, mineKey, 60 * 60 * 48);
  await addOne(env.FEEDBACK_KV, siteKey, 60 * 60 * 48);

  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const entry = { id, category, message, createdAt: new Date().toISOString() };
  await env.FEEDBACK_KV.put(`fb:${id}`, JSON.stringify(entry));

  return json({ ok: true });
}

export async function onRequestGet({ request, env }) {
  const refused = await refuseNonAdmin(request, env, env.FEEDBACK_KV);
  if (refused) return refused;

  const list = await env.FEEDBACK_KV.list({ prefix: "fb:" });
  const entries = (await Promise.all(list.keys.map((k) => env.FEEDBACK_KV.get(k.name, "json")))).filter(Boolean);
  entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return json({ entries });
}

export async function onRequestDelete({ request, env }) {
  const refused = await refuseNonAdmin(request, env, env.FEEDBACK_KV);
  if (refused) return refused;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return json({ error: "Missing id." }, 400);
  await env.FEEDBACK_KV.delete(`fb:${id}`);

  return json({ ok: true });
}
