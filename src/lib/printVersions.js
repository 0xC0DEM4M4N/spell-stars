// Several versions of the same sheets in one print job: a different word search,
// crossword or game sheet for each, labelled Version A, B, C... The sheets come
// out a version at a time (all of A, then all of B), and the answers for every
// version follow at the end, four to a page, so a teacher can lift them out.
import { SECTION_BUILDERS, escapeHtml, printFooter, wrapDocument } from "@/lib/printSheets";
import "@/lib/gameSheets"; // adds the games to SECTION_BUILDERS

export const VERSION_CHOICES = [1, 2, 4, 6];
const ANSWERS_PER_PAGE = 4;
const TRIES_PER_VERSION = 8;

/** Lists and writing practice are the same every time, so they print once. */
export const canVary = (type) => type === "wordsearch" || type === "crossword" || type.startsWith("game-");
const hasAnswers = (type) => canVary(type) && type !== "game-memory"; // its cards carry their own key
const letter = (i) => String.fromCharCode(65 + i);
const isEmpty = (section) => !section.used || section.used.length === 0;

/** Activities and answer pages a choice will print, for the dialog. */
export function countPages(types, versions) {
  const varied = types.filter(canVary).length;
  return {
    sheets: types.length - varied + varied * versions,
    answers: Math.ceil((types.filter(hasAnswers).length * versions) / ANSWERS_PER_PAGE),
  };
}

/**
 * Up to `versions` different sheets of one type. With `sameWords`, every one
 * uses the words the first did, so they are equally hard. A small list can run
 * out of different puzzles, so this may return fewer, but never a repeat.
 */
export function makeVersions(type, opts, { versions, sameWords = true }) {
  const build = SECTION_BUILDERS[type];
  const out = [];
  const seen = new Set();
  let options = { ...opts, withAnswers: true };
  for (let tries = 0; out.length < versions && tries < versions * TRIES_PER_VERSION; tries++) {
    const version = `Version ${letter(out.length)}`;
    const section = build({ ...options, version });
    if (isEmpty(section)) return tries === 0 ? [section] : out;
    // A word that would not fit this time makes it an unequal version.
    if (sameWords && out.length && section.used.length !== out[0].used.length) continue;
    const key = section.body.replace(version, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...section, version });
    if (sameWords && out.length === 1) {
      options = type === "game-odd" ? { ...options, oddRows: section.used } : { ...options, words: section.used, pool: type === "game-builder" ? [] : options.pool };
    }
  }
  return out;
}

const STYLE = `
.va-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-bottom:2px solid var(--ink);padding-bottom:6px;font-size:15px;font-weight:800}
.va-head span{font-size:10px;font-weight:500;color:var(--muted)}
.va{display:grid;grid-template-columns:1fr 1fr;gap:20px 24px;margin-top:14px}
.va>section{min-width:0;break-inside:avoid}
.va h2{font-size:12px;font-weight:700}
.va .g-ans,.va .wa,.va .xgrid,.va .xanswers{margin-top:8px}
.va .g-ans{columns:1!important;font-size:11px;line-height:1.55;padding-left:18px}
.va .xanswers{font-size:9px;gap:2px 10px}
.short{margin-bottom:14px;padding:10px 14px;border:1.5px solid var(--ink);border-radius:10px;font-size:13px}
@media print{.short{display:none}}
`;

/**
 * The whole print job as one document. `names` gives each type's name for the
 * answers and for the note (seen on screen, not printed) shown when a list is
 * too small for the number of versions asked for.
 */
export function buildVersionedSheet(docTitle, types, opts, { versions, sameWords = true, names = {} }) {
  const nameOf = (type) => names[type] || type;
  const styles = new Set([STYLE]);
  const once = types.filter((t) => !canVary(t)).map((t) => SECTION_BUILDERS[t](opts));
  const varied = types.filter(canVary).map((type) => ({ type, made: makeVersions(type, opts, { versions, sameWords }) }));
  [...once, ...varied.flatMap((v) => v.made)].forEach((s) => styles.add(s.style));

  const sheets = once.map((s) => s.body);
  for (let i = 0; i < versions; i++) varied.forEach(({ made }) => made[i] && sheets.push(made[i].body));

  const answers = varied.flatMap(({ type, made }) =>
    made.filter((s) => s.answersHtml).map((s) => `<section><h2>${escapeHtml(nameOf(type))}: ${s.version}</h2>${s.answersHtml}</section>`),
  );
  for (let i = 0; i < answers.length; i += ANSWERS_PER_PAGE) {
    sheets.push(
      `<div class="va-head">Answers<span>${escapeHtml(opts.title)}</span></div><div class="va">${answers.slice(i, i + ANSWERS_PER_PAGE).join("")}</div>${printFooter("Answers")}`,
    );
  }

  const short = varied.filter(({ made }) => made.length < versions);
  const note = short.length
    ? `<div class="short" role="status">${short
        .map(({ type, made }) =>
          isEmpty(made[0])
            ? `${escapeHtml(nameOf(type))}: there are not enough suitable words here.`
            : `${escapeHtml(nameOf(type))}: these words only make ${made.length} different ${made.length === 1 ? "version" : "versions"}.`,
        )
        .join("<br>")}</div>`
    : "";
  return wrapDocument(docTitle, [...styles].join("\n"), note + sheets.map((html) => `<div class="sheet-page">${html}</div>`).join(""));
}
