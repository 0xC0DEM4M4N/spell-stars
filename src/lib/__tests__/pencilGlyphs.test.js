import fs from "fs";
import path from "path";
import { canWrite, word } from "@/lib/handLetters";
import { BADGES, STATUS_TIERS } from "@/lib/badges";

// The home page's drawing stops at a letter that hasn't been drawn, and other
// handwriting falls back to type, so check the words we know about.
const src = fs.readFileSync(path.join(__dirname, "../pencil.js"), "utf8");
const unwritable = (list) => list.filter((t) => !canWrite(t));

describe("handwriting", () => {
  test("the header's word search is a real week, with each word where it says", () => {
    const puz = JSON.parse(src.match(/const PUZ=(\{.*?\});/)[1]);
    const week = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../public/data/year2/words.json"), "utf8"))
      .filter((e) => e.weekOfYear === 14)
      .map((e) => e.word);
    for (const [rows, found] of Object.values(puz)) {
      expect(new Set(rows.map((r) => r.length)).size).toBe(1);
      for (const [w, r1, c1, r2, c2] of found) {
        const at = [...w].map((_, i) => rows[r1 + Math.sign(r2 - r1) * i][c1 + Math.sign(c2 - c1) * i]).join("");
        expect(at).toBe(w);
        expect(week).toContain(w);
        expect(w.endsWith("tion")).toBe(true);
      }
    }
  });

  test("the whole alphabet, the figures, and every badge and status can be written", () => {
    expect(unwritable(["abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0123456789", "isn't it? yes!"])).toEqual([]);
    expect(unwritable([...BADGES.map((b) => b.label), ...STATUS_TIERS.map((t) => t.status), "Galaxy ×12"])).toEqual([]);
    expect(canWrite("café")).toBe(false);
  });

  test("a word comes back as clean paths with a width", () => {
    const { w, d } = word("Jazzy!");
    expect(w).toBeGreaterThan(30);
    expect(d.join("")).not.toMatch(/NaN|undefined/);
  });
});
