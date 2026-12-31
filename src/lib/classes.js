// Classes: a teacher's list of spellers, and the code on each speller's join
// card. The rules live here; where the lists are kept is up to the store
// (classStoreLocal.js for trying it out, classStoreCloud.js for real).

export const CLASS_SIZE = 35;
export const MAX_CLASSES = 10;
export const MAX_CLASS_NAME = 40;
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
export const cleanClassName = (name) => tidy(name, MAX_CLASS_NAME);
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

/** "2026 to 2027": the school year a class was made for. August counts as the next one. */
export function schoolYear(iso) {
  const d = new Date(iso);
  const first = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  return `${first} to ${first + 1}`;
}

/** Made-up children, for trying it out. */
export const PRETEND_NAMES = "Amara Ben Chidi Daisy Eshan Freya George Hana Idris Jess Kofi Leila Milo Nia Oscar Priya Quinn Rosa Samir Tilly Umar Violet Will Xanthe Yusuf Zara Alfie Bethan Caleb Dina".split(" ");

// ── Joining, on the child's device ─────────────────────────────────────

const MEMBERS_KEY = "spellstars.memberships";

/** { learnerId: { code, name, className, yearSlug } } */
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
  all[learnerId] = { code: card.code, name: card.name, className: card.className, yearSlug: card.yearSlug };
  storage.setItem(MEMBERS_KEY, JSON.stringify(all));
}

export function removeMembership(storage, learnerId) {
  const all = loadMemberships(storage);
  if (!all[learnerId]) return;
  delete all[learnerId];
  storage.setItem(MEMBERS_KEY, JSON.stringify(all));
}
