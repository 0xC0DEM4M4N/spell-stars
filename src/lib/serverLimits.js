// Daily and hourly limits for the Cloudflare Pages Functions, counted in KV.
//
// KV isn't transactional, so requests arriving in the same instant can slip a
// little past a limit. Good enough to stop a script running up the free
// allowance; a hard guarantee would need a Durable Object.

const DAY = 60 * 60 * 24;

export const DAILY_SITE_AI_CALLS = 150;
export const ADMIN_TRIES_PER_HOUR = 10;

const json = (data, status) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

export const countOf = async (kv, key) => Number(await kv.get(key)) || 0;
export const addOne = async (kv, key, ttl) => kv.put(key, String((await countOf(kv, key)) + 1), { expirationTtl: ttl });

// Counts one AI request against the person and the whole site, before the AI is
// asked, so requests that fail count too. False if either limit is used up.
export async function takeAiCall(kv, personKey, personLimit, day) {
  const siteKey = `ai:${day}`;
  if ((await countOf(kv, personKey)) >= personLimit) return false;
  if ((await countOf(kv, siteKey)) >= DAILY_SITE_AI_CALLS) return false;
  await addOne(kv, personKey, DAY * 2);
  await addOne(kv, siteKey, DAY * 2);
  return true;
}

// The caller's address, scrambled, so limits can be counted without storing it.
export async function addressKey(request, salt = "") {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}|${ip}`));
  return [...new Uint8Array(bytes)].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Null if the request carries the admin password, else the response to send.
// Wrong passwords are counted per address, and too many locks it out for a while.
export async function refuseNonAdmin(request, env, kv) {
  const password = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!env.ADMIN_PASSWORD || !password) return json({ error: "Unauthorized" }, 401);
  const key = `adminfail:${await addressKey(request, env.ADMIN_PASSWORD)}`;
  if ((await countOf(kv, key)) >= ADMIN_TRIES_PER_HOUR) return json({ error: "locked" }, 429);
  if (password === env.ADMIN_PASSWORD) return null;
  await addOne(kv, key, 60 * 60);
  return json({ error: "Unauthorized" }, 401);
}
