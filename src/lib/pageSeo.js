// Page titles and descriptions. The running site and the ready-made pages that
// search engines receive (see sitePages.js) both read them from here.

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export const infoTitle = (title) => `${title} | Startling Spelling`;

export const yearSeo = (label) => ({
  title: `${label} Spelling Practice | Startling Spelling`,
  description: `Weekly ${label} spelling lists, quizzes, word searches and crosswords matched to the UK National Curriculum — listen, practise and test yourself for free.`,
});

// Keeps a meta description to roughly the length search engines show
// without cutting a word in half.
export function clampText(text, max) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

/**
 * The unique title/description for a single week. Used by the page
 * itself and by the ready-made copy of it (see sitePages.js).
 */
export function weekSeo(yearLabel, weekData) {
  if (!weekData) return null;
  const number = weekData.week;
  const focus = clampText(weekData.focus, 45);
  const entries = weekData.words || weekData.letters || [];
  const words = entries.map((entry) => entry.word || entry.prompt).filter(Boolean);
  const sample = words.slice(0, 6).join(", ");
  const more = words.length > 6 ? " and more" : "";
  const term = capitalize(weekData.term);
  const isLetters = weekData.kind === "letters";

  return {
    number,
    title: isLetters
      ? `${yearLabel} phonics — Week ${number}${focus ? `: ${focus}` : ""} | Startling Spelling`
      : `${yearLabel} spelling list — Week ${number}${focus ? `: ${focus}` : ""} | Startling Spelling`,
    description: clampText(
      isLetters
        ? `Free ${yearLabel} phonics practice for week ${number} (${term} term): ${sample}${more}. Hear each sound, play the games and print the sheet.`
        : `Free ${yearLabel} spelling list for week ${number} (${term} term): ${sample}${more}. Listen, practise, print the sheet or play the word search and crossword.`,
      158,
    ),
  };
}
