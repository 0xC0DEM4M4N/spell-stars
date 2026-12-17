/** @jest-environment node */
import { MAX_LISTS, createList, loadLists, upsertList } from "../customLists";
import { MAX_SERIES, createSeries, deleteSeries, loadSeries, upsertSeries } from "../series";
import { SERIES_LINK_MAX_CHARS, buildSeriesShare, decodeSeriesShare, importSeries, isSeriesHash, planSeriesImport } from "../shareSeries";
import { buildShareUrl, decodeShare } from "../shareList";

if (typeof btoa !== "function") global.btoa = (s) => Buffer.from(s, "binary").toString("base64");
if (typeof atob !== "function") global.atob = (s) => Buffer.from(s, "base64").toString("binary");

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
}

const lesson = (n, extra = {}) => ({
  ...createList({
    id: "custom-" + String(100000 + n),
    name: "Lesson " + n,
    yearHint: "year2",
    words: [{ word: "badge", exampleSentence: "I wear a badge." }, { word: "edge" }],
  }),
  ...extra,
});

const SHARE_ID = "abc123def4";
const link = async (lessons, name = "Autumn") =>
  buildSeriesShare({ shareId: SHARE_ID, name, lessons, origin: "https://example.test" });
const hashOf = (url) => url.slice(url.indexOf("#"));
const packed = (payload) => "#s0." + Buffer.from(JSON.stringify(payload)).toString("base64url");

describe("series share links", () => {
  test("round trips the name, lessons, year hint and sentences", async () => {
    const { url, sentencesDropped } = await link([lesson(1), lesson(2)]);
    expect(sentencesDropped).toBe(false);
    expect(isSeriesHash(hashOf(url))).toBe(true);
    const back = await decodeSeriesShare(hashOf(url));
    expect(back.shareId).toBe(SHARE_ID);
    expect(back.name).toBe("Autumn");
    expect(back.lessons.map((l) => l.name)).toEqual(["Lesson 1", "Lesson 2"]);
    expect(back.lessons[0].yearHint).toBe("year2");
    expect(back.lessons[0].words).toEqual([{ word: "badge", exampleSentence: "I wear a badge." }, { word: "edge" }]);
  });

  test("works without compression support", async () => {
    const saved = global.CompressionStream;
    global.CompressionStream = undefined;
    try {
      const { url } = await link([lesson(1)]);
      expect(hashOf(url).startsWith("#s0.")).toBe(true);
      expect((await decodeSeriesShare(hashOf(url))).lessons).toHaveLength(1);
    } finally {
      global.CompressionStream = saved;
    }
  });

  test("drops sentences when the link would be too long", async () => {
    // Random-looking sentences, so compression can't hide the length.
    let seed = 7;
    const noise = () => {
      let out = "";
      for (let i = 0; i < 150; i++) {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        out += String.fromCharCode(97 + (seed % 26));
      }
      return out;
    };
    const lessons = Array.from({ length: 30 }, (_, n) =>
      lesson(n, { words: Array.from({ length: 10 }, (_, i) => ({ word: "word" + "abcdefghij"[i], exampleSentence: noise() })) }),
    );
    const out = await link(lessons);
    expect(out.sentencesDropped).toBe(true);
    expect(out.url.length).toBeLessThanOrEqual(SERIES_LINK_MAX_CHARS);
  });

  test("rejects damaged, hostile and empty links without throwing", async () => {
    for (const bad of ["", "#s1.", "#s1.!!!", "#s1.abcd", "#s0.abcd", "#s9.abcd", "#s0." + "a".repeat(300000)]) {
      expect(await decodeSeriesShare(bad)).toBeNull();
    }
    expect(await decodeSeriesShare(packed({ v: 1, s: SHARE_ID, n: "x", l: [] }))).toBeNull();
    expect(await decodeSeriesShare(packed({ v: 1, s: SHARE_ID, n: "x", l: [{ k: "a", n: "a", w: ["<script>", "123"] }] }))).toBeNull();
    const tooMany = Array.from({ length: 31 }, (_, i) => ({ k: "k" + i, n: "n", w: ["cat"] }));
    expect(await decodeSeriesShare(packed({ v: 1, s: SHARE_ID, n: "x", l: tooMany }))).toBeNull();
  });
});

test("a single-lesson link still reads back, cleaned", () => {
  const list = lesson(1, { words: [{ word: "badge", exampleSentence: "I wear a badge." }, { word: "Badge" }, { word: "edge" }] });
  expect(decodeShare(hashOf(buildShareUrl(list, "https://example.test").url))).toEqual({
    name: "Lesson 1",
    words: [{ word: "badge", exampleSentence: "I wear a badge." }, { word: "edge" }],
  });
});

describe("adding a shared series", () => {
  const shared = async (lessons) => decodeSeriesShare(hashOf((await link(lessons)).url));

  test("saves a copy with its lessons in order", async () => {
    const storage = memoryStorage();
    const out = await importSeries(storage, await shared([lesson(1), lesson(2)]), { name: "Mine" });
    expect(out).toMatchObject({ ok: true, added: 2 });
    const [series] = loadSeries(storage);
    expect(series.name).toBe("Mine");
    expect(series.source.shareId).toBe(SHARE_ID);
    const names = series.listIds.map((id) => loadLists(storage).find((l) => l.id === id).name);
    expect(names).toEqual(["Lesson 1", "Lesson 2"]);
  });

  test("a newer link adds only what's missing and never overwrites", async () => {
    const storage = memoryStorage();
    await importSeries(storage, await shared([lesson(1)]));
    const [mine] = loadLists(storage);
    upsertList(storage, { ...mine, name: "Renamed by me" });
    const out = await importSeries(storage, await shared([lesson(1), lesson(2)]));
    expect(out).toMatchObject({ ok: true, added: 1 });
    expect(loadSeries(storage)).toHaveLength(1);
    expect(loadLists(storage).map((l) => l.name).sort()).toEqual(["Lesson 2", "Renamed by me"]);
  });

  test("after deleting the series, its lessons are reused rather than copied again", async () => {
    const storage = memoryStorage();
    const data = await shared([lesson(1)]);
    const first = await importSeries(storage, data);
    deleteSeries(storage, first.seriesId);
    expect(await importSeries(storage, data)).toMatchObject({ ok: true, added: 0 });
    expect(loadLists(storage)).toHaveLength(1);
    expect(loadSeries(storage)).toHaveLength(1);
  });

  test("opening your own link finds nothing to add", async () => {
    const storage = memoryStorage();
    const mine = lesson(1);
    upsertList(storage, mine);
    upsertSeries(storage, { ...createSeries({ name: "Autumn", listIds: [mine.id] }), source: { shareId: SHARE_ID } });
    const plan = planSeriesImport(await shared([mine]), loadLists(storage), loadSeries(storage));
    expect(plan.missing).toEqual([]);
  });

  test("saves nothing when there isn't room for every lesson", async () => {
    const storage = memoryStorage();
    for (let i = 0; i < MAX_LISTS - 1; i++) upsertList(storage, lesson(500 + i));
    const out = await importSeries(storage, await shared([lesson(1), lesson(2)]));
    expect(out.ok).toBe(false);
    expect(out.error).toMatch(/room for 1/);
    expect(loadLists(storage)).toHaveLength(MAX_LISTS - 1);
    expect(loadSeries(storage)).toEqual([]);
  });

  test("saves nothing when the series limit is reached", async () => {
    const storage = memoryStorage();
    for (let i = 0; i < MAX_SERIES; i++) upsertSeries(storage, createSeries({ name: "S" + i, id: "series-" + (1000 + i) }));
    const out = await importSeries(storage, await shared([lesson(1)]));
    expect(out.ok).toBe(false);
    expect(loadLists(storage)).toEqual([]);
  });
});
