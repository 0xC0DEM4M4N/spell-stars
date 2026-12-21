/** @jest-environment node */
import { webcrypto } from "crypto";
import { TextEncoder } from "util";
import { ADMIN_TRIES_PER_HOUR, DAILY_SITE_AI_CALLS, refuseNonAdmin, takeAiCall } from "../serverLimits";
import { DAILY_PER_ADDRESS, DAILY_SITE_FEEDBACK, onRequestPost } from "../../../functions/api/feedback.js";

beforeAll(() => {
  global.TextEncoder = TextEncoder;
  if (!global.crypto?.subtle) Object.defineProperty(global, "crypto", { value: webcrypto, configurable: true });
  if (!global.Response) {
    global.Response = class {
      constructor(body, init = {}) {
        this.body = body;
        this.status = init.status || 200;
      }
    };
  }
});

const makeKv = () => {
  const store = new Map();
  return { store, get: async (k) => store.get(k) ?? null, put: async (k, v) => void store.set(k, v) };
};
const request = (ip, password, body) => ({
  headers: { get: (h) => (h === "CF-Connecting-IP" ? ip : h === "Authorization" && password ? `Bearer ${password}` : null) },
  json: async () => body,
});

test("AI requests stop at the person's limit and at the site's", async () => {
  const kv = makeKv();
  expect(await takeAiCall(kv, "use:a", 1, "d")).toBe(true);
  expect(await takeAiCall(kv, "use:a", 1, "d")).toBe(false);
  kv.store.set("ai:d", String(DAILY_SITE_AI_CALLS));
  expect(await takeAiCall(kv, "use:b", 1, "d")).toBe(false);
  expect(kv.store.has("use:b")).toBe(false);
});

test("repeated wrong admin passwords lock that address out, even with the right one", async () => {
  const kv = makeKv();
  const env = { ADMIN_PASSWORD: "right" };
  expect(await refuseNonAdmin(request("1.1.1.1", "right"), env, kv)).toBeNull();
  for (let i = 0; i < ADMIN_TRIES_PER_HOUR; i++) {
    expect((await refuseNonAdmin(request("1.1.1.1", "guess"), env, kv)).status).toBe(401);
  }
  expect((await refuseNonAdmin(request("1.1.1.1", "right"), env, kv)).status).toBe(429);
  expect(await refuseNonAdmin(request("2.2.2.2", "right"), env, kv)).toBeNull();
});

test("feedback is limited per address and for the site, without storing the address", async () => {
  const env = { FEEDBACK_KV: makeKv() };
  const send = (ip) => onRequestPost({ request: request(ip, null, { message: "hello" }), env });
  for (let i = 0; i < DAILY_PER_ADDRESS; i++) expect((await send("1.1.1.1")).status).toBe(200);
  expect((await send("1.1.1.1")).status).toBe(429);
  expect((await send("2.2.2.2")).status).toBe(200);
  expect(JSON.stringify([...env.FEEDBACK_KV.store])).not.toContain("1.1.1.1");
  env.FEEDBACK_KV.store.set(`rl:${new Date().toISOString().slice(0, 10)}:all`, String(DAILY_SITE_FEEDBACK));
  expect((await send("3.3.3.3")).status).toBe(429);
});
