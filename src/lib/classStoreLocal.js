// Classes kept in this browser, for trying them out with made-up children.
// Nothing is sent anywhere. Same calls and answers as classStoreCloud.js:
// { ok: true, ... } or { ok: false, error }.
import { CLASS_SIZE, MAX_CLASSES, cleanClassName, makeCode, nameKey, shortName } from "./classes";

const KEY = "spellstars.tryClasses";
const TOO_MANY = `You can have up to ${MAX_CLASSES} classes in use. Archive one to make room.`;
const fail = (error) => ({ ok: false, error });

export function createLocalStore(storage = window.localStorage) {
  const read = () => {
    try {
      const all = JSON.parse(storage.getItem(KEY));
      return Array.isArray(all) ? all : [];
    } catch (err) {
      return [];
    }
  };
  const change = (fn) => {
    const all = read();
    const result = fn(all);
    if (!result.ok) return result;
    try {
      storage.setItem(KEY, JSON.stringify(all));
    } catch (err) {
      return fail("Couldn't save. This device may be out of space.");
    }
    return result;
  };
  // Only a class in use can be changed. An archived one has to be brought back first.
  const find = (all, id) => all.find((c) => c.id === id && !c.archivedAt);
  const inUse = (all) => all.filter((c) => !c.archivedAt);
  const codes = (all) => new Set(all.flatMap((c) => c.spellers.map((s) => s.code)));
  const id = () => crypto.randomUUID();
  const withSpeller = (classId, spellerId, fn) =>
    change((all) => {
      const group = find(all, classId);
      const speller = group && group.spellers.find((s) => s.id === spellerId);
      return speller ? fn(speller, group, all) : fail("That speller isn't in the class any more.");
    });

  return {
    async list() {
      return { ok: true, classes: read() };
    },
    async create({ name, yearSlug }) {
      return change((all) => {
        const clean = cleanClassName(name);
        if (!clean) return fail("Give the class a name.");
        if (inUse(all).length >= MAX_CLASSES) return fail(TOO_MANY);
        const group = { id: id(), name: clean, yearSlug, createdAt: new Date().toISOString(), archivedAt: null, spellers: [] };
        all.push(group);
        return { ok: true, group };
      });
    },
    async update(classId, { name, yearSlug }) {
      return change((all) => {
        const group = find(all, classId);
        const clean = cleanClassName(name);
        if (!group) return fail("That class isn't here any more.");
        if (!clean) return fail("Give the class a name.");
        Object.assign(group, { name: clean, yearSlug });
        return { ok: true };
      });
    },
    async archive(classId) {
      return change((all) => {
        const group = find(all, classId);
        if (!group) return fail("That class isn't here any more.");
        group.archivedAt = new Date().toISOString();
        return { ok: true };
      });
    },
    async bringBack(classId) {
      return change((all) => {
        const group = all.find((c) => c.id === classId);
        if (!group) return fail("That class isn't here any more.");
        if (group.archivedAt && inUse(all).length >= MAX_CLASSES) return fail(TOO_MANY);
        group.archivedAt = null;
        return { ok: true };
      });
    },
    async remove(classId) {
      return change((all) => {
        const at = all.findIndex((c) => c.id === classId);
        if (at >= 0) all.splice(at, 1);
        return { ok: true };
      });
    },
    async addSpellers(classId, names) {
      return change((all) => {
        const group = find(all, classId);
        if (!group) return fail("That class isn't here any more.");
        if (group.spellers.length + names.length > CLASS_SIZE) return fail(`A class can have up to ${CLASS_SIZE} spellers.`);
        const taken = codes(all);
        names.forEach((name) => {
          const code = makeCode(taken);
          taken.add(code);
          group.spellers.push({ id: id(), name, code, joinedAt: null });
        });
        return { ok: true };
      });
    },
    async renameSpeller(classId, spellerId, raw) {
      return withSpeller(classId, spellerId, (speller, group) => {
        const name = shortName(raw);
        if (!name) return fail("Type a name.");
        if (group.spellers.some((s) => s !== speller && nameKey(s.name) === nameKey(name))) return fail(`There's already a ${name} in this class.`);
        speller.name = name;
        return { ok: true };
      });
    },
    async newCard(classId, spellerId) {
      return withSpeller(classId, spellerId, (speller, group, all) => {
        Object.assign(speller, { code: makeCode(codes(all)), joinedAt: null });
        return { ok: true };
      });
    },
    async removeSpeller(classId, spellerId) {
      return withSpeller(classId, spellerId, (speller, group) => {
        group.spellers.splice(group.spellers.indexOf(speller), 1);
        return { ok: true };
      });
    },
    /** What a child's device sees: their own card and nothing else. */
    async card(code) {
      for (const group of inUse(read())) {
        const speller = group.spellers.find((s) => s.code === code);
        if (speller) return { ok: true, card: { code, name: speller.name, className: group.name, yearSlug: group.yearSlug } };
      }
      return { ok: true, card: null };
    },
    async join(code) {
      return change((all) => {
        const speller = inUse(all).flatMap((c) => c.spellers).find((s) => s.code === code);
        if (speller) speller.joinedAt = new Date().toISOString();
        return { ok: true };
      });
    },
  };
}
