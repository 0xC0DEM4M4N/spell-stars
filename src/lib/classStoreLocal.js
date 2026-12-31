// Classes kept in this browser, for trying them out with made-up children.
// Nothing is sent anywhere. Same calls and answers as classStoreCloud.js:
// { ok: true, ... } or { ok: false, error }.
import { CLASS_SIZE, MAX_CLASSES, classLabel, intakeFrom, makeCode, nameKey, nextForms, shortName } from "./classes";
import { MAX_SCHOOL_NAME, MAX_STAFF, MAX_STAFF_NAME, admins, cleanEmail, isAdmin, looksLikeEmail, tidy } from "./school";

const KEY = "spellstars.tryClasses";
const SCHOOL_KEY = "spellstars.trySchool";
const ADMIN_ONLY = "Only an admin can do that.";
const LAST_ADMIN = "There has to be at least one admin. Make someone else an admin first.";
const TOO_MANY = `You can have up to ${MAX_CLASSES} classes in use. Archive one to make room.`;
const fail = (error) => ({ ok: false, error });

export function createLocalStore(storage = window.localStorage) {
  const read = () => {
    try {
      const all = JSON.parse(storage.getItem(KEY));
      if (!Array.isArray(all)) return [];
      all.forEach((c) => {
        if (c.intake) return;
        c.intake = intakeFrom(c.yearSlug, c.createdAt);
        [c.form] = nextForms(all, c.intake);
      });
      return all;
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
  // The school: { name, me, staff: [{ id, name, email, role, places, joinedAt }] }.
  // `me` is who the try-out is being looked at as.
  const readSchool = () => {
    try {
      const school = JSON.parse(storage.getItem(SCHOOL_KEY));
      return school && Array.isArray(school.staff) ? school : null;
    } catch (err) {
      return null;
    }
  };
  const me = (school) => school?.staff.find((p) => p.id === school.me);
  const mayManage = () => !readSchool() || isAdmin(me(readSchool()));
  const changeSchool = (fn) => {
    const school = readSchool();
    if (!school) return fail("Set up your school first.");
    const result = fn(school);
    if (!result.ok) return result;
    try {
      storage.setItem(SCHOOL_KEY, JSON.stringify(school));
    } catch (err) {
      return fail("Couldn't save. This device may be out of space.");
    }
    return result;
  };
  const asAdmin = (fn) => changeSchool((school) => (isAdmin(me(school)) ? fn(school) : fail(ADMIN_ONLY)));
  const checkPerson = ({ name, email }, school) => {
    if (!name) return "Type a name.";
    if (!looksLikeEmail(email)) return "That doesn't look like an email address.";
    return school?.staff.some((p) => p.email === email) ? "That email is already on the list." : "";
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
    async school() {
      const school = readSchool();
      return { ok: true, school: school && { ...school, me: me(school) || school.staff[0], others: [] } };
    },
    async startSchool({ name, myName, email }) {
      const person = { id: id(), name: tidy(myName, MAX_STAFF_NAME), email: cleanEmail(email), role: "admin", places: [], joinedAt: new Date().toISOString() };
      const clean = tidy(name, MAX_SCHOOL_NAME);
      const error = clean ? checkPerson(person) : "Type your school's name.";
      if (error) return fail(error);
      try {
        storage.setItem(SCHOOL_KEY, JSON.stringify({ name: clean, me: person.id, staff: [person] }));
      } catch (err) {
        return fail("Couldn't save. This device may be out of space.");
      }
      return { ok: true };
    },
    async renameSchool(raw) {
      return asAdmin((school) => {
        const name = tidy(raw, MAX_SCHOOL_NAME);
        if (!name) return fail("Type your school's name.");
        school.name = name;
        return { ok: true };
      });
    },
    async addStaff({ name, email, role }) {
      return asAdmin((school) => {
        const person = { id: id(), name: tidy(name, MAX_STAFF_NAME), email: cleanEmail(email), role: role === "admin" ? "admin" : "staff", places: [], joinedAt: null };
        const error = checkPerson(person, school);
        if (error) return fail(error);
        if (school.staff.length >= MAX_STAFF) return fail(`A school can have up to ${MAX_STAFF} staff.`);
        school.staff.push(person);
        return { ok: true };
      });
    },
    async updateStaff(staffId, { name, role }) {
      return asAdmin((school) => {
        const person = school.staff.find((p) => p.id === staffId);
        const clean = tidy(name, MAX_STAFF_NAME);
        if (!person) return fail("They aren't on the list any more.");
        if (!clean) return fail("Type a name.");
        if (isAdmin(person) && role !== "admin" && admins(school.staff).length === 1) return fail(LAST_ADMIN);
        Object.assign(person, { name: clean, role: role === "admin" ? "admin" : "staff" });
        return { ok: true };
      });
    },
    async removeStaff(staffId) {
      return asAdmin((school) => {
        if (staffId === school.me) return fail("You can't remove yourself. Ask another admin.");
        school.staff = school.staff.filter((p) => p.id !== staffId);
        return { ok: true };
      });
    },
    /** People can say which classes are theirs; an admin can do it for anyone. */
    async setPlace(staffId, place, on) {
      return changeSchool((school) => {
        const person = school.staff.find((p) => p.id === staffId);
        if (!person || (person.id !== school.me && !isAdmin(me(school)))) return fail(ADMIN_ONLY);
        person.places = person.places.filter((p) => p !== place).concat(on ? [place] : []);
        return { ok: true };
      });
    },
    /** Try-out only: look at the school as someone else on the list. */
    async viewAs(staffId) {
      return changeSchool((school) => {
        const person = school.staff.find((p) => p.id === staffId);
        if (!person) return fail("They aren't on the list any more.");
        school.me = person.id;
        person.joinedAt = person.joinedAt || new Date().toISOString();
        return { ok: true };
      });
    },
    async deleteSchool() {
      if (!mayManage()) return fail(ADMIN_ONLY);
      storage.removeItem(KEY);
      storage.removeItem(SCHOOL_KEY);
      return { ok: true };
    },
    async list() {
      const all = read();
      return { ok: true, classes: all.map((c) => ({ ...c, name: classLabel(c, all) })) };
    },
    /** One class for each form. */
    async create({ intake, forms = 1 }) {
      return change((all) => {
        if (inUse(all).length + forms > MAX_CLASSES) return fail(TOO_MANY);
        const groups = nextForms(all, intake, forms).map((form) => ({ id: id(), intake, form, createdAt: new Date().toISOString(), archivedAt: null, spellers: [] }));
        all.push(...groups);
        return { ok: true, ids: groups.map((c) => c.id) };
      });
    },
    async update(classId, { intake }) {
      return change((all) => {
        const group = find(all, classId);
        if (!group) return fail("That class isn't here any more.");
        if (group.intake !== intake) {
          const [form] = nextForms(all, intake);
          Object.assign(group, { intake, form });
        }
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
      if (!mayManage()) return fail(ADMIN_ONLY);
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
    /** To another form, or another intake. The card and progress go with them. */
    async moveSpeller(classId, spellerId, toId) {
      return withSpeller(classId, spellerId, (speller, group, all) => {
        const to = find(all, toId);
        if (!to) return fail("That class isn't here any more.");
        if (to.spellers.length >= CLASS_SIZE) return fail(`That class already has ${CLASS_SIZE} spellers.`);
        if (to.spellers.some((s) => nameKey(s.name) === nameKey(speller.name))) return fail(`There's already a ${speller.name} in that class. Change the name first.`);
        group.spellers.splice(group.spellers.indexOf(speller), 1);
        to.spellers.push(speller);
        return { ok: true };
      });
    },
    async removeSpeller(classId, spellerId) {
      return withSpeller(classId, spellerId, (speller, group) => {
        group.spellers.splice(group.spellers.indexOf(speller), 1);
        return { ok: true };
      });
    },
    /** What a child's device sees: their own card and nothing else. Archiving a
     *  class never stops a card: it only tidies the class away for the school. */
    async card(code) {
      const all = read();
      for (const group of all) {
        const speller = group.spellers.find((s) => s.code === code);
        if (speller) return { ok: true, card: { code, name: speller.name, className: classLabel(group, all), intake: group.intake } };
      }
      return { ok: true, card: null };
    },
    async join(code) {
      return change((all) => {
        const speller = all.flatMap((c) => c.spellers).find((s) => s.code === code);
        if (speller) speller.joinedAt = new Date().toISOString();
        return { ok: true };
      });
    },
  };
}
