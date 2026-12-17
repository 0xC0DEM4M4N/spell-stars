// Canonical, shareable URLs for a single week of a year's spelling list.
//
// A year page (/year2) shows the whole carousel; a week page
// (/year2/week/3) is the same page with that week selected, but with its
// own title, description and canonical URL so search engines can index
// each week separately (see scripts/generate-sitemap.mjs).

export const SITE_ORIGIN = "https://spell-stars.thebuddinglearner.com";

/** Path for one week, e.g. weekPath("year2", 3) -> "/year2/week/3". */
export function weekPath(yearSlug, week) {
  return `/${yearSlug}/week/${week}`;
}

/** Absolute canonical URL for one week. */
export function weekUrl(yearSlug, week, origin = SITE_ORIGIN) {
  return origin + weekPath(yearSlug, week);
}

/**
 * Reads a :weekNumber route param. Returns a positive integer only when the
 * value is a whole number within 1..totalWeeks (totalWeeks is optional so
 * the value can be checked before the year's data has loaded).
 */
export function parseWeekNumber(value, totalWeeks) {
  if (value == null) return null;
  const text = String(value).trim();
  if (!/^\d{1,3}$/.test(text)) return null;
  const week = Number(text);
  if (week < 1) return null;
  if (totalWeeks != null && week > totalWeeks) return null;
  return week;
}
