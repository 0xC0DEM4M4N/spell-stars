import { fillMissingMeanings, mergeMeanings, wordsMissingMeanings } from "../meanings";
import { checkMeanings, onRequestPost, DAILY_MEANING_CALLS } from "../../../functions/api/meanings.js";

describe("merging meanings into a lesson", () => {
  const words = [
    { word: "cat", definition: "My own meaning" },
    { word: "dog" },
    { word: "fish", exampleSentence: "I have a fish." },
  ];
  test("only words without a meaning are listed as missing", () => {
    expect(wordsMissingMeanings(words).map((w) => w.word)).toEqual(["dog", "fish"]);
  });
  test("never replaces a meaning or a sentence the person wrote", () => {
    const { words: out, filled } = mergeMeanings(words, {
      cat: { definition: "ai cat", sentence: "ai cat sentence" },
      dog: { definition: "A friendly animal that barks.", sentence: "The dog ran." },
      fish: { definition: "An animal that swims.", sentence: "ai fish sentence" },
    });
    expect(filled).toBe(2);
    expect(out[0]).toEqual(words[0]);
    expect(out[1]).toEqual({ word: "dog", definition: "A friendly animal that barks.", exampleSentence: "The dog ran.", aiGenerated: true });
    expect(out[2].exampleSentence).toBe("I have a fish.");
    expect(out[0].aiGenerated).toBeUndefined();
  });
});

describe("fillMissingMeanings", () => {
  const many = Array.from({ length: 45 }, (_, i) => ({ word: "word" + i }));
  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

  test("asks 20 words at a time and fills what comes back", async () => {
    const fetcher = jest.fn(async (url, init) => {
      const asked = JSON.parse(init.body).words;
      return reply({ meanings: Object.fromEntries(asked.map((w) => [w, { definition: "meaning of " + w.slice(-1) }])) });
    });
    const out = await fillMissingMeanings(many, { token: "t", fetcher });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(out.filled).toBe(45);
    expect(out.error).toBeUndefined();
    expect(fetcher.mock.calls[0][1].headers.Authorization).toBe("Bearer t");
  });
  test("stops at the first problem and keeps what it had", async () => {
    let n = 0;
    const fetcher = jest.fn(async (url, init) => {
      n++;
      if (n === 2) return reply({ error: "limit" }, 429);
      const asked = JSON.parse(init.body).words;
      return reply({ meanings: Object.fromEntries(asked.map((w) => [w, { definition: "a meaning" }])) });
    });
    const out = await fillMissingMeanings(many, { token: "t", fetcher });
    expect(out.error).toBe("limit");
    expect(out.filled).toBe(20);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  test("signed out is reported", async () => {
    const out = await fillMissingMeanings(many, { fetcher: async () => reply({ error: "signin" }, 401) });
    expect(out.error).toBe("signin");
    expect(out.filled).toBe(0);
  });
});

describe("the server checks meanings", () => {
  const asked = ["because", "Tuesday", "zzzx"];
  test("keeps good ones, drops ones that give the word away, are rude or are for other words", () => {
    const m = checkMeanings(
      [
        { word: "because", definition: "For the reason that.", sentence: "I smiled because it was sunny." },
        { word: "Tuesday", definition: "The day of the week after Tuesday." },
        { word: "zzzx", definition: "" },
        { word: "other", definition: "Not asked for." },
        { word: "because", definition: "A duplicate of the first." },
      ],
      asked,
    );
    expect(Object.keys(m)).toEqual(["because"]);
    expect(m.because.sentence).toBe("I smiled because it was sunny.");
  });
  test("drops a sentence that lacks the word, or has bad language, but keeps the meaning", () => {
    const m = checkMeanings(
      [
        { word: "because", definition: "For the reason that.", sentence: "It was nice." },
        { word: "Tuesday", definition: "The day after Monday.", sentence: "What the hell on Tuesday." },
      ],
      asked,
    );
    expect(m.because).toEqual({ definition: "For the reason that." });
    expect(m.Tuesday).toEqual({ definition: "The day after Monday." });
  });
  test("a rude meaning is dropped", () => {
    expect(checkMeanings([{ word: "because", definition: "Damn good reason." }], asked)).toEqual({});
  });
});

describe("the meanings endpoint", () => {
  const makeEnv = (aiReply) => {
    const store = new Map();
    return {
      env: {
        SUPABASE_URL: "https://x.supabase.co",
        SUPABASE_ANON_KEY: "k",
        DICTATION_KV: {
          get: async (k, t) => (store.has(k) ? (t === "json" ? JSON.parse(store.get(k)) : store.get(k)) : null),
          put: async (k, v) => void store.set(k, v),
        },
        AI: { run: jest.fn(async () => ({ response: JSON.stringify(aiReply), usage: { prompt_tokens: 200, completion_tokens: 100 } })) },
      },
      store,
    };
  };
  const call = (env, body, token = "good") =>
    onRequestPost({
      request: { headers: { get: (h) => (h.toLowerCase() === "authorization" && token ? "Bearer " + token : "") }, json: async () => body },
      env,
    });
  beforeEach(() => {
    global.fetch = jest.fn(async (url, init) =>
      String(url).includes("/auth/v1/user") && init.headers.Authorization === "Bearer good"
        ? { ok: true, json: async () => ({ id: "u1" }) }
        : { ok: false, json: async () => ({}) },
    );
  });

  test("needs a sign-in, and says why", async () => {
    const { env } = makeEnv({ words: [] });
    const res = await call(env, { words: ["because"] }, "");
    expect(res.status).toBe(401);
    expect((await res.json()).reason).toBe("no_token");
    expect(env.AI.run).not.toHaveBeenCalled();
  });
  test("returns checked meanings and records the usage", async () => {
    const { env, store } = makeEnv({ words: [{ word: "because", definition: "For the reason that.", sentence: "I smiled because it was sunny." }] });
    const res = await call(env, { words: ["because", "because", ""] });
    expect(res.status).toBe(200);
    expect((await res.json()).meanings.because.definition).toBe("For the reason that.");
    const stat = JSON.parse([...store].find(([k]) => k.startsWith("stat:"))[1]);
    expect(stat.meaningWords).toBe(1);
    expect(stat.neurons).toBeGreaterThan(0);
    expect(env.AI.run.mock.calls[0][1].messages[0].content).toMatch(/Words: because\n/);
  });
  test("has a daily limit per person", async () => {
    const { env } = makeEnv({ words: [{ word: "because", definition: "For the reason that." }] });
    for (let i = 0; i < DAILY_MEANING_CALLS; i++) expect((await call(env, { words: ["because"] })).status).toBe(200);
    expect((await call(env, { words: ["because"] })).status).toBe(429);
  });
  test("nothing usable is a failure, and still counts towards the allowance", async () => {
    const { env, store } = makeEnv({ words: [{ word: "zzzx", definition: "" }] });
    expect((await call(env, { words: ["zzzx"] })).status).toBe(502);
    expect([...store.keys()].some((k) => k.startsWith("muse:"))).toBe(true);
  });
});

import { filterWords, markChecked, meaningCounts, setDefinition, setSentence } from "../meanings";
import { listSchema } from "../customLists";

describe("flagging and checking AI-written meanings", () => {
  const filled = mergeMeanings([{ word: "cat" }, { word: "dog", definition: "Mine" }, { word: "fish" }], {
    cat: { definition: "A small furry pet.", sentence: "The cat sat." },
  }).words;

  test("words filled by the AI are flagged, and the person's own are not", () => {
    expect(filled[0].aiGenerated).toBe(true);
    expect(filled[1].aiGenerated).toBeUndefined();
    expect(meaningCounts(filled)).toEqual({ total: 3, missing: 1, unchecked: 1 });
  });
  test("filters: all, no meaning, AI-written", () => {
    expect(filterWords(filled, "all")).toHaveLength(3);
    expect(filterWords(filled, "missing").map((w) => w.word)).toEqual(["fish"]);
    expect(filterWords(filled, "unchecked").map((w) => w.word)).toEqual(["cat"]);
  });
  test("changing the meaning counts as checking it; the sentence alone does not", () => {
    expect(setSentence(filled, "cat", "My cat sat.")[0].aiGenerated).toBe(true);
    const edited = setDefinition(filled, "cat", "A pet that purrs.");
    expect(edited[0]).toEqual({ word: "cat", definition: "A pet that purrs.", exampleSentence: "The cat sat." });
    expect(setDefinition(filled, "cat", "A small furry pet.")[0].aiGenerated).toBe(true); // unchanged
  });
  test("typing a meaning for a word that has none, and clearing one", () => {
    expect(setDefinition(filled, "fish", "An animal that swims.")[2]).toEqual({ word: "fish", definition: "An animal that swims." });
    expect(setDefinition(filled, "dog", "")[1]).toEqual({ word: "dog" });
  });
  test("marking checked clears the flag for one word or for all", () => {
    expect(markChecked(filled, "cat")[0].aiGenerated).toBeUndefined();
    expect(markChecked(filled)[0].aiGenerated).toBeUndefined();
    expect(markChecked(filled, "dog")[0].aiGenerated).toBe(true);
  });
  test("the flag survives being saved in a lesson", () => {
    const parsed = listSchema.safeParse({ id: "custom-abc123", name: "x", yearHint: null, words: filled, createdAt: "a", updatedAt: "b" });
    expect(parsed.success).toBe(true);
    expect(parsed.data.words[0].aiGenerated).toBe(true);
  });
});

import { addWord } from "../meanings";

describe("adding a word to a lesson", () => {
  test("adds it at the end, tidied up", () => {
    expect(addWord([{ word: "cat" }], "  dog! ").words).toEqual([{ word: "cat" }, { word: "dog" }]);
  });
  test("refuses an empty word, a repeat, a long one, and a full lesson", () => {
    expect(addWord([], "  ").error).toBeTruthy();
    expect(addWord([{ word: "Cat" }], "cat").error).toMatch(/already/);
    expect(addWord([], "x".repeat(60)).error).toMatch(/too long/);
    expect(addWord(Array.from({ length: 50 }, (_, i) => ({ word: "w" + String.fromCharCode(97 + (i % 26)) + i })), "extra").error).toMatch(/up to 50/);
  });
});
