import { webcrypto } from "crypto";
import QRCode from "qrcode";
import { CLASS_SIZE, CODE_LETTERS, MAX_CLASSES, classLabel, intakeChoices, loadMemberships, nextForms, makeCode, readCode, readNames, removeMembership, saveMembership, shortName, showCode, yearOf } from "../classes";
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

describe("intakes", () => {
  const on = (text) => new Date(`${text}T12:00:00`);
  test("move up by themselves on 1 September, from before Reception to after Year 6", () => {
    expect(yearOf(2022, on("2026-12-31"))).toEqual({ slug: "year4", label: "Year 4", state: "in" });
    expect(yearOf(2022, on("2027-08-31")).slug).toBe("year4");
    expect(yearOf(2022, on("2027-09-01")).slug).toBe("year5");
    expect(yearOf(2026, on("2026-12-31")).slug).toBe("reception");
    expect(yearOf(2027, on("2026-12-31"))).toEqual({ slug: null, label: "Starting September 2027", state: "before" });
    expect(yearOf(2020, on("2027-08-31")).slug).toBe("year6");
    expect(yearOf(2020, on("2027-09-01"))).toEqual({ slug: null, label: "Finished Year 6 in 2027", state: "after" });
  });
  test("the choices are Reception to Year 6, and next year's Reception", () => {
    const list = intakeChoices(on("2026-12-31"));
    expect(list.map((c) => c.intake)).toEqual([2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020]);
    list.slice(1).forEach((c) => expect(yearOf(c.intake, on("2026-12-31")).label).toBe(c.label));
  });
  test("a form number only shows when there is more than one form", () => {
    const one = { intake: 2026, form: 1 };
    const two = { intake: 2026, form: 2 };
    expect(classLabel(one, [one, { intake: 2025, form: 1 }])).toBe("2026");
    expect([one, two].map((c) => classLabel(c, [one, two]))).toEqual(["2026/1", "2026/2"]);
    expect(classLabel(two, [two])).toBe("2026/2"); // its cards are already printed
    expect(nextForms([one, two], 2026, 2)).toEqual([3, 4]);
  });
});

describe("a class kept in the browser", () => {
  const names = async (store) => (await store.list()).classes.map((c) => c.name);

  test("make forms, fill one, change it, join it, delete it", async () => {
    const storage = memory();
    const store = createLocalStore(storage);
    const { ids } = await store.create({ intake: 2022 });
    expect(await names(store)).toEqual(["2022"]);
    await store.create({ intake: 2022 });
    expect(await names(store)).toEqual(["2022/1", "2022/2"]);
    await store.addSpellers(ids[0], ["Maya", "Ben"]);
    let [first] = (await store.list()).classes;
    const [maya, ben] = first.spellers;
    expect(maya.code).not.toBe(ben.code);
    expect((await store.renameSpeller(first.id, ben.id, "maya")).ok).toBe(false);
    expect((await store.renameSpeller(first.id, ben.id, "Benji Smith")).ok).toBe(true);

    expect((await store.card(maya.code)).card).toEqual({ code: maya.code, name: "Maya", className: "2022/1", intake: 2022 });
    await store.join(maya.code);
    [first] = (await store.list()).classes;
    expect(first.spellers.map((s) => [s.name, Boolean(s.joinedAt)])).toEqual([["Maya", true], ["Benji S", false]]);

    await store.newCard(first.id, maya.id);
    expect((await store.card(maya.code)).card).toBeNull();
    expect((await store.addSpellers(first.id, Array.from({ length: 34 }, (_, i) => `C${i}`))).ok).toBe(false);
    await store.removeSpeller(first.id, ben.id);
    await store.remove(first.id);
    expect(await names(store)).toEqual(["2022/2"]);
    storage.data["spellstars.tryClasses"] = "{broken";
    expect(await names(store)).toEqual([]);
  });

  test("a child who moves class keeps their card", async () => {
    const store = createLocalStore(memory());
    const { ids: [a, b] } = await store.create({ intake: 2022, forms: 2 });
    await store.addSpellers(a, ["Maya", "Ben"]);
    await store.addSpellers(b, ["ben"]);
    const [maya, ben] = (await store.list()).classes[0].spellers;
    await store.join(maya.code);
    expect((await store.moveSpeller(a, ben.id, b)).ok).toBe(false);
    expect((await store.moveSpeller(a, maya.id, b)).ok).toBe(true);
    const [one, two] = (await store.list()).classes;
    expect([one.spellers.length, two.spellers.length]).toEqual([1, 2]);
    expect(two.spellers[1]).toMatchObject({ code: maya.code, name: "Maya" });
    expect(two.spellers[1].joinedAt).toBeTruthy();
    expect((await store.card(maya.code)).card.className).toBe("2022/2");
  });

  test("archiving stops changes but never a child's card, and can be undone", async () => {
    const store = createLocalStore(memory());
    const { ids: [oak] } = await store.create({ intake: 2022 });
    await store.addSpellers(oak, ["Maya"]);
    const [maya] = (await store.list()).classes[0].spellers;
    await store.archive(oak);
    expect((await store.card(maya.code)).card.name).toBe("Maya");
    expect((await store.addSpellers(oak, ["Ben"])).ok).toBe(false);
    expect((await store.renameSpeller(oak, maya.id, "May")).ok).toBe(false);
    expect((await store.update(oak, { intake: 2021 })).ok).toBe(false);

    // Archived classes don't use up a place, but bringing one back needs one.
    expect((await store.create({ intake: 2021, forms: MAX_CLASSES })).ok).toBe(true);
    expect((await store.create({ intake: 2020 })).ok).toBe(false);
    expect((await store.bringBack(oak)).ok).toBe(false);
    await store.archive((await store.list()).classes[1].id);
    expect((await store.bringBack(oak)).ok).toBe(true);
  });

  test("the wrong year can be put right, and older try-out classes still open", async () => {
    const storage = memory();
    storage.data["spellstars.tryClasses"] = JSON.stringify([
      { id: "a", name: "Oak class", yearSlug: "year4", createdAt: "2026-12-31T10:00:00Z", archivedAt: null, spellers: [] },
      { id: "b", name: "Ash class", yearSlug: "year4", createdAt: "2026-12-31T10:00:00Z", archivedAt: null, spellers: [] },
    ]);
    const store = createLocalStore(storage);
    expect(await names(store)).toEqual(["2022/1", "2022/2"]);
    await store.update("b", { intake: 2023 });
    expect(await names(store)).toEqual(["2022", "2023"]);
  });

  test("one card belongs to one child on a device", () => {
    const storage = memory();
    const card = { code: "BKM47TXRD", name: "Maya", className: "2022", intake: 2022 };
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
    const { body } = joinCardSheet({ group: { name: "2022/1" }, spellers, address: "example.com/join", makeQr: (t) => QRCode.create(t), linkFor: (s) => s.code });
    expect(body.match(/class="sheet"/g)).toHaveLength(3);
    expect(body.match(/class="card"/g)).toHaveLength(17);
    expect(body).toContain("&lt;b&gt;Zoë&lt;/b&gt;");
    expect(body).toContain("Class 2022/1");
    expect(body).toContain("BKM-47T-XRD");
  });
  test("a try-out card survives being scanned, and a damaged one is refused", () => {
    const card = { code: "BKM47TXRD", name: "Zoë", className: "2022/1", intake: 2022 };
    expect(unpackCard(packCard(card))).toEqual(card);
    ["", "t.", "t.!!!!!!!!!!", "t.AAAAAAAAAAAA", "BKM47TXRD", "t.BKM47TXRD~Zoe~Oak~year3"].forEach((bad) => expect(unpackCard(bad)).toBeNull());
  });
});
