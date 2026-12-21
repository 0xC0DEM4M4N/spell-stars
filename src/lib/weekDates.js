// The school calendar: which teaching week a date falls in, and the "week
// commencing" date of each teaching week. Every year group shares it.
//
// Weeks are matched by term and week of term, not by week of the year, because
// Years 1-6 have 15 autumn weeks and Reception has 14, starting a week later.
//
// Schools usually go back on the first Wednesday of September, so week 1 is that
// week. These are typical England dates; Scotland goes back in August and isn't
// covered. Councils differ by a week or so, so check
// them against local term dates, and add each new school year before it starts.
// `start` is the Monday of week 1 for Years 1-6; `holidays` are the Mondays of weeks off.
export const SCHOOL_YEARS = [
  {
    start: "2026-08-31",
    holidays: ["2026-10-26", "2026-12-21", "2026-12-28", "2027-02-15", "2027-04-05", "2027-04-12", "2027-05-31"],
  },
  {
    start: "2027-08-30",
    holidays: ["2027-10-25", "2027-12-20", "2027-12-27", "2028-02-14", "2028-04-03", "2028-04-10", "2028-05-29"],
  },
];
export const TERM_WEEKS = { autumn: 15, spring: 12, summer: 12 };
const TERMS = Object.keys(TERM_WEEKS);
const TEACHING_WEEKS = TERMS.reduce((sum, term) => sum + TERM_WEEKS[term], 0);

const monday = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// The Monday of every teaching week in a school year, in order.
function teachingMondays({ start, holidays }) {
  const off = new Set(holidays.map((h) => monday(h).getTime()));
  const out = [];
  for (const d = monday(start); out.length < TEACHING_WEEKS; d.setDate(d.getDate() + 7)) {
    if (!off.has(d.getTime())) out.push(new Date(d));
  }
  return out;
}

// The school year in progress on a date, or in the summer the one coming next.
// Past the end of the calendar, the last one listed.
function mondaysFor(date) {
  const all = SCHOOL_YEARS.map(teachingMondays);
  return (
    all.find((weeks) => {
      const end = new Date(weeks[weeks.length - 1]);
      end.setDate(end.getDate() + 7);
      return date < end;
    }) || all[all.length - 1]
  );
}

// A year group with a shorter autumn term starts that much later.
const weeksIn = (term, autumnWeeks) => (term === "autumn" ? autumnWeeks : TERM_WEEKS[term]);
const mondaysForYear = (date, autumnWeeks) => mondaysFor(date).slice(TERM_WEEKS.autumn - autumnWeeks);

/** The term and week of term on a date. In a holiday, the last week taught. */
export function currentTermWeek(date = new Date(), autumnWeeks = TERM_WEEKS.autumn) {
  let week = Math.max(1, mondaysForYear(date, autumnWeeks).filter((m) => m <= date).length);
  const term = TERMS.find((t) => {
    if (week <= weeksIn(t, autumnWeeks)) return true;
    week -= weeksIn(t, autumnWeeks);
    return false;
  });
  return { term, weekOfTerm: week };
}

/** Which of a year's week cards (from buildWeeksForYear) is this week's. */
export function currentWeekIn(weeks, date = new Date()) {
  const { term, weekOfTerm } = currentTermWeek(date, weeks[0]?.autumnWeeks);
  const match = weeks.filter((w) => w.term === term && w.weekOfTerm <= weekOfTerm).pop();
  return (match || weeks[0])?.week || 1;
}

export function getWeekStartDate({ term, weekOfTerm, autumnWeeks = TERM_WEEKS.autumn }, today = new Date()) {
  const before = TERMS.slice(0, TERMS.indexOf(term)).reduce((sum, t) => sum + weeksIn(t, autumnWeeks), 0);
  const within = Math.min(Math.max(weekOfTerm, 1), weeksIn(term, autumnWeeks));
  return new Date(mondaysForYear(today, autumnWeeks)[before + within - 1]);
}

export function formatWeekCommencing(weekData, today = new Date()) {
  const d = getWeekStartDate(weekData, today);
  const month = d.toLocaleString("en-GB", { month: "short" });
  return `W/C ${d.getDate()} ${month} ${d.getFullYear()}`;
}
