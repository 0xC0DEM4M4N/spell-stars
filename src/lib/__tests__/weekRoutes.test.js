import { parseWeekNumber, weekPath, weekUrl } from "../weekRoutes";

describe("parseWeekNumber", () => {
  test.each([
    [1, undefined, 1],
    [3, undefined, 3],
    ["03", undefined, 3],
    ["39", 39, 39],
    [39, 39, 39],
  ])("accepts %p (total %p)", (value, total, expected) => {
    expect(parseWeekNumber(value, total)).toBe(expected);
  });

  test.each([
    [null],
    [undefined],
    [""],
    ["  "],
    [0],
    [-1],
    ["-1"],
    ["3.5"],
    ["three"],
    ["1e2"],
    [40],
    ["40"],
  ])("rejects %p", (value) => {
    expect(parseWeekNumber(value, 39)).toBeNull();
  });

  test("only applies the upper bound when a total is given", () => {
    expect(parseWeekNumber(40)).toBe(40);
    expect(parseWeekNumber(40, 39)).toBeNull();
  });
});

describe("week URLs", () => {
  test("builds the route path", () => {
    expect(weekPath("year2", 3)).toBe("/year2/week/3");
  });

  test("builds an absolute canonical URL", () => {
    expect(weekUrl("reception", 1)).toBe(
      "https://spell-stars.thebuddinglearner.com/reception/week/1",
    );
    expect(weekUrl("year6", 39, "https://example.test")).toBe(
      "https://example.test/year6/week/39",
    );
  });
});
