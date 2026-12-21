import { SCHOOL_YEARS, TERM_WEEKS, currentTermWeek, currentWeekIn, formatWeekCommencing, getWeekStartDate } from "../weekDates";
import { buildWeeksForYear } from "../scope";
import config from "../../../public/data/years.config.json";

const on = (y, m, d) => new Date(y, m - 1, d, 12);
const at = (term, weekOfTerm) => ({ term, weekOfTerm });
const weeksFor = ({ slug, totalWeeks }) => buildWeeksForYear(require(`../../../public/data/${slug}/words.json`), totalWeeks);

test("week 1 is the week of the first Wednesday in September", () => {
  SCHOOL_YEARS.forEach(({ start }) => {
    const wednesday = new Date(start + "T12:00:00");
    wednesday.setDate(wednesday.getDate() + 2);
    expect(wednesday.getDay()).toBe(3);
    expect(wednesday.getMonth()).toBe(8);
    expect(wednesday.getDate()).toBeLessThanOrEqual(7);
  });
});

test("counts teaching weeks, not calendar weeks", () => {
  expect(currentTermWeek(on(2026, 8, 31))).toEqual(at("autumn", 1));
  expect(currentTermWeek(on(2026, 11, 2))).toEqual(at("autumn", 9));
  expect(currentTermWeek(on(2026, 12, 18))).toEqual(at("autumn", 15));
  expect(currentTermWeek(on(2027, 1, 4))).toEqual(at("spring", 1));
  expect(currentTermWeek(on(2027, 4, 19))).toEqual(at("summer", 1));
});

test("a year with a 14-week autumn starts a week later", () => {
  expect(currentTermWeek(on(2026, 9, 7), 14)).toEqual(at("autumn", 1));
  expect(currentTermWeek(on(2026, 12, 18), 14)).toEqual(at("autumn", 14));
  expect(currentTermWeek(on(2027, 1, 4), 14)).toEqual(at("spring", 1));
});

test("a holiday shows the last week taught", () => {
  expect(currentTermWeek(on(2026, 10, 28))).toEqual(at("autumn", 8));
  expect(currentTermWeek(on(2026, 12, 29))).toEqual(at("autumn", 15));
});

test("before the first term, and in the summer before the next, it is week 1", () => {
  expect(currentTermWeek(on(2026, 8, 1))).toEqual(at("autumn", 1));
  expect(currentTermWeek(on(2027, 8, 10))).toEqual(at("autumn", 1));
  expect(formatWeekCommencing(at("autumn", 1), on(2027, 8, 10))).toBe("W/C 30 Aug 2027");
});

test("past the end of the calendar it stays on the last week", () => {
  expect(currentTermWeek(on(2029, 1, 1))).toEqual(at("summer", TERM_WEEKS.summer));
});

test("week dates skip holidays", () => {
  const today = on(2026, 9, 7);
  expect(formatWeekCommencing(at("autumn", 9), today)).toBe("W/C 2 Nov 2026");
  expect(formatWeekCommencing(at("autumn", 15), today)).toBe("W/C 14 Dec 2026");
  expect(formatWeekCommencing(at("spring", 1), today)).toBe("W/C 4 Jan 2027");
  expect(getWeekStartDate(at("summer", 12), today)).toEqual(new Date(2027, 6, 12));
});

test("every word list gets its own week of the school year", () => {
  config.years.forEach((year) => {
    const weeks = weeksFor(year);
    expect(weeks).toHaveLength(year.totalWeeks);
    SCHOOL_YEARS.forEach(({ start }) => {
      const today = new Date(start + "T12:00:00");
      const dates = weeks.map((w) => getWeekStartDate(w, today).getTime());
      expect(new Set(dates).size).toBe(weeks.length);
      // Each card is the current one during its own week.
      weeks.forEach((w) => expect(currentWeekIn(weeks, getWeekStartDate(w, today))).toBe(w.week));
    });
  });
});

test("half terms fall where each year's settings say", () => {
  config.years.forEach((year) => {
    const weeks = weeksFor(year);
    const structure = year.termStructure || config.termStructure;
    SCHOOL_YEARS.forEach(({ start }) => {
      const today = new Date(start + "T12:00:00");
      Object.values(structure).forEach(({ halfTermAfterWeek }) => {
        const [before, after] = [halfTermAfterWeek, halfTermAfterWeek + 1].map((n) => getWeekStartDate(weeks[n - 1], today));
        expect(Math.round((after - before) / 86400000)).toBe(14);
      });
    });
  });
});
