import { webcrypto } from "crypto";
import QRCode from "qrcode";
import { CLASS_SIZE, CODE_LETTERS, MAX_CLASSES, loadMemberships, makeCode, readCode, readNames, removeMembership, saveMembership, schoolYear, shortName, showCode } from "../classes";
import { createLocalStore } from "../classStoreLocal";
import { joinCardSheet, packCard, unpackCard } from "../joinCards";

beforeAll(() => {
  if (!global.crypto?.getRandomValues || !global.crypto?.randomUUID) Object.defineProperty(global, "crypto", { value: webcrypto, configurable: true });
});
const memory = () => {
  const data = {};
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; } };
};

describe("join codes", () => {
  test("have nine letters and no vowels, and read back however they're typed", () => {
    const seen = new Set();
    for (let i = 0; i < 500; i++) {
      const code = makeCode(seen);
      expect(code).toMatch(new RegExp(`^[${CODE_LETTERS}]{9}$`));
      seen.add(code);
      expect(readCode(showCode(code))).toBe(code);
      expect(readCode(` ${showCode(code).toLowerCase().replace(/-/g, " ")} `)).toBe(code);
    }
    expect(seen.size).toBe(500);
    ["", "BKM", "AEIOUAEIO", "BKM47TXRDB"].forEach((bad) => expect(readCode(bad)).toBeNull());
    expect(showCode("BKM47TXRD")).toBe("BKM-47T-XRD");
  });
});

describe("reading a register", () => {
  test("never keeps a surname", () => {
    expect(shortName("Maya Patel")).toBe("Maya P");
    expect(shortName("Patel, Maya")).toBe("Maya P");
    expect(shortName("3. Tom de la Cruz")).toBe("Tom C");
    expect(shortName("Zoë O'Brien")).toBe("Zoë O");
    expect(shortName("Maya")).toBe("Maya");
    expect(shortName("Maya P")).toBe("Maya P");
    expect(shortName("  ")).toBe("");
  });

  test("tells two children with the same name apart, and stops at a full class", () => {
    expect(readNames("Maya Patel\nMaya Price\n\nBen", ["ben"])).toEqual({ names: ["Maya P", "Maya P 2", "Ben 2"], shortened: 2, numbered: 2, extra: 0 });
    const many = Array.from({ length: 40 }, (_, i) => `Child${i}`).join("\n");
    expect(readNames(many).names).toHaveLength(CLASS_SIZE);
    expect(readNames(many).extra).toBe(5);
    expect(readNames("Late", Array(35).fill("x")).names).toEqual([]);
  });
});

describe("a class kept in the browser", () => {
  test("make it, fill it, change it, join it, delete it", async () => {
    const storage = memory();
    const store = createLocalStore(storage);
    expect((await store.create({ name: "  ", yearSlug: "year3" })).ok).toBe(false);
    const { group } = await store.create({ name: " Oak  class ", yearSlug: "year3" });
    expect(group.name).toBe("Oak class");
    await store.addSpellers(group.id, ["Maya", "Ben"]);
    let [oak] = (await store.list()).classes;
    const [maya, ben] = oak.spellers;
    expect(maya.code).not.toBe(ben.code);
    expect((await store.renameSpeller(oak.id, ben.id, "maya")).ok).toBe(false);
    expect((await store.renameSpeller(oak.id, ben.id, "Benji Smith")).ok).toBe(true);

    expect((await store.card(maya.code)).card).toEqual({ code: maya.code, name: "Maya", className: "Oak class", yearSlug: "year3" });
    await store.join(maya.code);
    [oak] = (await store.list()).classes;
    expect(oak.spellers.map((s) => [s.name, Boolean(s.joinedAt)])).toEqual([["Maya", true], ["Benji S", false]]);

    await store.newCard(oak.id, maya.id);
    expect((await store.card(maya.code)).card).toBeNull();
    expect((await store.addSpellers(oak.id, Array.from({ length: 34 }, (_, i) => `C${i}`))).ok).toBe(false);
    await store.removeSpeller(oak.id, ben.id);
    await store.remove(oak.id);
    expect((await store.list()).classes).toEqual([]);
    storage.data["spellstars.tryClasses"] = "{broken";
    expect((await store.list()).classes).toEqual([]);
  });

  test("archiving stops the cards and any changes, and can be undone", async () => {
    const store = createLocalStore(memory());
    const { group } = await store.create({ name: "Oak", yearSlug: "year3" });
    await store.addSpellers(group.id, ["Maya"]);
    const [maya] = (await store.list()).classes[0].spellers;
    await store.archive(group.id);
    expect((await store.list()).classes[0].archivedAt).toBeTruthy();
    expect((await store.card(maya.code)).card).toBeNull();
    expect((await store.addSpellers(group.id, ["Ben"])).ok).toBe(false);
    expect((await store.renameSpeller(group.id, maya.id, "May")).ok).toBe(false);
    expect((await store.update(group.id, { name: "Ash", yearSlug: "year3" })).ok).toBe(false);

    // Archived classes don't use up a place, but bringing one back needs one.
    for (let i = 0; i < MAX_CLASSES; i++) expect((await store.create({ name: `C${i}`, yearSlug: "year1" })).ok).toBe(true);
    expect((await store.create({ name: "one more", yearSlug: "year1" })).ok).toBe(false);
    expect((await store.bringBack(group.id)).ok).toBe(false);
    await store.archive((await store.list()).classes[1].id);
    expect((await store.bringBack(group.id)).ok).toBe(true);
    expect((await store.card(maya.code)).card.name).toBe("Maya");
  });

  test("a class belongs to the school year it was made in", () => {
    expect(schoolYear("2026-12-31T12:00:00Z")).toBe("2026 to 2027");
    expect(schoolYear("2027-07-20T12:00:00Z")).toBe("2026 to 2027");
    expect(schoolYear("2027-08-28T12:00:00Z")).toBe("2027 to 2028");
  });

  test("one card belongs to one child on a device", () => {
    const storage = memory();
    const card = { code: "BKM47TXRD", name: "Maya", className: "Oak", yearSlug: "year3" };
    saveMembership(storage, "main", card);
    saveMembership(storage, "l-abcdef", card);
    expect(Object.keys(loadMemberships(storage))).toEqual(["l-abcdef"]);
    removeMembership(storage, "l-abcdef");
    expect(loadMemberships(storage)).toEqual({});
  });
});

describe("join cards", () => {
  const spellers = Array.from({ length: 17 }, (_, i) => ({ name: i ? `Child ${i}` : "<b>Zoë</b>", code: "BKM47TXRD" }));
  test("eight to a page, with names made safe", () => {
    const { body } = joinCardSheet({ group: { name: "Oak & Ash" }, spellers, address: "example.com/join", makeQr: (t) => QRCode.create(t), linkFor: (s) => s.code });
    expect(body.match(/class="sheet"/g)).toHaveLength(3);
    expect(body.match(/class="card"/g)).toHaveLength(17);
    expect(body).toContain("&lt;b&gt;Zoë&lt;/b&gt;");
    expect(body).toContain("Oak &amp; Ash");
    expect(body).toContain("BKM-47T-XRD");
  });
  test("a try-out card survives being scanned, and a damaged one is refused", () => {
    const card = { code: "BKM47TXRD", name: "Zoë", className: "Oak ✏️", yearSlug: "year3" };
    expect(unpackCard(packCard(card))).toEqual(card);
    ["", "t.", "t.!!!!!!!!!!", "t.AAAAAAAAAAAA", "BKM47TXRD"].forEach((bad) => expect(unpackCard(bad)).toBeNull());
  });
});
