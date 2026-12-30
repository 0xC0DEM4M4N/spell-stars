import fs from "fs";
import path from "path";
import { canWrite, word } from "@/lib/handLetters";
import { BADGES, STATUS_TIERS } from "@/lib/badges";

// The home page's drawing stops at a letter that hasn't been drawn, and other
// handwriting falls back to type, so check the words we know about.
const src = fs.readFileSync(path.join(__dirname, "../pencil.js"), "utf8");
const unwritable = (list) => list.filter((t) => !canWrite(t));

describe("handwriting", () => {
  test("every crossword clue can be written", () => {
    const block = src.match(/const CLUES=\{(.*?)\};/)[1];
    const clues = [...block.matchAll(/:'([^']+)'/g)].map((m) => m[1]);
    expect(clues.length).toBeGreaterThan(10);
    expect(unwritable(clues)).toEqual([]);
  });

  test("every crossword answer has a clue", () => {
    const puz = JSON.parse(src.match(/const PUZ=(\{.*?\});/)[1]);
    const clued = [...src.match(/const CLUES=\{(.*?)\};/)[1].matchAll(/([a-z]+):'/g)].map((m) => m[1]);
    [...puz.cd[0], ...puz.cp[0]].forEach(([w]) => expect(clued).toContain(w));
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
