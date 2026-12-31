// Classes. A class is an intake: the children who started Reception in the same
// September, so "2022" is one class from Reception to the end of Year 6. With
// more than one form it's 2022/1, 2022/2. Nothing has to be done in September:
// which year the class is in is worked out from the date. Each child has one
// join card, which lasts as long as they do.
// The rules live here; where the lists are kept is up to the store
// (classStoreLocal.js for trying it out, classStoreCloud.js for real).

export const CLASS_SIZE = 35;
export const MAX_CLASSES = 30;
export const MAX_FORMS = 6; // made in one go
export const MAX_SPELLER_NAME = 24;

// No vowels, so a code can never spell a word, and nothing that looks like
// something else (0/O, 1/I/L, 2/Z, 5/S).
export const CODE_LETTERS = "BCDFGHJKMNPQRTVWXY346789";
export const CODE_LENGTH = 9;
const CODE_RE = new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`);

export function makeCode(taken = new Set(), bytes = (n) => crypto.getRandomValues(new Uint8Array(n))) {
  for (;;) {
    let code = "";
    while (code.length < CODE_LENGTH) {
      for (const b of bytes(CODE_LENGTH * 2)) {
        // 240 is the largest multiple of 24 in a byte, so every letter is equally likely.
        if (b < 240 && code.length < CODE_LENGTH) code += CODE_LETTERS[b % CODE_LETTERS.length];
      }
    }
    if (!taken.has(code)) return code;
  }
}

/** What someone typed, as a code, or null. Spaces, dashes and small letters are fine. */
export function readCode(typed) {
  const code = String(typed || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return CODE_RE.test(code) ? code : null;
}

/** "BKM47TXRD" -> "BKM-47T-XRD" */
export const showCode = (code) => code.replace(/(.{3})(?=.)/g, "$1-");

const tidy = (text, max) => String(text || "").normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
export const nameKey = (name) => name.toLocaleLowerCase("en-GB");

/**
 * One line of a pasted register as a short name. We never want surnames, so
 * "Maya Patel" and "Patel, Maya" both become "Maya P".
 */
export function shortName(line) {
  let text = tidy(line, 80).replace(/^\d+[.)\s]+/, "");
  const comma = /^([^,]+),\s*(.+)$/.exec(text);
  if (comma) text = `${comma[2]} ${comma[1]}`;
  const parts = text.replace(/,/g, " ").split(" ").filter(Boolean);
  if (parts.length < 2) return tidy(parts[0], MAX_SPELLER_NAME);
  const last = [...parts[parts.length - 1]][0].toLocaleUpperCase("en-GB");
  return tidy(`${[...parts[0]].slice(0, MAX_SPELLER_NAME - 2).join("")} ${last}`, MAX_SPELLER_NAME);
}

/** Two children with the same short name become "Maya P" and "Maya P 2". */
export function uniqueName(name, taken) {
  let next = name;
  for (let n = 2; taken.has(nameKey(next)); n++) next = `${name.slice(0, MAX_SPELLER_NAME - 3).trim()} ${n}`;
  return next;
}

/**
 * Reads a pasted list, one name a line, for a class that already has `existing`
 * names. Returns { names, shortened, numbered, extra }: `extra` is how many
 * didn't fit.
 */
export function readNames(text, existing = []) {
  const taken = new Set(existing.map(nameKey));
  const room = Math.max(0, CLASS_SIZE - existing.length);
  const names = [];
  let shortened = 0;
  let numbered = 0;
  let extra = 0;
  String(text || "").split(/[\n;\t]+/).forEach((line) => {
    const short = shortName(line);
    if (!short) return;
    if (names.length >= room) {
      extra += 1;
      return;
    }
    // "Maya P" typed as it is hasn't been shortened.
    if (tidy(line, 80).replace(/^\d+[.)\s]+/, "") !== short) shortened += 1;
    const name = uniqueName(short, taken);
    if (name !== short) numbered += 1;
    taken.add(nameKey(name));
    names.push(name);
  });
  return { names, shortened, numbered, extra };
}

// ── Intakes ────────────────────────────────────────────────────────────

const YEAR_NAMES = ["Reception", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6"];
const YEAR_SLUGS = ["reception", "year1", "year2", "year3", "year4", "year5", "year6"];

/** The September a school year began in. Classes move up on 1 September. */
export const schoolYearStart = (now = new Date()) => (now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1);

/**
 * Where an intake is now: { slug, label, state }. `state` is "in" while they
 * are at primary school, "before" until they start and "after" once they leave.
 */
export function yearOf(intake, now = new Date()) {
  const n = schoolYearStart(now) - intake;
  if (n < 0) return { slug: null, label: `Starting September ${intake}`, state: "before" };
  if (n > 6) return { slug: null, label: `Finished Year 6 in ${intake + 7}`, state: "after" };
  return { slug: YEAR_SLUGS[n], label: YEAR_NAMES[n], state: "in" };
}

/** The intakes a new class can be, youngest first. */
export function intakeChoices(now = new Date()) {
  const start = schoolYearStart(now);
  return [{ intake: start + 1, label: "Starting Reception next September" }, ...YEAR_NAMES.map((label, n) => ({ intake: start - n, label }))];
}

/** "2022", or "2022/1" once that intake has more than one form. */
export function classLabel({ intake, form }, all) {
  const forms = all.filter((c) => c.intake === intake).length;
  return forms > 1 || form > 1 ? `${intake}/${form}` : String(intake);
}

/** "Year 4, 2022/1": for lists and headings. The card only has the lasting part. */
export const classTitle = (group, now) => `${yearOf(group.intake, now).label}, ${group.name}`;

/** The form numbers the next `count` classes in an intake would get. */
export function nextForms(all, intake, count = 1) {
  const last = Math.max(0, ...all.filter((c) => c.intake === intake && c.form).map((c) => c.form));
  return Array.from({ length: count }, (_, i) => last + 1 + i);
}

/** An older try-out class had a name and a year group. Works out its intake. */
export function intakeFrom(yearSlug, createdAt) {
  return schoolYearStart(new Date(createdAt)) - Math.max(0, YEAR_SLUGS.indexOf(yearSlug));
}

/** Made-up children, for trying it out. */
export const PRETEND_NAMES = "Amara Ben Chidi Daisy Eshan Freya George Hana Idris Jess Kofi Leila Milo Nia Oscar Priya Quinn Rosa Samir Tilly Umar Violet Will Xanthe Yusuf Zara Alfie Bethan Caleb Dina".split(" ");

// ── Joining, on the child's device ─────────────────────────────────────

const MEMBERS_KEY = "spellstars.memberships";

/** { learnerId: { code, name, className, intake } } */
export function loadMemberships(storage) {
  try {
    const all = JSON.parse(storage.getItem(MEMBERS_KEY));
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  } catch (err) {
    return {};
  }
}

export function saveMembership(storage, learnerId, card) {
  const all = loadMemberships(storage);
  // One card is one child: a second go with it moves it, never copies it.
  Object.keys(all).forEach((id) => all[id].code === card.code && delete all[id]);
  all[learnerId] = { code: card.code, name: card.name, className: card.className, intake: card.intake };
  storage.setItem(MEMBERS_KEY, JSON.stringify(all));
}

export function removeMembership(storage, learnerId) {
  const all = loadMemberships(storage);
  if (!all[learnerId]) return;
  delete all[learnerId];
  storage.setItem(MEMBERS_KEY, JSON.stringify(all));
}
