import { BLOCKED_KEY, BLOCK_MS, CONFIRMED_KEY, checkAge, isBlocked, isConfirmed, recordResult } from "@/lib/ageGate";

const NOW = new Date(2026, 11, 10); // 10 Dec 2026

function memoryStorage() {
  const data = {};
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

describe("checkAge", () => {
  it("lets an adult through", () => {
    expect(checkAge(1990, 5, NOW)).toBe("ok");
  });
  it("blocks a child", () => {
    expect(checkAge(2016, 3, NOW)).toBe("under");
  });
  it("blocks anyone who has not clearly turned 18 yet, never guessing in their favour", () => {
    expect(checkAge(2008, 12, NOW)).toBe("under"); // may turn 18 later this month
    expect(checkAge(2008, 11, NOW)).toBe("ok"); // already 18 whatever the day
    expect(checkAge(2008, 10, NOW)).toBe("ok");
  });
  it("rejects empty, impossible and future dates", () => {
    expect(checkAge("", "", NOW)).toBe("invalid");
    expect(checkAge(1990, 13, NOW)).toBe("invalid");
    expect(checkAge(2027, 1, NOW)).toBe("invalid");
    expect(checkAge(1800, 1, NOW)).toBe("invalid");
  });
});

describe("remembering the answer", () => {
  it("confirms an adult without storing a date of birth", () => {
    const s = memoryStorage();
    recordResult("ok", s);
    expect(isConfirmed(s)).toBe(true);
    expect(isBlocked(s)).toBe(false);
    expect(JSON.stringify(s)).not.toMatch(/19|20/);
  });
  it("blocks for a day after an under-age answer, then lets them ask again", () => {
    const s = memoryStorage();
    recordResult("under", s, 1000);
    expect(isBlocked(s, 1000 + BLOCK_MS - 1)).toBe(true);
    expect(isBlocked(s, 1000 + BLOCK_MS + 1)).toBe(false);
    expect(s.getItem(CONFIRMED_KEY)).toBeNull();
    expect(s.getItem(BLOCKED_KEY)).toBe("1000");
  });
  it("ignores an invalid answer", () => {
    const s = memoryStorage();
    recordResult("invalid", s);
    expect(isConfirmed(s)).toBe(false);
    expect(isBlocked(s)).toBe(false);
  });
});
